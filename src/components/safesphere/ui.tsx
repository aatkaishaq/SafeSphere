import { Image } from 'expo-image';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSafeSphereDemo } from './state';
import { UserAvatar } from './user-avatar';

export const colors = {
  background: '#EEF2F4',
  white: '#FFFFFF',
  navy: '#091321',
  text: '#172433',
  muted: '#6E7D8F',
  teal: '#0A8785',
  paleTeal: '#DDF3EF',
  paleBlue: '#E8F1FA',
  paleRed: '#FFF0EF',
  red: '#D9353E',
  border: '#DCE4EA',
  map: '#EAF2EE',
  green: '#138A78',
};

export function goTo(path: string, replace = false) {
  const href = `/${path}` as Href;
  if (replace) router.replace(href);
  else router.push(href);
}

export function goBack(fallback = 'home') {
  if (router.canGoBack()) router.back();
  else goTo(fallback, true);
}

export function ScreenPage({
  children,
  tabs = false,
  activeTab = 'home',
  statusBarStyle = 'dark',
  backgroundColor,
  scrollBackgroundColor,
  contentStyle,
}: {
  children: ReactNode;
  tabs?: boolean;
  activeTab?: string;
  statusBarStyle?: 'dark' | 'light';
  backgroundColor?: string;
  scrollBackgroundColor?: string;
  contentStyle?: object;
}) {
  const { palette } = useSafeSphereDemo();
  const pageBackground = backgroundColor ?? palette.background;
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: pageBackground }]} edges={['top', 'left', 'right']}>
      <StatusBar style={statusBarStyle === 'dark' && backgroundColor === undefined ? palette.statusBarStyle : statusBarStyle} />
      <ScrollView
        style={{ backgroundColor: scrollBackgroundColor ?? pageBackground }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, tabs && styles.pageWithTabs, contentStyle]}>
        {children}
      </ScrollView>
      {tabs && <BottomNavigation active={activeTab} />}
    </SafeAreaView>
  );
}

export function BrandHeader({
  back = false,
  onBack,
  showProfileAction = false,
  showAccent = true,
  card = false,
}: {
  back?: boolean;
  onBack?: () => void;
  showProfileAction?: boolean;
  showAccent?: boolean;
  card?: boolean;
}) {
  const { palette, profile } = useSafeSphereDemo();
  return (
    <View
      style={[
        styles.brandHeader,
        card && [styles.brandHeaderCard, { backgroundColor: palette.white, borderColor: palette.border }],
      ]}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack ?? (() => goBack())}
          style={styles.headerBack}>
          <Text style={[styles.backGlyph, { color: palette.heading }]}>‹</Text>
        </Pressable>
      ) : null}
      <View style={styles.brandLockup}>
        <SymbolView
          name={{ ios: 'shield.fill', android: 'shield', web: 'shield' }}
          size={22}
          tintColor={palette.teal}
          style={styles.brandMark}
          accessibilityLabel="SafeSphere shield"
        />
        <Text style={[styles.brandText, { color: palette.heading }]}>SafeSphere</Text>
      </View>
      {showProfileAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => goTo('profile', true)}
          style={({ pressed }) => [styles.profileAction, pressed && styles.pressed]}>
          <UserAvatar name={profile.name} photoUri={profile.photoUri} size={34} />
        </Pressable>
      ) : showAccent ? (
        <View style={[styles.brandDot, { backgroundColor: palette.teal }]} />
      ) : null}
    </View>
  );
}

