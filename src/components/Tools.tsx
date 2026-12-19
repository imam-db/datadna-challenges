export default function Tools({ tools, className = '' }: { tools: string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 font-mono text-xs text-muted ${className}`} aria-label="Tools">
      {tools.map((t) => (
        <li key={t} className="rounded bg-white/5 px-2 py-1">
          {t}
        </li>
      ))}
    </ul>
  );
}
