import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Label, Page, Rule, TopBar } from '../../src/components/controls';
import { StepBar } from '../../src/components/StepBar';
import { FadeInUp, Float, SlapIn } from '../../src/motion';
import { continueWithProvider, isEmail, type Provider, sendEmailCode, verifyEmailCode } from '../../src/onboardingAuth';
import { useStore } from '../../src/store';
import { color, font, grid, palette, type } from '../../src/theme';

/** O1 · Sign up. Apple / Google / email code. `?mode=signin` for returning critics. */
export default function SignUp() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const signin = mode === 'signin';
  const { setEmail, finishOnboarding, list } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const titleSize = width < 360 ? 52 : 64;
  const [email, setEmailText] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<null | 'email' | 'code' | Provider>(null);
  const [error, setError] = useState<string | null>(null);

  const next = (addr: string | null) => {
    setEmail(addr);
    // A returning critic on this device skips the setup steps.
    if (signin && list.length > 0) {
      finishOnboarding();
      router.replace('/lists');
    } else {
      router.push('/onboarding/styles');
    }
  };

  const run = async (what: typeof busy, fn: () => Promise<void>) => {
    setError(null);
    setBusy(what);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Page>
      <TopBar back="Back" onBack={() => (sent ? setSent(false) : router.canGoBack() ? router.back() : router.replace('/'))} right={<Label>Step 1 of 4</Label>} />
      <StepBar step={1} of={4} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: grid.margin, paddingBottom: insets.bottom + 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 8 }}>
            <FadeInUp>
              <Text style={[type.displayXL, { fontSize: titleSize, lineHeight: titleSize * 0.9, letterSpacing: -titleSize * 0.055, color: color.text.primary }]}>
                {signin ? 'Welcome\nback.' : 'Join\nSecret\nMenu.'}
              </Text>
            </FadeInUp>
            <SlapIn delay={300} rotate={12}>
              <Float amplitude={4}>
                <Image source={require('../../assets/stickers/critics-club.png')} style={{ width: width < 360 ? 92 : 116, height: width < 360 ? 92 : 116 }} accessibilityLabel="Critics Club stamp" />
              </Float>
            </SlapIn>
          </View>
          <Text style={[type.body, { color: color.text.muted }]}>
            Rate what you eat and rank where you go, judged on what matters for each food.
          </Text>

          {!sent ? (
            <FadeInUp delay={120} style={{ gap: 12 }}>
              <Button title={busy === 'apple' ? 'Connecting…' : 'Continue with Apple'} disabled={!!busy} onPress={() => run('apple', async () => next((await continueWithProvider('apple')).email))} />
              <Button title={busy === 'google' ? 'Connecting…' : 'Continue with Google'} variant="secondary" disabled={!!busy} onPress={() => run('google', async () => next((await continueWithProvider('google')).email))} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 }}>
                <Rule weight={1.5} style={{ flex: 1 }} />
                <Label color={color.text.muted}>or</Label>
                <Rule weight={1.5} style={{ flex: 1 }} />
              </View>
              <View style={{ gap: 4 }}>
                <Label color={color.text.muted}>Email</Label>
                <TextInput
                  value={email}
                  onChangeText={setEmailText}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.grey}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  accessibilityLabel="Email"
                  returnKeyType="send"
                  onSubmitEditing={() => isEmail(email) && run('email', async () => { await sendEmailCode(email); setSent(true); })}
                  style={{ fontFamily: font.bold, fontSize: 22, color: color.text.primary, paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: palette.ink }}
                />
              </View>
              <Button
                title={busy === 'email' ? 'Sending…' : 'Email me a code'}
                variant="sticker"
                disabled={!isEmail(email) || !!busy}
                onPress={() => run('email', async () => { await sendEmailCode(email); setSent(true); })}
              />
            </FadeInUp>
          ) : (
            <FadeInUp style={{ gap: 12 }}>
              <Text style={[type.heading, { color: color.text.primary }]}>Check your email</Text>
              <Text style={[type.body, { color: color.text.muted }]}>We sent a 6-digit code to {email.trim()}.</Text>
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                placeholderTextColor={palette.stone}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                accessibilityLabel="6-digit code"
                autoFocus
                maxLength={6}
                style={{ fontFamily: font.black, fontSize: 44, letterSpacing: 10, color: color.text.primary, paddingVertical: 4, borderBottomWidth: 2, borderBottomColor: palette.ink }}
              />
              <Button
                title={busy === 'code' ? 'Checking…' : 'Continue'}
                disabled={code.length !== 6 || !!busy}
                onPress={() => run('code', async () => next((await verifyEmailCode(email, code)).email))}
              />
              <Text onPress={() => run('email', () => sendEmailCode(email))} accessibilityRole="button" style={[type.label, { color: color.text.accent }]}>
                Send a new code
              </Text>
            </FadeInUp>
          )}

          {busy && <ActivityIndicator color={palette.ink} />}
          {error && (
            <Text accessibilityRole="alert" style={[type.bodySmall, { color: color.text.accent }]}>
              {error}
            </Text>
          )}

          <Text style={[type.bodySmall, { color: color.text.muted }]}>
            No password needed. By continuing you agree to the Terms and Privacy Policy.
          </Text>
          <Text
            onPress={() => router.setParams({ mode: signin ? '' : 'signin' })}
            accessibilityRole="button"
            style={[type.label, { color: color.text.primary, marginTop: 8 }]}
          >
            {signin ? 'New here? Create an account' : 'Already rating? Sign in'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
