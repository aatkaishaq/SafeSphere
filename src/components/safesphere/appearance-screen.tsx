import { Pressable, StyleSheet, Text, View } from 'react-native';

import { themePalettes, useSafeSphereDemo, type ThemeName } from './state';
import { BrandHeader, goTo, Heading, ScreenPage, Surface } from './ui';

const options: { name: ThemeName; title: string; detail: string; swatch: string }[] = [
  { name: 'dark', title: 'Dark', detail: 'Navy tones', swatch: '#263B59' },
  { name: 'light', title: 'Light', detail: 'Clean and bright', swatch: '#DEE6EF' },
  { name: 'pink', title: 'Pink', detail: 'Soft pink tones', swatch: '#F2B2C9' },
];

export function AppearanceScreen() {
  const { theme, setTheme, palette } = useSafeSphereDemo();

  return (
    <ScreenPage>
      <BrandHeader back onBack={() => goTo('profile', true)} />
      <Heading title="Appearance" subtitle="Choose the colors that feel right for you." />
      <View style={styles.options}>
        {options.map((option) => {
          const selected = theme === option.name;
          const optionPalette = themePalettes[option.name];
          return (
            <Pressable
              key={option.name}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setTheme(option.name)}>
              <Surface style={[styles.card, { backgroundColor: optionPalette.background, borderColor: selected ? palette.teal : optionPalette.border }]}>
                <View style={[styles.preview, { backgroundColor: option.swatch }]} />
                <View style={styles.row}>
                  <View>
                    <Text style={[styles.title, { color: optionPalette.text }]}>{option.title}</Text>
                    <Text style={[styles.detail, { color: optionPalette.muted }]}>{option.detail}</Text>
                  </View>
                  {selected ? <View style={[styles.selected, { backgroundColor: palette.teal }]}><Text style={styles.check}>✓</Text></View> : null}
                </View>
              </Surface>
            </Pressable>
          );
        })}
      </View>
    </ScreenPage>
  );
}

const styles = StyleSheet.create({
  options: { gap: 14, marginTop: 22 },
  card: { padding: 14, borderWidth: 2, borderRadius: 18 },
  preview: { height: 68, borderRadius: 12, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 19, fontWeight: '700' },
  detail: { marginTop: 7, fontSize: 14 },
  selected: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  check: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
});
