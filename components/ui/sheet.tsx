'use client';

import { Dialog } from '@base-ui/react/dialog';
import { X } from '@phosphor-icons/react/dist/ssr';
import { Drawer } from 'vaul';
import { cn } from '@/lib/cn';
import { IconButton } from './button';
import { useIsDesktop } from './use-media';

export interface ResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Desktop dialog width */
  size?: 'sm' | 'md' | 'lg';
  /** Hide the visible title (still announced to screen readers) */
  hideTitle?: boolean;
}

/**
 * Bottom sheet on phones (Vaul: drag to dismiss, velocity-aware), centered dialog on ≥768px (Base UI).
 * One component so every flow behaves the same on both.
 */
export function ResponsiveSheet(props: ResponsiveSheetProps) {
  const desktop = useIsDesktop();
  return desktop ? <DesktopDialog {...props} /> : <MobileSheet {...props} />;
}

function MobileSheet({ open, onOpenChange, title, description, children, footer, hideTitle }: ResponsiveSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <Drawer.Content
          aria-describedby={description ? undefined : undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-sheet bg-surface outline-none"
        >
          <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" />
          <div className={cn('px-5 pb-2 pt-3', hideTitle && 'sr-only')}>
            <Drawer.Title className="type-section">{title}</Drawer.Title>
            {description && <Drawer.Description className="type-meta mt-1 text-ink-3">{description}</Drawer.Description>}
          </div>
          {!description && <Drawer.Description className="sr-only">{title}</Drawer.Description>}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
          {footer && (
            <div className="border-t border-line bg-surface px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
          )}
          {!footer && <div className="pb-[env(safe-area-inset-bottom)]" />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

const widths = { sm: 'max-w-[400px]', md: 'max-w-[480px]', lg: 'max-w-[640px]' };

function DesktopDialog({ open, onOpenChange, title, description, children, footer, size = 'md', hideTitle }: ResponsiveSheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => onOpenChange(o)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-overlay transition-opacity duration-200 ease-out data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className={cn(
            'fixed left-1/2 top-[12vh] z-50 flex max-h-[76vh] w-[calc(100vw-48px)] -translate-x-1/2 flex-col rounded-[20px] bg-surface shadow-[var(--shadow-float)] outline-none',
            'transition-[opacity,transform] duration-200 ease-out data-[ending-style]:duration-150',
            'data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0',
            'motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100',
            widths[size],
          )}
        >
          <div className={cn('flex items-start gap-3 px-6 pb-2 pt-5', hideTitle && 'sr-only')}>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="type-section">{title}</Dialog.Title>
              {description && <Dialog.Description className="type-meta mt-1 text-ink-3">{description}</Dialog.Description>}
            </div>
            <Dialog.Close render={<IconButton label="Close" size="sm" />}>
              <X size={18} />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-5">{children}</div>
          {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
