import { useSafeSphereDemo, type ThemePalette } from './state';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandHeader, Field, goTo, Heading, LinkButton, PrimaryButton, ScreenPage, Surface } from './ui';
import { getFriendlyAuthError } from '@/services/auth';

export function SignInScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { signIn, resetPassword } = useSafeSphereDemo();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const requestPasswordReset = async () => {
    if (!email.trim()) {
      Alert.alert('Password reset', 'Enter your email address above, then choose Forgot password again.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      Alert.alert('Check your email', 'If an account exists for that address, Firebase will send a password reset link.');
    } catch (error) {
      Alert.alert('Could not send reset email', getFriendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenPage>
      <BrandHeader showAccent={false} />
      <Heading title="Welcome back." subtitle="Sign in to continue your safer journeys." back />
      <View style={styles.form}>
        <Field label="Email address" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <Field label="Password" placeholder="Enter your password" value={password} onChangeText={setPassword} secureTextEntry />
        <LinkButton
          label="Forgot password?"
          onPress={requestPasswordReset}
        />
        <PrimaryButton
          label={busy ? 'Signing in…' : 'Sign in'}
          disabled={busy}
          onPress={async () => {
            if (!email.trim() || !password) {
              Alert.alert('Enter your details', 'Add your email address and password to continue.');
              return;
            }
            setBusy(true);
            try {
              await signIn(email, password);
              goTo('home', true);
            } catch (error) {
              Alert.alert('Could not sign in', getFriendlyAuthError(error));
            } finally {
              setBusy(false);
            }
          }}
        />
        <View style={styles.promptRow}>
          <Text style={styles.promptText}>New to SafeSphere?</Text>
          <LinkButton label="Create account" onPress={() => goTo('create-account')} />
        </View>
        <Surface style={styles.privacyCard}>
          <Text style={styles.privacyTitle}>Your privacy matters</Text>
          <Text style={styles.privacyCopy}>Your account and journey data stay protected.</Text>
        </Surface>
      </View>
    </ScreenPage>
  );
}

export function CreateAccountScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { profile, registerAccount } = useSafeSphereDemo();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password || !confirmation) {
      Alert.alert('Complete the form', 'Fill in each field to create your account.');
      return;
    }
    if (password !== confirmation) {
      Alert.alert('Passwords do not match', 'Enter the same password in both password fields.');
      return;
    }
    if (!accepted) {
      Alert.alert('Please agree to continue', 'Review and accept the Terms of Service and Privacy Policy.');
      return;
    }
    setBusy(true);
    try {
      await registerAccount({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUri: profile.photoUri,
      }, password);
      goTo('home', true);
    } catch (error) {
      Alert.alert('Could not create account', getFriendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenPage>
      <BrandHeader showAccent={false} />
      <Heading title="Create your account." subtitle="A few details to get your safety circle started." back />
      <View style={styles.formCompact}>
        <Field label="Full name" placeholder="Your full name" value={name} onChangeText={setName} />
        <Field label="Email address" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <Field label="Phone number" placeholder="+92 3XX XXXXXXX" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Field label="Password" placeholder="Create a password" value={password} onChangeText={setPassword} secureTextEntry />
        <Field label="Confirm password" placeholder="Re-enter your password" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted((value) => !value)} style={styles.consentRow}>
          <View style={[styles.checkbox, accepted && styles.checkboxChecked]}>
            {accepted ? <Text style={styles.checkboxTick}>✓</Text> : null}
          </View>
          <Text style={styles.consentText}>I agree to the Terms of Service and Privacy Policy.</Text>
        </Pressable>
        <PrimaryButton label={busy ? 'Creating account…' : 'Create account'} disabled={busy} onPress={submit} />
        <View style={styles.promptRow}>
          <Text style={styles.promptText}>Already have an account?</Text>
          <LinkButton label="Sign in" onPress={() => goTo('sign-in')} />
        </View>
      </View>
    </ScreenPage>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
  form: { marginTop: 44, gap: 14 },
  formCompact: { marginTop: 32, gap: 13 },
  promptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 4 },
  promptText: { color: palette.muted, fontSize: 12 },
  privacyCard: { marginTop: 12, backgroundColor: palette.paleTeal, borderColor: palette.paleTeal, paddingVertical: 12 },
  privacyTitle: { color: palette.text, fontSize: 12, fontWeight: '700' },
  privacyCopy: { marginTop: 3, color: palette.muted, fontSize: 11 },
  consentRow: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 16, height: 16, borderRadius: 3, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: palette.teal, borderColor: palette.teal },
  checkboxTick: { color: palette.white, fontSize: 11, fontWeight: '700' },
  consentText: { flex: 1, color: palette.muted, fontSize: 10 },
});
}
