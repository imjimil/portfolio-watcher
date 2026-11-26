'use client';

import { useState } from 'react';
import { useShell } from '@/components/shell/shell-context';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { useCreatePortfolio } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';

export function CreatePortfolioSheet() {
  const { add, closeAdd } = useShell();
  const create = useCreatePortfolio();
  const { setScope } = useScope();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim()) return setError('Give the portfolio a name.');
    try {
      const p = await create.mutateAsync({ name: name.trim(), description: description.trim() || undefined });
      toast(`Created ${p.name}`);
      setScope(p.id);
      setName('');
      setDescription('');
      closeAdd();
    } catch {
      /* toasted by the mutation */
    }
  };

  return (
    <ResponsiveSheet
      open={add === 'portfolio'}
      onOpenChange={(o) => {
        setError(null);
        if (!o) closeAdd();
      }}
      title="New portfolio"
      description="Keep an account, like a TFSA or RRSP, separate. You can view them together any time."
      size="sm"
      footer={
        <Button variant="primary" block size="lg" loading={create.isPending} onClick={submit}>
          Create portfolio
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Name" error={error}>
          {(p) => <Input {...p} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="TFSA" maxLength={60} />}
        </Field>
        <Field label="Description (optional)">{(p) => <Input {...p} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tax-free savings account" maxLength={140} />}</Field>
      </form>
    </ResponsiveSheet>
  );
}
