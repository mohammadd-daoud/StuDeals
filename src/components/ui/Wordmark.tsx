import { APP } from '@/constants';

import { Text, type TextVariant } from './Text';

interface WordmarkProps {
  variant?: TextVariant;
  /** Color of the leading part of the name (default white, for gradient surfaces). */
  baseColor?: string;
  letterSpacing?: number;
  opacity?: number;
}

/**
 * The app name with the "DEAL…" part in tassel gold — the STUDEALS signature.
 * The split is found by locating "DEAL", so "STUDEALS" renders as STU + DEALS
 * and the trailing S inherits the gold with no special-casing.
 */
export function Wordmark({
  variant = 'display',
  baseColor = '#FFFFFF',
  letterSpacing = 2,
  opacity = 1,
}: WordmarkProps) {
  const name = APP.name;
  const idx = name.toUpperCase().indexOf('DEAL');

  if (idx <= 0) {
    return (
      <Text variant={variant} weight="bold" style={{ color: baseColor, letterSpacing, opacity }}>
        {name}
      </Text>
    );
  }

  return (
    <Text variant={variant} weight="bold" style={{ letterSpacing, opacity }}>
      <Text variant={variant} weight="bold" style={{ color: baseColor, letterSpacing }}>
        {name.slice(0, idx)}
      </Text>
      <Text variant={variant} weight="bold" style={{ color: '#D3AA6C', letterSpacing }}>
        {name.slice(idx)}
      </Text>
    </Text>
  );
}
