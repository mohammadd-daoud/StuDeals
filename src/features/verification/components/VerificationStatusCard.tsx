import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { useTheme } from '@/providers';
import type { StudentVerification } from '@/types/models';
import { formatDate } from '@/utils/format';

import { verificationStatusMeta } from '../utils';

interface Props {
  verification: StudentVerification | null;
}

export function VerificationStatusCard({ verification }: Props) {
  const theme = useTheme();
  const meta = verificationStatusMeta(verification?.status);

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="subtitle">Student status</Text>
        <Badge label={meta.label} tone={meta.tone} />
      </View>
      <Text variant="caption" muted style={{ marginTop: theme.spacing.sm }}>
        {meta.description}
      </Text>
      {verification ? (
        <Text variant="label" muted style={{ marginTop: theme.spacing.md }}>
          Last updated {formatDate(verification.updatedAt)}
        </Text>
      ) : null}
      {verification?.status === 'rejected' && verification.reviewNotes ? (
        <View
          style={{
            marginTop: theme.spacing.md,
            padding: theme.spacing.md,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.dangerSurface,
          }}
        >
          <Text variant="caption" color="danger">
            {verification.reviewNotes}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
