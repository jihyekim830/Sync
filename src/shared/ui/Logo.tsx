import { cn } from '@/shared/lib/utils';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'bg-linear-to-r from-foreground to-foreground/80 bg-clip-text font-heading text-xl font-bold tracking-tight text-transparent',
        className,
      )}
    >
      Sync
    </span>
  );
}
