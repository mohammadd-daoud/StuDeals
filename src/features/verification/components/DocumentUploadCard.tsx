import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

import { useSubmitVerification } from '../hooks/useSubmitVerification';

/** Pick + preview + submit a student document for the document provider. */
export function DocumentUploadCard() {
  const theme = useTheme();
  const toast = useToast();
  const { userId } = useAuth();
  const submit = useSubmitVerification();
  const [imageUri, setImageUri] = useState<string | null>(null);

  const pickDocument = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show({ message: 'Photo library access is required to upload.', variant: 'error' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const onSubmit = () => {
    if (!userId || !imageUri) return;
    submit.mutate(
      { kind: 'document', userId, imageUri },
      {
        onSuccess: () => {
          setImageUri(null);
          toast.show({ message: 'Submitted for review!', variant: 'success' });
        },
        onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
      },
    );
  };

  return (
    <Card>
      <Text variant="subtitle">Upload your student document</Text>
      <Text variant="caption" muted style={{ marginTop: theme.spacing.xs }}>
        A photo of your student ID, enrolment letter, or acceptance email works great.
      </Text>

      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={[styles.preview, { borderRadius: theme.radius.md, marginTop: theme.spacing.md }]}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              marginTop: theme.spacing.md,
            },
          ]}
        >
          <Text variant="caption" muted>
            No document selected
          </Text>
        </View>
      )}

      <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.lg }}>
        <Button
          label={imageUri ? 'Choose a different document' : 'Choose document'}
          variant="secondary"
          onPress={pickDocument}
        />
        <Button
          label="Submit for review"
          onPress={onSubmit}
          disabled={!imageUri}
          loading={submit.isPending}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 200 },
  placeholder: {
    width: '100%',
    height: 120,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
