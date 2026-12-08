import React, { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/skeleton.style';

interface PulseBoxProps {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Blok placeholder dengan animasi denyut opacity UI-thread (tanpa efek shimmer).
 */
export const SkeletonPulseBox: React.FC<PulseBoxProps> = ({
  width,
  height,
  borderRadius = 8,
  delayMs = 0,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const opacity = useSharedValue(0.42);

  useEffect(() => {
    opacity.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(0.86, {
            duration: 720,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(0.42, {
            duration: 720,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        false
      )
    );
    return () => {
      cancelAnimation(opacity);
    };
  }, [delayMs, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skeletonBlock,
        { width, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
};

export const FeedSkeletonList: React.FC<{ count?: number }> = ({
  count = 2,
}) => {
  const styles = useThemedStyles(createStyles);
  const {
    feedMaxWidth,
    heroMediaMaxHeight,
    useLandscapePostCard,
    landscapeFeedMaxWidth,
    landscapeMediaWidth,
  } = useResponsiveLayout();

  if (useLandscapePostCard) {
    return (
      <View
        accessible
        accessibilityLabel="Memuat daftar laporan kampus"
        style={styles.feedListWrap}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <Animated.View
            key={idx}
            entering={FadeIn.delay(idx * 70).duration(220)}
            style={[styles.landscapeCard, { maxWidth: landscapeFeedMaxWidth }]}
          >
            <SkeletonPulseBox
              width={landscapeMediaWidth}
              height={Math.round((landscapeMediaWidth * 3) / 4)}
              borderRadius={12}
              delayMs={idx * 80}
            />
            <View style={styles.landscapeBody}>
              <View style={styles.headerLeft}>
                <SkeletonPulseBox
                  width={32}
                  height={32}
                  borderRadius={16}
                  delayMs={idx * 80}
                />
                <View style={styles.headerTextGroup}>
                  <SkeletonPulseBox width={120} height={12} delayMs={idx * 80} />
                  <SkeletonPulseBox width={160} height={10} delayMs={idx * 80} />
                </View>
              </View>
              <SkeletonPulseBox width="88%" height={15} delayMs={idx * 80 + 40} />
              <SkeletonPulseBox width="72%" height={12} delayMs={idx * 80 + 60} />
              <View style={styles.actionsRow}>
                <SkeletonPulseBox width={88} height={28} borderRadius={14} delayMs={idx * 80 + 80} />
                <SkeletonPulseBox width={70} height={18} borderRadius={8} delayMs={idx * 80 + 80} />
              </View>
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel="Memuat daftar laporan kampus"
      style={styles.feedListWrap}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Animated.View
          key={idx}
          entering={FadeIn.delay(idx * 70).duration(220)}
          style={[styles.feedCard, { maxWidth: feedMaxWidth }]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <SkeletonPulseBox
                width={40}
                height={40}
                borderRadius={20}
                delayMs={idx * 90}
              />
              <View style={styles.headerTextGroup}>
                <SkeletonPulseBox width={128} height={13} delayMs={idx * 90} />
                <SkeletonPulseBox width={176} height={10} delayMs={idx * 90} />
              </View>
            </View>
            <SkeletonPulseBox
              width={74}
              height={22}
              borderRadius={11}
              delayMs={idx * 90}
            />
          </View>

          <SkeletonPulseBox
            width="100%"
            height={Math.min(280, heroMediaMaxHeight)}
            borderRadius={0}
            delayMs={idx * 90 + 40}
          />

          <View style={styles.actionsRow}>
            <View style={styles.actionsLeft}>
              <SkeletonPulseBox
                width={94}
                height={30}
                borderRadius={15}
                delayMs={idx * 90 + 80}
              />
              <SkeletonPulseBox
                width={38}
                height={22}
                borderRadius={8}
                delayMs={idx * 90 + 80}
              />
              <SkeletonPulseBox
                width={26}
                height={22}
                borderRadius={8}
                delayMs={idx * 90 + 80}
              />
            </View>
            <SkeletonPulseBox
              width={76}
              height={20}
              borderRadius={8}
              delayMs={idx * 90 + 80}
            />
          </View>

          <View style={styles.captionGroup}>
            <SkeletonPulseBox
              width={185}
              height={12}
              delayMs={idx * 90 + 110}
            />
            <SkeletonPulseBox
              width="92%"
              height={15}
              delayMs={idx * 90 + 110}
            />
            <SkeletonPulseBox
              width="74%"
              height={12}
              delayMs={idx * 90 + 110}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

export const ReportSkeletonList: React.FC<{ count?: number }> = ({
  count = 3,
}) => {
  const styles = useThemedStyles(createStyles);
  const { feedMaxWidth } = useResponsiveLayout();

  return (
    <View
      accessible
      accessibilityLabel="Memuat aktivitas laporan"
      style={styles.feedListWrap}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Animated.View
          key={idx}
          entering={FadeIn.delay(idx * 70).duration(220)}
          style={[styles.reportRow, { maxWidth: feedMaxWidth }]}
        >
          <View style={styles.reportTop}>
            <SkeletonPulseBox
              width={64}
              height={64}
              borderRadius={10}
              delayMs={idx * 80}
            />
            <View style={styles.reportTextCol}>
              <SkeletonPulseBox width={140} height={11} delayMs={idx * 80} />
              <SkeletonPulseBox width="88%" height={15} delayMs={idx * 80} />
              <SkeletonPulseBox width="68%" height={12} delayMs={idx * 80} />
            </View>
          </View>
          <SkeletonPulseBox width="100%" height={8} delayMs={idx * 80 + 50} />
          <View style={styles.reportFooter}>
            <SkeletonPulseBox
              width={64}
              height={11}
              delayMs={idx * 80 + 80}
            />
            <SkeletonPulseBox
              width={86}
              height={11}
              delayMs={idx * 80 + 80}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};
