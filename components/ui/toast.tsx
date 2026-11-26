'use client';

import { useThemePreference } from '@/lib/theme';
import { Toaster as Sonner, toast } from 'sonner';

export { toast };

export function Toaster() {
  const { resolved } = useThemePreference();
  return (
    <Sonner
      theme={resolved === 'dark' ? 'dark' : 'light'}
      position="bottom-center"
      offset={24}
      mobileOffset={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}
      gap={8}
      toastOptions={{
        duration: 5000,
        classNames: {
          toast:
            '!bg-surface !text-ink !border !border-line !rounded-[14px] !shadow-[var(--shadow-float)] !font-sans !text-[0.9375rem] !gap-3',
          description: '!text-ink-2',
          actionButton:
            '!bg-transparent !text-accent !font-semibold !text-[0.9375rem] !px-2 !h-8 hover:!bg-accent-soft',
          cancelButton: '!bg-surface-2 !text-ink-2',
        },
      }}
    />
  );
}
