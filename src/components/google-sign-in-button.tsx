import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export default function GoogleSignInButton({
  onSignedIn,
}: {
  onSignedIn: (user: User) => Promise<void> | void;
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
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={signIn} style={[styles.button, busy && styles.busy]}>
        {busy ? <ActivityIndicator color="#292B2D" /> : <>
          <Text style={styles.googleMark}>G</Text>
          <Text style={styles.label}>Continue with Google</Text>
        </>}
      </Pressable>
      {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  button: { minHeight: 52, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE3DA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11 },
  busy: { opacity: 0.7 },
  googleMark: { color: '#4285F4', fontSize: 18, fontWeight: '900' },
  label: { color: '#292B2D', fontSize: 14, fontWeight: '700' },
  error: { color: '#A33D36', fontSize: 12, lineHeight: 18, marginTop: 9 },
});
