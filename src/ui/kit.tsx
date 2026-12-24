import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type ScrollViewInstance, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, FadeInDown, SlideInDown, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Icon, type IconName } from './Icon';
import { font, useTheme, type Theme } from './theme';
import { photoUri, tap } from '../services';
import { L } from '../store';

export const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const sizes = { xs: [12, 17], sm: [13.5, 20], md: [15.5, 23], lg: [18, 26], xl: [23, 32], xxl: [34, 43] } as const;
export function T({ children, v = 'md', w = 'r', c = 'ink', style, n, center }: { children: ReactNode; v?: keyof typeof sizes; w?: keyof typeof font; c?: keyof Theme; style?: StyleProp<TextStyle>; n?: number; center?: boolean }) {
  const t = useTheme(); const [fs, lh] = sizes[v];
  return <Text numberOfLines={n} maxFontSizeMultiplier={1.35} style={[{ fontFamily: font[w], fontSize: fs, lineHeight: lh, color: t[c] as string }, center && { textAlign: 'center' }, style]}>{children}</Text>;
}

/** Everything tappable: shrinks a little under the finger. */
export function Tap({ children, onPress, style, label, disabled, id, ...p }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; label?: string; id?: string }) {
  const k = useSharedValue(1); const a = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View style={[a, style, disabled && { opacity: 0.45 }]}>
      <Pressable {...p} testID={id} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={{ flexGrow: 1, justifyContent: 'center' }}
        onPressIn={() => { k.value = withTiming(0.97, { duration: 80 }); }} onPressOut={() => { k.value = withSpring(1, { damping: 18, stiffness: 320 }); }} onPress={e => { tap(); onPress?.(e); }}>{children}</Pressable>
    </Animated.View>
  );
}

export function Btn({ title, onPress, icon, kind = 'main', busy, disabled, style, id, small }: { title: string; onPress: () => void; icon?: IconName; kind?: 'main' | 'soft' | 'plain' | 'danger' | 'wa'; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; id?: string; small?: boolean }) {
  const t = useTheme(); const [bg, fg] = { main: [t.dark ? t.green : t.brand, t.onGreen], soft: [t.mint, t.onMint], plain: [t.sunk, t.ink], danger: [t.coralBg, t.coral], wa: ['#128C4A', '#FFFFFF'] }[kind];
  return (
    <Tap id={id} onPress={onPress} disabled={disabled || busy} style={[{ backgroundColor: bg, borderRadius: small ? 14 : 18, minHeight: small ? 44 : 56 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: small ? 14 : 18, paddingVertical: 8 }}>
        {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 18 : 21} color={fg} weight="bold" /> : null}
        <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: font.s, fontSize: small ? 14 : 16, lineHeight: small ? 21 : 24, color: fg, flexShrink: 1, textAlign: 'center' }}>{title}</Text>
      </View>
    </Tap>
  );
}
export function IconBtn({ name, onPress, label, bg, color, size = 46, id, weight = 'bold' }: { name: IconName; onPress: () => void; label: string; bg?: string; color?: string; size?: number; id?: string; weight?: 'bold' | 'regular' | 'fill' }) {
  const t = useTheme();
  return <Tap id={id} label={label} onPress={onPress} style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: bg ?? t.card }}><View style={{ alignItems: 'center' }}><Icon name={name} size={size * 0.46} color={color ?? t.ink} weight={weight} /></View></Tap>;
}

/** Fields inside a card need a darker fill to be seen. */
const InCard = createContext(false);
export const Card = ({ children, style, onPress, id }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; id?: string }) => {
  const t = useTheme(); const s: StyleProp<ViewStyle> = [{ backgroundColor: t.card, borderRadius: 24, padding: 16 }, style];
  return <InCard.Provider value>{onPress ? <Tap id={id} onPress={onPress} style={s}>{children}</Tap> : <View style={s}>{children}</View>}</InCard.Provider>;
};

