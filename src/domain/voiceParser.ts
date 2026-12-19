import { toIsoDate, todayIso, yesterdayIso } from './dates';
import { generateId } from './money';
import type { Category, TransactionType } from './types';

export interface ParsedVoiceTransaction {
  id: string;
  amount: number; // Integer Rp
  type: TransactionType;
  categoryId: string;
  note: string;
  date: string; // 'YYYY-MM-DD'
  confidence: 'high' | 'medium';
}

const SLANG_AMOUNTS: Record<string, number> = {
  goceng: 5000,
  ceban: 10000,
  goban: 50000,
  cepek: 100,
  seceng: 1000,
  setengah: 0.5, // handled with multipliers
};

const WORD_NUMS: Record<string, number> = {
  nol: 0,
  zero: 0,
  satu: 1,
  one: 1,
  dua: 2,
  two: 2,
  tiga: 3,
  three: 3,
  empat: 4,
  four: 4,
  lima: 5,
  five: 5,
  enam: 6,
  six: 6,
  tujuh: 7,
  seven: 7,
  delapan: 8,
  eight: 8,
  sembilan: 9,
  nine: 9,
  sepuluh: 10,
  ten: 10,
  sebelas: 11,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  se: 1,
  setengah: 0.5,
  half: 0.5,
};

const INCOME_KEYWORDS = [
  'gaji', 'salary', 'paycheck', 'bonus', 'thr', 'freelance', 'transfer masuk',
  'pemasukan', 'income', 'dividen', 'dividend', 'omzet', 'jualan', 'komisi',
  'dapat uang', 'dikasih', 'terima', 'refund', 'cashback', 'investasi untung',
];

