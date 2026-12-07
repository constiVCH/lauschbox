import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { crayons, radius, space, useColors, useIsDark } from '@/theme';

import { Tap } from './Tap';
import { Txt, type IconName } from './ui';

export const tabIcons: Record<string, IconName> = {
  index: 'radio-button-on',
  tokens: 'albums',
  rules: 'shield-checkmark',
  settings: 'settings',
};

const tabColors: Record<string, string> = { index: crayons.coral, tokens: crayons.sky, rules: crayons.grass, settings: crayons.sun };

/**
 * Tab-Leiste oben unter der Statusleiste: Am unteren Rand liegen auf Android die (ausgeblendeten)
 * Navigationstasten beim Wischen darüber. Der aktive Tab ist eine gelbe Pille.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();

  const items = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const label = typeof options.title === 'string' ? options.title : route.name;
    const focused = state.index === index;
    const tint = tabColors[route.name] ?? c.accent;
    const color = focused ? c.onAccent : c.textSecondary;
    return (
      <Tap
        key={route.key}
        haptic="selection"
        scaleTo={0.9}
        style={[styles.item, focused && { backgroundColor: tint, flex: 1.3 }]}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        }}
      >
        <Ionicons name={tabIcons[route.name] ?? 'ellipse'} size={23} color={focused ? c.onAccent : tint} />
        <Txt variant="caption" color={color} maxFontSizeMultiplier={1.3} numberOfLines={1} style={[{ letterSpacing: 0 }, focused && { fontWeight: '700' }]}>
          {label}
        </Txt>
      </Tap>
    );
  });

  // Deckende Fläche von der Statusleiste bis unter die Leiste: Inhalt scrollt darunter weg statt daneben durch
  return (
    <View style={[styles.backdrop, { paddingTop: insets.top + space.sm, backgroundColor: c.bg }]}>
      <View style={[styles.bar, { backgroundColor: c.surface, borderColor: dark ? 'rgba(255,255,255,0.08)' : c.fillStrong }]}>{items}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: space.lg, paddingBottom: space.sm },
  bar: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 2,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 50, borderRadius: radius.pill, borderCurve: 'continuous' },
});
