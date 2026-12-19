export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-light-surface-secondary dark:bg-dark-surface-secondary ${className}`}
    />
  );
}
