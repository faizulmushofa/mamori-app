import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';

/** Jarak aman antara field aktif dan tepi atas keyboard. */
const FIELD_BOTTOM_MARGIN = 24;

/** Toleransi agar scroll tidak dipicu ulang saat posisi sudah memadai. */
const SCROLL_TOLERANCE = 12;

/** Perkiraan tinggi keyboard sebelum event `*DidShow` tiba (Android). */
const ANDROID_KEYBOARD_ESTIMATE = 300;

/** Asumsi tinggi satu baris input + label, dipakai bila pengukuran belum ada. */
const ESTIMATED_FIELD_HEIGHT = 64;

interface UseKeyboardAwareScrollOptions {
  /**
   * Pada Android, bila aktivitas TIDAK di-resize oleh sistem (windowSoftInputMode
   * `pan` atau edge-to-edge pada Expo Go), tinggi viewport tidak menyusut saat
   * keyboard muncul sehingga KeyboardAvoidingView tidak melakukan apa pun.
   * Aktifkan opsi ini agar konten diberi padding sebesar tinggi keyboard.
   */
  compensatePadding?: boolean;
}

/**
 * Menjaga input yang sedang difokuskan tetap terlihat saat keyboard muncul.
 *
 * Dirancang agar bekerja di iOS maupun Android/Expo Go:
 * - Mendengarkan event keyboard untuk mendapatkan tinggi sebenarnya.
 * - Mengukur posisi tiap field via `onLayout` relatif terhadap konten ScrollView.
 * - Menggulir konten pada `onFocus` (keyboard mungkin belum tampil saat itu,
 *   sehingga tinggi keyboard diperkirakan lebih dulu).
 * - Mengulang penyesuaian setelah keyboard benar-benar tampil, karena tinggi
 *   sebenarnya baru diketahui pada event `keyboardDidShow`/`keyboardWillShow`.
 */
export function useKeyboardAwareScroll<T extends string>(
  options: UseKeyboardAwareScrollOptions = {}
) {
  const { compensatePadding = false } = options;

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fieldOffsets = useRef<Partial<Record<T, number>>>({});
  const scrollOffset = useRef<number>(0);
  const focusedKey = useRef<T | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);
  const [viewportHeight, setViewportHeight] = useState<number>(0);

  const shiftIntoView = useCallback((key: T, height: number) => {
    const fieldTop = fieldOffsets.current[key];
    if (fieldTop === undefined || viewportHeight <= 0) return;

    const usableHeight = Math.min(
      viewportHeight,
      Math.max(viewportHeight - height, 140)
    );

    // Posisi field relatif terhadap area pandang ScrollView saat ini.
    const fieldTopInViewport = fieldTop - scrollOffset.current;
    const overflow =
      fieldTopInViewport + ESTIMATED_FIELD_HEIGHT + FIELD_BOTTOM_MARGIN - usableHeight;

    if (overflow > SCROLL_TOLERANCE) {
      scrollRef.current?.scrollTo({
        y: Math.max(scrollOffset.current + overflow, 0),
        animated: true,
      });
    }
  }, [viewportHeight]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      const height = event.endCoordinates?.height ?? 0;
      setKeyboardHeight(height);

      // Tinggi sebenarnya baru diketahui di sini: sesuaikan ulang posisi field
      // yang sedang aktif. Inilah langkah yang gagal bila hanya mengandalkan onFocus.
      if (focusedKey.current) {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
        }
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          if (focusedKey.current) shiftIntoView(focusedKey.current, height);
        });
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      focusedKey.current = null;
    });

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      showSub.remove();
      hideSub.remove();
    };
  }, [shiftIntoView]);

  /** Dipasang pada `onLayout` ScrollView. */
  const handleViewportLayout = useCallback(
    (event: { nativeEvent: { layout: { height: number } } }) => {
      setViewportHeight(event.nativeEvent.layout.height);
    },
    []
  );

  /** Dipasang pada `onScroll` ScrollView. */
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
    },
    []
  );

  /** Buat handler `onLayout` untuk sebuah field. */
  const registerField = useCallback(
    (key: T) => (event: { nativeEvent: { layout: { y: number } } }) => {
      fieldOffsets.current[key] = event.nativeEvent.layout.y;
    },
    []
  );

  /** Buat handler `onFocus` untuk sebuah field. */
  const registerFocus = useCallback(
    (key: T) => () => {
      focusedKey.current = key;

      if (Platform.OS === 'ios') {
        // Di iOS tinggi keyboard sudah diketahui dari keyboardWillShow,
        // sementara event show datang sebelum animasi selesai.
        shiftIntoView(key, keyboardHeight || 0);
        return;
      }

      // Android: saat onFocus, keyboardDidShow belum tentu terkirim.
      shiftIntoView(key, keyboardHeight || ANDROID_KEYBOARD_ESTIMATE);
    },
    [keyboardHeight, shiftIntoView]
  );

  /** Padding bawah tambahan untuk mengimbangi keyboard di atas konten. */
  const keyboardPadding = compensatePadding ? keyboardHeight : 0;

  return {
    scrollRef,
    keyboardHeight,
    keyboardPadding,
    /** True saat keyboard terlihat — dipakai untuk memunculkan aksi sticky. */
    isKeyboardVisible: keyboardHeight > 0,
    handleViewportLayout,
    handleScroll,
    registerField,
    registerFocus,
  };
}
