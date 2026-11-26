import { cookies } from 'next/headers';
import { AppShell } from '@/components/shell/app-shell';
import { DataProvider } from '@/lib/data/context';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const demo = (await cookies()).get('pw_demo')?.value === '1';
  return (
    <DataProvider demo={demo}>
      <AppShell>{children}</AppShell>
    </DataProvider>
  );
}
