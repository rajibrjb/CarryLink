'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface FormStepperProps extends React.HTMLAttributes<HTMLDivElement> {
  steps: string[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}

const FormStepper = React.forwardRef<HTMLDivElement, FormStepperProps>(
  ({ className, steps, currentStep, onStepClick, ...props }, ref) => {
    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div className="flex items-center justify-between mb-8">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;
            const isUpcoming = index > currentStep;

            return (
              <React.Fragment key={index}>
                {/* Step Circle */}
                <motion.button
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  disabled={isUpcoming}
                  className={cn(
                    'relative flex-shrink-0 w-10 h-10 rounded-full font-semibold text-sm transition-all duration-300 flex items-center justify-center',
                    isCompleted && 'bg-green-500 text-white shadow-glass hover:shadow-glass-lg',
                    isCurrent &&
                      'bg-primary-600 text-white shadow-glass-lg ring-2 ring-primary-200 hover:shadow-glass-lg',
                    isUpcoming && 'bg-slate-200 text-slate-600 cursor-not-allowed'
                  )}
                >
                  {isCompleted ? (
                    <Check size={16} />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </motion.button>

                {/* Connector Line */}
                {index < steps.length - 1 && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.4, delay: 0.1 }}
                    className={cn(
                      'flex-1 h-1 mx-2 rounded-full origin-left',
                      isCompleted ? 'bg-green-500' : 'bg-slate-200'
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step Labels */}
        <div className="flex items-center justify-between px-1">
          {steps.map((step, index) => (
            <div key={index} className="flex-1 text-center">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className={cn(
                  'text-xs font-medium',
                  index === currentStep ? 'text-primary-600' : 'text-slate-600'
                )}
              >
                {step}
              </motion.p>
            </div>
          ))}
        </div>
      </div>
    );
  }
);
FormStepper.displayName = 'FormStepper';

export { FormStepper };
