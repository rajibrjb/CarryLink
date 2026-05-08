'use client';

import * as React from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { Input, type InputProps } from '../ui/input';
import { cn } from '@/lib/utils';

interface FormFieldProps extends Omit<InputProps, 'error'> {
  label?: string;
  hint?: string;
  required?: boolean;
  error?: string;
}

const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, hint, required, error, name, ...inputProps }, ref) => {
    const form = useFormContext();
    const { field, fieldState } = useController({
      name: name || '',
      control: form?.control,
    });

    const errorMessage = error || fieldState.error?.message;

    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}

        <Input
          {...field}
          {...inputProps}
          ref={ref}
          error={!!errorMessage}
          success={field.value && !errorMessage}
        />

        {errorMessage && (
          <p className="text-xs text-red-500 mt-1">{String(errorMessage)}</p>
        )}

        {hint && !errorMessage && (
          <p className="text-xs text-slate-500 mt-1">{hint}</p>
        )}
      </div>
    );
  }
);
FormField.displayName = 'FormField';

export { FormField };
