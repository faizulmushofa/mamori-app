import { StyleSheet } from 'react-native';
import { radii, spacing, typography, type ThemeColors } from './theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 10,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.5,
  },
  switcherRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  switcherTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    position: 'relative',
  },
  switcherText: {
    fontSize: 14,
    fontWeight: typography.weight.medium,
    color: colors.textMuted,
  },
  switcherTextActive: {
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  switcherIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    width: '52%',
    backgroundColor: colors.primary,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingVertical: 72,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 10,
    height: 42,
    paddingHorizontal: 22,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  itemRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  itemHeaderWithMedia: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  itemThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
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
    marginBottom: 6,
  },
  itemCategory: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: typography.weight.medium,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    lineHeight: 22,
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 13.5,
    color: colors.textBody,
    lineHeight: 19,
    marginBottom: 14,
  },
  timelineTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  stepDotReached: {
    backgroundColor: colors.primary,
  },
  stepBar: {
    flex: 1,
    height: 2,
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
    fontSize: 12,
    color: colors.textMuted,
  },
  footerMetaStrong: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  coordsMono: {
    fontSize: 12,
    fontFamily: typography.fontFamily.mono,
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
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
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
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.75,
  },
  });
