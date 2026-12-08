import React, { type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import type { ResponsiveMetrics } from '../../lib/actions/responsive.actions';
import { SyncAndOfflineBanner } from '../common/SyncAndOfflineBanner';
import { ReportComposerHeaderBar } from './ReportComposerFooter';

interface ReportComposerLayoutProps {
  layout: ResponsiveMetrics;
  insets: { top: number; bottom: number; left: number; right: number };
  isOnline: boolean;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmit: () => void;

  /** Pratinjau media + banner penulis (kolom kiri pada split layout). */
  mediaNode: ReactNode;
  /** Seluruh field formulir (caption, lokasi, topik, urgensi, evakuasi). */
  formNode: ReactNode;
  /** Tombol simpan draf & bagikan. */
  footerNode: ReactNode;
  /** Konten tambahan di bawah layar (mis. AuthSheet). */
  children?: ReactNode;
}

/**
 * Kerangka layar komposer: header, banner sinkronisasi, lalu dua varian tata letak
 * (split dua kolom untuk landscape/tablet, gulir tunggal untuk portrait).
 */
export const ReportComposerLayout: React.FC<ReportComposerLayoutProps> = ({
  layout,
  insets,
  isOnline,
  isSubmitting,
  onBack,
  onSubmit,
  mediaNode,
  formNode,
  footerNode,
  children,
}) => {
  const styles = useThemedStyles(createStyles);
  const {
    isLandscape,
    isCompactHeight,
    useSplitComposer,
    feedMaxWidth,
    landscapeFeedMaxWidth,
    landscapeMediaWidth,
  } = layout;

  return (
    <View style={styles.composerScreen}>
      <ReportComposerHeaderBar
        paddingTop={
          isCompactHeight
            ? Math.max(insets.top, 6)
            : Math.max(insets.top, 12) + 4
        }
        paddingBottom={isCompactHeight ? 8 : 12}
        paddingLeft={isLandscape ? Math.max(insets.left, 16) : 16}
        paddingRight={isLandscape ? Math.max(insets.right, 16) : 16}
        isOnline={isOnline}
        isSubmitting={isSubmitting}
        onBack={onBack}
        onSubmit={onSubmit}
      />

      <SyncAndOfflineBanner />

      {useSplitComposer ? (
        <Animated.View
          entering={FadeIn.duration(220)}
          style={{
            flex: 1,
            flexDirection: 'row',
            width: '100%',
            maxWidth: landscapeFeedMaxWidth + 80,
            alignSelf: 'center',
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
            paddingVertical: 10,
            gap: 16,
          }}
        >
          <View
            style={{
              width: landscapeMediaWidth + 12,
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <View>{mediaNode}</View>
            <View style={{ flexDirection: 'row', gap: 8 }}>{footerNode}</View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {formNode}
          </ScrollView>
        </Animated.View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              styles.composerScroll,
              { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View entering={FadeIn.duration(220)}>
              {mediaNode}
              {formNode}
            </Animated.View>
          </ScrollView>

          <View
            style={[
              styles.composerFooter,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            {footerNode}
          </View>
        </>
      )}

      {children}
    </View>
  );
};
