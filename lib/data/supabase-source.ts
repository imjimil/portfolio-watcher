import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Alert, NewTransaction, PortfolioMeta, Profile, Transaction, WatchlistItem } from '@/types/domain';
import type { DataSource } from './source';

type Row = Record<string, unknown>;

const n = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
const s = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v : undefined);

function toTransaction(r: Row): Transaction {
  return {
    id: String(r.id),
    portfolioId: String(r.portfolio_id),
    symbol: String(r.symbol),
    type: r.type as Transaction['type'],
    quantity: Number(r.quantity),
    price: Number(r.price),
    date: String(r.date).slice(0, 10),
    fees: n(r.fees) ?? 0,
    notes: s(r.notes),
  };
}

function fromTransaction(t: NewTransaction) {
  return {
    portfolio_id: t.portfolioId,
    symbol: t.symbol.toUpperCase(),
    type: t.type,
    quantity: t.quantity,
    price: t.price,
    date: t.date,
    fees: t.fees ?? 0,
    notes: t.notes ?? null,
  };
}

function toAlert(r: Row): Alert {
  return {
    id: String(r.id),
    symbol: String(r.symbol),
    type: r.type as Alert['type'],
    value: Number(r.value),
    isActive: !!r.is_active,
    triggered: !!r.triggered,
    createdAt: String(r.created_at),
  };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function createSupabaseSource(injected?: SupabaseClient): DataSource {
  let instance: SupabaseClient | null = injected ?? null;
  // Loaded on first use, so demo mode and the landing page never download supabase-js.
  const db = async (): Promise<SupabaseClient> =>
    (instance ??= (await import('@/lib/supabase/client')).createClient() as unknown as SupabaseClient);
  let userPromise: Promise<User> | null = null;
  const user = () => {
    userPromise ??= db().then((c) => c.auth.getUser()).then(({ data, error }) => {
      if (error || !data.user) {
        userPromise = null;
        throw new Error('You are signed out. Sign in again to continue.');
      }
      return data.user;
    });
    return userPromise;
  };

  return {
    kind: 'supabase',

    async getProfile() {
      const u = await user();
      const { data } = await (await db()).from('profiles').select('*').eq('id', u.id).maybeSingle();
      const meta = (u.user_metadata ?? {}) as Row;
      return {
        id: u.id,
        email: u.email ?? '',
        name: s(data?.name) ?? s(meta.name) ?? (u.email ?? '').split('@')[0],
        baseCurrency: s(meta.base_currency) ?? null,
        createdAt: s(data?.created_at) ?? u.created_at,
      } satisfies Profile;
    },

    async updateProfile(p) {
      const u = await user();
      if (p.baseCurrency !== undefined || p.name !== undefined) {
        const { data, error } = await (await db()).auth.updateUser({
          data: { ...(p.baseCurrency !== undefined && { base_currency: p.baseCurrency }), ...(p.name !== undefined && { name: p.name }) },
        });
        if (error) throw new Error(error.message);
        userPromise = Promise.resolve(data.user);
      }
      if (p.name !== undefined) {
        check(await (await db()).from('profiles').update({ name: p.name, updated_at: new Date().toISOString() }).eq('id', u.id));
      }
      return this.getProfile();
    },

    async listPortfolios() {
      const u = await user();
      const rows = check(await (await db()).from('portfolios').select('id,name,description,created_at').eq('user_id', u.id).order('created_at'));
      return (rows ?? []).map((r: Row) => ({ id: String(r.id), name: String(r.name), description: s(r.description), createdAt: String(r.created_at) }));
    },

    async createPortfolio({ name, description }) {
      const u = await user();
      const r = check(await (await db()).from('portfolios').insert({ user_id: u.id, name, description: description ?? null }).select().single()) as Row;
      return { id: String(r.id), name: String(r.name), description: s(r.description), createdAt: String(r.created_at) } satisfies PortfolioMeta;
    },

    async updatePortfolio(id, patch) {
      check(await (await db()).from('portfolios').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id));
    },

    async deletePortfolio(id) {
      check(await (await db()).from('portfolios').delete().eq('id', id));
    },

    async getDefaultPortfolioId() {
      const u = await user();
      const { data } = await (await db()).from('active_portfolios').select('portfolio_id').eq('user_id', u.id).maybeSingle();
      return s(data?.portfolio_id) ?? null;
    },

    async setDefaultPortfolioId(id) {
      const u = await user();
      if (id) check(await (await db()).from('active_portfolios').upsert({ user_id: u.id, portfolio_id: id, updated_at: new Date().toISOString() }));
      else check(await (await db()).from('active_portfolios').delete().eq('user_id', u.id));
    },

    async listTransactions() {
      const u = await user();
      // Supabase returns at most 1,000 rows per request, so page until a short page comes back.
      const PAGE = 1000;
      const out: Transaction[] = [];
      for (let from = 0; ; from += PAGE) {
        const rows = check(
          await (await db())
            .from('transactions')
            .select('*, portfolios!inner(user_id)')
            .eq('portfolios.user_id', u.id)
            .order('date')
            .order('created_at')
            .order('id')
            .range(from, from + PAGE - 1),
        );
        out.push(...(rows ?? []).map(toTransaction));
        if (!rows || rows.length < PAGE) break;
      }
      return out;
    },

    async addTransactions(txs) {
      if (txs.length === 0) return [];
      const out: Transaction[] = [];
      for (let i = 0; i < txs.length; i += 500) {
        const rows = check(await (await db()).from('transactions').insert(txs.slice(i, i + 500).map(fromTransaction)).select());
        out.push(...(rows ?? []).map(toTransaction));
      }
      return out;
    },

    async updateTransaction(t) {
      check(await (await db()).from('transactions').update(fromTransaction(t)).eq('id', t.id));
    },

    async deleteTransactions(ids) {
      if (ids.length) check(await (await db()).from('transactions').delete().in('id', ids));
    },

    async listWatchlist() {
      const u = await user();
      const rows = check(await (await db()).from('watchlist').select('*').eq('user_id', u.id).order('created_at', { ascending: false }));
      return (rows ?? []).map(
        (r: Row): WatchlistItem => ({
          symbol: String(r.symbol),
          name: String(r.name ?? r.symbol),
          targetPrice: n(r.target_price),
          notes: s(r.notes),
          category: s(r.category),
          addedAt: String(r.created_at),
          priceWhenAdded: n(r.price_when_added),
        }),
      );
    },

    async upsertWatchlist(item) {
      const u = await user();
      check(
        await (await db()).from('watchlist').upsert(
          {
            user_id: u.id,
            symbol: item.symbol,
            name: item.name,
            target_price: item.targetPrice ?? null,
            notes: item.notes ?? null,
            category: item.category ?? null,
            price_when_added: item.priceWhenAdded ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,symbol' },
        ),
      );
    },

    async removeWatchlist(symbols) {
      const u = await user();
      if (symbols.length) check(await (await db()).from('watchlist').delete().eq('user_id', u.id).in('symbol', symbols));
    },

    async listAlerts() {
      const u = await user();
      const rows = check(await (await db()).from('alerts').select('*').eq('user_id', u.id).order('created_at'));
      return (rows ?? []).map(toAlert);
    },

    async upsertAlert(a) {
      const u = await user();
      const row = { user_id: u.id, symbol: a.symbol, type: a.type, value: a.value, is_active: a.isActive, triggered: a.triggered };
      const r = a.id
        ? check(await (await db()).from('alerts').update(row).eq('id', a.id).select().single())
        : check(await (await db()).from('alerts').insert(row).select().single());
      return toAlert(r as Row);
    },

    async deleteAlert(id) {
      check(await (await db()).from('alerts').delete().eq('id', id));
    },
  };
}
