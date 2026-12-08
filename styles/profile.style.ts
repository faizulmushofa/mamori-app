import { StyleSheet } from 'react-native';
import { font, radii, shadows, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.lg,
      paddingBottom: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.background,
    },
    headerTitle: {
      ...font.bold,
      fontSize: 21,
      color: colors.textMain,
      letterSpacing: -0.4,
    },
    scrollContent: {
      paddingBottom: 116,
    },
    profileHero: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
    },
    heroTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    avatarLarge: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.surfaceSubtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarLargeText: {
      ...font.bold,
      fontSize: 21,
      color: colors.textMain,
    },
    statsRow: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginLeft: spacing.lg,
    },
    statCol: {
      alignItems: 'center',
    },
    statNumber: {
      ...font.bold,
      fontSize: 17,
      color: colors.textMain,
    },
    statLabel: {
      ...font.regular,
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    bioBlock: {
      marginBottom: 14,
    },
    nameLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    userName: {
      ...font.bold,
      fontSize: 15.5,
      color: colors.textMain,
    },
    userHandle: {
      ...font.regular,
      fontSize: 13,
      color: colors.textMuted,
      marginTop: 2,
    },
    primaryProfileBtn: {
      height: 40,
      borderRadius: radii.sm,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    primaryProfileBtnText: {
      ...font.semibold,
      fontSize: 13.5,
      color: colors.textInverse,
    },
    outlineProfileBtn: {
      height: 40,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceSubtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    outlineProfileBtnText: {
      ...font.semibold,
      fontSize: 13.5,
      color: colors.textMain,
    },
    verifySection: {
      padding: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      gap: 10,
    },
    sectionTitle: {
      ...font.semibold,
      fontSize: 14,
      color: colors.textMain,
      marginBottom: 2,
    },
    flatInput: {
      ...font.regular,
      height: 44,
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
      paddingHorizontal: 13,
      fontSize: 14,
      color: colors.textMain,
    },
    listSection: {
      paddingTop: 18,
    },
    sectionEyebrow: {
      ...font.semibold,
      fontSize: 12.5,
      color: colors.textMuted,
      paddingHorizontal: spacing.lg,
      marginBottom: 6,
    },
    cardGroup: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
    },
    listRowLast: {},
    listRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
      paddingRight: 12,
    },
    rowIconBox: {
      width: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listRowTitle: {
      ...font.medium,
      fontSize: 14,
      color: colors.textMain,
    },
    listRowSub: {
      ...font.regular,
      fontSize: 12.5,
      color: colors.textMuted,
      marginTop: 2,
      lineHeight: 17,
    },
    permStatusText: {
      ...font.semibold,
      fontSize: 12.5,
    },
    themeSegmentWrap: {
      flexDirection: 'row',
      marginHorizontal: spacing.lg,
      padding: 3,
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.md,
    },
    themeChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      height: 34,
      borderRadius: radii.sm,
      gap: 6,
    },
    themeChipActive: {
      backgroundColor: colors.surface,
      ...shadows.sm,
    },
    themeChipText: {
      ...font.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    themeChipTextActive: {
      ...font.semibold,
      color: colors.textMain,
    },
    pressed: {
      opacity: 0.65,
    },
  });
