import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii } from '../../constants/tokens';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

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
      {/* Tab 1: Feed Utama (Instagram x Quora) */}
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

      {/* Tab 2: Peta LBS Kampus Full-Screen */}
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

      {/* Tab 3: Tombol Buat Laporan (+) Minimalis ala Instagram/Threads */}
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

      {/* Tab 4: Laporan Saya & Draf Offline */}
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

      {/* Tab 5: Profil & Verifikasi Kampus */}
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

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.hairline,
    borderTopWidth: 1,
    paddingTop: 6,
    elevation: 0,
    shadowOpacity: 0,
  },
  createButtonWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButtonBox: {
    width: 42,
    height: 34,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
});
