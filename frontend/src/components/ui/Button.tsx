import * as React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'forest' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants = {
      primary:
        'bg-espresso text-cream hover:bg-espresso-600 shadow-sm hover:shadow-warm dark:bg-caramel dark:text-espresso-950 dark:hover:bg-gold',
      secondary:
        'bg-caramel text-white hover:bg-caramel-500 shadow-sm',
      outline:
        'border border-espresso/25 dark:border-gold/30 bg-transparent hover:bg-espresso/5 dark:hover:bg-gold/10 text-espresso dark:text-cream',
      ghost:
        'bg-transparent hover:bg-espresso/10 dark:hover:bg-white/10 text-espresso dark:text-cream',
      forest:
        'bg-forest text-white hover:bg-forest-700 shadow-sm',
      danger:
        'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-lg',
      md: 'h-10 px-4 text-sm rounded-xl',
      lg: 'h-12 px-6 text-base rounded-xl',
      icon: 'h-10 w-10 rounded-xl flex items-center justify-center',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
