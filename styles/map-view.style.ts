import { StyleSheet } from 'react-native';
import { font, radii, shadows, spacing, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.surfaceSubtle,
    },
    topOverlayWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      gap: 8,
    },
    topFloatingBar: {
      marginHorizontal: spacing.md,
      height: 44,
      backgroundColor: colors.floatingSurface,
      borderRadius: radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      ...shadows.sm,
    },
    statusLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      flex: 1,
    },
    gpsDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    statusTitle: {
      ...font.semibold,
      fontSize: 13,
      color: colors.textMain,
      flexShrink: 1,
    },
    simTogglePill: {
      backgroundColor: colors.surfaceSubtle,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radii.full,
    },
    simTogglePillActive: {
      backgroundColor: colors.verifiedLight,
    },
    simToggleText: {
      ...font.semibold,
      fontSize: 11,
      color: colors.textMain,
    },
    simToggleTextActive: {
      color: colors.verified,
    },
    campusSelectorRow: {
      paddingHorizontal: spacing.md,
      gap: 6,
    },
    campusChip: {
      backgroundColor: colors.floatingSurface,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radii.full,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      ...shadows.sm,
    },
    campusChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    campusChipText: {
      ...font.semibold,
      fontSize: 12,
      color: colors.textBody,
    },
    campusChipTextActive: {
      color: colors.textInverse,
    },
    landmarkTag: {
      backgroundColor: colors.surface,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radii.xs,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    landmarkAssemblyTag: {
      backgroundColor: colors.successLight,
      borderColor: colors.successBorder,
    },
    landmarkTagText: {
      ...font.semibold,
      fontSize: 10,
      lineHeight: 13,
      color: colors.secondary,
    },
    landmarkAssemblyText: {
      color: colors.success,
    },
    simUserOuter: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.verifiedLight,
      borderWidth: 1.5,
      borderColor: colors.verified,
      justifyContent: 'center',
      alignItems: 'center',
    },
    simUserDot: {
      width: 11,
      height: 11,
      borderRadius: 5.5,
      backgroundColor: colors.mapUserDot,
      borderWidth: 2,
      borderColor: colors.surface,
    },
    markerWrapper: {
      width: 44,
      height: 50,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    markerPin: {
      width: 34,
      height: 34,
      borderRadius: 17,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2.5,
      borderColor: colors.surface,
    },
    markerPinDefault: {
      backgroundColor: colors.primary,
    },
    markerPinSelected: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.danger,
      borderWidth: 2.5,
    },
    markerStem: {
      width: 4,
      height: 8,
      borderBottomLeftRadius: 2,
      borderBottomRightRadius: 2,
    },
    rightControls: {
      position: 'absolute',
      right: spacing.md,
      gap: 10,
    },
    rightControlsLow: {
      bottom: 76,
    },
    rightControlsRaised: {
      bottom: 248,
    },
    circleControlBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
      ...shadows.sm,
    },
    circleControlBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    btnPressed: {
      opacity: 0.75,
      transform: [{ scale: 0.96 }],
    },
  });
