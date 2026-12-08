import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { BoxView } from '@/box/types';
import { crayons, fonts, useColors } from '@/theme';

/**
 * Lauschi, das Maskottchen: zeigt, was die Box gerade macht.
 * Jedes bewegte Teil ist eine eigene Ebene (Svg in einer Animated.View), alle Ebenen laufen an einer gemeinsamen
 * Uhr in Sekunden. Zeichnung in einem 200er-Quadrat; Drehpunkte (origin) in denselben Koordinaten.
 */
export type LauschiState = 'idle' | 'music' | 'story' | 'pause' | 'sleep' | 'charge' | 'low' | 'learn' | 'offline';

export const LAUSCHI_LABEL: Record<LauschiState, string> = {
  idle: 'Lauschi wartet auf einen Token',
  music: 'Lauschi hört Musik',
  story: 'Lauschi hört ein Hörspiel',
  pause: 'Lauschi wartet, Pause',
  sleep: 'Lauschi schläft',
  charge: 'Lauschi lädt den Akku',
  low: 'Lauschi ist müde, Akku fast leer',
  learn: 'Lauschi wartet auf einen neuen Token',
  offline: 'Lauschi sucht die Box',
};

export function lauschiState(v: BoxView): LauschiState {
  if (v.connection !== 'online') return 'offline';
  if (v.learning) return 'learn';
  if (v.now?.playing) return v.tokens.find((t) => t.uid === v.loadedUid)?.mode === 'hoerspiel' ? 'story' : 'music';
  if (v.placed && v.now) return 'pause';
  if (v.battery?.low) return 'low';
  // Schlafenszeit vor dem Laden: nachts hängt die Box oft am Kabel, Lauschi soll trotzdem schlafen
  if (v.bedtimeActive || v.led.mode === 'off') return 'sleep';
  if (v.battery?.charging) return 'charge';
  return 'idle';
}

const BODY = '#62B6F7';
const SHADE = '#3F93DA';
const INNER = '#FFB4A2';
const INK = '#182A38';
const CHEEK = '#FF8E8E';

const TAU = Math.PI * 2;
type Anim = (s: number) => Record<string, unknown>;

/** Anteil 0..1 innerhalb einer Periode, mit Verzögerung */
function frac(s: number, period: number, delay = 0) {
  'worklet';
  const p = ((s - delay) / period) % 1;
  return p < 0 ? p + 1 : p;
}
function sine(s: number, period: number) {
  'worklet';
  return Math.sin((s / period) * TAU);
}
/** Aufsteigen und Verblassen (Noten, Zzz); k = Pixel je Zeicheneinheit */
function rise(s: number, period: number, delay: number, dx: number, dy: number, k: number, grow = 0) {
  'worklet';
  const p = frac(s, period, delay);
  return {
    opacity: p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8,
    transform: [{ translateX: dx * p * k }, { translateY: dy * p * k }, { scale: 1 + grow * (p - 0.3) }],
  };
}

