import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, ScreenTitle, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useResendVerification, useVerifyEmail } from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

const CODE_LENGTH = 8;
const RESEND_COOLDOWN = 45;

export default function VerifyEmailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { email } = useLocalSearchParams<{ email: string }>();

  const verify = useVerifyEmail();
  const resend = useResendVerification();

  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  // Instance type, not the component type — see the note in ui/Input.tsx.
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = (value: string) => {
    if (!email || value.length !== CODE_LENGTH) return;
    verify.mutate(
      { email, token: value },
      {
        // On success, AuthProvider's onAuthStateChange establishes the session
        // and the route gate redirects into the app automatically.
        onError: (error) => {
          setCode('');
          toast.show({ message: getErrorMessage(error), variant: 'error' });
        },
      },
    );
  };

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) submit(digits);
  };

  const handleResend = () => {
    if (!email || cooldown > 0) return;
    resend.mutate(email, {
      onSuccess: () => {
        setCooldown(RESEND_COOLDOWN);
        toast.show({ message: 'A new code is on its way.', variant: 'success' });
      },
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  };

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.xxxl, gap: theme.spacing.xxl }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace(ROUTES.auth.login)}
          hitSlop={8}
          style={{ alignSelf: 'flex-start' }}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>

        <View style={{ gap: theme.spacing.sm }}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: theme.colors.tintGold, borderRadius: theme.radius.xl },
            ]}
          >
            <Ionicons name="mail-open-outline" size={28} color={theme.colors.gold} />
          </View>
          <View style={{ marginTop: theme.spacing.md }}>
            <ScreenTitle title="Verify your email" />
          </View>
          <Text variant="body" color="textSecondary">
            We sent a {CODE_LENGTH}-digit code to{' '}
            <Text variant="body" weight="semibold">
              {email ?? 'your email'}
            </Text>
            . Enter it below to activate your account.
          </Text>
        </View>

        {/* Hidden input drives the visible boxes */}
        <Pressable onPress={() => inputRef.current?.focus()}>
          <View style={styles.boxes}>
            {Array.from({ length: CODE_LENGTH }).map((_, i) => {
              const char = code[i];
              const active = i === code.length;
              return (
                <View
                  key={i}
                  style={[
                    styles.box,
                    {
                      backgroundColor: theme.colors.skeleton,
                      borderColor: char
                        ? theme.colors.primary
                        : active
                          ? theme.colors.primary
                          : 'transparent',
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text variant="heading" weight="bold">
                    {char ?? ''}
                  </Text>
                </View>
              );
            })}
          </View>
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={handleChange}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={CODE_LENGTH}
            autoFocus
            style={styles.hiddenInput}
          />
        </Pressable>

        <Button
          label="Verify"
          onPress={() => submit(code)}
          loading={verify.isPending}
          disabled={code.length !== CODE_LENGTH}
        />

        <View style={styles.resendRow}>
          <Text variant="caption" muted>
            Didn&apos;t get the code?
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={handleResend}
            disabled={cooldown > 0 || resend.isPending}
            hitSlop={8}
          >
            <Text
              variant="caption"
              weight="semibold"
              color={cooldown > 0 ? 'textMuted' : 'primary'}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxes: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  box: {
    flex: 1,
    aspectRatio: 0.72,
    maxWidth: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
});
