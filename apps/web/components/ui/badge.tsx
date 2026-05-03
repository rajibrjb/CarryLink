'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'bg-slate-100 text-slate-900',
        success: 'bg-green-100 text-green-900',
        warning: 'bg-yellow-100 text-yellow-900',
        error: 'bg-red-100 text-red-900',
        info: 'bg-blue-100 text-blue-900',
        pending: 'bg-amber-100 text-amber-900 animate-pulse-subtle',
      },
      glass: {
        true: 'glass',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
  animated?: boolean;
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, glass, icon, animated, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        badgeVariants({ variant, glass }),
        animated && 'animate-pulse-subtle',
        className
      )}
      {...props}
    >
      {icon && <span className="inline-flex">{icon}</span>}
      <span>{children}</span>
    </div>
  )
);
Badge.displayName = 'Badge';

export { Badge, badgeVariants };
