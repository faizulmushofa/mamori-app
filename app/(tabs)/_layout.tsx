import React from 'react';
import { Tabs } from 'expo-router';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/tabs.style';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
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
            height: 52 + bottomPadding,
            paddingBottom: bottomPadding,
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
              <View style={styles.createButtonBox}>
                <Ionicons name="add" size={24} color={colors.textInverse} />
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