export function Chip({ title, on, onPress, icon, id, count }: { title: string; on?: boolean; onPress: () => void; icon?: IconName; id?: string; count?: number }) {
  const t = useTheme(); const fg = on ? t.barInk : t.ink; const bg = on ? (t.dark ? '#24614A' : t.bar) : t.card;
  return (
    <Tap id={id} onPress={onPress} style={{ backgroundColor: bg, borderRadius: 15, minHeight: 44 }}>
      <View accessibilityState={{ selected: !!on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 15, paddingVertical: 8 }}>
        {icon ? <Icon name={icon} size={18} color={fg} weight="bold" /> : null}
        <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: on ? font.s : font.m, fontSize: 14.5, lineHeight: 22, color: fg }}>{title}</Text>
        {count ? <Text style={{ fontFamily: font.s, fontSize: 12.5, lineHeight: 20, color: on ? '#8FE8BF' : t.sub }}>{count}</Text> : null}
      </View>
    </Tap>
  );
}
export type Tone = 'coral' | 'amber' | 'green' | 'blue' | 'gray';
export function Pill({ text, tone = 'gray', icon }: { text: string; tone?: Tone; icon?: IconName }) {
  const t = useTheme(); const [bg, fg] = { coral: [t.coralBg, t.coral], amber: [t.amberBg, t.amber], green: [t.mint, t.onMint], blue: [t.blueBg, t.blue], gray: [t.sunk, t.sub] }[tone];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 }}>{icon ? <Icon name={icon} size={14} color={fg} weight="bold" /> : null}<Text maxFontSizeMultiplier={1.25} style={{ fontFamily: font.s, fontSize: 12.5, lineHeight: 19, color: fg }}>{text}</Text></View>;
}

export function Field({ label, value, onChange, error, big, right, hint, style, id, ...p }: { label?: string; value: string; onChange: (s: string) => void; error?: string; big?: boolean; right?: ReactNode; hint?: string; style?: StyleProp<ViewStyle>; id?: string } & Omit<TextInputProps, 'onChange' | 'value' | 'style'>) {
  const t = useTheme(); const [f, setF] = useState(false); const fill = useContext(InCard) ? t.sunk : t.card;
  return (
    <View style={style}>
      {label ? <T v="sm" w="m" c="sub" style={{ marginBottom: 6, marginLeft: 4 }}>{label}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: fill, borderRadius: 16, borderWidth: 1.5, borderColor: error ? t.coral : f ? t.green : fill, paddingRight: right ? 6 : 0 }}>
        <TextInput {...p} testID={id} accessibilityLabel={label || p.placeholder} value={value} onChangeText={onChange} onFocus={e => { setF(true); p.onFocus?.(e); }} onBlur={e => { setF(false); p.onBlur?.(e); }} placeholderTextColor={t.faint} selectionColor={t.green} maxFontSizeMultiplier={1.3}
          style={{ flex: 1, minHeight: p.multiline ? 88 : big ? 66 : 52, paddingHorizontal: 15, paddingVertical: p.multiline ? 13 : 8, fontFamily: big ? font.b : font.m, fontSize: big ? 27 : 16, color: t.ink, textAlignVertical: p.multiline ? 'top' : 'center', outlineWidth: 0 } as TextStyle} />
        {right}
      </View>
      {error ? <T v="sm" w="m" c="coral" style={{ marginTop: 5, marginLeft: 4 }}>{error}</T> : hint ? <T v="xs" c="sub" style={{ marginTop: 5, marginLeft: 4 }}>{hint}</T> : null}
    </View>
  );
}
export const MoneyField = (p: Omit<React.ComponentProps<typeof Field>, 'keyboardType'>) => { const { value, ...r } = p; return <Field placeholder="0" {...r} value={value} keyboardType="decimal-pad" onChange={s => p.onChange(s.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))} />; };

export function Toggle({ on, onChange, label, id }: { on: boolean; onChange: (b: boolean) => void; label: string; id?: string }) {
  const t = useTheme(); const k = useSharedValue(on ? 1 : 0); useEffect(() => { k.value = withSpring(on ? 1 : 0, { damping: 20, stiffness: 260 }); }, [on]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * 22 }] }));
  return <Pressable testID={id} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} hitSlop={10} onPress={() => { tap(); onChange(!on); }} style={{ width: 54, height: 32, borderRadius: 16, backgroundColor: on ? t.green : t.line, padding: 4 }}><Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }, a]} /></Pressable>;
}

