import Papa from 'papaparse';
import type { NewTransaction, TransactionType } from '@/types/domain';

export type ParsedTrade = Omit<NewTransaction, 'portfolioId'>;
export interface ParseResult {
  transactions: ParsedTrade[];
  errors: { row: number; symbol: string; message: string }[];
  fileError?: string;
}

const REQUIRED = ['Symbol', 'Trade Date', 'Purchase Price', 'Quantity'];

function realDate(raw: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(raw.trim()) ?? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function typeOf(raw: string | undefined): TransactionType {
  const t = (raw ?? '').trim().toUpperCase();
  if (t === 'SELL') return 'sell';
  if (t === 'DIVIDEND' || t === 'DIV') return 'dividend';
  return 'buy';
}

/**
 * Parse a Yahoo Finance portfolio export. Same rules as the previous importer (cash rows and deposits are skipped,
 * every trade needs a symbol, trade date, price and quantity), but every skipped trade comes back with a reason.
 */
export function parseYahooCsv(text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() });
  const fields = parsed.meta.fields ?? [];
  if (!REQUIRED.every((f) => fields.includes(f))) {
    return {
      transactions: [],
      errors: [],
      fileError: 'This doesn’t look like a Yahoo Finance portfolio export. It needs Symbol, Trade Date, Purchase Price and Quantity columns.',
    };
  }

  const transactions: ParsedTrade[] = [];
  const errors: ParseResult['errors'] = [];
  parsed.data.forEach((r, i) => {
    const row = i + 2; // 1-based, after the header
    const symbol = (r.Symbol ?? '').trim().toUpperCase();
    const kind = (r['Transaction Type'] ?? '').trim().toUpperCase();
    if (!symbol || symbol.startsWith('$$') || kind === 'DEPOSIT' || kind === 'WITHDRAWAL') return;

    const rawDate = (r['Trade Date'] ?? '').trim();
    const price = Number.parseFloat(r['Purchase Price'] ?? '');
    const quantity = Number.parseFloat(r.Quantity ?? '');
    const fees = Number.parseFloat(r.Commission ?? '') || 0;

    if (!rawDate) return void errors.push({ row, symbol, message: 'No trade date.' });
    const date = realDate(rawDate);
    if (!date) return void errors.push({ row, symbol, message: 'Trade date isn’t a real date.' });
    if (!(price > 0)) return void errors.push({ row, symbol, message: 'No purchase price.' });
    if (!(Math.abs(quantity) > 0)) return void errors.push({ row, symbol, message: 'No quantity.' });

    const type = quantity < 0 ? 'sell' : typeOf(r['Transaction Type']);
    const notes = (r.Comment ?? '').trim() || undefined;
    transactions.push({ symbol, type, quantity: Math.abs(quantity), price, date, fees, ...(notes ? { notes } : {}) });
  });
  return { transactions, errors };
}
