import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';

import { FormField } from '@/components/form/FormField';
import { BrandLogo, Button, Screen, ScreenTitle, Text } from '@/components/ui';
import {
  forgotPasswordSchema,
  useForgotPassword,
  type ForgotPasswordValues,
} from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const forgot = useForgotPassword();

  const { control, handleSubmit } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit((values) => {
    forgot.mutate(values, {
      onSuccess: () => {
        toast.show({
          message: 'If an account exists, a reset link is on its way.',
          variant: 'success',
          duration: 4000,
        });
        router.back();
      },
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  });

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.xxl, gap: theme.spacing.lg }}>
        <View style={{ gap: theme.spacing.sm }}>
          <BrandLogo size={48} radius={14} />
          <View style={{ marginTop: theme.spacing.sm }}>
            <ScreenTitle title="Reset password" />
          </View>
          <Text variant="body" muted>
            Enter your email and we’ll send you a link to reset your password.
          </Text>
        </View>

        <FormField
          control={control}
          name="email"
          label="Email"
          placeholder="you@university.edu"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />

        <Button label="Send reset link" onPress={onSubmit} loading={forgot.isPending} />
      </View>
    </Screen>
  );
}
