import React from 'react';
import { Tabs } from 'expo-router';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/tabs.style';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { isCompactHeight, isLandscape, width } = useResponsiveLayout();
  const floatingBottom = Math.max(insets.bottom, isCompactHeight ? 8 : 14);
  const barHeight = isCompactHeight ? 56 : 64;
  const dockMaxWidth = 440;
  const minEdgeMargin = Math.max(
    isLandscape ? Math.max(insets.left, insets.right) : 0,
    16
  );
  const horizontalMargin =
    width > dockMaxWidth + minEdgeMargin * 2
      ? Math.round((width - dockMaxWidth) / 2)
      : minEdgeMargin;

  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.textMain,
        tabBarInactiveTintColor: colors.textLight,
        tabBarItemStyle: styles.tabItem,
        tabBarStyle: [
          styles.tabBar,
          {
            left: horizontalMargin,
            right: horizontalMargin,
            bottom: floatingBottom,
            height: barHeight,
            borderRadius: isCompactHeight ? 22 : 26,
            paddingTop: 0,
            paddingBottom: 0,
            paddingHorizontal: 6,
          },
        ],
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={30}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          title: 'Peta',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'compass' : 'compass-outline'}
              size={32}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="report"
        options={{
          title: 'Lapor',
          tabBarStyle: { display: 'none' },
          tabBarButton: (props) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buat laporan masalah kampus"
              onPress={props.onPress}
              style={({ pressed }) => [
                styles.createButtonWrapper,
                pressed && styles.buttonPressed,
              ]}
            >
              <View
                style={[
                  styles.createButtonBox,
                  isCompactHeight && { width: 42, height: 33, borderRadius: 12 },
                ]}
              >
                <Ionicons
                  name="add"
                  size={isCompactHeight ? 27 : 29}
                  color={colors.textInverse}
                />
              </View>
            </Pressable>
          ),
        }}
      />

      <Tabs.Screen
        name="my-reports"
        options={{
          title: 'Laporan Saya',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'albums' : 'albums-outline'}
              size={30}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={30}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
