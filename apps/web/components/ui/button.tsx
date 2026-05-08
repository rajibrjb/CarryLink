'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children?: React.ReactNode;
  variant?: 'default' | 'outline' | 'ghost' | 'destructive' | 'glass';
  size?: 'default' | 'sm' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', loading, icon, iconPosition = 'left', children, disabled, ...props }, ref) => {
    return (
      <motion.button
        whileHover={{ scale: disabled ? 1 : 1.02 }}
        whileTap={{ scale: disabled ? 1 : 0.98 }}
        className={cn(
          'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none gap-2',
          {
            'bg-primary-600 text-white hover:bg-primary-700 shadow-md hover:shadow-glass-lg': variant === 'default',
            'border-2 border-primary-600 text-primary-600 hover:bg-primary-50': variant === 'outline',
            'hover:bg-slate-100 text-slate-700': variant === 'ghost',
            'bg-red-600 text-white hover:bg-red-700 shadow-md hover:shadow-glass-lg': variant === 'destructive',
            'glass hover:shadow-glass-lg': variant === 'glass',
          },
          {
            'h-10 px-4 py-2': size === 'default',
            'h-8 px-3 text-sm': size === 'sm',
            'h-12 px-6 text-lg': size === 'lg',
          },
          className
        )}
        ref={ref}
        disabled={loading || disabled}
        {...props}
      >
        {icon && iconPosition === 'left' && !loading && icon}
        {loading && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="h-4 w-4 border-2 border-current border-t-transparent rounded-full"
          />
        )}
        {children}
        {icon && iconPosition === 'right' && !loading && icon}
      </motion.button>
    );
  }
);
Button.displayName = 'Button';

export { Button };