export const Lauschi = memo(function Lauschi({ state, size = 120 }: { state: LauschiState; size?: number }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const clock = useSharedValue(1.3);
  const k = size / 200;

  useEffect(() => {
    if (reduce) return;
    // eine Stunde lineare Zeit, dann von vorn: alle Bewegungen sind kürzere Perioden davon
    clock.value = withRepeat(withTiming(3600, { duration: 3600_000, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [reduce, clock]);

  const whole: Anim = (s) => {
    'worklet';
    if (state === 'music') return { transform: [{ translateY: (-3 - 3 * sine(s, 1)) * k }, { rotate: `${3 * sine(s, 1)}deg` }] };
    if (state === 'learn') return { transform: [{ translateY: -9 * Math.max(0, Math.sin(frac(s, 1.4) * TAU)) * k }] };
    if (state === 'charge') return { transform: [{ rotate: `${2 * sine(s, 2.6)}deg` }] };
    if (state === 'low') return { transform: [{ translateY: 1.5 * (1 - Math.cos((s / 4) * TAU)) * k }] };
    const b = 0.0125 * (1 - Math.cos((s / (state === 'sleep' ? 4.8 : 3.2)) * TAU));
    return { transform: [{ scaleX: 1 + b }, { scaleY: 1 - b }] };
  };
  const ear = (side: 1 | -1): Anim => (s) => {
    'worklet';
    let r = 0;
    if (state === 'music') r = side + 9 * sine(s, 1);
    else if (state === 'low') r = 60 * side;
    else if (state === 'sleep') r = 35 * side;
    else if (state === 'story' && side === 1) {
      const p = frac(s, 3.5);
      r = p > 0.8 && p < 0.92 ? 14 * Math.abs(Math.sin(((p - 0.8) / 0.12) * TAU)) : 0;
    }
    return { transform: [{ rotate: `${r}deg` }] };
  };
  const eyes: Anim = (s) => {
    'worklet';
    const p = frac(s, 4.5);
    const look = state === 'offline' ? 5 * Math.sin((s / 3) * TAU) : 0;
    return { transform: [{ translateX: look * k }, { scaleY: p > 0.94 && p < 0.98 ? 0.1 : 1 }] };
  };

  const openEyes = ['idle', 'music', 'pause', 'learn', 'offline'].includes(state);
  const arms = !['story', 'learn'].includes(state);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={LAUSCHI_LABEL[state]}>
      {state === 'learn' && (
        <Part clock={clock} anim={(s) => { 'worklet'; const v = 0.5 + 0.5 * sine(s, 1.4); return { opacity: 0.25 + 0.55 * v, transform: [{ scale: 0.9 + 0.25 * v }] }; }} origin={[150, 58]}>
          <Circle cx={150} cy={58} r={26} fill={c.accent} />
        </Part>
      )}
      <Layer clock={clock} anim={whole} origin={[100, 180]}>
        <Part clock={clock} anim={ear(-1)} origin={[85, 78]}>
          <Path d="M78 80 C66 58 58 28 64 12 C70 -2 86 2 90 18 C95 36 95 60 93 78 Z" fill={BODY} />
          <Path d="M82 70 C74 52 69 32 72 20 C75 11 83 13 85 23 C88 38 88 56 87 68 Z" fill={INNER} />
        </Part>
        <Part clock={clock} anim={ear(1)} origin={[115, 78]}>
          <Path d="M122 80 C134 58 142 28 136 12 C130 -2 114 2 110 18 C105 36 105 60 107 78 Z" fill={BODY} />
          <Path d="M118 70 C126 52 131 32 128 20 C125 11 117 13 115 23 C112 38 112 56 113 68 Z" fill={INNER} />
        </Part>
        <Part clock={clock}>
          <Ellipse cx={78} cy={178} rx={16} ry={9} fill={SHADE} />
        </Part>
        <Part clock={clock} anim={(s) => { 'worklet'; return { transform: [{ rotate: `${state === 'pause' ? -8 * (1 - Math.cos((s / 0.9) * TAU)) : 0}deg` }] }; }} origin={[112, 187]}>
          <Ellipse cx={122} cy={178} rx={16} ry={9} fill={SHADE} />
        </Part>
        <Part clock={clock}>
          <Path d="M100 66 C140 66 164 96 164 130 C164 162 136 180 100 180 C64 180 36 162 36 130 C36 96 60 66 100 66 Z" fill={BODY} />
          {state === 'music' && (
            <G>
              <Path d="M44 118 C44 74 156 74 156 118" fill="none" stroke={crayons.coral} strokeWidth={7} strokeLinecap="round" />
              <Rect x={34} y={108} width={18} height={30} rx={9} fill={crayons.coral} />
              <Rect x={148} y={108} width={18} height={30} rx={9} fill={crayons.coral} />
            </G>
          )}
          {state === 'sleep' && (
            <G>
              <Path d="M70 80 C78 52 118 44 136 62 C148 50 166 52 172 62 L146 80 C124 72 92 72 70 80 Z" fill={c.accent} />
              <Circle cx={174} cy={62} r={8} fill="#fff" />
              <Path d="M68 82 C92 72 124 72 148 82" stroke="#fff" strokeWidth={8} strokeLinecap="round" fill="none" />
            </G>
          )}
          <Ellipse cx={66} cy={132} rx={9} ry={6} fill={CHEEK} opacity={0.55} />
          <Ellipse cx={134} cy={132} rx={9} ry={6} fill={CHEEK} opacity={0.55} />
          {state === 'story' && (
            <G>
              <Ellipse cx={80} cy={120} rx={7} ry={8} fill={INK} />
              <Ellipse cx={120} cy={120} rx={7} ry={8} fill={INK} />
              <Circle cx={82} cy={123} r={2.4} fill="#fff" />
              <Circle cx={122} cy={123} r={2.4} fill="#fff" />
            </G>
          )}
          {state === 'sleep' && <Path d="M71 118 Q80 125 89 118 M111 118 Q120 125 129 118" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
          {state === 'charge' && <Path d="M71 119 Q80 108 89 119 M111 119 Q120 108 129 119" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />}
          {state === 'low' && (
            <G>
              <Path d="M71 114 h18 a9 9 0 0 1 -18 0 Z M111 114 h18 a9 9 0 0 1 -18 0 Z" fill={INK} />
              <Path d="M70 113 h20 M110 113 h20" stroke={SHADE} strokeWidth={3} strokeLinecap="round" />
            </G>
          )}
          {['idle', 'music', 'charge', 'learn'].includes(state) && <Path d="M90 136 Q100 146 110 136" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
          {['story', 'pause'].includes(state) && <Path d="M93 139 Q100 142 107 139" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
          {state === 'sleep' && <Ellipse cx={100} cy={140} rx={4} ry={3} fill={INK} />}
          {state === 'offline' && <Path d="M92 141 Q96 136 100 140 Q104 144 108 138" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
          {arms && <Ellipse cx={52} cy={150} rx={9} ry={14} fill={SHADE} />}
          {(arms && state !== 'idle') && <Ellipse cx={148} cy={150} rx={9} ry={14} fill={SHADE} />}
          {state === 'learn' && (
            <G>
              <Ellipse cx={52} cy={150} rx={9} ry={14} fill={SHADE} />
              <Path d="M148 130 Q156 100 150 76" stroke={SHADE} strokeWidth={16} strokeLinecap="round" fill="none" />
              <Circle cx={150} cy={58} r={17} fill={crayons.coral} stroke="#fff" strokeWidth={4} />
              <Circle cx={150} cy={58} r={6} fill="#fff" />
            </G>
          )}
        </Part>
        {state === 'low' && (
          <Part clock={clock} anim={(s) => { 'worklet'; const p = frac(s, 4); const o = p > 0.55 && p < 0.9 ? Math.sin(((p - 0.55) / 0.35) * Math.PI) : 0; return { transform: [{ scale: 0.5 + 0.75 * o }] }; }} origin={[100, 142]}>
            <Ellipse cx={100} cy={142} rx={6} ry={7} fill={INK} />
          </Part>
        )}
        {state === 'idle' && (
          <Part clock={clock} anim={(s) => { 'worklet'; const p = frac(s, 5); return { transform: [{ rotate: `${p > 0.72 && p < 0.96 ? -18 - 10 * Math.sin(((p - 0.72) / 0.24) * 2 * TAU) : 0}deg` }] }; }} origin={[150, 160]}>
            <Ellipse cx={148} cy={150} rx={9} ry={14} fill={SHADE} />
          </Part>
        )}
        {openEyes && (
          <Part clock={clock} anim={eyes} origin={[100, 116]}>
            <Ellipse cx={80} cy={116} rx={8} ry={10} fill={INK} />
            <Ellipse cx={120} cy={116} rx={8} ry={10} fill={INK} />
            <Circle cx={83} cy={112} r={3} fill="#fff" />
            <Circle cx={123} cy={112} r={3} fill="#fff" />
          </Part>
        )}
        {state === 'story' && (
          <Part clock={clock} anim={(s) => { 'worklet'; return { transform: [{ rotate: `${2 * sine(s, 3)}deg` }] }; }} origin={[100, 160]}>
            <Path d="M100 150 L64 142 L64 172 L100 178 Z" fill={crayons.coral} />
            <Path d="M100 150 L136 142 L136 172 L100 178 Z" fill="#FF9A7E" />
            <Path d="M100 152 V176" stroke="#C4502F" strokeWidth={2} />
            <Path d="M72 152 l20 4 M72 159 l20 4 M108 156 l20 -4 M108 163 l20 -4" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
            <Ellipse cx={62} cy={160} rx={8} ry={10} fill={SHADE} />
            <Ellipse cx={138} cy={160} rx={8} ry={10} fill={SHADE} />
          </Part>
        )}
      </Layer>

      {/* vorn, ohne Atmen: Noten, Wellen, Zzz, Akku, Zeichen */}
      {state === 'music' &&
        ([
          [150, 70, crayons.coral, 0],
          [22, 40, c.accent, 0.8],
          [160, 96, crayons.grass, 1.6],
        ] as const).map(([x, y, col, d]) => (
          <Part clock={clock} key={d} anim={(s) => { 'worklet'; return rise(s, 2.4, d, 10, -46, k); }}>
            <G transform={`translate(${x} ${y})`}>
              <Ellipse cx={0} cy={0} rx={5.5} ry={4.2} fill={col} />
              <Rect x={3.6} y={-20} width={2.6} height={20} fill={col} />
              <Path d="M6.2 -20 q8 3 7 12 q-2 -6 -7 -6 z" fill={col} />
            </G>
          </Part>
        ))}
      {state === 'story' &&
        ['M176 40 q8 10 0 20', 'M184 34 q12 16 0 32', 'M192 28 q16 22 0 44'].map((d, i) => (
          <Part clock={clock} key={d} anim={(s) => { 'worklet'; const p = frac(s, 2, i * 0.6); return { opacity: p < 0.3 ? (p / 0.3) * 0.9 : 0.9 * (1 - (p - 0.3) / 0.7), transform: [{ scale: 0.6 + 0.65 * p }] }; }} origin={[176, 50]}>
            <Path d={d} fill="none" stroke={crayons.coral} strokeWidth={4} strokeLinecap="round" />
          </Part>
        ))}
      {state === 'sleep' &&
        ([16, 22, 28] as const).map((fs, i) => (
          <Part clock={clock} key={fs} anim={(s) => { 'worklet'; return rise(s, 3.6, i * 1.2, 18, -46, k, 0.45); }}>
            <SvgText x={150} y={54} fontSize={fs} fontFamily={fonts['800']} fill={c.accent}>
              {i === 2 ? 'Z' : 'z'}
            </SvgText>
          </Part>
        ))}
      {state === 'pause' && (
        <Part clock={clock} anim={(s) => { 'worklet'; return { transform: [{ translateY: -2.5 * (1 - Math.cos((s / 2.4) * TAU)) * k }] }; }}>
          <Rect x={140} y={22} width={44} height={34} rx={17} fill={c.accent} />
          <Rect x={153} y={30} width={6} height={18} rx={3} fill={INK} />
          <Rect x={165} y={30} width={6} height={18} rx={3} fill={INK} />
        </Part>
      )}
      {(state === 'charge' || state === 'low') && (
        <Part clock={clock}>
          <Rect x={148} y={24} width={38} height={20} rx={5} fill="none" stroke={state === 'charge' ? crayons.grass : c.danger} strokeWidth={3.5} />
          <Rect x={186} y={30} width={4} height={8} rx={1.5} fill={state === 'charge' ? crayons.grass : c.danger} />
        </Part>
      )}
      {state === 'charge' && (
        <>
          <Part clock={clock} anim={(s) => { 'worklet'; return { transform: [{ scaleX: 0.15 + 0.85 * Math.min(1, frac(s, 2.6) / 0.8) }] }; }} origin={[152, 34]}>
            <Rect x={152} y={28} width={30} height={12} rx={2.5} fill={crayons.grass} />
          </Part>
          <Part clock={clock} anim={(s) => { 'worklet'; return { opacity: 0.675 + 0.325 * sine(s, 1.3) }; }}>
            <Path d="M170 22 L160 36 h8 l-4 12 L176 32 h-8 Z" fill={c.accent} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
          </Part>
        </>
      )}
      {state === 'low' && (
        <Part clock={clock} anim={(s) => { 'worklet'; return { opacity: frac(s, 1) < 0.5 ? 1 : 0.2 }; }}>
          <Rect x={152} y={28} width={6} height={12} rx={2} fill={c.danger} />
        </Part>
      )}
      {state === 'learn' &&
        ['M120 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z', 'M182 84 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z'].map((d, i) => (
          <Part clock={clock} key={d} anim={(s) => { 'worklet'; const v = Math.max(0, Math.sin(frac(s, 1.4, i * 0.7) * Math.PI)); return { opacity: v, transform: [{ scale: 0.4 + 0.6 * v }] }; }} origin={i ? [182, 92] : [120, 41]}>
            <Path d={d} fill={c.accent} />
          </Part>
        ))}
      {state === 'offline' && (
        <Part clock={clock} anim={(s) => { 'worklet'; return { transform: [{ rotate: `${10 * sine(s, 1.6)}deg` }] }; }} origin={[162, 48]}>
          <SvgText x={150} y={62} fontSize={40} fontFamily={fonts['800']} fill={c.accent}>
            ?
          </SvgText>
        </Part>
      )}
    </View>
  );
});

/** Bewegte Ebene über die ganze Fläche; origin in Zeichenkoordinaten (0..200). */
function Layer({ clock, anim, origin = [100, 100], children }: { clock: SharedValue<number>; anim?: Anim; origin?: [number, number]; children: ReactNode }) {
  const style = useAnimatedStyle(() => (anim ? anim(clock.value) : {}));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: `${origin[0] / 2}% ${origin[1] / 2}%` }, style]}>
      {children}
    </Animated.View>
  );
}

function Part({ children, ...rest }: { clock: SharedValue<number>; anim?: Anim; origin?: [number, number]; children: ReactNode }) {
  return (
    <Layer {...rest}>
      <Svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: 'visible' }}>
        {children}
      </Svg>
    </Layer>
  );
}
