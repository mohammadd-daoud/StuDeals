/**
 * Dynamic Expo config.
 *
 * `app.json` stays the source of truth for everything static — Expo reads it
 * first and hands it to this function as `config`. The only job here is
 * injecting the Google Maps Android key from the environment so it never gets
 * committed to the repo.
 *
 * iOS is deliberately left alone: react-native-maps falls back to Apple Maps
 * there, which needs no key and costs nothing.
 *
 * @type {(ctx: { config: import('expo/config').ExpoConfig }) => import('expo/config').ExpoConfig}
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY ?? '',
      },
    },
  },
});
