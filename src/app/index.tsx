import { useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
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
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import AccountAccess from '../components/account-access';
import { AppIcon, type AppIconName } from '../components/ui/app-icon';
import GoogleSignInButton from '../components/google-sign-in-button';
import GenderSelectionCards from '../components/gender-selection-cards';
import MainApp from '../components/main-app';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Answers } from '../types/profile';

const INK = '#232425';
const MUTED = '#66625D';
const ACCENT = '#AE4631';
const PALE = '#F7E6E0';
const LINE = '#EAE3DC';
const SURFACE = '#FFFFFF';
const BACKGROUND = '#FAF6F2';
const TOTAL_STEPS = 6;

const initialAnswers: Answers = {
  gender: '',
  goal: 'Build Muscle',
  height: '176',
  weight: '72.4',
  birthYear: '1996',
  targetWeight: '68.0',
  level: 'Intermediate',
  frequency: '5 Days a Week',
};

function Choice({
  title,
  subtitle,
  meta,
  selected,
  onPress,
  fontsLoaded,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  selected: boolean;
  onPress: () => void;
  fontsLoaded: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}>
      <View style={styles.choiceCopy}>
        <View style={styles.choiceTitleRow}>
          <Text style={[styles.choiceTitle, fontsLoaded && styles.fontSpaceSemiBold]}>{title}</Text>
          {meta ? <Text style={[styles.choiceMeta, fontsLoaded && styles.fontMono, selected && styles.choiceMetaSelected]}>{meta}</Text> : null}
        </View>
        {subtitle ? <Text style={[styles.choiceSubtitle, fontsLoaded && styles.fontInter]}>{subtitle}</Text> : null}
      </View>
      {selected ? <View style={styles.choiceCheck}><AppIcon name="check" size={14} color="#FFFFFF" /></View> : <View style={styles.choiceRadio} />}
    </Pressable>
  );
}

function GoalChoice({
  title,
  detail,
  icon,
  iconColor,
  selected,
  onPress,
  fontsLoaded,
}: {
  title: string;
  detail: string;
  icon: AppIconName;
  iconColor: string;
  selected: boolean;
  onPress: () => void;
  fontsLoaded: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.goalChoice, selected && styles.goalChoiceSelected]}>
      <View style={[styles.goalIconTile, selected && styles.goalIconTileSelected]}>
        <AppIcon name={icon} size={22} color={selected ? '#FFFFFF' : iconColor} />
      </View>
      <View style={styles.choiceCopy}>
        <Text style={[styles.goalChoiceTitle, fontsLoaded && styles.fontSpaceSemiBold]}>{title}</Text>
        <Text style={[styles.choiceSubtitle, fontsLoaded && styles.fontInter]}>{detail}</Text>
      </View>
      {selected ? <View style={styles.goalCheck}><AppIcon name="check" size={14} color="#FFFFFF" /></View> : <View style={styles.choiceRadio} />}
    </Pressable>
  );
}

function MeasurementCard({
  icon,
  title,
  detail,
  children,
}: {
  icon: AppIconName;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.measurementCard}>
      <View style={styles.measurementIdentity}>
        <View style={styles.measurementIconTile}><AppIcon name={icon} size={21} color={ACCENT} /></View>
        <View style={styles.measurementCopy}>
          <Text style={styles.measurementTitle}>{title}</Text>
          <Text style={styles.measurementDetail}>{detail}</Text>
        </View>
      </View>
      <View style={styles.measurementInputWrap}>{children}</View>
    </View>
  );
}

