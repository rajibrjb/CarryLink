'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const sectionVariants = cva('', {
  variants: {
    variant: {
      default: 'glass-card rounded-2xl p-6 md:p-8',
      transparent: 'rounded-2xl p-6 md:p-8',
    },
    layout: {
      flex: 'flex',
      grid: 'grid',
      block: 'block',
    },
  },
  defaultVariants: {
    variant: 'default',
    layout: 'block',
  },
});

interface SectionContainerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof sectionVariants> {}

const SectionContainer = React.forwardRef<HTMLDivElement, SectionContainerProps>(
  ({ className, variant, layout, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(sectionVariants({ variant, layout }), className)}
      {...props}
    />
  )
);
SectionContainer.displayName = 'SectionContainer';

export { SectionContainer, sectionVariants };
