import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme, useToast } from '@/providers';
import { uploadMediaImage } from '@/services/mediaService';
import { getErrorMessage } from '@/utils/errors';
import { unwrap } from '@/utils/result';

interface ImageFieldProps {
  label: string;
  value: string | null;
  /** Storage folder, e.g. "businesses/logos" or "offers". */
  folder: string;
  onChange: (url: string | null) => void;
  /** Aspect ratio of the preview box (width / height). */
  aspect?: number;
  /** Crop aspect passed to the picker, e.g. [1,1] or [16,9]. */
  cropAspect?: [number, number];
}

/** Pick → validate → upload an image to the `media` bucket, with preview + progress. */
export function ImageField({
  label,
  value,
  folder,
  onChange,
  aspect = 16 / 9,
  cropAspect,
}: ImageFieldProps) {
  const theme = useTheme();
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show({ message: 'Photo access is required.', variant: 'error' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: cropAspect,
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const url = unwrap(await uploadMediaImage(folder, result.assets[0].uri));
      onChange(url);
    } catch (error) {
      toast.show({ message: getErrorMessage(error), variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <View>
      <Text variant="caption" weight="semibold" color="textSecondary" style={styles.label}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={uploading ? undefined : pick}
        style={[
          styles.box,
          {
            aspectRatio: aspect,
            backgroundColor: theme.colors.skeleton,
            borderRadius: theme.radius.md,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {value ? (
          <Image
            source={{ uri: value }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
          />
        ) : null}

        {uploading ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.center,
              { backgroundColor: theme.colors.overlay },
            ]}
          >
            <ActivityIndicator color="#FFFFFF" />
            <Text variant="caption" style={{ color: '#FFFFFF', marginTop: 6 }}>
              Uploading…
            </Text>
          </View>
        ) : !value ? (
          <View style={styles.center}>
            <Ionicons name="image-outline" size={26} color={theme.colors.textMuted} />
            <Text variant="caption" muted style={{ marginTop: 4 }}>
              Tap to upload
            </Text>
          </View>
        ) : (
          <View style={[styles.editBadge, { backgroundColor: theme.colors.overlay }]}>
            <Ionicons name="camera" size={14} color="#FFFFFF" />
          </View>
        )}
      </Pressable>

      {value && !uploading ? (
        <Pressable onPress={() => onChange(null)} hitSlop={8} style={styles.remove}>
          <Text variant="label" color="danger" weight="semibold">
            Remove image
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, marginLeft: 2 },
  box: { width: '100%', overflow: 'hidden', borderWidth: 1, justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  editBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: { marginTop: 6, marginLeft: 2 },
});
