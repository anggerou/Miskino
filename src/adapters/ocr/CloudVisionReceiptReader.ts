import { getCloudOcrConfig } from '../../config/featureFlags';
import { parseReceiptTextV2 } from '../../domain/receiptParserV2';
import type { ParsedReceipt } from '../../domain/receiptParser';
import type { Category } from '../../domain/types';
import type { ReceiptReader } from './ReceiptReader';

export class CloudVisionReceiptReader implements ReceiptReader {
  readonly name = 'cloud-vision-byok';

  async read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt> {
    const cfg = getCloudOcrConfig();
    if (!cfg.enabled || !cfg.apiKey.trim()) {
      throw new Error('Cloud vision OCR is not enabled or API key is missing');
    }

    onProgress?.(15);
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(image);
    });

    onProgress?.(40);
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Transcribe all text lines from this Indonesian receipt verbatim, preserving merchant, date, items with prices, tax, and total.',
              },
              { type: 'image_url', image_url: { url: base64 } },
            ],
          },
        ],
        max_tokens: 800,
      }),
    });

    if (!res.ok) {
      throw new Error(`Cloud OCR request failed (${res.status})`);
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content ?? '';
    onProgress?.(100);
    return parseReceiptTextV2(text, categories);
  }
}
