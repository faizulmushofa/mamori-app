import { StyleSheet } from 'react-native';
import { shadows, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    tabBar: {
      position: 'absolute',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderTopColor: colors.border,
      borderWidth: 1,
      borderTopWidth: 1,
      ...shadows.lg,
    },
    tabItem: {
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
    },
    createButtonWrapper: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    createButtonBox: {
      width: 46,
      height: 36,
      borderRadius: 14,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    buttonPressed: {
      opacity: 0.75,
      transform: [{ scale: 0.94 }],
    },
  });
