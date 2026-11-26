'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { AuthCard, AuthLink, clearDemoCookie } from '@/features/auth/auth-card';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters.');
    setBusy(true);
    const { error: err } = await createClient().auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { name: name || email.split('@')[0] },
      },
    });
    setBusy(false);
    if (err) return setError(err.message);
    clearDemoCookie();
    setSent(true);
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" lede={<>We sent a confirmation link to <strong className="font-semibold text-ink">{email}</strong>. Open it on this device to finish.</>}>
        <Button variant="ghost" onClick={() => setSent(false)}>
          Use a different email
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      lede="Track every portfolio you own, in one place, in your own currency."
      footer={
        <>
          Already have an account? <AuthLink href="/login">Sign in</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Name">{(p) => <Input {...p} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Email">{(p) => <Input {...p} type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Password" hint={error ? undefined : 'At least 8 characters.'} error={error}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Button type="submit" variant="primary" size="lg" block loading={busy} disabled={!email || !password}>
          Create account
        </Button>
        <p className="type-meta text-ink-3">Free to use. Your data stays in your account.</p>
      </form>
    </AuthCard>
  );
}
