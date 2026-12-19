import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { User } from '@supabase/supabase-js';
import GoogleSignInButton from './google-sign-in-button';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Answers } from '../types/profile';

const C = { ink: '#292B2D', muted: '#77746F', accent: '#B94F3C', pale: '#FCE8E1', line: '#EAE3DA', white: '#FFFFFF' };

export default function AccountAccess({
  profile,
  onProfileChange,
  onDone,
  createProfileIfMissing = true,
}: {
  profile: Answers;
  onProfileChange: (profile: Answers) => void;
  onDone: (email: string | null, profile: Answers) => void;
  createProfileIfMissing?: boolean;
}) {
  const [email, setEmail] = useState(profile.email ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const signIn = async () => {
    if (!email.includes('@') || !password) {
      setErrorMessage('Enter the email and password for your account.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Account access is unavailable. Check the Supabase settings in your local .env file.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      if (!data.user) throw new Error('Could not sign in. Please try again.');
      if (profile.email && profile.email.toLowerCase() !== (data.user.email ?? '').toLowerCase()) {
        await supabase.auth.signOut();
        throw new Error('This device has a workout profile for a different email. Sign in with that email to sync its data.');
      }

      const { data: savedProfile, error: readError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();
      if (readError) throw readError;

      let nextProfile: Answers;
      if (savedProfile) {
        nextProfile = {
          gender: savedProfile.gender ?? profile.gender,
          goal: savedProfile.fitness_goal ?? profile.goal,
          height: savedProfile.height_cm == null ? profile.height : String(savedProfile.height_cm),
          weight: savedProfile.current_weight_kg == null ? profile.weight : String(savedProfile.current_weight_kg),
          birthYear: savedProfile.birth_year == null ? profile.birthYear : String(savedProfile.birth_year),
          targetWeight: savedProfile.target_weight_kg == null ? profile.targetWeight : String(savedProfile.target_weight_kg),
          level: savedProfile.fitness_level ?? profile.level,
          frequency: savedProfile.workouts_per_week == null ? profile.frequency : `${savedProfile.workouts_per_week} days a week`,
          accountName: savedProfile.display_name ?? profile.accountName,
          email: data.user.email ?? profile.email,
        };
      } else {
        if (!createProfileIfMissing) {
          throw new Error('No saved profile was found for this account. Continue onboarding on the device where your answers are saved.');
        }
        const { error: writeError } = await supabase.from('profiles').upsert({
          id: data.user.id,
          display_name: profile.accountName ?? null,
          gender: profile.gender || null,
          birth_year: Number(profile.birthYear),
          height_cm: Number(profile.height),
          current_weight_kg: Number(profile.weight),
          target_weight_kg: Number(profile.targetWeight),
          fitness_goal: profile.goal || null,
          fitness_level: profile.level || null,
          workouts_per_week: Number(profile.frequency.match(/\d+/)?.[0] ?? 0),
        }, { onConflict: 'id' });
        if (writeError) throw writeError;
        nextProfile = { ...profile, email: data.user.email ?? profile.email };
      }

      onProfileChange(nextProfile);
      onDone(data.user.email ?? null, nextProfile);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async (user: User) => {
    if (!supabase) return;
    if (profile.email && profile.email.toLowerCase() !== (user.email ?? '').toLowerCase()) {
      await supabase.auth.signOut();
      throw new Error('This device has a workout profile for a different email. Continue with that Google account.');
    }

    const { data: savedProfile, error: readError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    if (readError) throw readError;

    let nextProfile: Answers;
    if (savedProfile) {
      nextProfile = {
        gender: savedProfile.gender ?? profile.gender,
        goal: savedProfile.fitness_goal ?? profile.goal,
        height: savedProfile.height_cm == null ? profile.height : String(savedProfile.height_cm),
        weight: savedProfile.current_weight_kg == null ? profile.weight : String(savedProfile.current_weight_kg),
        birthYear: savedProfile.birth_year == null ? profile.birthYear : String(savedProfile.birth_year),
        targetWeight: savedProfile.target_weight_kg == null ? profile.targetWeight : String(savedProfile.target_weight_kg),
        level: savedProfile.fitness_level ?? profile.level,
        frequency: savedProfile.workouts_per_week == null ? profile.frequency : `${savedProfile.workouts_per_week} days a week`,
        accountName: savedProfile.display_name ?? String(user.user_metadata.full_name ?? user.user_metadata.name ?? profile.accountName ?? ''),
        email: user.email ?? profile.email,
      };
    } else {
      if (!createProfileIfMissing) {
        throw new Error('No saved profile was found for this Google account. Use the account you used during onboarding.');
      }
      const displayName = String(user.user_metadata.full_name ?? user.user_metadata.name ?? profile.accountName ?? '');
      const { error: writeError } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: displayName || null,
        gender: profile.gender || null,
        birth_year: Number(profile.birthYear) || null,
        height_cm: Number(profile.height) || null,
        current_weight_kg: Number(profile.weight) || null,
        target_weight_kg: Number(profile.targetWeight) || null,
        fitness_goal: profile.goal || null,
        fitness_level: profile.level || null,
        workouts_per_week: Number(profile.frequency.match(/\d+/)?.[0] ?? 0),
      }, { onConflict: 'id' });
      if (writeError) throw writeError;
      nextProfile = { ...profile, accountName: displayName, email: user.email ?? profile.email };
    }

    onProfileChange(nextProfile);
    onDone(user.email ?? null, nextProfile);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>ACCOUNT BACKUP</Text>
      <Text style={styles.title}>Sign in to sync</Text>
      <Text style={styles.copy}>Use the email and password you chose during setup. Your workout profile and progress can then follow your account.</Text>
      <GoogleSignInButton onSignedIn={signInWithGoogle} />
      <View style={styles.separator}><View style={styles.separatorLine} /><Text style={styles.separatorText}>OR SIGN IN WITH EMAIL</Text><View style={styles.separatorLine} /></View>
      <Text style={styles.label}>Email address</Text>
      <TextInput autoCapitalize="none" autoCorrect={false} keyboardType="email-address" onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#9B938B" style={styles.input} value={email} />
      <Text style={styles.label}>Password</Text>
      <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={setPassword} placeholder="Your password" placeholderTextColor="#9B938B" secureTextEntry style={styles.input} value={password} />
      {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={signIn} style={[styles.button, busy && styles.buttonBusy]}>
        {busy ? <ActivityIndicator color={C.white} /> : <Text style={styles.buttonText}>Sign in</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 20 },
  eyebrow: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  title: { color: C.ink, fontSize: 25, lineHeight: 31, fontWeight: '800' },
  copy: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 8, marginBottom: 15 },
  label: { color: C.ink, fontSize: 12, fontWeight: '700', marginTop: 11, marginBottom: 7 },
  input: { height: 50, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, color: C.ink, backgroundColor: '#FFFCF8', fontSize: 14 },
  error: { color: '#A33D36', fontSize: 12, lineHeight: 18, marginTop: 12 },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 7 },
  separatorLine: { flex: 1, height: 1, backgroundColor: C.line },
  separatorText: { color: C.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  button: { minHeight: 54, borderRadius: 16, backgroundColor: '#F08A72', alignItems: 'center', justifyContent: 'center', marginTop: 19 },
  buttonBusy: { opacity: 0.7 },
  buttonText: { color: C.ink, fontSize: 14, fontWeight: '800' },
});
