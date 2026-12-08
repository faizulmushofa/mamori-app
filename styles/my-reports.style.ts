import { StyleSheet } from 'react-native';
import { font, radii, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerSurface: {
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.lg,
      paddingBottom: 8,
    },
    headerTitle: {
      ...font.bold,
      fontSize: 21,
      color: colors.textMain,
      letterSpacing: -0.4,
    },
    switcherRow: {
      flexDirection: 'row',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
    },
    switcherTab: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 11,
      position: 'relative',
    },
    switcherText: {
      ...font.medium,
      fontSize: 13.5,
      color: colors.textMuted,
    },
    switcherTextActive: {
      ...font.bold,
      color: colors.textMain,
    },
    switcherIndicator: {
      position: 'absolute',
      bottom: 0,
      height: 2,
      width: 64,
      borderRadius: 1,
      backgroundColor: colors.textMain,
    },
    listContent: {
      paddingBottom: 112,
    },
    emptyCenter: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 36,
      paddingVertical: 72,
      gap: 8,
    },
    emptyTitle: {
      ...font.semibold,
      fontSize: 16,
      color: colors.textMain,
      marginTop: 4,
    },
    emptySubtitle: {
      ...font.regular,
      fontSize: 13.5,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 20,
    },
    primaryBtn: {
      marginTop: 12,
      height: 42,
      paddingHorizontal: 22,
      borderRadius: radii.md,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    primaryBtnText: {
      ...font.semibold,
      fontSize: 13.5,
      color: colors.textInverse,
    },
    itemRow: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.background,
    },
    itemHeaderWithMedia: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 12,
    },
    itemThumbWrap: {
      width: 64,
      height: 64,
      borderRadius: radii.sm,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSubtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    itemThumbImg: {
      width: '100%',
      height: '100%',
    },
    itemHeaderBody: {
      flex: 1,
    },
    itemTopMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    itemCategory: {
      ...font.medium,
      fontSize: 12,
      color: colors.textMuted,
    },
    statusPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radii.full,
    },
    statusPillText: {
      ...font.semibold,
      fontSize: 11,
    },
    itemTitle: {
      ...font.bold,
      fontSize: 15,
      color: colors.textMain,
      lineHeight: 21,
      marginBottom: 4,
    },
    itemDesc: {
      ...font.regular,
      fontSize: 13.5,
      color: colors.textBody,
      lineHeight: 19,
      marginBottom: 12,
    },
    timelineTrack: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    stepDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: colors.border,
    },
    stepDotReached: {
      backgroundColor: colors.primary,
    },
    stepBar: {
      flex: 1,
      height: 1.5,
      backgroundColor: colors.hairline,
    },
    stepBarReached: {
      backgroundColor: colors.primary,
    },
    itemFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    footerMeta: {
      ...font.regular,
      fontSize: 12,
      color: colors.textMuted,
    },
    footerMetaStrong: {
      ...font.semibold,
      fontSize: 12,
      color: colors.textMain,
    },
    coordsMono: {
      ...font.regular,
      fontSize: 12,
      fontVariant: ['tabular-nums'],
      color: colors.textMuted,
      marginTop: 2,
      marginBottom: 12,
    },
    draftActions: {
      flexDirection: 'row',
      gap: 10,
    },
    deleteBtn: {
      height: 38,
      paddingHorizontal: 16,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceSubtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    deleteBtnText: {
      ...font.semibold,
      fontSize: 13,
      color: colors.danger,
    },
    syncBtn: {
      flex: 1,
      height: 38,
      borderRadius: radii.sm,
      backgroundColor: colors.primary,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
    },
    syncBtnText: {
      ...font.semibold,
      fontSize: 13,
      color: colors.textInverse,
    },
    pressed: {
      opacity: 0.65,
    },
  });
