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
  const { isCompactHeight, feedMaxWidth, width } = useResponsiveLayout();
  const bottomPadding = Math.max(insets.bottom, isCompactHeight ? 4 : 8);
  const horizontalPad =
    width > feedMaxWidth ? Math.round((width - feedMaxWidth) / 2) : 0;
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: [
          styles.tabBar,
          {
            height: (isCompactHeight ? 42 : 52) + bottomPadding,
            paddingTop: isCompactHeight ? 3 : 6,
            paddingBottom: bottomPadding,
            paddingHorizontal: horizontalPad,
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
              size={24}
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
              name={focused ? 'map' : 'map-outline'}
              size={23}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="report"
        options={{
          title: 'Lapor',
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
                  isCompactHeight && { width: 38, height: 28 },
                ]}
              >
                <Ionicons
                  name="add"
                  size={isCompactHeight ? 21 : 24}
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
              name={focused ? 'layers' : 'layers-outline'}
              size={24}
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
              size={23}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
