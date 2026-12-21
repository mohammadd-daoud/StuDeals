import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useController, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { FormField } from '@/components/form/FormField';
import { UniversityPicker } from '@/components/form/UniversityPicker';
import { Button, Loader, Screen } from '@/components/ui';
import {
  editProfileSchema,
  useProfileSummary,
  useUpdateProfile,
  type EditProfileValues,
} from '@/features/profile';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

export default function EditProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const profile = useProfileSummary();
  const update = useUpdateProfile();

  const { control, handleSubmit, reset } = useForm<EditProfileValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: { fullName: '', university: '' },
  });

  const universityField = useController({ control, name: 'university' });

  useEffect(() => {
    if (profile.data) {
      reset({
        fullName: profile.data.fullName ?? '',
        university: profile.data.university ?? '',
      });
    }
  }, [profile.data, reset]);

  if (profile.isLoading) return <Loader label="Loading..." />;

  const onSubmit = handleSubmit((values) => {
    update.mutate(
      { fullName: values.fullName, university: values.university || null },
      {
        onSuccess: () => {
          toast.show({ message: 'Profile updated', variant: 'success' });
          router.back();
        },
        onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
      },
    );
  });

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.xl, gap: theme.spacing.lg }}>
        <FormField
          control={control}
          name="fullName"
          label="Full name"
          placeholder="Your name"
          autoCapitalize="words"
          autoComplete="name"
        />
        <UniversityPicker
          value={universityField.field.value ?? ''}
          onChangeText={universityField.field.onChange}
          error={universityField.fieldState.error?.message}
        />
        <Button label="Save changes" onPress={onSubmit} loading={update.isPending} />
      </View>
    </Screen>
  );
}
