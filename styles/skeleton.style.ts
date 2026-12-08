import { StyleSheet } from 'react-native';
import { radii, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    feedListWrap: {
      width: '100%',
      alignItems: 'center',
      paddingBottom: 24,
    },
    feedCard: {
      width: '100%',
      backgroundColor: colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      paddingBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    headerTextGroup: {
      gap: 6,
      flex: 1,
    },
    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: 12,
      paddingBottom: 8,
    },
    actionsLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    captionGroup: {
      paddingHorizontal: spacing.lg,
      gap: 7,
    },
    reportRow: {
      width: '100%',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.background,
      gap: 12,
    },
    reportTop: {
      flexDirection: 'row',
      gap: 12,
    },
    reportTextCol: {
      flex: 1,
      gap: 7,
    },
    reportFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    skeletonBlock: {
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.sm,
    },
    landscapeCard: {
      width: '100%',
      backgroundColor: colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      flexDirection: 'row',
      gap: 14,
      alignItems: 'center',
    },
    landscapeBody: {
      flex: 1,
      gap: 10,
    },
  });
