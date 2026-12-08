import { StyleSheet } from 'react-native';
import { font, radii, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    backdrop: {
      flex: 1,
    },
    sheetContainer: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radii.xl,
      borderTopRightRadius: radii.xl,
      paddingHorizontal: spacing.xl,
      paddingTop: 10,
    },
    handleBar: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      backgroundColor: colors.borderDark,
      borderRadius: radii.full,
      marginBottom: 18,
    },
    title: {
      ...font.bold,
      fontSize: 19,
      color: colors.textMain,
      letterSpacing: -0.4,
      marginBottom: 6,
    },
    subtitle: {
      ...font.regular,
      fontSize: 14,
      color: colors.textMuted,
      lineHeight: 20,
      marginBottom: 20,
    },
    buttonStack: {
      width: '100%',
      gap: 10,
    },
    primaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      height: 48,
      borderRadius: radii.md,
      gap: 8,
    },
    primaryBtnText: {
      ...font.semibold,
      fontSize: 14,
      color: colors.textInverse,
    },
    outlineBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSubtle,
      height: 48,
      borderRadius: radii.md,
      gap: 8,
    },
    outlineBtnText: {
      ...font.semibold,
      fontSize: 14,
      color: colors.textMain,
    },
    sheetErrorText: {
      ...font.medium,
      fontSize: 12.5,
      lineHeight: 18,
      color: colors.danger,
      backgroundColor: colors.dangerLight,
      borderRadius: 10,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginBottom: 12,
    },
    registerRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 8,
    },
    registerPrompt: {
      ...font.regular,
      fontSize: 13.5,
      color: colors.textMuted,
    },
    registerLink: {
      ...font.semibold,
      fontSize: 13.5,
      color: colors.textMain,
    },
    guestBtn: {
      alignItems: 'center',
      paddingVertical: 6,
    },
    guestBtnText: {
      ...font.medium,
      fontSize: 13.5,
      color: colors.textMuted,
    },
    pressed: {
      opacity: 0.7,
    },
  });
