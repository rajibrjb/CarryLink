'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface TimelineItem {
  id: string;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  timestamp: Date | string;
  variant?: 'default' | 'success' | 'warning' | 'error';
  onClick?: () => void;
}

interface TimelineProps extends HTMLMotionProps<'div'> {
  items: TimelineItem[];
  variant?: 'vertical' | 'horizontal';
}

const timelineVariantColors = {
  default: 'bg-slate-200 text-slate-700',
  success: 'bg-green-200 text-green-700',
  warning: 'bg-yellow-200 text-yellow-700',
  error: 'bg-red-200 text-red-700',
};

const Timeline = React.forwardRef<HTMLDivElement, TimelineProps>(
  ({ className, items, variant = 'vertical', ...props }, ref) => {
    const containerVariants = {
      hidden: { opacity: 0 },
      show: {
        opacity: 1,
        transition: {
          staggerChildren: 0.1,
        },
      },
    };

    const itemVariants = {
      hidden: { opacity: 0, x: -20 },
      show: {
        opacity: 1,
        x: 0,
        transition: { duration: 0.3 },
      },
    };

    return (
      <motion.div
        ref={ref}
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className={cn(variant === 'vertical' ? 'space-y-4' : 'flex gap-4', className)}
        {...props}
      >
        {items.map((item, index) => (
          <motion.div
            key={item.id}
            variants={itemVariants}
            className={cn(
              'glass-card rounded-xl p-4 transition-all duration-300 cursor-pointer',
              item.onClick && 'hover:shadow-glass-lg'
            )}
            onClick={item.onClick}
          >
            <div className="flex gap-3">
              {item.icon && (
                <div
                  className={cn(
                    'flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold ring-2 ring-white',
                    timelineVariantColors[item.variant || 'default']
                  )}
                >
                  {item.icon}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900 text-sm">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.description}</p>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  {typeof item.timestamp === 'string'
                    ? item.timestamp
                    : formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                </p>
              </div>

              {index < items.length - 1 && variant === 'vertical' && (
                <div className="absolute left-4 top-full h-4 w-0.5 bg-gradient-to-b from-slate-300 to-transparent" />
              )}
            </div>
          </motion.div>
        ))}
      </motion.div>
    );
  }
);
Timeline.displayName = 'Timeline';

export { Timeline, type TimelineItem };
