import { StyleSheet } from 'react-native';
import { font, radii, shadows, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.lg,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      width: '100%',
      maxHeight: '85%',
      padding: spacing.xl,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      ...shadows.lg,
    },
    header: {
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    badgeWarning: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.dangerLight,
      paddingHorizontal: spacing.md,
      paddingVertical: 4,
      borderRadius: radii.full,
      marginBottom: spacing.sm,
      gap: 5,
    },
    badgeWarningText: {
      ...font.semibold,
      color: colors.danger,
      fontSize: 11,
    },
    title: {
      ...font.bold,
      fontSize: 18,
      color: colors.textMain,
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    subtitle: {
      ...font.regular,
      fontSize: 13.5,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 4,
      lineHeight: 19,
    },
    distanceHighlight: {
      ...font.bold,
      color: colors.danger,
    },
    scrollContent: {
      marginVertical: spacing.sm,
    },
    existingCard: {
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    categoryTag: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radii.full,
    },
    categoryTagText: {
      ...font.semibold,
      fontSize: 11,
    },
    statusPill: {
      ...font.semibold,
      fontSize: 11.5,
      color: colors.textMuted,
    },
    incidentTitle: {
      ...font.bold,
      fontSize: 15,
      color: colors.textMain,
      marginTop: 4,
    },
    incidentDesc: {
      ...font.regular,
      fontSize: 13,
      color: colors.textBody,
      marginTop: 4,
      lineHeight: 18,
    },
    metaRow: {
      marginTop: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    metaText: {
      ...font.regular,
      fontSize: 11.5,
      color: colors.textMuted,
    },
    infoBox: {
      backgroundColor: colors.surfaceSubtle,
      padding: spacing.md,
      borderRadius: radii.md,
    },
    infoTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginBottom: 3,
    },
    infoTitle: {
      ...font.semibold,
      fontSize: 13,
      color: colors.textMain,
    },
    infoDesc: {
      ...font.regular,
      fontSize: 12,
      color: colors.secondary,
      lineHeight: 17,
    },
    actionContainer: {
      marginTop: spacing.md,
      gap: 8,
    },
    primaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      height: 46,
      borderRadius: radii.md,
      gap: 6,
    },
    primaryBtnText: {
      ...font.semibold,
      color: colors.textInverse,
      fontSize: 14,
    },
    secondaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSubtle,
      height: 44,
      borderRadius: radii.md,
      gap: 6,
    },
    secondaryBtnText: {
      ...font.semibold,
      color: colors.textMain,
      fontSize: 13.5,
    },
    cancelBtn: {
      paddingVertical: 6,
      alignItems: 'center',
    },
    cancelBtnText: {
      ...font.medium,
      color: colors.textMuted,
      fontSize: 13,
    },
    btnPressed: {
      opacity: 0.7,
    },
  });
