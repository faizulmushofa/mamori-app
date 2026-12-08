import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { font } from '../../styles/theme';

interface MamoriLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

/**
 * Vector Brand Lockup MAMORI (Geometric Guardian Arch Monogram + Wordmark)
 */
export const MamoriLogo: React.FC<MamoriLogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const { colors } = useTheme();

  const markPx = size === 'lg' ? 32 : size === 'sm' ? 20 : 24;
  const textPx = size === 'lg' ? 27 : size === 'sm' ? 18 : 21;

  return (
    <View style={styles.row}>
      <Svg width={markPx} height={markPx} viewBox="0 0 28 28" fill="none">
        <Rect
          x="1.5"
          y="1.5"
          width="25"
          height="25"
          rx="7.5"
          fill={colors.primary}
        />
        <Path
          d="M7.25 19.5V10.4C7.25 9.6 8.2 9.2 8.75 9.78L14 15.25L19.25 9.78C19.8 9.2 20.75 9.6 20.75 10.4V19.5"
          stroke={colors.textInverse}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      {showWordmark && (
        <Text
          style={[
            styles.wordmark,
            {
              fontSize: textPx,
              color: colors.textMain,
            },
          ]}
        >
          mamori
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    ...font.extrabold,
    letterSpacing: -0.8,
    includeFontPadding: false,
  },
});
