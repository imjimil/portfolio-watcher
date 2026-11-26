'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RANGE_OPTIONS, useRememberedRange } from '@/components/finance/ledger-line';
import { PageHeader } from '@/components/shell/page-header';
import { useShell } from '@/components/shell/shell-context';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/chip';
import { Field, Input } from '@/components/ui/input';
import { ListGroup, SectionHeader } from '@/components/ui/list';
import { Segmented } from '@/components/ui/segmented';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { transactionsCsv } from '@/features/activity/logic';
import { downloadText, holdingsCsv } from '@/features/holdings/sort';
import { BASE_CURRENCIES } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { formatDateShort } from '@/lib/format';
import { qk } from '@/lib/query/keys';
import {
  useBaseCurrency,
  useDefaultPortfolio,
  useDeletePortfolio,
  usePortfolios,
  usePortfolioView,
  useProfile,
  useTransactions,
  useUpdatePortfolio,
  useUpdateProfile,
} from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import { createClient } from '@/lib/supabase/client';
import { useThemePreference, type ThemePreference } from '@/lib/theme';
import type { PortfolioMeta } from '@/types/domain';

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 border-b border-line px-4 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="type-ui-strong text-ink">{label}</div>
        {hint && <div className="type-meta mt-0.5 text-ink-3">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </li>
  );
}

function ProfileSection() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState<string | null>(null);
  if (!profile) return <Skeleton className="h-32 w-full rounded-group" />;
  const value = name ?? profile.name;
  return (
    <ListGroup label="Profile">
      <li className="border-b border-line px-4 py-4">
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!value.trim()) return;
            update.mutate({ name: value.trim() }, { onSuccess: () => toast('Name saved') });
            setName(null);
          }}
        >
          <Field label="Name" className="flex-1">
            {(p) => <Input {...p} value={value} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
          </Field>
          <Button type="submit" disabled={name === null || name.trim() === profile.name} loading={update.isPending}>
            Save
          </Button>
        </form>
      </li>
      <Row label="Email" hint="Used to sign in.">
        <span className="type-ui text-ink-2">{profile.email}</span>
      </Row>
      <Row label="Member since">
        <span className="type-ui text-ink-2">{formatDateShort(profile.createdAt.slice(0, 10))}</span>
      </Row>
    </ListGroup>
  );
}

function PreferencesSection() {
  const base = useBaseCurrency();
  const update = useUpdateProfile();
  const { preference, setPreference } = useThemePreference();
  const [range, setRange] = useRememberedRange('pw-home-range', '1m');
  return (
    <ListGroup label="Preferences">
      <Row label="Base currency" hint="Totals and returns are shown in this currency. Holdings keep their own.">
        {base ? (
          <Segmented
            label="Base currency"
            size="sm"
            value={base}
            onChange={(c) => update.mutate({ baseCurrency: c }, { onSuccess: () => toast(`Totals now in ${c}`) })}
            options={BASE_CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
        ) : (
          <Skeleton className="h-9 w-32" />
        )}
      </Row>
      <Row label="Appearance">
        <Segmented<ThemePreference>
          label="Appearance"
          size="sm"
          value={preference ?? 'system'}
          onChange={setPreference}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Row>
      <Row label="Home chart period" hint="What Home shows when you open it.">
        <Segmented label="Home chart period" size="sm" value={range} onChange={setRange} options={RANGE_OPTIONS} />
      </Row>
    </ListGroup>
  );
}

function PortfolioRow({ p, isDefault }: { p: PortfolioMeta; isDefault: boolean }) {
  const [mode, setMode] = useState<'rename' | 'delete' | null>(null);
  const [name, setName] = useState(p.name);
  const [confirm, setConfirm] = useState('');
  const rename = useUpdatePortfolio();
  const del = useDeletePortfolio();
  const { data } = useData();
  const qc = useQueryClient();
  const { scope, setScope } = useScope();
  const txCount = (useTransactions().data ?? []).filter((t) => t.portfolioId === p.id).length;

  return (
    <li className="flex flex-col gap-2 border-b border-line px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:gap-3">
      <div className="min-w-0 flex-1">
        <div className="type-ui-strong flex items-center gap-2 text-ink">
          {p.name} {isDefault && <Tag tone="accent">Default</Tag>}
        </div>
        <div className="type-meta text-ink-3">
          {txCount} {txCount === 1 ? 'transaction' : 'transactions'}
          {p.description ? `. ${p.description}` : ''}
        </div>
      </div>
      <div className="-ml-3 flex gap-1 sm:ml-0">
        {!isDefault && (
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await data.setDefaultPortfolioId(p.id);
              qc.setQueryData(qk.defaultPortfolio, p.id);
              toast(`${p.name} opens by default`);
            }}
          >
            Make default
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => { setName(p.name); setMode('rename'); }}>
          Rename
        </Button>
        <Button size="sm" variant="ghost" className="text-loss" onClick={() => { setConfirm(''); setMode('delete'); }}>
          Delete
        </Button>
      </div>

      <ResponsiveSheet
        open={mode === 'rename'}
        onOpenChange={(o) => !o && setMode(null)}
        title={`Rename ${p.name}`}
        size="sm"
        footer={
          <Button
            variant="primary"
            block
            disabled={!name.trim()}
            onClick={() => {
              rename.mutate({ id: p.id, name: name.trim() });
              setMode(null);
            }}
          >
            Save name
          </Button>
        }
      >
        <Field label="Name">{(f) => <Input {...f} autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />}</Field>
      </ResponsiveSheet>

      <ResponsiveSheet
        open={mode === 'delete'}
        onOpenChange={(o) => !o && setMode(null)}
        title={`Delete ${p.name}?`}
        description={`This removes the portfolio and its ${txCount} ${txCount === 1 ? 'transaction' : 'transactions'}. It can’t be undone.`}
        size="sm"
        footer={
          <Button
            variant="danger"
            block
            disabled={confirm.trim() !== p.name}
            loading={del.isPending}
            onClick={() => {
              del.mutate(p.id);
              if (scope === p.id) setScope('all');
              setMode(null);
            }}
          >
            Delete portfolio
          </Button>
        }
      >
        <Field label={`Type “${p.name}” to confirm`}>{(f) => <Input {...f} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />}</Field>
      </ResponsiveSheet>
    </li>
  );
}

function PasswordSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (pw.length < 8) return setError('Use at least 8 characters.');
    if (pw !== again) return setError('The two passwords don’t match.');
    setBusy(true);
    const { error: e } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (e) return setError(e.message);
    toast('Password changed');
    onOpenChange(false);
  };
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(o) => {
        setError(null);
        setPw('');
        setAgain('');
        onOpenChange(o);
      }}
      title="Change password"
      size="sm"
      footer={<Button variant="primary" block loading={busy} onClick={save}>Change password</Button>}
    >
      <div className="flex flex-col gap-4">
        <Field label="New password">{(f) => <Input {...f} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field>
        <Field label="Repeat new password" error={error}>
          {(f) => <Input {...f} type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />}
        </Field>
      </div>
    </ResponsiveSheet>
  );
}

export function SettingsScreen() {
  const { demo } = useData();
  const router = useRouter();
  const qc = useQueryClient();
  const { openAdd } = useShell();
  const portfolios = usePortfolios();
  const defaultId = useDefaultPortfolio().data;
  const tx = useTransactions();
  const view = usePortfolioView();
  const [pwOpen, setPwOpen] = useState(false);
  const names = Object.fromEntries((portfolios.data ?? []).map((p) => [p.id, p.name]));
  const today = new Date().toISOString().slice(0, 10);

  const signOut = async () => {
    await createClient().auth.signOut();
    qc.clear();
    router.replace('/login');
    router.refresh();
  };

  return (
    <div className="max-w-[760px]">
      <PageHeader title="Settings" />

      <SectionHeader title="Profile" className="mt-0" />
      <ProfileSection />

      <SectionHeader title="Preferences" />
      <PreferencesSection />

      <SectionHeader title="Portfolios" action={<Button size="sm" variant="ghost" onClick={() => openAdd('portfolio')}>New portfolio</Button>} />
      {portfolios.data ? (
        portfolios.data.length ? (
          <ListGroup label="Portfolios">
            {portfolios.data.map((p) => (
              <PortfolioRow key={p.id} p={p} isDefault={defaultId === p.id} />
            ))}
          </ListGroup>
        ) : (
          <p className="type-body rounded-group bg-surface p-5 text-ink-3">No portfolios yet. One is created with your first transaction.</p>
        )
      ) : (
        <Skeleton className="h-28 w-full rounded-group" />
      )}

      <SectionHeader title="Your data" />
      <ListGroup label="Your data">
        <Row label="Import transactions" hint="From a Yahoo Finance portfolio export.">
          <Button size="sm" onClick={() => openAdd('import')}>Import a CSV</Button>
        </Row>
        <Row label="Export" hint="Download everything as CSV files you can open anywhere.">
          <div className="flex gap-2">
            <Button size="sm" disabled={!tx.data?.length} onClick={() => downloadText(transactionsCsv(tx.data ?? [], names), `transactions-${today}.csv`)}>
              Transactions
            </Button>
            <Button size="sm" disabled={!view.base || !view.holdings.length} onClick={() => view.base && downloadText(holdingsCsv(view.holdings, view.base), `holdings-${today}.csv`)}>
              Holdings
            </Button>
          </div>
        </Row>
      </ListGroup>

      <SectionHeader title="Account" />
      <ListGroup label="Account">
        {demo ? (
          <Row label="Sample portfolio" hint="You’re exploring without an account. Nothing here is saved beyond this tab.">
            <div className="flex gap-2">
              <a href="/demo/exit" className="inline-flex h-9 items-center rounded-control px-3 type-ui text-ink-2 hover:bg-surface-2">Leave</a>
              <a href="/demo/exit?to=signup" className="inline-flex h-9 items-center rounded-control bg-accent px-3 type-ui font-semibold text-on-accent">Create an account</a>
            </div>
          </Row>
        ) : (
          <>
            <Row label="Password">
              <Button size="sm" onClick={() => setPwOpen(true)}>Change password</Button>
            </Row>
            <Row label="Sign out" hint="You’ll need your email and password to come back.">
              <Button size="sm" variant="ghost" className="text-loss" onClick={signOut}>Sign out</Button>
            </Row>
          </>
        )}
      </ListGroup>
      <PasswordSheet open={pwOpen} onOpenChange={setPwOpen} />
    </div>
  );
}
