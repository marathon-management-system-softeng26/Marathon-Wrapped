export default function StoryProgress({ current, count, labels, onSelect, running = false, durationMs = 6500, onComplete }: {
  current: number; count: number; labels: readonly string[]; onSelect: (index: number) => void;
  running?: boolean; durationMs?: number; onComplete?: () => void;
}) {
  const last = count - 1;
  return <nav className="story-tabs" aria-label="Recap pages">{Array.from({ length: count }, (_, index) => {
    const active = index === current && index < last && Boolean(onComplete);
    const className = active ? `running${running ? "" : " paused"}` : index <= current ? "filled" : "";
    return <button key={labels[index] ?? index} aria-current={current === index ? "step" : undefined} onClick={() => onSelect(index)}>
      <span key={active ? `run-${current}` : "idle"} className={className}
        style={active ? { animationDuration: `${durationMs}ms` } : undefined}
        onAnimationEnd={active ? onComplete : undefined} />
      <small>{labels[index] ?? `Page ${index + 1}`}</small>
    </button>;
  })}</nav>;
}
