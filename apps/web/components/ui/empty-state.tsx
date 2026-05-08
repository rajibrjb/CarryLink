'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from './button';

interface EmptyStateProps extends HTMLMotionProps<'div'> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ className, icon, title, description, action, ...props }, ref) => (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={cn('glass-card rounded-2xl p-8 md:p-12 text-center flex flex-col items-center justify-center', className)}
      {...props}
    >
      {icon && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
          className="h-16 w-16 rounded-full bg-gradient-primary text-white flex items-center justify-center mb-4 text-3xl"
        >
          {icon}
        </motion.div>
      )}

      <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>

      {description && <p className="text-sm text-slate-600 mb-6 max-w-sm">{description}</p>}

      {action && (
        <Button onClick={action.onClick} variant="default" size="sm">
          {action.label}
        </Button>
      )}
    </motion.div>
  )
);
EmptyState.displayName = 'EmptyState';

export { EmptyState };
