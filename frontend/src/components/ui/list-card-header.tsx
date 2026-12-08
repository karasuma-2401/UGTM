import type { ReactNode } from 'react';
import { CardHeader, CardTitle } from './card';
import { cn } from '@/lib/utils';

interface ListCardHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function ListCardHeader({
  title,
  description,
  children,
  className,
}: ListCardHeaderProps) {
  return (
    <CardHeader
      className={cn(
        'grid min-h-[96px] grid-cols-1 items-center gap-4 space-y-0 border-b border-line-subtle/90 bg-gradient-to-r from-surface-subtle/80 via-surface-card to-surface-card px-5 py-4 xl:grid-cols-[minmax(0,1fr)_560px]',
        className,
      )}
    >
      <div className="min-w-0 space-y-0.5">
        <CardTitle className="text-base font-semibold tracking-tight text-ink-primary">{title}</CardTitle>
        {description != null && <p className="text-xs text-ink-muted">{description}</p>}
      </div>
      {children}
    </CardHeader>
  );
}
