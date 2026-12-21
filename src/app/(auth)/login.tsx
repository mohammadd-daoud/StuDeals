import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { FormField } from '@/components/form/FormField';
import { BrandLogo, Button, Screen, ScreenTitle, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { loginSchema, useSignIn, type LoginValues } from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const signIn = useSignIn();

  const { control, handleSubmit } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    signIn.mutate(values, {
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  });

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.xxxl, gap: theme.spacing.xxl }}>
        <View style={{ gap: theme.spacing.sm }}>
          <BrandLogo size={48} radius={14} />
          <View style={{ marginTop: theme.spacing.sm }}>
            <ScreenTitle title="Welcome back" />
          </View>
          <Text variant="body" color="textSecondary">
            Sign in to continue to your offers.
          </Text>
        </View>

        <View style={{ gap: theme.spacing.lg }}>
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
          <FormField
            control={control}
            name="password"
            label="Password"
            placeholder="Your password"
            secureTextEntry
            secureToggle
            autoCapitalize="none"
            textContentType="password"
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(ROUTES.auth.forgotPassword)}
            style={{ alignSelf: 'flex-end' }}
          >
            <Text variant="caption" color="primary" weight="semibold">
              Forgot password?
            </Text>
          </Pressable>
        </View>

        <Button
          label="Sign in"
          onPress={onSubmit}
          loading={signIn.isPending}
          accessibilityHint="Signs in to your account"
        />

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
          <Text variant="caption" muted>
            New to STUDEALS?
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(ROUTES.auth.register)}
          >
            <Text variant="caption" color="primary" weight="semibold">
              Create an account
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
