import { formatRp } from './money';
import type { DebtRecord, Person, SplitBill } from './types';

export function buildSplitSummaryText(bill: SplitBill, people: Person[]): string {
  const personMap = new Map(people.map((p) => [p.id, p]));
  const total = bill.shares.reduce((acc, s) => acc + s.total, 0);
  const lines = [
    `Split bill — ${bill.merchant || 'Bill'} (${bill.date})`,
    `Total: ${formatRp(total)}`,
    '',
  ];

  for (const share of bill.shares) {
    const p = personMap.get(share.personId);
    const label = p?.isMe ? 'You' : p?.name ?? 'Friend';
    lines.push(`• ${label}: ${formatRp(share.total)}`);
  }

  lines.push('', 'Shared with Miskino');
  return lines.join('\n');
}

export function buildRemindText(debt: DebtRecord, personName: string): string {
  return `Hi ${personName}, gentle reminder for ${debt.merchant || 'our split bill'} (${formatRp(debt.amount)}). No rush — thanks!`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateSplitSummaryImage(
  bill: SplitBill,
  people: Person[]
): Promise<Blob | null> {
  const personMap = new Map(people.map((p) => [p.id, p]));
  const total = bill.shares.reduce((acc, s) => acc + s.total, 0);
  const width = 720;
  const rowHeight = 68;
  const height = 280 + bill.shares.length * rowHeight + 80;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#0A0A0A';
  roundRect(ctx, 0, 0, width, height, 40);
  ctx.fill();

  // Header
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText(bill.date, 48, 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText(bill.merchant || 'Split bill', 48, 118);

  // Total pill
  ctx.fillStyle = '#C6FF3D';
  roundRect(ctx, 48, 146, 310, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText(`Total ${formatRp(total)}`, 74, 184);

  // Divider
  ctx.fillStyle = '#2C2C2E';
  ctx.fillRect(48, 234, width - 96, 2);

  // Shares rows
  bill.shares.forEach((share, idx) => {
    const y = 264 + idx * rowHeight;
    const p = personMap.get(share.personId);
    const label = p?.isMe ? 'You' : p?.name ?? 'Friend';

    // Avatar circle
    ctx.fillStyle = p?.isMe ? '#C6FF3D' : '#1C1C1E';
    ctx.beginPath();
    ctx.arc(74, y + 20, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p?.isMe ? '#0A0A0A' : '#FFFFFF';
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((p?.initials ?? 'FR').slice(0, 2), 74, y + 26);
    ctx.textAlign = 'left';

    // Name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
    ctx.fillText(label, 118, y + 29);

    // Amount
    ctx.fillStyle = p?.isMe ? '#C6FF3D' : '#F5F5F7';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(formatRp(share.total), width - 48, y + 29);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Shared with Miskino', width / 2, height - 38);

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
}
