'use client';

import { DotsThree, PencilSimple, Trash } from '@phosphor-icons/react';
import { useThemePreference } from '@/lib/theme';
import { useState } from 'react';
import { AllocationBar } from '@/components/charts/allocation-bar';
import { IndexedLines } from '@/components/charts/indexed-lines';
import { PerformanceChart } from '@/components/charts/performance-chart';
import { RangeBar } from '@/components/charts/range-bar';
import { Sparkline } from '@/components/charts/sparkline';
import { Banner } from '@/components/ui/banner';
import { Button, IconButton } from '@/components/ui/button';
import { Chip, Tag } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, MoneyInput } from '@/components/ui/input';
import { ListGroup, ListRow, SectionHeader } from '@/components/ui/list';
import { Menu } from '@/components/ui/menu';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';

const demoPts = Array.from({ length: 60 }, (_, i) => ({ t: 1_700_000_000_000 + i * 86_400_000, v: 21000 + Math.sin(i / 6) * 600 + i * 22 }));

export function SystemShowcase() {
  const { resolved, setPreference } = useThemePreference();
  const [period, setPeriod] = useState<'1d' | '1w' | '1m' | 'all'>('1m');
  const [chip, setChip] = useState('all');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState('long');
  const [scrub, setScrub] = useState<number | null>(null);

  return (
    <main className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 lg:px-10">
      <div className="flex items-center justify-between">
        <h1 className="type-title">Design system</h1>
        <Segmented
          label="Theme"
          size="sm"
          value={resolved ?? 'light'}
          onChange={(v) => setPreference(v)}
          options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
        />
      </div>

      <SectionHeader title="Type" />
      <div className="space-y-3 rounded-group bg-surface p-5">
        <p className="type-sentence text-ink-2">Up $412.18 today. Hammond Power did most of the work.</p>
        <p className="type-hero">
          $22,455<span className="text-ink-3">.73</span>
        </p>
        <p className="type-title">Holdings</p>
        <p className="type-section">How it&apos;s spread</p>
        <p className="type-body max-w-[65ch]">Body text sits at 16px with a 24px line for comfortable reading in forms and help copy.</p>
        <p className="type-ui num">$8,102.40 <span className="text-gain">+1.84%</span> <span className="text-loss">−1.12%</span></p>
        <p className="type-meta text-ink-3">Hammond Power, TSX</p>
        <p className="type-label text-ink-2">Value (CAD)</p>
      </div>

      <SectionHeader title="Buttons" />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary">Add buy</Button>
        <Button>Export</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Delete portfolio</Button>
        <Button variant="primary" loading>Saving</Button>
        <Button disabled>Disabled</Button>
        <Button variant="link">See all</Button>
        <IconButton label="Edit"><PencilSimple size={20} /></IconButton>
        <IconButton label="More" tone="filled"><DotsThree size={20} weight="bold" /></IconButton>
      </div>

      <SectionHeader title="Controls" />
      <div className="grid gap-5 md:grid-cols-2">
        <Segmented label="Period" value={period} onChange={setPeriod} options={[{ value: '1d', label: '1D' }, { value: '1w', label: '1W' }, { value: '1m', label: '1M' }, { value: 'all', label: 'All' }]} />
        <div className="flex gap-2">
          {['all', 'buys', 'sells'].map((c) => (
            <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>{c[0].toUpperCase() + c.slice(1)}</Chip>
          ))}
          <Tag tone="warning">Alert met</Tag>
        </div>
        <Field label="Shares">{(p) => <MoneyInput {...p} placeholder="0" unit="shares" />}</Field>
        <Field label="Price" error="Enter a price above zero.">{(p) => <MoneyInput {...p} defaultValue="0" unit="CAD" />}</Field>
        <Field label="Portfolio">{(p) => <Select {...p} value={sel} onChange={setSel} options={[{ value: 'long', label: 'Long term' }, { value: 'tfsa', label: 'TFSA' }]} />}</Field>
        <Field label="Name" hint="Shown in the portfolio switcher.">{(p) => <Input {...p} placeholder="Long term" />}</Field>
      </div>

      <SectionHeader title="Overlays" />
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setOpen(true)}>Open sheet</Button>
        <Button onClick={() => toast('Added buy of 10 SHOP', { action: { label: 'Undo', onClick: () => {} } })}>Show toast</Button>
        <Menu
          trigger={<IconButton label="Actions" tone="filled"><DotsThree size={20} weight="bold" /></IconButton>}
          items={[
            { label: 'Edit', icon: <PencilSimple />, onSelect: () => {} },
            { label: 'Delete', icon: <Trash />, onSelect: () => {}, tone: 'danger' },
          ]}
        />
      </div>
      <ResponsiveSheet open={open} onOpenChange={setOpen} title="Add buy" description="Long term portfolio" footer={<Button variant="primary" block size="lg" onClick={() => setOpen(false)}>Add buy</Button>}>
        <div className="space-y-4 py-2">
          <Field label="Shares">{(p) => <MoneyInput {...p} unit="shares" />}</Field>
          <Field label="Price">{(p) => <MoneyInput {...p} unit="CAD" />}</Field>
          <p className="type-sentence text-ink-2">Buying 10 SHOP at $145.12 = $1,451.20 CAD.</p>
        </div>
      </ResponsiveSheet>

      <SectionHeader title="Charts" />
      <div className="space-y-6 rounded-group bg-surface p-5">
        <p className="type-hero num">{scrub === null ? '$22,455.73' : `$${demoPts[scrub].v.toFixed(2)}`}</p>
        <PerformanceChart points={demoPts} baseline={demoPts[0].v} markers={[{ t: demoPts[20].t, label: 'Bought 10 SHOP' }]} onScrub={setScrub} ariaLabel="Portfolio value, last month" />
        <div className="flex items-center gap-6">
          <Sparkline points={demoPts.slice(0, 40)} baseline={demoPts[0].v} />
          <RangeBar className="max-w-xs" low={120} high={255.95} value={189.67} marks={[{ value: 210, label: 'Target 210' }]} lowLabel="120.00" highLabel="255.95" />
        </div>
        <AllocationBar items={[['HPS.A', 35], ['ATZ', 11], ['SHOP', 9], ['AMD', 6], ['SOFI', 5], ['HOOD', 5], ['RY', 4], ['ENB', 3]].map(([k, w]) => ({ key: String(k), label: String(k), weight: Number(w), value: '$1,234' }))} />
        <IndexedLines ariaLabel="Compared with the market" series={[{ key: 'p', label: 'Your portfolio', points: demoPts }, { key: 's', label: 'S&P 500', points: demoPts.map((p, i) => ({ t: p.t, v: p.v * (1 + Math.sin(i / 9) * 0.02) })) }]} />
      </div>

      <SectionHeader title="List" />
      <ListGroup>
        <ListRow title="HPS.A" subtitle="Hammond Power, TSX" trailing="$8,102.40" trailingSub={<span className="text-gain">+1.84%</span>} onClick={() => {}} />
        <ListRow title="SHOP" subtitle="Shopify, TSX" trailing="$2,031.67" trailingSub={<span className="text-loss">−1.12%</span>} onClick={() => {}} />
      </ListGroup>

      <SectionHeader title="States" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-group bg-surface p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
        <EmptyState title="Nothing on your watchlist yet" body="Watch a stock to follow its price and set a target." actions={<Button variant="primary">Watch a stock</Button>} />
        <Banner tone="warning">Prices are from 4:00 PM ET. We&apos;ll refresh when the market opens.</Banner>
      </div>
    </main>
  );
}