/** Product or order picture, or a quiet drawing-free tile when there is none. */
const tint = (t: Theme, name: string) => { let h = 0; for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0; return [[t.mint, t.onMint], [t.amberBg, t.amber], [t.blueBg, t.blue], [t.coralBg, t.coral]][h % 4]; };
export function Thumb({ photo, size = 52, icon = 'Package', name }: { photo?: string; size?: number; icon?: IconName; name?: string }) {
  const t = useTheme(); const r = size * 0.32; const [bg, fg] = name ? tint(t, name) : [t.mint, t.onMint];
  return photo ? <Image source={{ uri: photoUri(photo) }} style={{ width: size, height: size, borderRadius: r, backgroundColor: t.sunk }} contentFit="cover" transition={120} />
    : <View style={{ width: size, height: size, borderRadius: r, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={size * 0.5} color={fg} weight="duotone" /></View>;
}
const initialOf = (s: string) => { const m = s.trim().match(/^\P{M}\p{M}*/u); return m ? m[0].toUpperCase() : '?'; };
export function Avatar({ name, size = 46 }: { name: string; size?: number }) {
  const t = useTheme(); const [bg, fg] = tint(t, name);
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Text allowFontScaling={false} style={{ fontFamily: font.b, fontSize: size * 0.4, lineHeight: size * 0.62, color: fg }}>{initialOf(name)}</Text></View>;
}
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
export const Head = ({ children, right }: { children: ReactNode; right?: ReactNode }) => <Row style={{ justifyContent: 'space-between', marginTop: 24, marginBottom: 11 }}><T v="lg" w="b">{children}</T>{right}</Row>;
export const Empty = ({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) => { const t = useTheme(); return (
  <View style={{ alignItems: 'center', paddingVertical: 34, paddingHorizontal: 18 }}><View style={{ width: 84, height: 84, borderRadius: 30, backgroundColor: t.mint, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] }}><Icon name={icon} size={42} color={t.onMint} weight="duotone" /></View>
    <T v="lg" w="b" center style={{ marginTop: 18 }}>{title}</T><T c="sub" center style={{ marginTop: 5 }}>{text}</T>{action ? <View style={{ marginTop: 18 }}>{action}</View> : null}</View>); };

/** A pushed screen: back button, title, scrolling body that stays above the keyboard, optional pinned footer. */
export function Page({ title, right, children, footer, onBack, closeIcon }: { title: string; right?: ReactNode; children: ReactNode; footer?: ReactNode; onBack?: () => void; closeIcon?: boolean }) {
  const t = useTheme(); const i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Row style={{ paddingTop: i.top + 8, paddingHorizontal: 18, paddingBottom: 10 }}>
        <IconBtn id="back" name={closeIcon ? 'X' : 'CaretLeft'} label={L('ආපහු', 'Back')} onPress={onBack ?? back} /><T v="lg" w="b" n={1} style={{ flex: 1 }}>{title}</T>{right}
      </Row>
      <KeyboardAwareScrollView bottomOffset={footer ? 110 : 40} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: footer ? 24 : i.bottom + 40, paddingTop: 6 }} style={{ flex: 1 }}>{children}</KeyboardAwareScrollView>
      {footer ? <View style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: Math.max(i.bottom, 12) + 4, backgroundColor: t.bg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>{footer}</View> : null}
    </View>
  );
}

/** Choices without typing (dates, menus). Forms with typing use sheet screens instead. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const t = useTheme(); const i = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel={L('වහන්න', 'Close')} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]} />
        <Animated.View entering={SlideInDown.duration(240)} style={{ backgroundColor: t.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 18, paddingTop: 12, paddingBottom: i.bottom + 18, maxHeight: '88%' }}>
          <View style={{ alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: t.line, marginBottom: 14 }} />
          {title ? <T v="lg" w="b" style={{ marginBottom: 14 }}>{title}</T> : null}{children}
        </Animated.View>
      </View>
    </Modal>
  );
}
/** Same look as Sheet, for a route that has text fields. The whole sheet rides up on the keyboard, so the field being typed in is always in view. */
export function SheetPage({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme(); const i = useSafeAreaInsets(); const scroll = useRef<ScrollViewInstance>(null); const y = useRef(0);
  useEffect(() => {
    const h = Keyboard.addListener('keyboardDidShow', e => { setTimeout(() => {
      const f = TextInput.State.currentlyFocusedInput(); if (!f) return;
      f.measureInWindow((_x, top, _w, height) => { const over = top + height + 16 - e.endCoordinates.screenY; if (over > 0) scroll.current?.scrollTo({ y: y.current + over, animated: true }); });
    }, 120); }); return () => h.remove();
  }, []);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', paddingTop: i.top + 16 }}>
      <Pressable accessibilityLabel={L('වහන්න', 'Close')} onPress={back} style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]} />
      <Animated.View entering={SlideInDown.duration(260)} style={{ backgroundColor: t.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, flexShrink: 1, overflow: 'hidden' }}>
        <Row style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 6 }}><T v="lg" w="b" style={{ flex: 1 }}>{title}</T><IconBtn id="close" name="X" label={L('වහන්න', 'Close')} size={42} onPress={back} /></Row>
        <ScrollView ref={scroll} onScroll={e => { y.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: i.bottom + 22 }}>{children}</ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// ---------- toast + confirm, shown above everything ----------
