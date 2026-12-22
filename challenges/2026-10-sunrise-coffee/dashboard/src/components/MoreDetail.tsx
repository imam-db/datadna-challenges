import type { ReactNode } from 'react';

/**
 * Supporting charts, folded under the ones the findings rest on (docs/specs/2026-12-fold-and-filtered-titles.md).
 * Closed by default; the charts inside size themselves when it opens.
 */
export function MoreDetail({ count, children, className = '' }: { count: number; children: ReactNode; className?: string }) {
  return (
    <details className={`rounded-xl border border-line bg-surface p-4 ${className}`} data-testid="more-detail">
      <summary className="cursor-pointer text-sm font-medium text-body">
        More detail <span className="font-normal text-muted">· {count} more</span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
