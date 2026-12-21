import { StyleSheet, View } from 'react-native';

import { Screen, Text } from '@/components/ui';
import { useTheme } from '@/providers';

import type { LegalDocument } from '../content';

/** Renders a legal document as readable, consistently spaced prose. */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  const theme = useTheme();

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        <View style={{ gap: 6 }}>
          <Text variant="label" color="textMuted" weight="semibold" style={styles.updated}>
            LAST UPDATED {document.updated.toUpperCase()}
          </Text>
          <View style={[styles.rule, { backgroundColor: theme.colors.gold }]} />
        </View>

        <Text variant="body" color="textSecondary" style={styles.paragraph}>
          {document.intro}
        </Text>

        {document.sections.map((section) => (
          <View key={section.heading} style={{ gap: theme.spacing.sm }}>
            <Text variant="subtitle" weight="bold">
              {section.heading}
            </Text>
            {section.body.map((paragraph, index) => (
              <View key={index} style={styles.bulletRow}>
                <View style={[styles.bullet, { backgroundColor: theme.colors.textMuted }]} />
                <Text variant="body" color="textSecondary" style={[styles.paragraph, { flex: 1 }]}>
                  {paragraph}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  updated: { letterSpacing: 1.2 },
  rule: { width: 32, height: 2, borderRadius: 1 },
  paragraph: { lineHeight: 22 },
  bulletRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bullet: { width: 4, height: 4, borderRadius: 2, marginTop: 9 },
});
