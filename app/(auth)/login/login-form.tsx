'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { AuthCard, AuthLink, clearDemoCookie } from '@/features/auth/auth-card';
import { createClient } from '@/lib/supabase/client';

const URL_ERRORS: Record<string, string> = {
  invalid_token: 'That confirmation link has expired. Sign up again to get a new one.',
  auth_failed: 'We couldn’t sign you in from that link. Try signing in with your password.',
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const urlError = params.get('error');
  const message = params.get('message');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(urlError ? URL_ERRORS[urlError] ?? 'Something went wrong. Try again.' : null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } = await createClient().auth.signInWithPassword({ email, password });
    if (err) {
      setBusy(false);
      setError(err.message === 'Invalid login credentials' ? 'That email and password don’t match. Check both and try again.' : err.message);
      return;
    }
    clearDemoCookie();
    router.push('/dashboard');
    router.refresh();
  };

  return (
    <AuthCard
      title="Welcome back"
      lede="Sign in to see how your portfolio is doing."
      footer={
        <>
          New here? <AuthLink href="/signup">Create an account</AuthLink>
        </>
      }
    >
      {message && <Banner tone="accent" className="mb-5">{message}</Banner>}
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Email">{(p) => <Input {...p} type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Password" error={error}>
          {(p) => <Input {...p} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <div className="-mt-1 text-right">
          <AuthLink href="/forgot-password">Forgot your password?</AuthLink>
        </div>
        <Button type="submit" variant="primary" size="lg" block loading={busy} disabled={!email || !password}>
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