export function Heading({
  title,
  subtitle,
  back = false,
  onBack,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
}) {
  const { palette } = useSafeSphereDemo();
  return (
    <View style={styles.headingBlock}>
      <View style={styles.headingRow}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => goBack())}
            style={styles.headingBack}>
            <Text style={[styles.backGlyph, { color: palette.heading }]}>‹</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.headingTitle, back && styles.headingTitleWithBack, { color: palette.heading }]}>{title}</Text>
      </View>
      {subtitle ? <Text style={[styles.headingSubtitle, { color: palette.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  tone = 'navy',
  outline = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: 'navy' | 'teal' | 'red';
  outline?: boolean;
  disabled?: boolean;
}) {
  const { palette } = useSafeSphereDemo();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline ? [styles.outlineButton, { backgroundColor: palette.white, borderColor: tone === 'red' ? palette.red : palette.teal }] : { backgroundColor: tone === 'teal' ? palette.teal : tone === 'red' ? palette.red : palette.navy },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text
        style={[
          styles.buttonText,
          outline ? { color: tone === 'red' ? palette.red : palette.teal } : { color: '#FFFFFF' },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { palette } = useSafeSphereDemo();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.linkButton}>
      <Text style={[styles.linkText, { color: palette.teal }]}>{label}</Text>
    </Pressable>
  );
}

export function Surface({ children, style }: { children: ReactNode; style?: object }) {
  const { palette } = useSafeSphereDemo();
  return <View style={[styles.surface, { backgroundColor: palette.white, borderColor: palette.border }, style]}>{children}</View>;
}

export function Field({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType,
  multiline = false,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
}) {
  const { palette } = useSafeSphereDemo();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label.toUpperCase()}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={secureTextEntry || keyboardType === 'email-address' || keyboardType === 'phone-pad' ? 'none' : 'sentences'}
        autoCorrect={!secureTextEntry && keyboardType !== 'email-address' && keyboardType !== 'phone-pad'}
        multiline={multiline}
        style={[styles.fieldInput, { backgroundColor: palette.white, borderColor: palette.border, color: palette.text }, multiline && styles.multilineInput]}
      />
    </View>
  );
}

export function Badge({ label, tone = 'teal' }: { label: string; tone?: 'teal' | 'red' | 'gray' }) {
  const { palette } = useSafeSphereDemo();
  return (
    <View style={[styles.badge, { backgroundColor: tone === 'red' ? palette.paleRed : tone === 'gray' ? palette.background : palette.paleTeal }]}>
      <Text style={[styles.badgeText, { color: tone === 'red' ? palette.red : tone === 'gray' ? palette.muted : palette.teal }]}>
        {label}
      </Text>
    </View>
  );
}

export function RouteArtwork({ style, variant = 'preview' }: { style?: object; variant?: 'preview' | 'full' }) {
  const { palette } = useSafeSphereDemo();
  const full = variant === 'full';
  const horizontalPositions = full ? ['3%', '8.5%', '14%', '19.5%', '25%'] : ['10%', '26.5%', '43%', '59.5%', '76%'];
  return (
    <View style={[styles.routeArtFrame, full ? styles.fullRouteArtFrame : styles.previewRouteArtFrame, { backgroundColor: palette.map }, style]}>
      {horizontalPositions.map((top) => <View key={`h-${top}`} style={[styles.mapRoadHorizontal, { top, backgroundColor: palette.mapRoad }]} />)}
      {[9, 28, 47, 66].map((left) => (
        <View key={`v-${left}`} style={[styles.mapRoadVertical, full ? styles.fullMapRoadVertical : styles.previewMapRoadVertical, { left: `${left}%`, backgroundColor: palette.mapRoad }]} />
      ))}
      <View style={[styles.mapPark, full ? styles.fullMapPark : styles.previewMapPark, { left: full ? '79%' : '76%', backgroundColor: palette.mapPark }]} />
      <Image
        source={require('@/assets/route-vector.svg')}
        style={[styles.routeVector, full ? styles.fullRouteVector : styles.previewRouteVector]}
        contentFit="contain"
        accessibilityLabel="Map route from your starting point to the destination"
      />
    </View>
  );
}

