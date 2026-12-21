import { useLocalSearchParams } from 'expo-router';

import { BusinessForm } from '@/components/admin/BusinessForm';

export default function EditBusinessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BusinessForm businessId={id} />;
}
