import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useController, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { FormField } from '@/components/form/FormField';
import { UniversityPicker } from '@/components/form/UniversityPicker';
import { BrandLogo, Button, Screen, ScreenTitle, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { registerSchema, useSignUp, type RegisterValues } from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

export default function RegisterScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const signUp = useSignUp();

  const { control, handleSubmit } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '', university: '' },
  });

  const universityField = useController({ control, name: 'university' });

  const onSubmit = handleSubmit((values) => {
    signUp.mutate(values, {
      onSuccess: (session) => {
        if (!session) {
          // Email confirmation is on — send the user to enter the 6-digit code.
          router.replace({
            pathname: ROUTES.auth.verifyEmail,
            params: { email: values.email },
          });
        }
        // When a session is returned (confirmation off), the gate redirects.
      },
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  });

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.xxxl, gap: theme.spacing.xxl }}>
        <View style={{ gap: theme.spacing.sm }}>
          <BrandLogo size={48} radius={14} />
          <View style={{ marginTop: theme.spacing.sm }}>
            <ScreenTitle title="Create your account" />
          </View>
          <Text variant="body" color="textSecondary">
            It only takes a minute to start saving.
          </Text>
        </View>

        <View style={{ gap: theme.spacing.lg }}>
          <FormField
            control={control}
            name="fullName"
            label="Full name"
            placeholder="Full name"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
          />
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
          <UniversityPicker
            value={universityField.field.value ?? ''}
            onChangeText={universityField.field.onChange}
            error={universityField.fieldState.error?.message}
          />
          <FormField
            control={control}
            name="password"
            label="Password"
            placeholder="At least 8 characters"
            // Stating the rule up front beats failing the user after submit.
            helperText="8+ characters, including at least one letter and one number"
            secureTextEntry
            secureToggle
            autoCapitalize="none"
            textContentType="newPassword"
          />
          <FormField
            control={control}
            name="confirmPassword"
            label="Confirm password"
            placeholder="Re-enter your password"
            secureTextEntry
            secureToggle
            autoCapitalize="none"
            textContentType="newPassword"
          />
        </View>

        <Button label="Create account" onPress={onSubmit} loading={signUp.isPending} />

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
          <Text variant="caption" muted>
            Already have an account?
          </Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace(ROUTES.auth.login)}>
            <Text variant="caption" color="primary" weight="semibold">
              Sign in
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