function BottomNavigation({ active }: { active: string }) {
  const { palette } = useSafeSphereDemo();
  const insets = useSafeAreaInsets();
  const items: { key: string; label: string; symbol: SymbolViewProps['name']; path: string }[] = [
    { key: 'home', label: 'Home', symbol: { ios: 'house.fill', android: 'home', web: 'home' }, path: 'home' },
    { key: 'journeys', label: 'Journeys', symbol: { ios: 'map.fill', android: 'route', web: 'route' }, path: 'history' },
    { key: 'safety', label: 'Safety', symbol: { ios: 'shield.fill', android: 'shield', web: 'shield' }, path: 'contacts' },
    { key: 'profile', label: 'Profile', symbol: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, path: 'profile' },
  ];

  return (
    <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: palette.white, borderTopColor: palette.border }]}>
      {items.map((item) => {
        const selected = item.key === active;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={`${item.label} tab`}
            accessibilityState={{ selected }}
            onPress={() => goTo(item.path, true)}
            style={styles.navItem}>
            <SymbolView
              name={item.symbol}
              size={selected ? 25 : 24}
              tintColor={selected ? palette.teal : palette.muted}
              style={styles.navIcon}
              accessibilityLabel={`${item.label} icon`}
            />
            <Text style={[styles.navLabel, { color: selected ? palette.teal : palette.muted }, selected && styles.navSelected]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  page: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 28 },
  pageWithTabs: { paddingBottom: 98 },
  brandHeader: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 },
  brandHeaderCard: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 15, borderWidth: 1 },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandMark: { width: 22, height: 22 },
  brandText: { color: colors.navy, fontSize: 14, fontWeight: '700', letterSpacing: 0.1 },
  brandDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.teal, marginLeft: 'auto', marginRight: 2 },
  profileAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto', borderRadius: 22 },
  headerBack: { width: 28, height: 30, justifyContent: 'center', marginRight: 8 },
  backGlyph: { color: colors.navy, fontSize: 30, lineHeight: 32 },
  headingBlock: { marginTop: 18 },
  headingRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center' },
  headingBack: { width: 28, height: 34, justifyContent: 'center', marginRight: 4 },
  headingTitle: { flex: 1, color: colors.navy, fontSize: 26, fontWeight: '700', lineHeight: 32 },
  headingTitleWithBack: { fontSize: 24 },
  headingSubtitle: { marginTop: 2, color: colors.muted, fontSize: 13, lineHeight: 19 },
  button: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  navyButton: { backgroundColor: colors.navy },
  tealButton: { backgroundColor: colors.teal },
  redButton: { backgroundColor: colors.red },
  outlineButton: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.teal },
  buttonText: { fontSize: 14, fontWeight: '700' },
  whiteText: { color: colors.white },
  tealText: { color: colors.teal },
  redText: { color: colors.red },
  grayText: { color: colors.muted },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.5 },
  linkButton: { minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  linkText: { color: colors.teal, fontSize: 12, fontWeight: '700' },
  surface: { backgroundColor: colors.white, borderRadius: 14, borderWidth: 1, borderColor: '#E7EDF0', padding: 16 },
  fieldGroup: { gap: 8 },
  fieldLabel: { marginLeft: 4, color: colors.text, fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  fieldInput: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.white, paddingHorizontal: 14, color: colors.text, fontSize: 14 },
  multilineInput: { minHeight: 76, paddingTop: 12, textAlignVertical: 'top' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10 },
  badgeTeal: { backgroundColor: colors.paleTeal },
  badgeRed: { backgroundColor: colors.paleRed },
  badgeGray: { backgroundColor: '#EEF2F5' },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  routeArtFrame: { overflow: 'hidden', backgroundColor: '#EBF2ED' },
  previewRouteArtFrame: { height: 238, borderRadius: 18 },
  fullRouteArtFrame: { height: 740, borderRadius: 0 },
  mapRoadHorizontal: { position: 'absolute', left: '3.5%', width: '93%', height: 2, backgroundColor: '#D1DED9' },
  mapRoadVertical: { position: 'absolute', top: 12, width: 2, backgroundColor: '#D1DED9' },
  previewMapRoadVertical: { height: 214 },
  fullMapRoadVertical: { height: 716 },
  mapPark: { position: 'absolute', width: 55, borderRadius: 9, backgroundColor: '#D1E8D1' },
  previewMapPark: { top: 18, height: 48 },
  fullMapPark: { top: 18, height: 48 },
  routeVector: { position: 'absolute', width: 230, height: 120 },
  previewRouteVector: { left: '5.2%', top: 15 },
  fullRouteVector: { left: 18, top: 15 },
  bottomNav: { position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 70, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start', paddingTop: 9, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: '#E8EDF0' },
  navItem: { flex: 1, alignItems: 'center', gap: 3 },
  navIcon: { width: 26, height: 26 },
  navLabel: { color: '#A7B2BD', fontSize: 9, lineHeight: 13 },
  navSelected: { fontWeight: '700' },
});
