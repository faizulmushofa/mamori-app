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
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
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
      gap: 12,
    },
    captionGroup: {
      paddingHorizontal: spacing.lg,
      gap: 7,
    },
    reportRow: {
      width: '100%',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.surface,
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
      backgroundColor: colors.surfaceMuted,
      borderRadius: radii.sm,
    },
  });