const CATEGORY_KEYWORDS: { categoryId: string; type: TransactionType; words: string[] }[] = [
  // Income
  { categoryId: 'cat_salary', type: 'income', words: ['gaji', 'salary', 'paycheck', 'upah'] },
  { categoryId: 'cat_bonus', type: 'income', words: ['bonus', 'thr', 'komisi', 'cashback', 'reward'] },
  { categoryId: 'cat_business', type: 'income', words: ['jualan', 'omzet', 'bisnis', 'business', 'freelance', 'proyek', 'project', 'client'] },
  { categoryId: 'cat_income_gift', type: 'income', words: ['hadiah', 'gift', 'dikasih', 'angpao', 'sumbangan'] },
  { categoryId: 'cat_investment', type: 'income', words: ['dividen', 'dividend', 'bunga', 'invest', 'saham', 'reksadana', 'crypto', 'profit'] },

  // Expense
  { categoryId: 'cat_coffee', type: 'expense', words: ['kopi', 'coffee', 'kenangan', 'janji jiwa', 'starbucks', 'fore', 'tuku', 'latte', 'espresso', 'matcha', 'boba', 'cafe', 'kafe'] },
  { categoryId: 'cat_groceries', type: 'expense', words: ['indomaret', 'alfamart', 'superindo', 'hypermart', 'transmart', 'grocery', 'groceries', 'sembako', 'belanja bulanan', 'pasar', 'sayur', 'buah', 'telur', 'beras', 'galon'] },
  { categoryId: 'cat_food', type: 'expense', words: ['makan', 'lunch', 'dinner', 'breakfast', 'sarapan', 'warung', 'warteg', 'nasi', 'mie', 'bakso', 'sate', 'ayam', 'geprek', 'padang', 'bakmi', 'resto', 'restaurant', 'food', 'gofood', 'grabfood', 'shopeefood', 'snack', 'jajan', 'minum', 'es teh', 'roti', 'burger', 'pizza'] },
  { categoryId: 'cat_transport', type: 'expense', words: ['goride', 'gocar', 'gojek', 'grab', 'grabcar', 'grabbike', 'ojol', 'ojek', 'taxi', 'taksi', 'bluebird', 'bensin', 'pertamax', 'pertalite', 'spbu', 'parkir', 'tol', 'e-toll', 'kereta', 'krl', 'mrt', 'lrt', 'transjakarta', 'bus', 'transport', 'uber', 'maxim', 'indrive'] },
  { categoryId: 'cat_bills', type: 'expense', words: ['pln', 'listrik', 'air', 'pdam', 'wifi', 'internet', 'indihome', 'biznet', 'pulsa', 'paket data', 'kuota', 'telkomsel', 'xl', 'indosat', 'token', 'bpjs', 'sewa', 'kost', 'kos', 'kontrakan', 'tagihan', 'bill', 'bills', 'netflix', 'spotify', 'icloud', 'langganan', 'cicilan'] },
  { categoryId: 'cat_health', type: 'expense', words: ['obat', 'apotek', 'kimia farma', 'k24', 'dokter', 'doctor', 'klinik', 'rumah sakit', 'hospital', 'vitamin', 'health', 'kesehatan', 'tolak angin', 'halodoc', 'gym', 'fitness', 'gigi', 'dentist'] },
  { categoryId: 'cat_shopping', type: 'expense', words: ['uniqlo', 'zara', 'h&m', 'baju', 'sepatu', 'tas', 'tokopedia', 'shopee', 'lazada', 'blibli', 'shopping', 'belanja', 'skincare', 'parfum', 'cosmetic', 'gadget', 'elektronik', 'celana', 'kaos'] },
  { categoryId: 'cat_fun', type: 'expense', words: ['nonton', 'bioskop', 'cinema', 'xxi', 'cgv', 'movie', 'game', 'steam', 'konser', 'concert', 'karaoke', 'fun', 'hiburan', 'liburan', 'healing', 'bowling', 'billiard'] },
  { categoryId: 'cat_education', type: 'expense', words: ['buku', 'book', 'kursus', 'course', 'udemy', 'kelas', 'kuliah', 'spp', 'sekolah', 'school', 'education', 'les', 'alat tulis', 'seminar'] },
  { categoryId: 'cat_travel', type: 'expense', words: ['pesawat', 'flight', 'tiket', 'hotel', 'airbnb', 'traveloka', 'tiket.com', 'travel', 'wisata', 'bandara', 'airport', 'kereta api', 'kai'] },
  { categoryId: 'cat_gifts', type: 'expense', words: ['kado', 'hadiah', 'gift', 'donasi', 'sedekah', 'zakat', 'charity', 'kondangan', 'hampers'] },
  { categoryId: 'cat_pets', type: 'expense', words: ['kucing', 'anjing', 'pet', 'pets', 'vet', 'dokter hewan', 'pasir kucing', 'whiskas', 'royal canin'] },
  { categoryId: 'cat_family', type: 'expense', words: ['orang tua', 'ortu', 'ibu', 'mama', 'ayah', 'papa', 'anak', 'popok', 'susu anak', 'keluarga', 'family', 'adik', 'kakak', 'istri', 'suami'] },
];

function parseWordsToNumber(phrase: string): number | null {
  const tokens = phrase
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'seribu') {
      current += 1;
      total += current * 1000;
      current = 0;
      matchedAny = true;
    } else if (t === 'seratus') {
      current += 100;
      matchedAny = true;
    } else if (t === 'sejuta') {
      current += 1;
      total += current * 1_000_000;
      current = 0;
      matchedAny = true;
    } else if (t === 'belas') {
      current = (current || 1) + 10;
      matchedAny = true;
    } else if (t === 'puluh' || t === 'ty') {
      current = (current || 1) * 10;
      matchedAny = true;
    } else if (t === 'ratus' || t === 'hundred') {
      current = (current || 1) * 100;
      matchedAny = true;
    } else if (t === 'ribu' || t === 'rb' || t === 'thousand') {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      matchedAny = true;
    } else if (t === 'juta' || t === 'jt' || t === 'million') {
      total += (current === 0 ? 1 : current) * 1_000_000;
      current = 0;
      matchedAny = true;
    } else if (t === 'setengah' && i + 1 < tokens.length && /^(juta|jt|million|ribu|rb|thousand)$/.test(tokens[i + 1])) {
      current += 0.5;
      matchedAny = true;
    } else if (t in WORD_NUMS) {
      current += WORD_NUMS[t];
      matchedAny = true;
    } else if (/^\d+([.,]\d+)?$/.test(t)) {
      current += Number.parseFloat(t.replace(',', '.'));
      matchedAny = true;
    } else {
      break;
    }
  }

  const result = Math.round(total + current);
  return matchedAny && result > 0 ? result : null;
}