type ToastMsg = { text: string; undo?: () => void; bad?: boolean; key: number };
type Ask = { title: string; text?: string; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo?: () => void };
let showToast: (m: ToastMsg) => void = () => {}; let showAsk: (a: Ask) => void = () => {};
export const toast = (text: string, undo?: () => void) => showToast({ text, undo, key: Date.now() });
export const failed = (e?: unknown) => { if (e) console.warn(e); showToast({ text: L('ඒක කරන්න බැරි වුණා. ආයෙ උත්සාහ කරන්න.', "That didn't work. Please try again."), bad: true, key: Date.now() }); };
export const ask = (a: Ask) => showAsk(a);
/** Runs a save and says so if the phone refused it, instead of losing the entry quietly. */
export const attempt = (f: () => void) => { try { f(); return true; } catch (e) { failed(e); return false; } };

export function Overlays() {
  const t = useTheme(); const i = useSafeAreaInsets(); const [m, setM] = useState<ToastMsg | null>(null); const [a, setA] = useState<Ask | null>(null); const tm = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { showToast = x => { setM(x); clearTimeout(tm.current); tm.current = setTimeout(() => setM(null), x.undo ? 5500 : 3000); }; showAsk = setA; }, []);
  useEffect(() => { if (!a) return; const h = BackHandler.addEventListener('hardwareBackPress', () => { setA(null); return true; }); return () => h.remove(); }, [a]);
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {m ? (
        <Animated.View key={m.key} entering={FadeInDown.duration(200)} exiting={FadeOut.duration(150)} accessibilityLiveRegion="polite" style={{ position: 'absolute', bottom: i.bottom + 112, left: 18, right: 18, backgroundColor: m.bad ? '#8E2812' : t.dark ? '#24332C' : t.bar, borderRadius: 18, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, elevation: 8 }}>
          <Icon name={m.bad ? 'WarningCircle' : 'CheckCircle'} size={22} color={m.bad ? '#FFD9CE' : '#7FE3B4'} weight="fill" /><Text style={{ flex: 1, color: '#fff', fontFamily: font.m, fontSize: 14.5, lineHeight: 21 }}>{m.text}</Text>
          {m.undo ? <Pressable testID="undo" accessibilityRole="button" onPress={() => { m.undo!(); setM(null); }} style={{ padding: 10 }}><Text style={{ color: '#7FE3B4', fontFamily: font.b, fontSize: 14.5, lineHeight: 21 }}>{L('ආපහු', 'Undo')}</Text></Pressable> : null}
        </Animated.View>) : null}
      {a ? (
        <Animated.View entering={FadeIn.duration(140)} style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim, justifyContent: 'center', padding: 26 }]}>
          <View style={{ backgroundColor: t.bg, borderRadius: 30, padding: 22 }}>
            <T v="lg" w="b">{a.title}</T>{a.text ? <T c="sub" style={{ marginTop: 7 }}>{a.text}</T> : null}
            <View style={{ gap: 10, marginTop: 20 }}><Btn id="ask-yes" title={a.yes} kind={a.danger ? 'danger' : 'main'} onPress={() => { setA(null); a.onYes(); }} /><Btn id="ask-no" title={a.no ?? L('එපා', 'Cancel')} kind="plain" onPress={() => { setA(null); a.onNo?.(); }} /></View>
          </View>
        </Animated.View>) : null}
    </View>
  );
}
