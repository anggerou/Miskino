# Receipt Scanner Evaluation Harness (`/eval`)

This folder benchmarks receipt OCR and parsing pipelines against real receipts you provide.

## How to Add Test Receipts
1. Place at least **20 receipt photos** (`.jpg`, `.jpeg`, `.png`, `.webp`) in `/eval/receipts/`.
2. **Privacy:** Before adding photos, redact or crop out any personal data (card numbers, full names, phone numbers, email addresses).
3. Recommended variety:
   - Minimarkets: Indomaret, Alfamart, Alfamidi
   - Supermarkets: Superindo, Hypermart, Transmart
   - Restaurants & cafes: warung, Kopi Kenangan, Starbucks, Solaria, HokBen
   - E-wallet / ojol digital receipts: Gojek, Grab, ShopeeFood
   - Hard cases: faded thermal paper, crumpled, dark lighting, tilted angle, and long receipts (15+ items)
4. For each image `<name>.jpg`, add a matching `<name>.expected.json` file:
   ```json
   {
     "merchant": "Indomaret",
     "date": "2026-12-20",
     "totalAmount": 87500,
     "taxAmount": 0,
     "itemCount": 5,
     "itemPrices": [10500, 21000, 24500, 16500, 15000]
   }
   ```

## Run Benchmark
```bash
node eval/run-eval.mjs
```
