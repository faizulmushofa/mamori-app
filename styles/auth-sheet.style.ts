import { StyleSheet } from 'react-native';
import { radii, spacing, typography, type ThemeColors } from './theme';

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
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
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
    fontSize: 19,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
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
    height: 46,
    borderRadius: radii.sm,
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    height: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    gap: 8,
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  registerPrompt: {
    fontSize: 13,
    color: colors.textMuted,
  },
  registerLink: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.verified,
  },
  guestBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  guestBtnText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.75,
  },
  });
