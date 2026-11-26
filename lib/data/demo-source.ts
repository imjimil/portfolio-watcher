import type { Alert, Transaction } from '@/types/domain';
import { buildDemoState, type DemoState } from './demo-fixture';
import type { DataSource } from './source';

const KEY = 'pw-demo-v1';

function uid() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`;
}

/**
 * In-memory sample portfolio. Edits persist for the browser tab (sessionStorage) so a visitor can try
 * adding and deleting without an account; nothing leaves the browser.
 */
export function createDemoSource(storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window !== 'undefined' ? safeSession() : null): DataSource {
  const state: DemoState = load(storage);
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep in memory */
    }
  };
  const tick = () => new Promise((r) => setTimeout(r, 120));

  return {
    kind: 'demo',
    async getProfile() {
      return { ...state.profile };
    },
    async updateProfile(p) {
      state.profile = { ...state.profile, ...p };
      save();
      return { ...state.profile };
    },
    async listPortfolios() {
      return state.portfolios.map((p) => ({ ...p }));
    },
    async createPortfolio({ name, description }) {
      const p = { id: uid(), name, description, createdAt: new Date().toISOString() };
      state.portfolios.push(p);
      save();
      return p;
    },
    async updatePortfolio(id, patch) {
      state.portfolios = state.portfolios.map((p) => (p.id === id ? { ...p, ...patch } : p));
      save();
    },
    async deletePortfolio(id) {
      state.portfolios = state.portfolios.filter((p) => p.id !== id);
      state.transactions = state.transactions.filter((t) => t.portfolioId !== id);
      if (state.defaultPortfolioId === id) state.defaultPortfolioId = null;
      save();
    },
    async getDefaultPortfolioId() {
      return state.defaultPortfolioId;
    },
    async setDefaultPortfolioId(id) {
      state.defaultPortfolioId = id;
      save();
    },
    async listTransactions() {
      return state.transactions.map((t) => ({ ...t }));
    },
    async addTransactions(txs) {
      await tick();
      const added: Transaction[] = txs.map((t) => ({ ...t, symbol: t.symbol.toUpperCase(), id: uid() }));
      state.transactions = [...state.transactions, ...added];
      save();
      return added;
    },
    async updateTransaction(t) {
      await tick();
      state.transactions = state.transactions.map((x) => (x.id === t.id ? { ...t } : x));
      save();
    },
    async deleteTransactions(ids) {
      await tick();
      const set = new Set(ids);
      state.transactions = state.transactions.filter((t) => !set.has(t.id));
      save();
    },
    async listWatchlist() {
      return state.watchlist.map((w) => ({ ...w }));
    },
    async upsertWatchlist(item) {
      const i = state.watchlist.findIndex((w) => w.symbol === item.symbol);
      if (i >= 0) state.watchlist[i] = { ...item };
      else state.watchlist.unshift({ ...item });
      save();
    },
    async removeWatchlist(symbols) {
      const set = new Set(symbols);
      state.watchlist = state.watchlist.filter((w) => !set.has(w.symbol));
      save();
    },
    async listAlerts() {
      return state.alerts.map((a) => ({ ...a }));
    },
    async upsertAlert(a) {
      const existing = a.id ? state.alerts.find((x) => x.id === a.id) : undefined;
      const alert: Alert = { ...a, id: a.id ?? uid(), createdAt: existing?.createdAt ?? new Date().toISOString() };
      state.alerts = existing ? state.alerts.map((x) => (x.id === alert.id ? alert : x)) : [...state.alerts, alert];
      save();
      return alert;
    },
    async deleteAlert(id) {
      state.alerts = state.alerts.filter((a) => a.id !== id);
      save();
    },
  };
}

function safeSession(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function load(storage: Pick<Storage, 'getItem'> | null): DemoState {
  try {
    const raw = storage?.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    /* fall through to a fresh fixture */
  }
  return buildDemoState();
}
