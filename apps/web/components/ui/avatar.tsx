'use client';

import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const avatarVariants = cva(
  'relative inline-flex items-center justify-center rounded-full bg-gradient-primary text-white font-semibold',
  {
    variants: {
      size: {
        xs: 'h-6 w-6 text-xs',
        sm: 'h-8 w-8 text-sm',
        md: 'h-10 w-10 text-base',
        lg: 'h-12 w-12 text-lg',
        xl: 'h-16 w-16 text-xl',
      },
      glass: {
        true: 'ring-2 ring-white/30 shadow-glass',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof avatarVariants> {
  src?: string;
  alt?: string;
  fallback?: string;
  online?: boolean;
}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, size, glass, src, alt, fallback, online, ...props }, ref) => {
    const initials = fallback || (alt ? alt.split(' ').map((n) => n[0]).join('').toUpperCase() : '?');

    return (
      <div ref={ref} className="relative inline-block">
        <AvatarPrimitive.Root className={cn(avatarVariants({ size, glass }), className)} {...props}>
          {src && <AvatarPrimitive.Image src={src} alt={alt || 'Avatar'} className="h-full w-full object-cover" />}
          <AvatarPrimitive.Fallback className="bg-gradient-to-br from-primary-600 to-secondary-600">
            {initials}
          </AvatarPrimitive.Fallback>
        </AvatarPrimitive.Root>

        {online && (
          <div className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-white" />
        )}
      </div>
    );
  }
);
Avatar.displayName = 'Avatar';

export { Avatar, avatarVariants };
