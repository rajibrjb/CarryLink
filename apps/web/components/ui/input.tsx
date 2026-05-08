'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva(
  'flex h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm placeholder:text-slate-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
  {
    variants: {
      variant: {
        default: 'glass-card border-white/20',
        outline: 'border-slate-200',
        ghost: 'border-transparent bg-transparent',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-4 text-base',
      },
      error: {
        true: 'border-red-500 focus:ring-red-500',
      },
      success: {
        true: 'border-green-500 focus:ring-green-500',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'md',
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, variant, size, error, success, icon, iconPosition = 'left', loading, type, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {icon && (
          <div
            className={cn(
              'pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400',
              iconPosition === 'left' ? 'left-3' : 'right-3'
            )}
          >
            {icon}
          </div>
        )}
        <input
          type={type}
          className={cn(
            inputVariants({ variant, size, error, success }),
            icon && (iconPosition === 'left' ? 'pl-10' : 'pr-10'),
            className
          )}
          ref={ref}
          disabled={loading || props.disabled}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input, inputVariants };
