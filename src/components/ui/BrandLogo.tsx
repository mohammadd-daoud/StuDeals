import { Image } from 'expo-image';

const logo = require('../../../assets/images/icon.png');

interface BrandLogoProps {
  size?: number;
  /** Corner radius override; defaults to ~22% of size to match the icon art. */
  radius?: number;
}

/** The STUDEALS app icon, for in-app branding (hero cards, welcome, headers). */
export function BrandLogo({ size = 32, radius }: BrandLogoProps) {
  return (
    <Image
      source={logo}
      style={{ width: size, height: size, borderRadius: radius ?? Math.round(size * 0.22) }}
      contentFit="cover"
      accessibilityIgnoresInvertColors
    />
  );
}
