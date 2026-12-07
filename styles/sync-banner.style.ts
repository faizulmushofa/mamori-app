import { StyleSheet } from 'react-native';
import { spacing, typography, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    syncingContainer: {
      backgroundColor: '#1E293B',
      paddingHorizontal: spacing.lg,
      paddingTop: 8,
      paddingBottom: 6,
      gap: 6,
    },
    completedContainer: {
      backgroundColor: '#059669',
      paddingHorizontal: spacing.lg,
      paddingVertical: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    errorContainer: {
      backgroundColor: '#D97706',
      paddingHorizontal: spacing.lg,
      paddingVertical: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    offlineContainer: {
      backgroundColor: colors.surfaceMuted,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingHorizontal: spacing.lg,
      paddingVertical: 7,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    inverseText: {
      fontSize: 12,
      fontWeight: typography.weight.semibold,
      color: colors.textOnAccent,
      flexShrink: 1,
    },
    offlineText: {
      fontSize: 12,
      fontWeight: typography.weight.semibold,
      color: colors.textMain,
      flexShrink: 1,
    },
    progressTrack: {
      height: 2,
      backgroundColor: 'rgba(255,255,255,0.22)',
      borderRadius: 1,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: '#60A5FA',
    },
  });
