import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { Input, type InputProps } from '@/components/ui/Input';

interface FormFieldProps<TFieldValues extends FieldValues> extends Omit<
  InputProps,
  'value' | 'onChangeText' | 'onBlur' | 'error'
> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
}

/**
 * Bridges React Hook Form to the presentational `Input`. Keeps validation
 * state, value, and blur wiring in one place so screens stay declarative.
 */
export function FormField<TFieldValues extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormFieldProps<TFieldValues>) {
  const { field, fieldState } = useController({ control, name });

  return (
    <Input
      {...inputProps}
      value={field.value ?? ''}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      {...(fieldState.error?.message ? { error: fieldState.error.message } : {})}
    />
  );
}