function workoutsPerWeekFromFrequency(frequency: string) {
  if (frequency.startsWith('Custom · ')) return frequency.slice('Custom · '.length).split(',').filter(Boolean).length;
  if (frequency === 'Every day') return 7;
  return Number(frequency.match(/\d+/)?.[0] ?? 0);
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
  const [passwordVisible, setPasswordVisible] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={secureTextEntry && styles.passwordField}>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={secureTextEntry || keyboardType === 'email-address' ? 'none' : 'words'}
          autoCorrect={false}
          keyboardType={keyboardType ?? 'default'}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9B938B"
          secureTextEntry={secureTextEntry && !passwordVisible}
          style={[styles.input, secureTextEntry && styles.passwordInput]}
          value={value}
        />
        {secureTextEntry ? <Pressable accessibilityRole="button" accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'} onPress={() => setPasswordVisible((visible) => !visible)} style={styles.passwordToggle}><AppIcon name={passwordVisible ? 'visibilityOff' : 'visibility'} size={19} color={MUTED} /></Pressable> : null}
      </View>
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
  if (!ready) return <SafeAreaView style={styles.safeArea}><View style={styles.launchScreen}>
    <View style={styles.launchSpacer} />
    <View style={styles.launchCenter}>
      <View style={styles.launchBrandGroup}>
        <View style={styles.launchMark}><AppIcon name="bolt" size={40} color="#FFFFFF" /></View>
        <View style={styles.launchTitleGroup}><Text style={styles.launchTitle}>Home Workout</Text><Text style={styles.launchSubtitle}>30-Day Home Training</Text></View>
      </View>
      <View style={styles.launchProgressGroup} accessibilityRole="progressbar" accessibilityLabel="Loading your plan">
        <View style={styles.launchTrack}><View style={styles.launchFill} /></View>
        <Text style={styles.launchLoading}>Loading your plan...</Text>
      </View>
    </View>
    <Text style={styles.launchVersion}>v1.0 · Ready</Text>
  </View></SafeAreaView>;
  return profile ? <MainApp profile={profile} onResetProfile={resetProfile} onProfileUpdate={updateProfile} startOnPremium={startOnPremium} /> : <OnboardingFlow onComplete={completeOnboarding} />;
}

function OnboardingFlow({ onComplete }: { onComplete: (profile: Answers, showPremium?: boolean) => void }) {
  const [fontsLoaded] = useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold, SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold, SpaceGroteskBold: SpaceGrotesk_700Bold });
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [measurementUnits, setMeasurementUnits] = useState<'metric' | 'imperial'>('metric');
  const [heightFeet, setHeightFeet] = useState(String(Math.floor(Number(initialAnswers.height) / 30.48)));
  const [heightInches, setHeightInches] = useState(String(Math.round((Number(initialAnswers.height) / 2.54) % 12)));
  const [weightPounds, setWeightPounds] = useState((Number(initialAnswers.weight) * 2.20462).toFixed(1));
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Friday', 'Saturday']);
  const [customFrequencyOpen, setCustomFrequencyOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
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
    const workoutsPerWeek = workoutsPerWeekFromFrequency(answers.frequency) || selectedDays.length;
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

  const chooseMeasurementUnits = (next: 'metric' | 'imperial') => {
    if (next === 'imperial') {
      const totalInches = Math.round(Number(answers.height) / 2.54);
      const feet = Math.floor(totalInches / 12);
      setHeightFeet(String(feet));
      setHeightInches(String(totalInches % 12));
      setWeightPounds((Number(answers.weight) * 2.20462).toFixed(1));
    }
    setMeasurementUnits(next);
  };

  const updateImperialHeight = (feet: string, inches: string) => {
    const heightInches = Number(feet || 0) * 12 + Number(inches || 0);
    update('height', String(Math.round(heightInches * 2.54)));
  };

  const toggleWorkoutDay = (day: string) => {
    const nextDays = selectedDays.includes(day)
      ? selectedDays.filter((selectedDay) => selectedDay !== day)
      : [...selectedDays, day];
    setSelectedDays(nextDays);
  };

  const canContinue = () => {
    if (step === 1) return Boolean(answers.gender);
    if (step === 2) return Boolean(answers.goal);
    if (step === 3) {
      const height = Number(answers.height);
      const weight = Number(answers.weight);
      const birthYear = Number(answers.birthYear);
      return height >= 100 && height <= 250 && weight >= 30 && weight <= 300 && birthYear >= 1900 && birthYear <= new Date().getFullYear();
    }
    if (step === 4) return Number(answers.targetWeight) > 0 && Number(answers.targetWeight) <= 500;
    if (step === 5) return Boolean(answers.level);
    return Boolean(answers.frequency) || selectedDays.length > 0;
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
    setSaveFailed(false);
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
    const workoutsPerWeek = workoutsPerWeekFromFrequency(answers.frequency) || selectedDays.length;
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
      setSaveFailed(true);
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

  const isAccountStep = !complete && step === TOTAL_STEPS + 1;
  const isOnboardingChoiceStep = !complete && step > 1 && step <= TOTAL_STEPS;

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
            "What's your target weight?",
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
        ? 'Save your profile details and start your 30-day Full Body Reset challenge.'
        : [
            'This helps us personalize your training and workout intensity.',
            'Saved to your profile preferences to help track your personal fitness focus.',
            'Used to calculate your BMI and personalize daily calorie burn estimates.',
            "Set a realistic goal. We'll pace your 30-day workouts to help you reach it steadily.",
            'This sets your starting reps, rest timers, and daily 30-day challenge progression.',
            '',
          ][step - 1];

  const currentWeight = Number(answers.weight) || 0;
  const targetWeight = Number(answers.targetWeight) || 0;
  const weightDelta = targetWeight - currentWeight;
  const heightMeters = (Number(answers.height) || 0) / 100;
  const bmi = heightMeters > 0 ? currentWeight / (heightMeters * heightMeters) : 0;
  const bmiStatus = bmi <= 0 ? 'Enter height and weight' : bmi < 18.5 ? 'Below healthy range' : bmi <= 24.9 ? 'Healthy range' : 'Above healthy range';
  const age = Math.max(0, new Date().getFullYear() - Number(answers.birthYear));
  const estimatedWeeks = Math.max(1, Math.floor(Math.abs(weightDelta) / 0.5));

  return (
    <SafeAreaView style={[styles.safeArea, step !== 1 && styles.onboardingFrame]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <View style={[styles.topBar, step === 1 && !complete && styles.genderTopBar, isOnboardingChoiceStep && styles.onboardingStepTopBar, isAccountStep && styles.accountTopBar]}>
          {step > 1 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={[styles.backButton, (isOnboardingChoiceStep || isAccountStep) && styles.accountBackButton]}>
              <AppIcon name="arrowBack" size={20} color={INK} />
            </Pressable>
          )}
          {isAccountStep ? <Text style={[styles.accountStepLabel, fontsLoaded && styles.fontMono]}>Final Step</Text> : isOnboardingChoiceStep ? <Text style={[styles.accountStepLabel, fontsLoaded && styles.fontMono]}>Step {step} of {TOTAL_STEPS}</Text> : step === 1 && !complete ? (
            <Text style={styles.genderStepLabel}><Text style={styles.genderStepNumber}>01 </Text>GOAL</Text>
          ) : <Text style={styles.brand}>HOME<Text style={styles.brandAccent}>WORKOUT</Text></Text>}
          {isAccountStep || isOnboardingChoiceStep ? <View style={styles.accountHeaderSpacer} /> : step !== 1 || complete ? <Text style={styles.stepLabel}>
              {complete ? 'YOUR PLANS' : step === TOTAL_STEPS + 1 ? 'FINAL' : `Step ${step} of ${TOTAL_STEPS}`}
          </Text> : null}
        </View>

        <ScrollView
          style={isAccountStep ? styles.accountScroll : undefined}
          contentContainerStyle={[styles.scrollContent, step === 1 && !complete && styles.genderScrollContent, isOnboardingChoiceStep && styles.onboardingStepScrollContent, step === TOTAL_STEPS && styles.frequencyScrollContent, isAccountStep && styles.accountScrollContent]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.headingBlock, step === 1 && !complete && styles.genderHeadingBlock, isAccountStep && styles.accountHeadingBlock]}>
            {complete || (step === TOTAL_STEPS + 1 && !isAccountStep) ? <Text style={styles.eyebrow}>
              {complete ? 'YOUR 30-DAY RESET IS READY' : 'FINAL STEP'}
            </Text> : null}
            <Text style={[styles.heading, fontsLoaded && styles.fontSpaceBold, step === 1 && !complete && styles.genderHeading]}>{title}</Text>
            {step === 1 && !complete ? (
              <View style={styles.genderInfo}>
                <View style={styles.genderInfoMark}><AppIcon name="lightbulb" size={20} color={ACCENT} /></View>
                <Text style={[styles.genderInfoText, fontsLoaded && styles.fontInter]} >This will help us calculate our metabolic rate to adjust the intensity.</Text>
              </View>
            ) : subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
            <View style={styles.genderOptions}>
              <GenderSelectionCards value={answers.gender} onChange={(value) => update('gender', value)} />
            </View>
          ) : step === 2 ? (
            <View style={styles.options}>
              {([
                { title: 'Build Muscle', detail: 'Strength & bodyweight hypertrophy', icon: 'strength', iconColor: '#B54B34' },
                { title: 'Lose Weight', detail: 'High-burn HIIT & metabolic conditioning', icon: 'fire', iconColor: '#B54B34' },
                { title: 'Full Body Fitness', detail: 'Balanced strength, cardio & mobility', icon: 'accessibility', iconColor: ACCENT },
                { title: 'Core & Abs', detail: 'Posture, stability & core endurance', icon: 'mobility', iconColor: '#7C5D3B' },
              ] as const).map(({ title: goal, detail, icon, iconColor }) => (
                <GoalChoice key={goal} title={goal} detail={detail} icon={icon} iconColor={iconColor} fontsLoaded={fontsLoaded} selected={answers.goal === goal} onPress={() => update('goal', goal)} />
              ))}
            </View>
          ) : step === 3 ? (
            <View style={styles.bodyMetricsContent}>
              <View style={styles.unitSwitcher} accessibilityRole="radiogroup" accessibilityLabel="Units of measurement">
                {([
                  { label: 'Metric (cm / kg)', value: 'metric' },
                  { label: 'Imperial (ft / lbs)', value: 'imperial' },
                ] as const).map(({ label, value }) => (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: measurementUnits === value }}
                    onPress={() => chooseMeasurementUnits(value)}
                    style={[styles.unitChoice, measurementUnits === value && styles.unitChoiceSelected]}>
                    <Text style={[styles.unitChoiceText, measurementUnits === value && styles.unitChoiceTextSelected]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.measurementStack}>
                <MeasurementCard icon="height" title="Height" detail={measurementUnits === 'metric' ? 'Centimeters (cm)' : 'Feet & inches'}>
                  {measurementUnits === 'metric' ? (
                    <View style={styles.measureValueRow}>
                      <TextInput accessibilityLabel="Height in centimeters" keyboardType="numeric" value={answers.height} onChangeText={(value) => update('height', value)} style={[styles.measureInput, styles.measureNumberBox]} />
                      <Text style={styles.measureUnit}>cm</Text>
                    </View>
                  ) : (
                    <View style={styles.imperialHeightRow}>
                      <TextInput accessibilityLabel="Height in feet" keyboardType="numeric" value={heightFeet} onChangeText={(value) => { setHeightFeet(value); updateImperialHeight(value, heightInches); }} style={styles.imperialInput} />
                      <Text style={styles.measureUnit}>ft</Text>
                      <TextInput accessibilityLabel="Height in inches" keyboardType="numeric" value={heightInches} onChangeText={(value) => { setHeightInches(value); updateImperialHeight(heightFeet, value); }} style={styles.imperialInput} />
                      <Text style={styles.measureUnit}>in</Text>
                    </View>
                  )}
                </MeasurementCard>
                <MeasurementCard icon="monitorWeight" title="Weight" detail={measurementUnits === 'metric' ? 'Kilograms (kg)' : 'Pounds (lbs)'}>
                  <View style={styles.measureValueRow}>
                    <TextInput
                      accessibilityLabel={measurementUnits === 'metric' ? 'Weight in kilograms' : 'Weight in pounds'}
                      keyboardType="decimal-pad"
                      value={measurementUnits === 'metric' ? answers.weight : weightPounds}
                      onChangeText={(value) => {
                        if (measurementUnits === 'metric') update('weight', value);
                        else { setWeightPounds(value); update('weight', (Number(value) / 2.20462).toFixed(1)); }
                      }}
                      style={[styles.measureInput, styles.measureNumberBox]}
                    />
                    <Text style={styles.measureUnit}>{measurementUnits === 'metric' ? 'kg' : 'lbs'}</Text>
                  </View>
                </MeasurementCard>
                <MeasurementCard icon="cake" title="Birth Year" detail={`Age ${age}`}>
                  <TextInput accessibilityLabel="Birth year" keyboardType="numeric" value={answers.birthYear} onChangeText={(value) => update('birthYear', value)} style={[styles.measureInput, styles.measureNumberBox, styles.measureNumberBoxWide]} />
                </MeasurementCard>
              </View>
              <View style={styles.bmiSummary}>
                <View style={styles.bmiCopy}>
                  <Text style={styles.bmiTitle}>Calculated BMI</Text>
                  <Text style={styles.bmiDetail}>{bmiStatus} (18.5–24.9)</Text>
                </View>
                <Text style={styles.bmiValue}>{bmi > 0 ? bmi.toFixed(1) : '—'}</Text>
              </View>
            </View>
          ) : step === 4 ? (
            <View style={styles.targetWeightContent}>
              <View style={styles.targetWeightCard}>
                <View style={styles.currentWeightRow}>
                  <Text style={styles.currentWeightLabel}>Current:</Text>
                  <Text style={[styles.currentWeightValue, fontsLoaded && styles.fontMono]}>{currentWeight.toFixed(1)} kg</Text>
                </View>
                <View style={styles.targetValueRow}>
                  <TextInput accessibilityLabel="Target weight in kilograms" keyboardType="decimal-pad" value={answers.targetWeight} onChangeText={(value) => update('targetWeight', value)} style={styles.targetWeightInput} />
                  <Text style={styles.targetWeightUnit}>kg</Text>
                </View>
                <View style={styles.goalDeltaPill}>
                  <AppIcon name="trendingDown" size={16} color="#4A3723" />
                  <Text style={[styles.goalDeltaText, fontsLoaded && styles.fontMono]}>{targetWeight > 0 ? `${weightDelta > 0 ? '+' : ''}${weightDelta.toFixed(1)} kg goal` : 'Set a target weight'}</Text>
                </View>
              </View>
              <View style={styles.pacingCard}>
                <View style={styles.pacingIcon}><AppIcon name="timer" size={19} color={ACCENT} /></View>
                <View style={styles.pacingCopy}>
                  <Text style={styles.pacingTitle}>{Math.abs(weightDelta) < 0.1 ? 'Goal reached' : `Estimated ~${estimatedWeeks} weeks`}</Text>
                  <Text style={styles.pacingText}>{targetWeight > 0 ? 'Steady pace of 0.5 kg per week with 4–5 sessions/week.' : 'Add your target weight to see an estimated pace.'}</Text>
                </View>
              </View>
            </View>
          ) : step === 5 ? (
            <View style={styles.options}>
              {([
                { title: 'Beginner', meta: '10–15 min', detail: 'New to home workouts. Longer rest intervals and foundational movements.' },
                { title: 'Intermediate', meta: '15–25 min', detail: 'Exercise 2–4× per week. Balanced volume, 20s rest, progressive challenges.' },
                { title: 'Advanced', meta: '25–35 min', detail: 'Consistent athlete. High rep density, minimal rest, and intense finishers.' },
              ]).map(({ title: level, meta, detail }) => (
                <Choice key={level} title={level} meta={meta} subtitle={detail} fontsLoaded={fontsLoaded} selected={answers.level === level} onPress={() => update('level', level)} />
              ))}
            </View>
          ) : step === 6 ? (
            <View style={styles.frequencyContent}>
              <View style={styles.frequencyGrid} accessibilityRole="radiogroup" accessibilityLabel="Weekly workout frequency">
                {['3 Days a Week', '5 Days a Week', 'Every day', 'More Options'].map((item) => {
                  const selected = item === 'More Options' ? customFrequencyOpen : answers.frequency === item;
                  return (
                    <Pressable
                      key={item}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        if (item === 'More Options') {
                          setCustomFrequencyOpen(true);
                          update('frequency', '');
                        } else {
                          setCustomFrequencyOpen(false);
                          update('frequency', item);
                        }
                      }}
                      style={[styles.frequencyCard, selected && styles.frequencyCardSelected]}>
                      <Text style={[styles.frequencyCardText, selected && styles.frequencyCardTextSelected]}>{item}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.daySectionTitle}>Or pick specific days of the week</Text>
              <View style={styles.specificDaysGrid} accessibilityRole="group" accessibilityLabel="Specific workout days">
                    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                  const selected = selectedDays.includes(day);
                  return (
                    <Pressable key={day} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => toggleWorkoutDay(day)} style={[styles.specificDayCard, selected && styles.specificDayCardSelected]}>
                          <Text style={[styles.specificDayText, fontsLoaded && styles.fontInterSemiBold, selected && styles.specificDayTextSelected]}>{day}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : isAccountStep ? (
            <View style={styles.accountForm}>
              {saveFailed ? <View style={styles.saveErrorPanel}>
                <View style={styles.saveErrorIcon}><AppIcon name="error" size={22} color="#BA1A1A" /></View>
                <View style={styles.saveErrorCopyWrap}>
                  <Text style={styles.saveErrorTitle}>Couldn't save your account & answers</Text>
                  <Text style={styles.saveErrorCopy}>Your 6 questionnaire answers are safely kept on this device. Retry saving to enter your training dashboard.</Text>
                </View>
              </View> : null}
              <View style={styles.accountFields}>
                <Field label="Full Name" value={name} onChangeText={setName} placeholder="Your name" />
                <Field label="Email Address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
                <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
              </View>
            </View>
          ) : null}

          {formError && step !== 1 && !isAccountStep ? <Text accessibilityRole="alert" style={styles.formError}>{formError}</Text> : null}
          {formError && isAccountStep && !saveFailed ? <Text accessibilityRole="alert" style={styles.formError}>{formError}</Text> : null}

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
        {isAccountStep ? (
          <View style={styles.accountFooter}>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving} onPress={saveProfile} style={[styles.accountCreateButton, saving && { opacity: 0.65 }]}>
              {saveFailed && !saving ? <AppIcon name="refresh" size={18} color="#FFFFFF" /> : null}
              <Text style={styles.accountCreateText}>{saving ? 'Creating account…' : saveFailed ? 'Retry Save' : 'Create Account'}</Text>
              {!saving && !saveFailed ? <AppIcon name="arrow" size={18} color="#FFFFFF" /> : null}
            </Pressable>
            <View style={styles.accountSeparator}><View style={styles.separatorLine} /><Text style={styles.accountSeparatorText}>or</Text><View style={styles.separatorLine} /></View>
            <GoogleSignInButton onSignedIn={saveWithGoogle} variant="onboarding" />
            {saveFailed ? <Pressable accessibilityRole="button" onPress={() => { setSaveFailed(false); setFormError(''); }} style={styles.accountEditButton}><Text style={styles.accountEditText}>Edit Account Details</Text></Pressable> : null}
          </View>
        ) : null}
        {!complete && step <= TOTAL_STEPS ? (
          <View style={[styles.genderFooter, isOnboardingChoiceStep && styles.onboardingFooter]}>
            <View style={[styles.genderSegments, isOnboardingChoiceStep && styles.onboardingSegments]} accessibilityLabel={`Onboarding step ${step} of ${TOTAL_STEPS}`}>
              {Array.from({ length: TOTAL_STEPS }, (_, index) => (
                <View key={index} style={[styles.genderSegment, isOnboardingChoiceStep && styles.onboardingSegment, index < step && styles.genderSegmentActive]} />
              ))}
            </View>
            {formError ? <Text accessibilityRole="alert" style={styles.genderFormError}>{formError}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canContinue() }}
              disabled={!canContinue()}
              onPress={goNext}
              style={[isOnboardingChoiceStep ? styles.onboardingNextButton : styles.genderNextButton, !canContinue() && styles.genderNextDisabled]}>
              <Text style={isOnboardingChoiceStep ? styles.onboardingNextText : styles.genderNextText}>{step === 1 ? 'Next' : step === TOTAL_STEPS ? 'Continue to Create Account' : 'Continue'}</Text>
              {step > 1 ? <AppIcon name="arrow" size={18} color="#FFFFFF" /> : null}
            </Pressable>
            {step === 1 ? <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: answers.gender === 'Other / Prefer not to answer' }}
                onPress={() => update('gender', 'Other / Prefer not to answer')}
                style={styles.genderOtherButton}>
                <Text style={[styles.genderOtherText, answers.gender === 'Other / Prefer not to answer' && styles.genderOtherTextSelected]}>
                  Other / Prefer not to answer
                </Text>
              </Pressable> : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: BACKGROUND },
  onboardingFrame: { width: '100%', maxWidth: 390, alignSelf: 'center', paddingTop: 16, paddingBottom: 16 },
  genderSafeArea: { backgroundColor: BACKGROUND },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  launchScreen: { flex: 1, maxWidth: 390, width: '100%', alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 24, backgroundColor: SURFACE, justifyContent: 'space-between' },
  launchSpacer: { height: 32 },
  launchCenter: { alignItems: 'center', gap: 24 },
  launchBrandGroup: { alignItems: 'center', gap: 12 },
  launchMark: { width: 80, height: 80, borderRadius: 16, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  launchTitleGroup: { alignItems: 'center', gap: 4 },
  launchTitle: { color: INK, fontSize: 40, lineHeight: 44, fontWeight: '700', letterSpacing: -0.5 },
  launchSubtitle: { color: MUTED, fontSize: 14, lineHeight: 20 },
  launchProgressGroup: { width: 192, alignItems: 'center', gap: 8 },
  launchTrack: { width: '100%', height: 6, borderRadius: 999, backgroundColor: '#E5DDD4', overflow: 'hidden' },
  launchFill: { width: '100%', height: '100%', borderRadius: 999, backgroundColor: ACCENT },
  launchLoading: { color: MUTED, fontSize: 12, lineHeight: 14, fontWeight: '600' },
  launchVersion: { color: MUTED, fontSize: 12, lineHeight: 16, letterSpacing: 0, textAlign: 'center' },
  topBar: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  genderTopBar: { height: 26 },
  onboardingStepTopBar: { height: 36, justifyContent: 'center', paddingHorizontal: 16 },
  accountTopBar: { height: 36, justifyContent: 'center', paddingHorizontal: 16 },
  accountBackButton: { left: 16, width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE },
  accountStepLabel: { color: MUTED, fontSize: 12, lineHeight: 16, textTransform: 'capitalize' },
  accountHeaderSpacer: { position: 'absolute', right: 16, width: 38, height: 38 },
  genderStepLabel: { color: INK, fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  genderStepNumber: { color: ACCENT, fontWeight: '800' },
  backButton: { position: 'absolute', left: 18, width: 38, height: 38, borderRadius: 19, backgroundColor: SURFACE, alignItems: 'center', justifyContent: 'center' },
  backText: { color: INK, fontSize: 29, lineHeight: 32, marginTop: -3 },
  brand: { color: INK, fontSize: 12, fontWeight: '900', letterSpacing: 1.7 },
  brandAccent: { color: ACCENT },
  stepLabel: { position: 'absolute', right: 22, color: MUTED, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  scrollContent: { paddingHorizontal: 22, paddingTop: 27, paddingBottom: 18 },
  accountScroll: { flex: 1 },
  accountScrollContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 },
  onboardingStepScrollContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 },
  frequencyScrollContent: { paddingTop: 16 },
  accountHeadingBlock: { marginBottom: 24 },
  accountForm: { gap: 12 },
  accountFields: { gap: 12 },
  accountFooter: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 0, gap: 8 },
  accountCreateButton: { minHeight: 42, borderRadius: 999, backgroundColor: ACCENT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  accountCreateText: { color: '#FFFFFF', fontSize: 14, lineHeight: 18, fontWeight: '600', fontFamily: 'InterSemiBold' },
  accountSeparator: { minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: 12 },
  accountSeparatorText: { color: INK, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  accountEditButton: { minHeight: 22, alignItems: 'center', justifyContent: 'center' },
  accountEditText: { color: MUTED, fontSize: 12, lineHeight: 14, fontWeight: '600' },
  genderScrollContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 4 },
  headingBlock: { marginBottom: 22 },
  genderHeadingBlock: { marginBottom: 0 },
  genderHeading: { fontSize: 28, lineHeight: 32, letterSpacing: -0.25 },
  genderInfo: { minHeight: 56, marginTop: 0, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, backgroundColor: '#F4EFE9', flexDirection: 'row', alignItems: 'center', gap: 12 },
  genderInfoMark: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  genderInfoGlyph: { color: ACCENT, fontSize: 12, fontWeight: '800' },
  genderInfoText: { color: '#66625D', flex: 1, fontSize: 14, lineHeight: 20 },
  genderOptions: { flex: 1, justifyContent: 'center' },
  genderOtherButton: { alignSelf: 'center', marginTop: 4, minHeight: 24, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  genderOtherText: { color: '#66625D', fontSize: 14, lineHeight: 20 },
  genderOtherTextSelected: { color: ACCENT, fontWeight: '700' },
  genderFooter: { paddingHorizontal: 16, paddingTop: 3, paddingBottom: 6, backgroundColor: BACKGROUND },
  genderSegments: { flexDirection: 'row', gap: 4, marginBottom: 9 },
  genderSegment: { flex: 1, height: 4, borderRadius: 3, backgroundColor: '#E5DED6' },
  genderSegmentActive: { backgroundColor: ACCENT },
  genderFormError: { color: '#A33D36', fontSize: 11, marginBottom: 5 },
  genderNextButton: { height: 56, borderRadius: 999, backgroundColor: ACCENT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  genderNextDisabled: { backgroundColor: '#D9D1CC' },
  genderNextText: { color: '#FFFFFF', fontSize: 14, lineHeight: 18, fontWeight: '600' },
  eyebrow: { color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 1.8, marginBottom: 10 },
  heading: { color: INK, fontSize: 28, lineHeight: 32, fontWeight: '700', letterSpacing: -0.25 },
  subtitle: { color: MUTED, fontSize: 14, lineHeight: 21, marginTop: 9 },
  options: { gap: 12 },
  choice: { minHeight: 76, borderRadius: 12, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE, paddingVertical: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  choiceSelected: { backgroundColor: SURFACE, borderColor: ACCENT, borderWidth: 2 },
  choiceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  choiceCopy: { flex: 1, paddingRight: 12 },
  choiceTitle: { color: INK, fontWeight: '600', fontSize: 18, lineHeight: 22, fontFamily: 'SpaceGroteskSemiBold' },
  choiceMeta: { color: MUTED, fontSize: 12, lineHeight: 16, fontFamily: 'JetBrainsMonoSemiBold' },
  choiceMetaSelected: { color: ACCENT },
  choiceSubtitle: { color: MUTED, fontSize: 12, lineHeight: 16, marginTop: 4, fontFamily: 'InterRegular' },
  goalChoice: { minHeight: 76, borderRadius: 12, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalChoiceSelected: { backgroundColor: SURFACE, borderColor: ACCENT, borderWidth: 2 },
  goalChoiceTitle: { color: INK, fontWeight: '600', fontSize: 16, lineHeight: 22, fontFamily: 'SpaceGroteskSemiBold' },
  goalIconTile: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' },
  goalIconTileSelected: { backgroundColor: ACCENT },
  choiceRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#EAE3DC', alignItems: 'center', justifyContent: 'center' },
  choiceCheck: { width: 22, height: 22, borderRadius: 11, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  goalCheck: { width: 22, height: 22, borderRadius: 11, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { minHeight: 58, paddingHorizontal: 20, borderRadius: 17, backgroundColor: '#AE4631', marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  onboardingFooter: { paddingHorizontal: 16, paddingTop: 0, paddingBottom: 0, gap: 12 },
  onboardingSegments: { marginBottom: 0 },
  onboardingSegment: { height: 6 },
  onboardingNextButton: { minHeight: 42, borderRadius: 999, backgroundColor: ACCENT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  onboardingNextDisabled: { backgroundColor: '#D6CFC9' },
  onboardingNextText: { color: '#FFFFFF', fontSize: 14, lineHeight: 18, fontWeight: '600', letterSpacing: 0.1 },
  onboardingNextArrow: { color: '#FFFFFF' },
  primaryButtonText: { color: INK, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  primaryArrow: { color: INK, fontSize: 22, fontWeight: '700', marginLeft: 12 },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
  fontInter: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontMono: { fontFamily: 'JetBrainsMonoSemiBold' },
  formCard: { borderRadius: 20, padding: 18, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, gap: 14 },
  saveErrorPanel: { padding: 12, borderRadius: 8, backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  saveErrorIcon: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  saveErrorCopyWrap: { flex: 1, gap: 4 },
  saveErrorTitle: { color: '#991B1B', fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  saveErrorCopy: { color: '#7F1D1D', fontSize: 12, lineHeight: 16, fontFamily: 'InterRegular' },
  bodyMetricsContent: { gap: 12 },
  unitSwitcher: { alignSelf: 'flex-start', flexDirection: 'row', gap: 4, padding: 4, borderRadius: 8, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: LINE },
  unitChoice: { minHeight: 30, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 6 },
  unitChoiceSelected: { backgroundColor: ACCENT },
  unitChoiceText: { color: MUTED, fontSize: 12, lineHeight: 14, fontWeight: '600', fontFamily: 'InterSemiBold' },
  unitChoiceTextSelected: { color: '#FFFFFF' },
  measurementStack: { gap: 12 },
  measurementCard: { minHeight: 78, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, flexDirection: 'row', alignItems: 'center', gap: 12 },
  measurementIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  measurementIconTile: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' },
  measurementCopy: { flexShrink: 1 },
  measurementTitle: { color: INK, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  measurementDetail: { color: MUTED, fontSize: 12, lineHeight: 16, marginTop: 0, fontFamily: 'InterRegular' },
  measurementInputWrap: { alignItems: 'flex-end', justifyContent: 'center' },
  measureValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  measureNumberBox: { width: 80, height: 40, borderRadius: 4, borderWidth: 1, borderColor: LINE, backgroundColor: '#F4EFE9' },
  measureNumberBoxWide: { width: 96 },
  measureInput: { paddingVertical: 0, paddingHorizontal: 8, color: INK, fontSize: 24, lineHeight: 28, fontWeight: '700', fontFamily: 'JetBrainsMonoSemiBold', textAlign: 'right', fontVariant: ['tabular-nums'] },
  measureUnit: { color: MUTED, fontSize: 12, lineHeight: 16, fontWeight: '600', fontFamily: 'InterSemiBold' },
  imperialHeightRow: { height: 42, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 5, borderRadius: 10, backgroundColor: '#F7F4F0', borderWidth: 1, borderColor: LINE },
  imperialInput: { width: 28, paddingVertical: 0, paddingHorizontal: 0, color: INK, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  bmiSummary: { minHeight: 58, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16, backgroundColor: '#F5EBD8', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bmiCopy: { gap: 3 },
  bmiTitle: { color: '#4A3723', fontSize: 12, lineHeight: 14, fontWeight: '600', fontFamily: 'InterSemiBold' },
  bmiDetail: { color: '#4A3723', fontSize: 12, lineHeight: 16, fontFamily: 'InterRegular' },
  bmiValue: { color: '#4A3723', fontSize: 24, lineHeight: 28, fontWeight: '700', fontFamily: 'JetBrainsMonoSemiBold', fontVariant: ['tabular-nums'] },
  unitPill: { alignSelf: 'flex-start', backgroundColor: PALE, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12 },
  unitText: { color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  twoFields: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  fieldWrap: { gap: 4 },
  passwordField: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 48 },
  passwordToggle: { position: 'absolute', right: 13, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', width: 28 },
  fieldLabel: { color: INK, fontSize: 12, fontWeight: '700' },
  input: { height: 46, borderWidth: 1, borderColor: LINE, borderRadius: 10, paddingHorizontal: 13, color: INK, backgroundColor: '#FFFFFF', fontSize: 14, fontFamily: 'InterRegular' },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 3 },
  metricLabel: { color: MUTED, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  metricValue: { color: INK, fontSize: 15, fontWeight: '700' },
  goalHint: { marginTop: 3, padding: 13, borderRadius: 12, backgroundColor: '#F8ECE3', flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalHintIcon: { color: ACCENT, fontSize: 22, fontWeight: '800' },
  goalHintTitle: { color: INK, fontWeight: '700', fontSize: 13 },
  goalHintCopy: { color: MUTED, fontSize: 11, marginTop: 3 },
  targetWeightContent: { gap: 24 },
  targetWeightCard: { alignItems: 'center', gap: 16, paddingVertical: 24, paddingHorizontal: 24, borderRadius: 12, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE },
  currentWeightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  currentWeightLabel: { color: MUTED, fontSize: 12, lineHeight: 14, fontWeight: '600', fontFamily: 'InterSemiBold' },
  currentWeightValue: { color: INK, fontSize: 12, lineHeight: 16 },
  targetValueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  targetWeightInput: { width: 128, height: 50, borderWidth: 2, borderColor: ACCENT, borderRadius: 8, backgroundColor: '#F4EFE9', paddingVertical: 8, paddingHorizontal: 12, color: INK, fontSize: 28, lineHeight: 32, fontWeight: '700', fontFamily: 'JetBrainsMonoSemiBold', textAlign: 'center', fontVariant: ['tabular-nums'] },
  targetWeightUnit: { color: MUTED, fontSize: 18, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  goalDeltaPill: { minHeight: 28, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5EBD8', flexDirection: 'row', alignItems: 'center', gap: 4 },
  goalDeltaText: { color: '#4A3723', fontSize: 12, lineHeight: 16, fontWeight: '600', fontFamily: 'JetBrainsMonoSemiBold' },
  pacingCard: { minHeight: 76, borderRadius: 12, padding: 16, backgroundColor: '#F4EFE9', flexDirection: 'row', alignItems: 'center', gap: 12 },
  pacingIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: SURFACE, alignItems: 'center', justifyContent: 'center' },
  pacingCopy: { flex: 1 },
  pacingTitle: { color: INK, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'InterSemiBold' },
  pacingText: { color: MUTED, fontSize: 12, lineHeight: 16, marginTop: 0, fontFamily: 'InterRegular' },
  dayLabel: { color: MUTED, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginTop: 7 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCircle: { width: 37, height: 37, borderRadius: 20, backgroundColor: SURFACE, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center' },
  dayText: { color: INK, fontSize: 12, fontWeight: '700' },
  frequencyContent: { gap: 16 },
  frequencyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  frequencyCard: { width: '48%', minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE, paddingHorizontal: 16, paddingVertical: 16, justifyContent: 'center' },
  frequencyCardSelected: { backgroundColor: '#F5EBD8', borderColor: ACCENT, borderWidth: 2 },
  frequencyCardText: { color: INK, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  frequencyCardTextSelected: { color: ACCENT },
  daySectionTitle: { color: MUTED, fontSize: 14, lineHeight: 20, fontFamily: 'InterRegular' },
  specificDaysGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  specificDayCard: { width: '48%', minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: LINE, backgroundColor: SURFACE, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' },
  specificDayCardSelected: { backgroundColor: '#F5EBD8', borderColor: ACCENT, borderWidth: 2 },
  specificDayText: { color: INK, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  specificDayTextSelected: { color: ACCENT },
  specificDayCheck: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: '#C9C1B8', alignItems: 'center', justifyContent: 'center' },
  specificDayCheckSelected: { backgroundColor: ACCENT, borderColor: ACCENT },
  specificDayCheckText: { color: '#FFFFFF', fontSize: 11, lineHeight: 13, fontWeight: '800' },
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
