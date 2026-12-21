import { useLocalSearchParams } from 'expo-router';

import { OfferForm } from '@/components/admin/OfferForm';

export default function EditOfferScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OfferForm offerId={id} />;
}
