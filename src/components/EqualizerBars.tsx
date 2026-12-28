interface EqualizerBarsProps {
  active: boolean;
  className?: string;
  barClassName?: string;
}

export function EqualizerBars({
  active,
  className = 'h-3.5',
  barClassName = 'bg-[var(--accent-live)]',
}: EqualizerBarsProps) {
  return (
    <span
      className={`inline-flex items-end gap-[2px] ${className} ${active ? 'eq-playing' : ''}`}
      aria-hidden="true"
    >
      <span
        className={`eq-bar eq-bar-1 w-[2.5px] h-full rounded-full ${barClassName}`}
        style={!active ? { transform: 'scaleY(0.3)' } : undefined}
      />
      <span
        className={`eq-bar eq-bar-2 w-[2.5px] h-full rounded-full ${barClassName}`}
        style={!active ? { transform: 'scaleY(0.55)' } : undefined}
      />
      <span
        className={`eq-bar eq-bar-3 w-[2.5px] h-full rounded-full ${barClassName}`}
        style={!active ? { transform: 'scaleY(0.35)' } : undefined}
      />
      <span
        className={`eq-bar eq-bar-4 w-[2.5px] h-full rounded-full ${barClassName}`}
        style={!active ? { transform: 'scaleY(0.6)' } : undefined}
      />
    </span>
  );
}
