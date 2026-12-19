import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AccountAccess from '../components/account-access';
import GoogleSignInButton from '../components/google-sign-in-button';
import MainApp from '../components/main-app';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Answers } from '../types/profile';

const INK = '#292B2D';
const MUTED = '#77746F';
const ACCENT = '#B94F3C';
const PALE = '#FCE8E1';
const LINE = '#EAE3DA';
const SURFACE = '#FFFFFF';
const BACKGROUND = '#F7F3EC';
const TOTAL_STEPS = 6;

const initialAnswers: Answers = {
  gender: '',
  goal: '',
  height: '172',
  weight: '72.4',
  birthYear: '1996',
  targetWeight: '68.0',
  level: '',
  frequency: '',
};

function Choice({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}>
      <View style={styles.choiceCopy}>
        <Text style={styles.choiceTitle}>{title}</Text>
        {subtitle ? <Text style={styles.choiceSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={secureTextEntry || keyboardType === 'email-address' ? 'none' : 'words'}
        autoCorrect={false}
        keyboardType={keyboardType ?? 'default'}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9B938B"
        secureTextEntry={secureTextEntry}
        style={styles.input}
        value={value}
      />
    </View>
  );
}

export default function IndexScreen() {
  const [profile, setProfile] = useState<Answers | null>(null);
  const [startOnPremium, setStartOnPremium] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('home-workout-profile').then((raw) => {
      if (raw && active) setProfile(JSON.parse(raw) as Answers);
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  const completeOnboarding = (answers: Answers, showPremium = false) => {
    const savedProfile = { ...answers };
    setStartOnPremium(showPremium);
    setProfile(savedProfile);
    AsyncStorage.setItem('home-workout-profile', JSON.stringify(savedProfile)).catch(() => {});
  };
  const updateProfile = (answers: Answers) => {
    setProfile(answers);
    AsyncStorage.setItem('home-workout-profile', JSON.stringify(answers)).catch(() => {});
  };
  const resetProfile = () => {
    supabase?.auth.signOut().catch(() => {});
    setProfile(null);
    AsyncStorage.multiRemove(['home-workout-profile', 'home-workout-state']).catch(() => {});
  };
  if (!ready) return <SafeAreaView style={styles.safeArea}><View style={styles.loading}><ActivityIndicator color={ACCENT} /><Text style={styles.subtitle}>Loading your training plan…</Text></View></SafeAreaView>;
  return profile ? <MainApp profile={profile} onResetProfile={resetProfile} onProfileUpdate={updateProfile} startOnPremium={startOnPremium} /> : <OnboardingFlow onComplete={completeOnboarding} />;
}

function OnboardingFlow({ onComplete }: { onComplete: (profile: Answers, showPremium?: boolean) => void }) {
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const [profileSyncWarning, setProfileSyncWarning] = useState('');
  const [signInOpen, setSignInOpen] = useState(false);
  const [formError, setFormError] = useState('');

  const saveWithGoogle = async (user: import('@supabase/supabase-js').User) => {
    if (!supabase) throw new Error('Account setup is unavailable until Supabase is configured.');
    const displayName = String(user.user_metadata.full_name ?? user.user_metadata.name ?? name.trim() ?? '');
    const savedAnswers = { ...answers, accountName: displayName || 'Home Workout member', email: user.email ?? '' };
    const heightCm = Number(answers.height);
    const currentWeightKg = Number(answers.weight);
    const targetWeightKg = Number(answers.targetWeight);
    const birthYear = Number(answers.birthYear);
    const workoutsPerWeek = Number(answers.frequency.match(/\d+/)?.[0] ?? 0);
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      display_name: savedAnswers.accountName,
      gender: answers.gender,
      birth_year: birthYear,
      height_cm: heightCm,
      current_weight_kg: currentWeightKg,
      target_weight_kg: targetWeightKg,
      fitness_goal: answers.goal,
      fitness_level: answers.level,
      workouts_per_week: workoutsPerWeek,
    }, { onConflict: 'id' });
    if (error) throw error;
    await AsyncStorage.setItem('home-workout-profile', JSON.stringify(savedAnswers));
    setName(savedAnswers.accountName ?? '');
    setEmail(savedAnswers.email ?? '');
    setAnswers(savedAnswers);
    setConfirmationRequired(false);
    setComplete(true);
  };

  const update = (key: keyof Answers, value: string) =>
    setAnswers((current) => ({ ...current, [key]: value }));

  const selectedFrequency = useMemo(
    () => answers.frequency,
    [answers.frequency],
  );

  const canContinue = () => {
    if (step === 1) return Boolean(answers.gender);
    if (step === 2) return Boolean(answers.goal);
    if (step === 3)
      return Boolean(answers.height && answers.weight && answers.birthYear);
    if (step === 4) return Boolean(answers.targetWeight);
    if (step === 5) return Boolean(answers.level);
    return Boolean(answers.frequency);
  };

  const goNext = () => {
    if (!canContinue()) {
      setFormError('Choose an option to continue.');
      return;
    }
    setFormError('');
    setProfileSyncWarning('');
    setStep((current) => current + 1);
  };

  const saveProfile = async () => {
    if (!name.trim() || !email.includes('@') || password.length < 8) {
      setFormError('Enter your name, a valid email, and a password with at least 8 characters.');
      return;
    }
    setFormError('');
    if (!isSupabaseConfigured || !supabase) {
      setFormError('Account setup is unavailable. Check the Supabase settings in your local .env file.');
      return;
    }

    const heightCm = Number(answers.height);
    const currentWeightKg = Number(answers.weight);
    const targetWeightKg = Number(answers.targetWeight);
    const birthYear = Number(answers.birthYear);
    const workoutsPerWeek = Number(answers.frequency.match(/\d+/)?.[0] ?? 0);
    if (
      !Number.isFinite(heightCm) || heightCm <= 0 ||
      !Number.isFinite(currentWeightKg) || currentWeightKg <= 0 ||
      !Number.isFinite(targetWeightKg) || targetWeightKg <= 0 ||
      !Number.isInteger(birthYear) || birthYear < 1900 || birthYear > 2100 ||
      workoutsPerWeek < 0 || workoutsPerWeek > 7
    ) {
      setFormError('Check your height, weight, birth year, and workout frequency.');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: name.trim() } },
      });
      if (error) throw error;
      if (!data.user) throw new Error('Your account could not be created. Please try again.');

      setConfirmationRequired(!data.session);
      if (data.session) {
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: data.user.id,
          display_name: name.trim(),
          gender: answers.gender,
          birth_year: birthYear,
          height_cm: heightCm,
          current_weight_kg: currentWeightKg,
          target_weight_kg: targetWeightKg,
          fitness_goal: answers.goal,
          fitness_level: answers.level,
          workouts_per_week: workoutsPerWeek,
        }, { onConflict: 'id' });
        if (profileError) {
          setProfileSyncWarning('Your account was created, but your profile could not be backed up yet. You can continue using the app.');
        }
      }

      const savedAnswers = { ...answers, accountName: name.trim(), email: email.trim() };
      await AsyncStorage.setItem('home-workout-profile', JSON.stringify(savedAnswers)).catch(() => {});
      setAnswers(savedAnswers);
      setComplete(true);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not create your account. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    setFormError('');
    if (complete) {
      setComplete(false);
      return;
    }
    if (step > 1) setStep((current) => current - 1);
  };

  if (signInOpen) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" onPress={() => setSignInOpen(false)} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
          <Text style={styles.brand}>HOME<Text style={styles.brandAccent}>WORKOUT</Text></Text>
          <Text style={styles.stepLabel}>ACCOUNT</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <AccountAccess
            profile={initialAnswers}
            onProfileChange={() => {}}
            createProfileIfMissing={false}
            onDone={(_email, savedProfile) => onComplete(savedProfile)}
          />
          <Pressable accessibilityRole="button" onPress={() => setSignInOpen(false)} style={styles.previewLink}>
            <Text style={styles.previewText}>Back to onboarding</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const title = complete
    ? 'Make more of your plan'
    : step === TOTAL_STEPS + 1
        ? 'Create your account'
        : [
            'Tell us your gender',
            'What is your main fitness goal?',
            'Your height, weight & birth year',
            'What’s your target weight?',
            'What is your fitness level?',
            'How often would you like to work out?',
          ][step - 1];

  const subtitle = complete
    ? confirmationRequired
      ? 'Your profile is saved on this device. Confirm your email to turn on account sync. You can still start free today.'
      : profileSyncWarning
        ? `${profileSyncWarning} You can still continue with the free plan.`
        : 'Your 30-day Full Body Reset is ready. You can start free or explore Home Workout Pro.'
    : step === TOTAL_STEPS + 1
        ? 'Save your profile details and get ready for your 30-day Full Body Reset challenge.'
        : [
            'This helps us personalize your training and workout intensity.',
            'We’ll shape your 30-day plan around what matters to you.',
            'Used to personalize your workouts and progress estimates.',
            'Set a realistic goal and build steady progress over time.',
            'This sets your starting reps, rest times, and challenge progression.',
            'Pick a routine that fits your week. You can adjust it later.',
          ][step - 1];

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <View style={styles.topBar}>
          {(!complete || step > 1) && (
            <Pressable accessibilityRole="button" onPress={goBack} style={styles.backButton}>
              <Text style={styles.backText}>‹</Text>
            </Pressable>
          )}
          <Text style={styles.brand}>HOME<Text style={styles.brandAccent}>WORKOUT</Text></Text>
          <Text style={styles.stepLabel}>
              {complete ? 'YOUR PLANS' : step === TOTAL_STEPS + 1 ? 'FINAL' : `${step} / ${TOTAL_STEPS}`}
          </Text>
        </View>

        {!complete && step <= TOTAL_STEPS && (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.eyebrow}>
              {complete ? 'YOUR 30-DAY RESET IS READY' : step === TOTAL_STEPS + 1 ? 'FINAL STEP' : 'YOUR 30-DAY RESET'}
            </Text>
            <Text style={styles.heading}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          {complete ? (
            <View style={styles.offerCard}>
              <View style={styles.proBadge}><Text style={styles.proBadgeText}>HOME WORKOUT PRO</Text></View>
              <Text style={styles.offerTitle}>Go further with Pro</Text>
              <Text style={styles.offerIntro}>Unlock five extra 30-day challenges, all equipment-free:</Text>
              {[
                'Abs & Core Sculpt',
                'Weight Loss Burn',
                'Build Muscle',
                'Upper Body Strength',
                'Lower Body Power',
              ].map((benefit) => <View key={benefit} style={styles.benefitRow}><Text style={styles.benefitCheck}>✓</Text><Text style={styles.benefitText}>{benefit}</Text></View>)}
              <Text style={styles.offerNote}>Monthly, yearly, and lifetime options in ETB. Payments are coming soon; no charge will be made in this version.</Text>
            </View>
          ) : step === 1 ? (
            <View style={styles.options}>
              {['Male', 'Female', 'Other / Prefer not to answer'].map((item) => (
                <Choice key={item} title={item} selected={answers.gender === item} onPress={() => update('gender', item)} />
              ))}
            </View>
          ) : step === 2 ? (
            <View style={styles.options}>
              {[
                ['Build Muscle', 'Strength and bodyweight training'],
                ['Lose Weight', 'High-energy workouts and conditioning'],
                ['Full Body Fitness', 'Strength, cardio, and mobility'],
                ['Core & Abs', 'Posture, stability, and core endurance'],
              ].map(([item, detail]) => (
                <Choice key={item} title={item} subtitle={detail} selected={answers.goal === item} onPress={() => update('goal', item)} />
              ))}
            </View>
          ) : step === 3 ? (
            <View style={styles.formCard}>
              <View style={styles.unitPill}><Text style={styles.unitText}>METRIC  ·  CM / KG</Text></View>
              <View style={styles.twoFields}>
                <View style={styles.halfField}><Field label="Height (cm)" value={answers.height} onChangeText={(value) => update('height', value)} keyboardType="numeric" /></View>
                <View style={styles.halfField}><Field label="Weight (kg)" value={answers.weight} onChangeText={(value) => update('weight', value)} keyboardType="numeric" /></View>
              </View>
              <Field label="Birth year" value={answers.birthYear} onChangeText={(value) => update('birthYear', value)} keyboardType="numeric" />
            </View>
          ) : step === 4 ? (
            <View style={styles.formCard}>
              <View style={styles.metricRow}><Text style={styles.metricLabel}>CURRENT WEIGHT</Text><Text style={styles.metricValue}>{answers.weight} kg</Text></View>
              <Field label="Target weight (kg)" value={answers.targetWeight} onChangeText={(value) => update('targetWeight', value)} keyboardType="numeric" />
              <View style={styles.goalHint}><Text style={styles.goalHintIcon}>↘</Text><View><Text style={styles.goalHintTitle}>Steady progress</Text><Text style={styles.goalHintCopy}>We’ll help you build a realistic routine.</Text></View></View>
            </View>
          ) : step === 5 ? (
            <View style={styles.options}>
              {[
                ['Beginner', '10–15 min · New to home workouts'],
                ['Intermediate', '15–25 min · Exercise 2–4 times a week'],
                ['Advanced', '25–35 min · Consistent training experience'],
              ].map(([item, detail]) => (
                <Choice key={item} title={item} subtitle={detail} selected={answers.level === item} onPress={() => update('level', item)} />
              ))}
            </View>
          ) : step === 6 ? (
            <View style={styles.options}>
              {['3 days a week', '5 days a week', 'Every day'].map((item) => (
                <Choice key={item} title={item} selected={answers.frequency === item} onPress={() => update('frequency', item)} />
              ))}
              <Text style={styles.dayLabel}>OR CHOOSE YOUR DAYS</Text>
              <View style={styles.dayRow}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                  <Pressable key={`${day}-${index}`} onPress={() => update('frequency', `${selectedFrequency || 'Custom'} · ${index + 1} selected`)} style={styles.dayCircle}><Text style={styles.dayText}>{day}</Text></Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.options}>
              <GoogleSignInButton onSignedIn={saveWithGoogle} />
              <View style={styles.separator}><View style={styles.separatorLine} /><Text style={styles.separatorText}>OR CREATE WITH EMAIL</Text><View style={styles.separatorLine} /></View>
              <View style={styles.formCard}>
                <View style={styles.readyBadge}><Text style={styles.readyBadgeText}>✓  6 PROFILE PREFERENCES READY TO SAVE</Text></View>
                <Text style={styles.summary}>{answers.goal} · {answers.weight} kg → {answers.targetWeight} kg · {answers.level} · {answers.frequency}</Text>
                <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" />
                <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
                <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
              </View>
            </View>
          )}

          {formError ? <Text accessibilityRole="alert" style={styles.formError}>{formError}</Text> : null}

          {!complete && step <= TOTAL_STEPS ? (
            <Pressable accessibilityRole="button" onPress={goNext} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>{step === TOTAL_STEPS ? 'Continue to create account' : 'Continue'}</Text>
              <Text style={styles.primaryArrow}>→</Text>
            </Pressable>
          ) : null}

          {!complete && step === TOTAL_STEPS + 1 ? (
            <>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving} onPress={saveProfile} style={[styles.primaryButton, saving && { opacity: 0.65 }]}>
                <Text style={styles.primaryButtonText}>{saving ? 'Creating account…' : 'Create account & save answers'}</Text>
                <Text style={styles.primaryArrow}>{saving ? '' : '→'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => { setFormError(''); setSignInOpen(true); }} style={styles.previewLink}>
                <Text style={styles.previewText}>Already have an account? Sign in</Text>
              </Pressable>
            </>
          ) : null}

          {complete ? (
            <>
            <Pressable accessibilityRole="button" onPress={() => onComplete({ ...answers, accountName: name.trim(), email: email.trim() }, true)} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Explore Pro plans</Text>
              <Text style={styles.primaryArrow}>→</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => onComplete({ ...answers, accountName: name.trim(), email: email.trim() })} style={styles.skipButton}>
              <Text style={styles.skipButtonText}>Skip and continue with free</Text>
            </Pressable>
            </>
          ) : null}
          <View style={{ height: 22 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: BACKGROUND },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  topBar: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  backButton: { position: 'absolute', left: 18, width: 38, height: 38, borderRadius: 19, backgroundColor: SURFACE, alignItems: 'center', justifyContent: 'center' },
  backText: { color: INK, fontSize: 29, lineHeight: 32, marginTop: -3 },
  brand: { color: INK, fontSize: 12, fontWeight: '900', letterSpacing: 1.7 },
  brandAccent: { color: ACCENT },
  stepLabel: { position: 'absolute', right: 22, color: MUTED, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  progressTrack: { height: 3, backgroundColor: '#EEE6DD', marginHorizontal: 22, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 3, backgroundColor: ACCENT, borderRadius: 2 },
  scrollContent: { paddingHorizontal: 22, paddingTop: 27, paddingBottom: 18 },
  headingBlock: { marginBottom: 22 },
  eyebrow: { color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 1.8, marginBottom: 10 },
  heading: { color: INK, fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { color: MUTED, fontSize: 14, lineHeight: 21, marginTop: 9 },
  options: { gap: 10 },
  choice: { minHeight: 68, borderRadius: 19, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE, paddingVertical: 15, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  choiceSelected: { backgroundColor: '#FCE8E1', borderColor: ACCENT, borderWidth: 1.5 },
  choiceCopy: { flex: 1, paddingRight: 12 },
  choiceTitle: { color: INK, fontWeight: '700', fontSize: 15 },
  choiceSubtitle: { color: MUTED, fontSize: 12, lineHeight: 17, marginTop: 4 },
  radio: { width: 21, height: 21, borderRadius: 11, borderWidth: 1.5, borderColor: '#C9C1B8', alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: ACCENT },
  radioDot: { height: 11, width: 11, borderRadius: 6, backgroundColor: ACCENT },
  primaryButton: { minHeight: 58, paddingHorizontal: 20, borderRadius: 17, backgroundColor: '#F08A72', marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryButtonText: { color: INK, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  primaryArrow: { color: INK, fontSize: 22, fontWeight: '700', marginLeft: 12 },
  formCard: { borderRadius: 20, padding: 18, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, gap: 14 },
  unitPill: { alignSelf: 'flex-start', backgroundColor: PALE, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12 },
  unitText: { color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  twoFields: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  fieldWrap: { gap: 7 },
  fieldLabel: { color: INK, fontSize: 12, fontWeight: '700' },
  input: { height: 49, borderWidth: 1, borderColor: LINE, borderRadius: 11, paddingHorizontal: 13, color: INK, backgroundColor: '#FCFDFC', fontSize: 15 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 3 },
  metricLabel: { color: MUTED, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  metricValue: { color: INK, fontSize: 15, fontWeight: '700' },
  goalHint: { marginTop: 3, padding: 13, borderRadius: 12, backgroundColor: '#F8ECE3', flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalHintIcon: { color: ACCENT, fontSize: 22, fontWeight: '800' },
  goalHintTitle: { color: INK, fontWeight: '700', fontSize: 13 },
  goalHintCopy: { color: MUTED, fontSize: 11, marginTop: 3 },
  dayLabel: { color: MUTED, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginTop: 7 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCircle: { width: 37, height: 37, borderRadius: 20, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center' },
  dayText: { color: INK, fontSize: 12, fontWeight: '700' },
  readyBadge: { backgroundColor: PALE, borderRadius: 9, padding: 11 },
  readyBadgeText: { color: ACCENT, fontSize: 10, lineHeight: 14, fontWeight: '800', letterSpacing: 0.5 },
  summary: { color: MUTED, fontSize: 12, lineHeight: 18, marginTop: -4 },
  formError: { color: '#A33D36', fontSize: 12, lineHeight: 18, marginTop: 12 },
  previewLink: { alignSelf: 'center', padding: 13 },
  previewText: { color: MUTED, textDecorationLine: 'underline', fontSize: 12 },
  errorCard: { borderRadius: 17, padding: 19, backgroundColor: '#FFF9F6', borderWidth: 1, borderColor: '#F0D8CE', alignItems: 'flex-start' },
  errorMark: { color: '#A45239', fontSize: 23, fontWeight: '800', backgroundColor: '#FCE8DF', width: 38, height: 38, textAlign: 'center', textAlignVertical: 'center', borderRadius: 20, overflow: 'hidden', marginBottom: 14 },
  errorTitle: { color: INK, fontSize: 16, fontWeight: '800' },
  errorCopy: { color: MUTED, fontSize: 13, lineHeight: 19, marginTop: 7 },
  secondaryButton: { marginTop: 17, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 11, backgroundColor: SURFACE, borderColor: LINE, borderWidth: 1 },
  secondaryButtonText: { color: INK, fontSize: 12, fontWeight: '700' },
  successCard: { borderRadius: 17, padding: 21, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, alignItems: 'center' },
  successMark: { width: 48, height: 48, borderRadius: 25, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', color: '#FFFFFF', backgroundColor: ACCENT, fontWeight: '800', fontSize: 26, marginBottom: 13 },
  successTitle: { color: INK, fontSize: 17, fontWeight: '800' },
  successCopy: { color: ACCENT, fontSize: 13, fontWeight: '700', marginTop: 6 },
  successNote: { color: MUTED, fontSize: 11, textAlign: 'center', marginTop: 13 },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  separatorLine: { flex: 1, height: 1, backgroundColor: LINE },
  separatorText: { color: MUTED, fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  offerCard: { borderRadius: 21, padding: 20, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE },
  proBadge: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: PALE, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 13 },
  proBadgeText: { color: ACCENT, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  offerTitle: { color: INK, fontSize: 21, fontWeight: '900', letterSpacing: -0.5 },
  offerIntro: { color: MUTED, fontSize: 13, lineHeight: 19, marginTop: 7, marginBottom: 8 },
  benefitRow: { minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitCheck: { color: ACCENT, fontSize: 14, fontWeight: '900' },
  benefitText: { color: INK, fontSize: 13, fontWeight: '700' },
  offerNote: { color: MUTED, fontSize: 11, lineHeight: 16, marginTop: 13, paddingTop: 12, borderTopWidth: 1, borderTopColor: LINE },
  skipButton: { minHeight: 48, borderRadius: 15, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  skipButtonText: { color: MUTED, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
});