function extractAmount(segment: string): { amount: number; matched: string; confidence: 'high' | 'medium' } | null {
  const s = segment.trim();

  // 1. Numeric with multiplier: "2,5 juta", "35 ribu", "35rb", "35k", "35 thousand", "1.5 million"
  const multRe = /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(juta|jt|million|m\b|ribu|rb|k\b|thousand|ratus|hundred)/i;
  const mMult = s.match(multRe);
  if (mMult) {
    const numRaw = mMult[1];
    const unit = mMult[2].toLowerCase();
    let numVal: number;
    if (/^\d{1,3}(?:\.\d{3})+$/.test(numRaw)) {
      numVal = Number.parseFloat(numRaw.replace(/\./g, ''));
    } else {
      numVal = Number.parseFloat(numRaw.replace(',', '.'));
    }
    let mult = 1;
    if (unit === 'juta' || unit === 'jt' || unit === 'million' || unit === 'm') mult = 1_000_000;
    else if (unit === 'ribu' || unit === 'rb' || unit === 'k' || unit === 'thousand') mult = 1000;
    else if (unit === 'ratus' || unit === 'hundred') mult = 100;
    const amount = Math.round(numVal * mult);
    if (amount > 0) {
      return { amount, matched: mMult[0], confidence: 'high' };
    }
  }

  // 2. Spoken Indonesian/English number phrases: "dua puluh lima ribu", "seribu", "sejuta", "dua setengah juta"
  const wordToken =
    '(?:seribu|seratus|sejuta|setengah|half|nol|zero|satu|one|dua|two|tiga|three|empat|four|lima|five|enam|six|tujuh|seven|delapan|eight|sembilan|nine|sepuluh|ten|sebelas|eleven|belas|puluh|ratus|ribu|rb|thousand|juta|jt|million|twenty|thirty|forty|fifty|fifteen|twelve)';
  const wordPhraseRe = new RegExp(`\\b${wordToken}(?:\\s+${wordToken})*\\b`, 'gi');
  const wordMatches = [...s.matchAll(wordPhraseRe)];
  for (const wm of wordMatches) {
    const phrase = wm[0];
    // Require either a multiplier keyword or >= 2 tokens to avoid turning random "satu" into Rp 1
    if (/(ribu|rb|juta|jt|ratus|thousand|million|seribu|sejuta|seratus|puluh)/i.test(phrase)) {
      const val = parseWordsToNumber(phrase);
      if (val && val >= 100) {
        return { amount: val, matched: phrase, confidence: 'medium' };
      }
    }
  }

  // 3. Slang keywords: goceng, ceban, goban, seceng
  const slangRe = /\b(goceng|ceban|goban|seceng)\b/i;
  const mSlang = s.match(slangRe);
  if (mSlang) {
    const amount = SLANG_AMOUNTS[mSlang[1].toLowerCase()];
    if (amount) return { amount, matched: mSlang[0], confidence: 'medium' };
  }

  // 4. Explicit Rp formatted or plain large digits: "Rp 35.000", "35000"
  const rpRe = /(?:rp\.?\s*)(\d{1,3}(?:\.\d{3})+|\d{4,9})/i;
  const mRp = s.match(rpRe);
  if (mRp) {
    const amount = Number.parseInt(mRp[1].replace(/\./g, ''), 10);
    if (amount > 0) {
      return { amount, matched: mRp[0], confidence: 'high' };
    }
  }

  return null;
}

