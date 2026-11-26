'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { AuthCard, AuthLink } from '@/features/auth/auth-card';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    if (err) return setError(err.message);
    setSent(true);
  };

  if (sent) {
    return (
      <AuthCard
        title="Check your email"
        lede={<>If an account exists for <strong className="font-semibold text-ink">{email}</strong>, a reset link is on its way.</>}
        footer={<AuthLink href="/login">Back to sign in</AuthLink>}
      >
        <Button variant="ghost" onClick={() => setSent(false)}>
          Try another email
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" lede="Enter the email you signed up with and we’ll send a link." footer={<AuthLink href="/login">Back to sign in</AuthLink>}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Email" error={error}>
          {(p) => <Input {...p} type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Button type="submit" variant="primary" size="lg" block loading={busy} disabled={!email}>
          Send reset link
        </Button>
      </form>
    </AuthCard>
  );
}
