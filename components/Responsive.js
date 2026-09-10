import { Dimensions, StyleSheet } from 'react-native';

export const BREAKPOINTS = {
  mobile: 0,
  tablet: 768,
  desktop: 1024,
  large: 1200,
};

export const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

export const isTablet = WINDOW_WIDTH >= BREAKPOINTS.tablet;
export const isDesktop = WINDOW_WIDTH >= BREAKPOINTS.desktop;
export const isLarge = WINDOW_WIDTH >= BREAKPOINTS.large;
export const isMobile = WINDOW_WIDTH < BREAKPOINTS.tablet;

export const getNumColumns = (config) => {
  if (WINDOW_WIDTH >= BREAKPOINTS.large) return config.large || 4;
  if (WINDOW_WIDTH >= BREAKPOINTS.desktop) return config.desktop || 3;
  if (WINDOW_WIDTH >= BREAKPOINTS.tablet) return config.tablet || 2;
  return config.mobile || 1;
};

export const responsiveStyle = (styles) => StyleSheet.create(styles);

export const getContentWidth = (padding = 20) => {
  if (WINDOW_WIDTH >= BREAKPOINTS.desktop) return Math.min(WINDOW_WIDTH - 80, 1200);
  if (WINDOW_WIDTH >= BREAKPOINTS.tablet) return WINDOW_WIDTH - padding * 2;
  return WINDOW_WIDTH - padding * 2;
};

export const getCardWidth = (spacing = 12, minCardWidth = 280) => {
  const available = WINDOW_WIDTH - spacing * 2;
  if (WINDOW_WIDTH >= BREAKPOINTS.tablet) {
    const cols = Math.floor(available / minCardWidth);
    return Math.max(cols, 1);
  }
  return 1;
};

export const fontSize = {
  xs: WINDOW_WIDTH < BREAKPOINTS.tablet ? 10 : 11,
  sm: WINDOW_WIDTH < BREAKPOINTS.tablet ? 12 : 13,
  base: WINDOW_WIDTH < BREAKPOINTS.tablet ? 14 : 15,
  lg: WINDOW_WIDTH < BREAKPOINTS.tablet ? 16 : 18,
  xl: WINDOW_WIDTH < BREAKPOINTS.tablet ? 20 : 24,
  '2xl': WINDOW_WIDTH < BREAKPOINTS.tablet ? 24 : 32,
};

export const spacing = {
  xs: WINDOW_WIDTH < BREAKPOINTS.tablet ? 4 : 6,
  sm: WINDOW_WIDTH < BREAKPOINTS.tablet ? 8 : 12,
  md: WINDOW_WIDTH < BREAKPOINTS.tablet ? 12 : 16,
  lg: WINDOW_WIDTH < BREAK_WIDTH ? 16 : 20,
  xl: WINDOW_WIDTH < BREAKPOINTS.tablet ? 20 : 24,
  '2xl': WINDOW_WIDTH < BREAKPOINTS.tablet ? 24 : 32,
};

export const getModalWidth = () => {
  if (WINDOW_WIDTH >= BREAKPOINTS.desktop) return '70%';
  if (WINDOW_WIDTH >= BREAKPOINTS.tablet) return '85%';
  return '95%';
};

export const getModalMaxHeight = () => {
  if (WINDOW_WIDTH >= BREAKPOINTS.tablet) return '85%';
  return '90%';
};

export const getCalendarCellSize = () => {
  const padding = 16;
  const available = WINDOW_WIDTH - padding * 2;
  return Math.floor((available - 20) / 7);
};

export const getGridItemSize = (itemsPerRow = 2, gap = 12) => {
  const padding = 16;
  return (WINDOW_WIDTH - padding * 2 - gap * (itemsPerRow - 1)) / itemsPerRow;
};