// Primary color palette
const primary = {
  main: '#0F2027',
  light: '#203A43',
  dark: '#0A1418',
  contrastText: '#FFFFFF',
};

// Secondary color (complementary to primary)
const secondary = {
  main: '#F39C12',
  light: '#F8C471',
  dark: '#9C640C',
  contrastText: '#000000',
};

// Status colors
const status = {
  success: '#2ECC71',
  warning: '#F1C40F',
  error: '#E74C3C',
  info: '#3498DB',
};

// Grayscale
const gray = {
  50: '#F8F9FA',
  100: '#F1F3F5',
  200: '#E9ECEF',
  300: '#DEE2E6',
  400: '#CED4DA',
  500: '#ADB5BD',
  600: '#6C757D',
  700: '#495057',
  800: '#343A40',
  900: '#212529',
};

export default {
  primary,
  secondary,
  status,
  gray,
  light: {
    text: gray[900],
    background: '#FFFFFF',
    card: '#FFFFFF',
    border: gray[300],
    notification: status.error,
    tint: primary.main,
    tabIconDefault: gray[400],
    tabIconSelected: primary.main,
    headerBackground: primary.main,
    headerTint: primary.contrastText,
  },
  dark: {
    text: '#FFFFFF',
    background: '#121212',
    card: '#1E1E1E',
    border: gray[800],
    notification: status.error,
    tint: primary.light,
    tabIconDefault: gray[600],
    tabIconSelected: primary.light,
    headerBackground: primary.dark,
    headerTint: primary.contrastText,
  },
};
