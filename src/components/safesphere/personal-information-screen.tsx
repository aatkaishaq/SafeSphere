import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette } from './state';
import { BrandHeader, Field, goTo, Heading, PrimaryButton, ScreenPage, Surface } from './ui';
import { UserAvatar } from './user-avatar';
import { saveProfile } from '@/services/profiles';
import { authErrorMessage } from '@/services/auth';

export function PersonalInformationScreen() {
  const { palette, profile, setProfile, user } = useSafeSphereDemo();
  const styles = useMemo(() => createStyles(palette), [palette]);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [photoUri, setPhotoUri] = useState(profile.photoUri);

  const choosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled) return;
      const selectedPhoto = result.assets[0]?.uri;
      if (!selectedPhoto) {
        Alert.alert('Photo unavailable', 'Choose another image from your gallery.');
        return;
      }
      setPhotoUri(selectedPhoto);
    } catch (error) {
      console.error('Could not open the photo library.', error);
      Alert.alert('Could not select photo', 'Please try again or choose another image.');
    }
  };

  const save = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Add your details', 'Your name and email address are required.');
      return;
    }
    if (!user) { Alert.alert('Sign in required', 'Sign in to save profile changes.'); return; }
    const updated = { name: name.trim(), email: email.trim(), phone: phone.trim(), photoUri };
    try {
      await saveProfile(user.uid, updated);
      setProfile(updated);
      goTo('profile', true);
    } catch (error) { Alert.alert('Could not save profile', authErrorMessage(error)); }
  };

  return (
    <ScreenPage>
      <BrandHeader back onBack={() => goTo('profile', true)} />
      <Heading title="Edit profile" subtitle="Update your profile picture and personal details." />
      <Surface style={styles.formCard}>
        <View style={styles.fields}>
          <View style={styles.photoRow}>
            <UserAvatar name={name} photoUri={photoUri} size={68} />
            <View style={styles.photoActions}>
              <Text style={styles.photoTitle}>Profile picture</Text>
              <Pressable
                accessibilityRole="button"
                onPress={choosePhoto}
                style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}>
                <Text style={styles.photoButtonLabel}>{photoUri ? 'Replace picture' : 'Upload profile picture'}</Text>
              </Pressable>
              {photoUri ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove profile picture"
                  onPress={() => setPhotoUri(null)}
                  style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                  <Text style={styles.removeButtonLabel}>Remove picture</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          <Field label="Full name" placeholder="Enter your name" value={name} onChangeText={setName} />
          <Field label="Email address" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="Phone number (optional)" placeholder="Add your phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>
      </Surface>
      <Text style={styles.note}>Your details are saved to your account. Your selected photo is kept local and is not uploaded.</Text>
      <PrimaryButton label="Save changes" onPress={save} />
      <View style={styles.cancelSpacing}>
        <PrimaryButton label="Cancel" outline onPress={() => goTo('profile', true)} />
      </View>
    </ScreenPage>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
    formCard: { marginTop: 24, padding: 18 },
    fields: { gap: 18 },
    photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingBottom: 4 },
    photoActions: { flex: 1, alignItems: 'flex-start', gap: 5 },
    photoTitle: { color: palette.text, fontSize: 12, fontWeight: '700' },
    photoButton: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 8, backgroundColor: palette.paleTeal },
    photoButtonLabel: { color: palette.teal, fontSize: 11, fontWeight: '700' },
    removeButton: { minHeight: 28, justifyContent: 'center', paddingHorizontal: 4 },
    removeButtonLabel: { color: palette.red, fontSize: 10, fontWeight: '600' },
    pressed: { opacity: 0.75 },
    note: { marginTop: 14, marginBottom: 20, color: palette.muted, fontSize: 11, lineHeight: 16 },
    cancelSpacing: { marginTop: 10 },
  });
}
