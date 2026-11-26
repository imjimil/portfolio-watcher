'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { AuthCard, AuthLink } from '@/features/auth/auth-card';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [valid, setValid] = useState<boolean | null>(null);
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }: { data: { session: unknown } }) => setValid(!!data.session));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError('Use at least 8 characters.');
    if (pw !== again) return setError('The two passwords don’t match.');
    setBusy(true);
    const { error: err } = await createClient().auth.updateUser({ password: pw });
    if (err) {
      setBusy(false);
      return setError(err.message);
    }
    router.push('/dashboard');
    router.refresh();
  };

  if (valid === false) {
    return (
      <AuthCard title="This link has expired" lede="Reset links work once and for a short time. Ask for a new one." footer={<AuthLink href="/login">Back to sign in</AuthLink>}>
        <a href="/forgot-password" className="inline-flex h-12 items-center rounded-control bg-accent px-5 font-semibold text-on-accent">Send a new link</a>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" lede="You’ll use it the next time you sign in.">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="New password" hint="At least 8 characters.">{(p) => <Input {...p} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field>
        <Field label="Repeat new password" error={error}>{(p) => <Input {...p} type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />}</Field>
        <Button type="submit" variant="primary" size="lg" block loading={busy} disabled={valid === null || !pw || !again}>
          Save password
        </Button>
      </form>
    </AuthCard>
  );
}
