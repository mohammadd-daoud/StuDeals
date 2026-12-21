import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { ImageField } from '@/components/form/ImageField';
import { LocationField } from '@/components/form/LocationField';
import { SelectField, type SelectOption } from '@/components/form/SelectField';
import { Button, Input, Loader, Screen, Text, Toggle } from '@/components/ui';
import { queryKeys } from '@/constants';
import { useCategories } from '@/features/offers';
import { useTheme, useToast } from '@/providers';
import { businessService, type BusinessInput } from '@/services/businessService';
import { getErrorMessage } from '@/utils/errors';
import { unwrap } from '@/utils/result';

interface BusinessFormProps {
  businessId?: string;
}

const EMPTY: BusinessInput = {
  name: '',
  description: '',
  categoryId: null,
  logoUrl: null,
  coverUrl: null,
  address: '',
  latitude: null,
  longitude: null,
  phone: '',
  instagram: '',
  website: '',
  active: true,
};

export function BusinessForm({ businessId }: BusinessFormProps) {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const isEdit = !!businessId;

  const categories = useCategories();
  const existing = useQuery({
    queryKey: queryKeys.businesses.detail(businessId ?? 'new'),
    queryFn: async () => unwrap(await businessService.getById(businessId as string)),
    enabled: isEdit,
  });

  const [form, setForm] = useState<BusinessInput>(EMPTY);
  const [nameError, setNameError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit && existing.data) {
      const b = existing.data;
      setForm({
        name: b.name,
        description: b.description ?? '',
        categoryId: b.categoryId,
        logoUrl: b.logoUrl,
        coverUrl: b.coverUrl,
        address: b.address ?? '',
        latitude: b.latitude,
        longitude: b.longitude,
        phone: b.phone ?? '',
        instagram: b.instagram ?? '',
        website: b.website ?? '',
        active: b.active,
      });
    }
  }, [isEdit, existing.data]);

  if (isEdit && existing.isLoading) return <Loader label="Loading business…" />;
  if (isEdit && existing.isError)
    return <ErrorState error={existing.error} onRetry={() => existing.refetch()} />;

  const set = <K extends keyof BusinessInput>(key: K, value: BusinessInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const categoryOptions: SelectOption[] = (categories.data ?? []).map((c) => ({
    label: c.name,
    value: c.id,
  }));

  const onSubmit = async () => {
    if (!form.name.trim()) {
      setNameError('Business name is required.');
      return;
    }
    setNameError(undefined);
    setSaving(true);
    try {
      unwrap(await businessService.upsert({ ...form, name: form.name.trim() }, businessId));
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all });
      toast.show({
        message: isEdit ? 'Business updated' : 'Business created successfully',
        variant: 'success',
      });
      router.back();
    } catch (error) {
      toast.show({ message: getErrorMessage(error), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        <ImageField
          label="Cover image"
          value={form.coverUrl ?? null}
          folder="businesses/covers"
          onChange={(url) => set('coverUrl', url)}
          aspect={16 / 9}
          cropAspect={[16, 9]}
        />
        <ImageField
          label="Logo"
          value={form.logoUrl ?? null}
          folder="businesses/logos"
          onChange={(url) => set('logoUrl', url)}
          aspect={1}
          cropAspect={[1, 1]}
        />

        <Input
          label="Business name"
          value={form.name}
          onChangeText={(t) => set('name', t)}
          placeholder="e.g. Urbanista Café"
          error={nameError}
        />
        <Input
          label="Description"
          value={form.description ?? ''}
          onChangeText={(t) => set('description', t)}
          placeholder="Short description students will see"
          multiline
        />
        <SelectField
          label="Category"
          value={form.categoryId ?? null}
          options={categoryOptions}
          onChange={(v) => set('categoryId', v)}
          placeholder="Select a category"
          clearable
        />
        <Input
          label="Address"
          value={form.address ?? ''}
          onChangeText={(t) => set('address', t)}
          placeholder="e.g. Hamra Street, Beirut"
        />
        <LocationField
          label="Map location"
          latitude={form.latitude ?? null}
          longitude={form.longitude ?? null}
          onChange={(coords) =>
            setForm((f) => ({
              ...f,
              latitude: coords?.latitude ?? null,
              longitude: coords?.longitude ?? null,
            }))
          }
        />
        <Input
          label="Phone"
          value={form.phone ?? ''}
          onChangeText={(t) => set('phone', t)}
          placeholder="+961 …"
          keyboardType="phone-pad"
        />
        <Input
          label="Instagram"
          value={form.instagram ?? ''}
          onChangeText={(t) => set('instagram', t)}
          placeholder="@handle"
          autoCapitalize="none"
        />
        <Input
          label="Website"
          value={form.website ?? ''}
          onChangeText={(t) => set('website', t)}
          placeholder="https://…"
          autoCapitalize="none"
          keyboardType="url"
        />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text variant="body" weight="semibold">
              Active
            </Text>
            <Text variant="caption" color="textSecondary">
              Inactive businesses and their offers are hidden from students.
            </Text>
          </View>
          <Toggle value={form.active ?? true} onToggle={(v) => set('active', v)} />
        </View>

        <Button
          label={isEdit ? 'Save changes' : 'Create business'}
          onPress={onSubmit}
          loading={saving}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
