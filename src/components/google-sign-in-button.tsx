import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import Svg, { Path } from 'react-native-svg';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export default function GoogleSignInButton({
  onSignedIn,
  variant = 'default',
}: {
  onSignedIn: (user: User) => Promise<void> | void;
  variant?: 'default' | 'onboarding';
}) {
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const signIn = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Google sign-in is unavailable until Supabase is configured.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
      if (!data.url) throw new Error('Google sign-in could not be started. Try again.');

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success') return;

      const callback = new URL(result.url);
      const callbackParams = new URLSearchParams(callback.hash.replace(/^#/, ''));
      const errorDescription = callback.searchParams.get('error_description')
        ?? callbackParams.get('error_description');
      if (errorDescription) throw new Error(errorDescription);

      const code = callback.searchParams.get('code') ?? callbackParams.get('code');
      if (code) {
        const { data: sessionData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) throw exchangeError;
        if (!sessionData.user) throw new Error('Google sign-in did not return an account.');
        await onSignedIn(sessionData.user);
        return;
      }

      const accessToken = callbackParams.get('access_token') ?? callback.searchParams.get('access_token');
      const refreshToken = callbackParams.get('refresh_token') ?? callback.searchParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) throw sessionError;
        if (!sessionData.user) throw new Error('Google sign-in did not return an account.');
        await onSignedIn(sessionData.user);
        return;
      }

      throw new Error('Google sign-in did not complete. Please try again.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.wrap, variant === 'onboarding' && styles.onboardingWrap]}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={signIn} style={[styles.button, variant === 'onboarding' && styles.onboardingButton, busy && styles.busy]}>
        {busy ? <ActivityIndicator color="#292B2D" /> : <>
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <Path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <Path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </Svg>
          <Text style={styles.label}>Sign in with Google</Text>
        </>}
      </Pressable>
      {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  onboardingWrap: { marginBottom: 0 },
  button: { minHeight: 52, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE3DA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11 },
  onboardingButton: { minHeight: 44, borderRadius: 999, gap: 8, borderColor: '#EAE3DC' },
  busy: { opacity: 0.7 },
  googleMark: { color: '#4285F4', fontSize: 18, fontWeight: '900' },
  label: { color: '#292B2D', fontSize: 14, lineHeight: 18, fontWeight: '600', fontFamily: 'InterSemiBold' },
  error: { color: '#A33D36', fontSize: 12, lineHeight: 18, marginTop: 9 },
});
