module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
          alias: {
            // This allows you to use @/ to reference the src directory
            '^@/(.+)': './src/\\1',
            // Direct aliases for common directories
            '@assets': './assets',
            '@components': './components',
            '@constants': './constants',
            '@contexts': './src/contexts',
            '@lib': './src/lib',
            '@screens': './app',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
