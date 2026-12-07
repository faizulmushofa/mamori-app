import { StyleSheet } from 'react-native';
import { radii, shadows, spacing, typography, type ThemeColors } from './theme';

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
    borderWidth: 1,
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
    color: colors.danger,
    fontSize: 11,
    fontWeight: typography.weight.bold,
  },
  title: {
    fontSize: 18,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
  distanceHighlight: {
    color: colors.danger,
    fontWeight: typography.weight.bold,
  },
  scrollContent: {
    marginVertical: spacing.sm,
  },
  existingCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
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
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  statusPill: {
    fontSize: 11.5,
    color: colors.textMuted,
    fontWeight: typography.weight.semibold,
  },
  incidentTitle: {
    fontSize: 15,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    marginTop: 4,
  },
  incidentDesc: {
    fontSize: 13,
    color: colors.textBody,
    marginTop: 4,
    lineHeight: 18,
  },
  metaRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 11.5,
    color: colors.textMuted,
  },
  infoBox: {
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radii.sm,
  },
  infoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  infoDesc: {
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
    height: 44,
    borderRadius: radii.sm,
    gap: 6,
  },
  primaryBtnText: {
    color: colors.textInverse,
    fontWeight: typography.weight.semibold,
    fontSize: 14,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    gap: 6,
  },
  secondaryBtnText: {
    color: colors.textMain,
    fontWeight: typography.weight.semibold,
    fontSize: 13.5,
  },
  cancelBtn: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  btnPressed: {
    opacity: 0.75,
  },
  });
