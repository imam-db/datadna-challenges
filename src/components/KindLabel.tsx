import type { Entry } from '../types';

export default function KindLabel({ kind }: { kind: Entry['kind'] }) {
  return kind === 'entry' ? (
    <span className="rounded border border-accent/50 px-1.5 py-0.5 text-accent">Entry</span>
  ) : (
    <span className="rounded border border-white/20 px-1.5 py-0.5" title="Done after the deadline, not submitted">
      Practice
    </span>
  );
}
