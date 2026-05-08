'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ArrowUp, ArrowDown } from 'lucide-react';

interface StatCardProps extends Omit<HTMLMotionProps<'div'>, 'onClick'> {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | null;
  trendPercent?: number;
  loading?: boolean;
  onClick?: () => void;
}

const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ className, title, value, icon, trend, trendPercent, loading, onClick, ...props }, ref) => {
    const [animatedValue, setAnimatedValue] = React.useState(0);

    React.useEffect(() => {
      if (loading) return;

      const numValue = typeof value === 'number' ? value : parseInt(String(value).replace(/\D/g, ''), 10);
      if (isNaN(numValue)) {
        setAnimatedValue(0);
        return;
      }

      let current = 0;
      const increment = numValue / 30;
      const interval = setInterval(() => {
        current += increment;
        if (current >= numValue) {
          setAnimatedValue(numValue);
          clearInterval(interval);
        } else {
          setAnimatedValue(Math.floor(current));
        }
      }, 16);

      return () => clearInterval(interval);
    }, [value, loading]);

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        whileHover={{ y: -4, boxShadow: '0 16px 48px rgba(31, 38, 135, 0.15)' }}
        onClick={onClick}
        className={cn(
          'glass-card rounded-2xl p-6 transition-all duration-300 cursor-pointer',
          onClick && 'hover:shadow-glass-lg',
          className
        )}
        {...props}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-600 mb-2">{title}</p>

            <div className="flex items-baseline gap-3">
              {loading ? (
                <div className="h-8 w-16 bg-slate-200 rounded animate-pulse" />
              ) : (
                <>
                  <h3 className="text-3xl font-bold text-slate-900">
                    {typeof value === 'string' && value.startsWith('$') ? `$${animatedValue}` : animatedValue}
                  </h3>

                  {trend && trendPercent !== undefined && (
                    <div
                      className={cn(
                        'flex items-center gap-1 text-xs font-semibold rounded-full px-2 py-1',
                        trend === 'up'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      )}
                    >
                      {trend === 'up' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                      {trendPercent}%
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {icon && (
            <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-gradient-primary text-white flex items-center justify-center">
              {icon}
            </div>
          )}
        </div>
      </motion.div>
    );
  }
);
StatCard.displayName = 'StatCard';

export { StatCard };