function extractDate(segment: string, now: Date): { date: string; matched?: string } {
  const lower = segment.toLowerCase();
  const daysAgoMatch = lower.match(/(\d+)\s*(?:hari lalu|days? ago)/i);
  if (daysAgoMatch) {
    const d = new Date(now);
    d.setDate(d.getDate() - Number(daysAgoMatch[1]));
    return { date: toIsoDate(d), matched: daysAgoMatch[0] };
  }
  const yestMatch = segment.match(/\b(kemarin|yesterday)\b/i);
  if (yestMatch) {
    return { date: yesterdayIso(now), matched: yestMatch[0] };
  }
  const todayMatch = segment.match(/\b(hari ini|tadi siang|tadi pagi|tadi malam|tadi|today)\b/i);
  if (todayMatch) {
    return { date: todayIso(now), matched: todayMatch[0] };
  }
  return { date: todayIso(now) };
}

function inferTypeAndCategory(
  text: string,
  categories: Category[]
): { type: TransactionType; categoryId: string } {
  const lower = text.toLowerCase();

  // Check explicit category keyword matches
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.words.some((w) => lower.includes(w))) {
      const catExists = categories.some((c) => c.id === rule.categoryId);
      if (catExists) {
        return { type: rule.type, categoryId: rule.categoryId };
      }
    }
  }

  // Fallback income check
  if (INCOME_KEYWORDS.some((w) => lower.includes(w))) {
    const fallbackIncome =
      categories.find((c) => c.id === 'cat_income_other') ??
      categories.find((c) => c.type === 'income');
    return { type: 'income', categoryId: fallbackIncome?.id ?? 'cat_income_other' };
  }

  // Fallback expense
  const fallbackExpense =
    categories.find((c) => c.id === 'cat_other') ??
    categories.find((c) => c.type === 'expense');
  return { type: 'expense', categoryId: fallbackExpense?.id ?? 'cat_other' };
}

function cleanNote(raw: string, amountMatched: string, dateMatched?: string): string {
  let note = raw;
  if (amountMatched) note = note.replace(amountMatched, ' ');
  if (dateMatched) note = note.replace(dateMatched, ' ');
  note = note
    .replace(/\b(?:sebesar|senilai|harga|bayar|beli|for|at|on)\s*$/i, ' ')
    .replace(/^\s*(?:dan|terus|lalu|sama|and|then|plus)\s+/i, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[,.\-–—\s]+|[,.\-–—\s]+$/g, '')
    .trim();
  if (!note) return 'Voice note';
  return note.charAt(0).toUpperCase() + note.slice(1);
}

function splitIntoCandidateSegments(transcript: string): string[] {
  // First try punctuation split, preserving Indonesian decimal commas like "2,5 juta"
  const byPunct = transcript
    .split(/(?<!\d),(?!\d)|[;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const part of byPunct) {
    // Only split on conjunctions if ALL sub-parts have an amount
    const sub = part
      .split(/\s+(?:terus|lalu|kemudian|sama|dan|and|then|plus)\s+/i)
      .map((x) => x.trim())
      .filter(Boolean);
    if (sub.length > 1 && sub.every((s) => extractAmount(s) !== null)) {
      result.push(...sub);
    } else {
      result.push(part);
    }
  }
  return result;
}

export function parseVoiceTranscript(
  transcript: string,
  categories: Category[],
  now: Date = new Date()
): ParsedVoiceTransaction[] {
  const cleaned = transcript.trim();
  if (!cleaned) return [];

  const segments = splitIntoCandidateSegments(cleaned);
  const parsed: ParsedVoiceTransaction[] = [];

  for (const seg of segments) {
    const amt = extractAmount(seg);
    if (!amt) continue;
    const { date, matched: dateMatched } = extractDate(seg, now);
    const { type, categoryId } = inferTypeAndCategory(seg, categories);
    const note = cleanNote(seg, amt.matched, dateMatched);

    parsed.push({
      id: generateId('vp'),
      amount: amt.amount,
      type,
      categoryId,
      note,
      date,
      confidence: amt.confidence,
    });
  }

  return parsed;
}
