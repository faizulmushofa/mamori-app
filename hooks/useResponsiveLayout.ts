import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  computeResponsiveMetrics,
  type ResponsiveMetrics,
} from '../lib/actions/responsive.actions';

export type { ResponsiveMetrics };

/**
 * Hook responsivitas layar (`useWindowDimensions`) untuk orientasi Portrait, Landscape, & Tablet.
 */
export function useResponsiveLayout(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();

  return useMemo(
    () => computeResponsiveMetrics(width, height),
    [width, height]
  );
}
