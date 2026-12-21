import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { DateField } from '@/components/form/DateField';
import { ImageField } from '@/components/form/ImageField';
import { SelectField, type SelectOption } from '@/components/form/SelectField';
import { Button, Input, Loader, Screen, Text, Toggle } from '@/components/ui';
import { queryKeys } from '@/constants';
import { useCategories, useOffer } from '@/features/offers';
import { useTheme, useToast } from '@/providers';
import { businessService } from '@/services/businessService';
import { offerAdminService, type OfferInput } from '@/services/offerAdminService';
import { getErrorMessage } from '@/utils/errors';
import { unwrap } from '@/utils/result';

interface OfferFormProps {
  offerId?: string;
}

interface FormState {
  businessId: string | null;
  categoryId: string | null;
  title: string;
  subtitle: string;
  description: string;
  terms: string;
  imageUrl: string | null;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  redemptionLimit: string; // text field; '' = unlimited
}

const EMPTY: FormState = {
  businessId: null,
  categoryId: null,
  title: '',
  subtitle: '',
  description: '',
  terms: '',
  imageUrl: null,
  active: true,
  startsAt: null,
  expiresAt: null,
  redemptionLimit: '1',
};

export function OfferForm({ offerId }: OfferFormProps) {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const isEdit = !!offerId;

  const categories = useCategories();
  const businessesQuery = useQuery({
    queryKey: queryKeys.admin.businesses({ all: true }),
    queryFn: async () => unwrap(await businessService.adminList({})),
  });
  const existing = useOffer(offerId ?? '');

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit && existing.data) {
      const o = existing.data;
      setForm({
        businessId: o.businessId,
        categoryId: o.categoryId,
        title: o.title,
        subtitle: o.subtitle ?? '',
        description: o.description ?? '',
        terms: o.terms ?? '',
        imageUrl: o.imageUrl,
        active: o.status === 'active',
        startsAt: o.startsAt,
        expiresAt: o.expiresAt,
        redemptionLimit: o.redemptionLimit === null ? '' : String(o.redemptionLimit),
      });
    }
  }, [isEdit, existing.data]);

  const businesses = useMemo(() => businessesQuery.data ?? [], [businessesQuery.data]);
  const businessOptions: SelectOption[] = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b.id })),
    [businesses],
  );
  const categoryOptions: SelectOption[] = (categories.data ?? []).map((c) => ({
    label: c.name,
    value: c.id,
  }));

  if (isEdit && existing.isLoading) return <Loader label="Loading offer…" />;
  if (isEdit && existing.isError)
    return <ErrorState error={existing.error} onRetry={() => existing.refetch()} />;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = 'Offer title is required.';
    if (!form.businessId) next.businessId = 'Select the business this offer belongs to.';
    if (form.startsAt && form.expiresAt && new Date(form.expiresAt) <= new Date(form.startsAt)) {
      next.expiresAt = 'Expiration must be after the start date.';
    }
    if (form.redemptionLimit.trim() !== '') {
      const n = Number(form.redemptionLimit);
      if (!Number.isInteger(n) || n < 1)
        next.redemptionLimit = 'Use a whole number ≥ 1, or leave blank for unlimited.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    const business = businesses.find((b) => b.id === form.businessId);
    const input: OfferInput = {
      businessId: form.businessId,
      merchant: business?.name ?? form.title,
      categoryId: form.categoryId ?? business?.categoryId ?? null,
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim(),
      terms: form.terms.trim() || null,
      imageUrl: form.imageUrl,
      status: form.active ? 'active' : 'draft',
      startsAt: form.startsAt,
      expiresAt: form.expiresAt,
      redemptionLimit: form.redemptionLimit.trim() === '' ? null : Number(form.redemptionLimit),
    };

    setSaving(true);
    try {
      unwrap(await offerAdminService.upsert(input, offerId));
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.offers.all });
      toast.show({
        message: isEdit ? 'Offer updated' : 'Offer created successfully',
        variant: 'success',
      });
      router.back();
    } catch (error) {
      toast.show({ message: getErrorMessage(error), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const noBusinesses = !businessesQuery.isLoading && businesses.length === 0;

  return (
    <Screen scroll keyboardAvoiding>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        {noBusinesses ? (
          <View
            style={[
              styles.hint,
              { backgroundColor: theme.colors.tintSlate, borderRadius: theme.radius.md },
            ]}
          >
            <Text variant="caption" weight="semibold" color="accent">
              Add a business first — offers must belong to a business.
            </Text>
          </View>
        ) : null}

        <ImageField
          label="Offer image"
          value={form.imageUrl}
          folder="offers"
          onChange={(url) => set('imageUrl', url)}
          aspect={16 / 9}
          cropAspect={[16, 9]}
        />

        <SelectField
          label="Business"
          value={form.businessId}
          options={businessOptions}
          onChange={(v) => set('businessId', v)}
          placeholder="Select a business"
          searchable
          error={errors.businessId}
        />
        <Input
          label="Offer title"
          value={form.title}
          onChangeText={(t) => set('title', t)}
          placeholder="e.g. 20% off any coffee"
          error={errors.title}
          helperText="Include the discount in the title — it becomes the deal badge."
        />
        <Input
          label="Subtitle"
          value={form.subtitle}
          onChangeText={(t) => set('subtitle', t)}
          placeholder="e.g. Weekdays only"
        />
        <Input
          label="Description"
          value={form.description}
          onChangeText={(t) => set('description', t)}
          placeholder="What the student gets"
          multiline
        />
        <SelectField
          label="Category"
          value={form.categoryId}
          options={categoryOptions}
          onChange={(v) => set('categoryId', v)}
          placeholder="Select a category"
          clearable
        />
        <DateField
          label="Start date (optional)"
          value={form.startsAt}
          onChange={(iso) => set('startsAt', iso)}
        />
        <DateField
          label="Expiration date (optional)"
          value={form.expiresAt}
          onChange={(iso) => set('expiresAt', iso)}
          error={errors.expiresAt}
        />
        <Input
          label="Per-student limit"
          value={form.redemptionLimit}
          onChangeText={(t) => set('redemptionLimit', t)}
          placeholder="Blank = unlimited"
          keyboardType="number-pad"
          error={errors.redemptionLimit}
        />
        <Input
          label="Terms (optional)"
          value={form.terms}
          onChangeText={(t) => set('terms', t)}
          placeholder="Fine print"
          multiline
        />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text variant="body" weight="semibold">
              Active
            </Text>
            <Text variant="caption" color="textSecondary">
              Inactive offers are hidden from students.
            </Text>
          </View>
          <Toggle value={form.active} onToggle={(v) => set('active', v)} />
        </View>

        <Button
          label={isEdit ? 'Save changes' : 'Create offer'}
          onPress={onSubmit}
          loading={saving}
          disabled={noBusinesses}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hint: { padding: 12 },
});
