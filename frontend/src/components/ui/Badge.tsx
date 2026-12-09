import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'gold' | 'green' | 'espresso' | 'danger' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-caramel/15 text-espresso dark:text-caramel-200 border-caramel/30',
    gold: 'bg-gold/25 text-espresso-800 dark:text-gold-400 border-gold/50',
    green: 'bg-forest/15 text-forest dark:bg-forest/30 dark:text-emerald-300 border-forest/30',
    espresso: 'bg-espresso text-cream border-espresso',
    danger: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-300/40',
    outline: 'bg-transparent border-espresso/20 dark:border-gold/30 text-espresso dark:text-cream',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
