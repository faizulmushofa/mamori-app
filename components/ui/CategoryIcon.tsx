import React, { memo, type ComponentProps } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_METADATA } from '../../lib/constants/incident.constants';
import type { IncidentCategory } from '../../lib/types/incident.types';
import { colors, radii } from '../../styles/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface CategoryIconProps {
  category: IncidentCategory;
  size?: number;
  color?: string;
  filled?: boolean;
}

/**
 * Single source of truth for MAMORI incident category vector icons.
 */
export const CategoryIcon = memo<CategoryIconProps>(function CategoryIcon({
  category,
  size = 16,
  color,
  filled = false,
}) {
  const meta = CATEGORY_METADATA[category] ?? CATEGORY_METADATA.lainnya;
  const iconName = (
    filled ? meta.icon.replace(/-outline$/, '') : meta.icon
  ) as IoniconName;

  return (
    <Ionicons
      name={iconName}
      size={size}
      color={color ?? meta.color}
    />
  );
});

interface CategoryIconBadgeProps {
  category: IncidentCategory;
  size?: number;
}

export const CategoryIconBadge = memo<CategoryIconBadgeProps>(
  function CategoryIconBadge({ category, size = 34 }) {
    const meta = CATEGORY_METADATA[category] ?? CATEGORY_METADATA.lainnya;
    return (
      <View
        style={[
          styles.badge,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.32),
            backgroundColor: meta.bgColor,
            borderColor: colors.border,
          },
        ]}
      >
        <CategoryIcon category={category} size={Math.round(size * 0.5)} filled />
      </View>
    );
  }
);

/**
 * Format waktu relatif yang manusiawi dalam Bahasa Indonesia.
 */
export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = Date.now();
  const diffMs = Math.max(0, now - date.getTime());
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} mnt lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays <= 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.sm,
  },
});
