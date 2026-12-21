/**
 * Babel configuration for STUDEALS.
 *
 * `babel-preset-expo` already injects the `react-native-worklets/plugin`
 * (required by Reanimated 4) automatically when the package is installed, so
 * it must NOT be listed here a second time or compilation fails with a
 * duplicate-plugin error.
 */
module.exports = function babelConfig(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
