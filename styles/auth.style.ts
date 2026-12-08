import { StyleSheet } from 'react-native';
import { font, radii, spacing, type ThemeColors } from './theme';

/**
 * Varian ringkas untuk layar pendek (mis. HP compact dengan keyboard terbuka).
 * Diterapkan lewat `style={[styles.x, compact && styles.xCompact]}`.
 */
export const compactAuthStyles = StyleSheet.create({
  formStackCompact: {
    gap: 9,
  },
  fieldGroupCompact: {
    gap: 4,
  },
  fieldLabelCompact: {
    fontSize: 11.5,
  },
  standaloneInputCompact: {
    height: 42,
    fontSize: 14,
  },
  inputRowCompact: {
    height: 42,
  },
  pageTitleCompact: {
    fontSize: 20,
    marginBottom: 4,
  },
  pageSubtitleCompact: {
    fontSize: 12.5,
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  topNavRowCompact: {
    marginBottom: spacing.md,
  },
  brandHeaderCompact: {
    marginBottom: spacing.lg,
  },
  primaryBtnCompact: {
    height: 44,
  },
  stepHeaderCompact: {
    marginBottom: 11,
  },
  stepLabelCompact: {
    fontSize: 11,
    marginBottom: 6,
  },
});

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      paddingHorizontal: spacing.xxl,
      paddingBottom: spacing.xxxl,
      flexGrow: 1,
    },
    centeredScrollContent: {
      paddingHorizontal: spacing.xxl,
      paddingBottom: spacing.xxxl,
      justifyContent: 'center',
      flexGrow: 1,
    },
    topNavRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    backBtn: {
      width: 36,
      height: 36,
      justifyContent: 'center',
    },
    navTitle: {
      ...font.semibold,
      fontSize: 16,
      color: colors.textMain,
    },
    brandHeader: {
      marginBottom: spacing.xxl,
    },
    brandSubtitle: {
      ...font.regular,
      fontSize: 14,
      color: colors.textMuted,
      marginTop: 10,
      lineHeight: 21,
    },
    pageTitle: {
      ...font.bold,
      fontSize: 25,
      color: colors.textMain,
      letterSpacing: -0.5,
      marginBottom: 6,
    },
    pageSubtitle: {
      ...font.regular,
      fontSize: 14,
      color: colors.textMuted,
      lineHeight: 20,
      marginBottom: spacing.xl,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.dangerLight,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
      borderRadius: radii.md,
      marginBottom: spacing.md,
      gap: 8,
    },
    errorText: {
      ...font.medium,
      fontSize: 13,
      color: colors.danger,
      flex: 1,
      lineHeight: 18,
    },
    formStack: {
      gap: 14,
    },
    fieldGroup: {
      gap: 6,
    },
    fieldLabel: {
      ...font.medium,
      fontSize: 13,
      color: colors.textBody,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      paddingHorizontal: 14,
      height: 48,
      gap: 10,
    },
    textInput: {
      ...font.regular,
      flex: 1,
      fontSize: 14.5,
      color: colors.textMain,
      paddingVertical: 0,
    },
    standaloneInput: {
      ...font.regular,
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      paddingHorizontal: 14,
      height: 48,
      fontSize: 14.5,
      color: colors.textMain,
    },
    roleRow: {
      flexDirection: 'row',
      gap: 8,
    },
    roleChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      height: 44,
      borderRadius: radii.md,
      backgroundColor: colors.surfaceSubtle,
      gap: 6,
    },
    roleChipActive: {
      backgroundColor: colors.primary,
    },
    roleChipText: {
      ...font.medium,
      fontSize: 13.5,
      color: colors.textBody,
    },
    roleChipTextActive: {
      ...font.semibold,
      color: colors.textInverse,
    },
    primaryBtn: {
      height: 48,
      backgroundColor: colors.primary,
      borderRadius: radii.md,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 6,
    },
    primaryBtnText: {
      ...font.semibold,
      fontSize: 14.5,
      color: colors.textInverse,
    },
    stepHeader: {
      marginBottom: spacing.lg,
    },
    stepLabel: {
      ...font.semibold,
      fontSize: 12,
      letterSpacing: 0.4,
      color: colors.textMuted,
      marginBottom: 8,
    },
    stepTrack: {
      flexDirection: 'row',
      gap: 6,
    },
    stepSegment: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
    stepSegmentActive: {
      backgroundColor: colors.primary,
    },
    secondaryBtn: {
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      gap: 8,
    },
    secondaryBtnText: {
      ...font.semibold,
      fontSize: 14,
      color: colors.textMain,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 6,
      gap: 12,
    },
    dividerLine: {
      flex: 1,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    dividerLabel: {
      ...font.regular,
      fontSize: 12,
      color: colors.textLight,
    },
    outlineBtn: {
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      gap: 8,
    },
    outlineBtnText: {
      ...font.semibold,
      fontSize: 14,
      color: colors.textMain,
    },
    googleDisabledNotice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
    },
    googleDisabledText: {
      ...font.medium,
      flex: 1,
      fontSize: 11.5,
      lineHeight: 16,
      color: colors.textMuted,
      textAlign: 'center',
    },
    footer: {
      alignItems: 'center',
      marginTop: spacing.xxl,
      gap: 12,
    },
    inlineFooterRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    footerPrompt: {
      ...font.regular,
      fontSize: 13.5,
      color: colors.textMuted,
    },
    footerLink: {
      ...font.semibold,
      fontSize: 13.5,
      color: colors.textMain,
    },
    guestBtn: {
      paddingVertical: 6,
    },
    guestBtnText: {
      ...font.medium,
      fontSize: 13.5,
      color: colors.textMuted,
    },
    disabled: {
      opacity: 0.55,
    },
    pressed: {
      opacity: 0.7,
    },
  });
