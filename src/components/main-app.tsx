import { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import AccountAccess from './account-access';
import ChallengeCatalogScreen from './challenge-catalog-screen';
import ChallengeDetailsScreen from './challenge-details-screen';
import ChallengeDayView from './challenge-day-view';
import PremiumLockedPreviewScreen from './premium-locked-preview-screen';
import PremiumUpgradeScreen from './premium-upgrade-screen';
import PremiumCheckoutScreen from './premium-checkout-screen';
import ReportsAnalyticsScreen from './reports-analytics-screen';
import WorkoutHistoryScreen from './workout-history-screen';
import WorkoutExitConfirmScreen from './workout-exit-confirm-screen';
import WorkoutCompleteScreen from './workout-complete-screen';
import ExerciseDemo from './exercise-demo';
import WorkoutRestScreen from './workout-rest-screen';
import ActiveWorkoutPlayer from './active-workout-player';
import TodayScreen from './today-screen';
import { AppIcon } from './ui/app-icon';
import { AppColors } from '../constants/design-system';
import { supabase } from '../lib/supabase';
import { requestWorkoutReminderPermission, syncWorkoutReminders } from '../lib/workout-reminders';
import exerciseCatalog from '../data/exercises-bodyweight.json';
import programCatalog from '../data/program-catalog.json';
import type { Answers } from '../types/profile';
import type { WeightLog } from './reports-analytics-screen';

type Screen = 'training' | 'challenges' | 'challenge' | 'challengeDay' | 'workout' | 'rest' | 'exit' | 'complete' | 'reports' | 'workoutHistory' | 'settings' | 'profile' | 'workoutSettings' | 'language' | 'reminder' | 'subscription' | 'customWorkout' | 'premium' | 'checkout' | 'account';
type Plan = 'Monthly' | 'Yearly' | 'Lifetime';
type ProgramPlanExercise = { exerciseSlug: string; sortOrder: number; sets: number; repetitions: number | null; durationSeconds: number | null; restSeconds: number; coachingNote: string };
type ProgramPlanDay = { dayNumber: number; title: string; phaseTitle: string; isRestDay: boolean; exercises: ProgramPlanExercise[] };
type RemotePlanDay = ProgramPlanDay & { programSlug: string; id: string };
type WorkoutExercise = [string, string, string, string, string?, number?];
type WorkoutHistoryItem = { id: string; completedAt: string; durationSeconds: number; exerciseCount: number; program: string; day: number };

const C = { ink: AppColors.ink, muted: AppColors.muted, accent: AppColors.accent, pale: AppColors.accentSoft, line: AppColors.line, white: AppColors.white, bg: AppColors.background, gold: AppColors.gold, red: AppColors.danger, coral: AppColors.accentBright, dark: AppColors.darkSurface };
const programs = programCatalog.programs.filter((item) => item.accessTier === 'premium').map((item) => item.title);
const bodyweightExercises = exerciseCatalog.exercises;
const localDayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const toSeconds = (value: string) => {
  const [minutes = '0', seconds = '0'] = value.split(':');
  return Number(minutes) * 60 + Number(seconds);
};
const toClock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
const toDatabaseTime = (value: string) => {
  const [clock = '07:30', period = 'AM'] = value.split(' ');
  const [hourText = '7', minute = '30'] = clock.split(':');
  let hour = Number(hourText) % 12;
  if (period.toUpperCase() === 'PM') hour += 12;
  return `${String(hour).padStart(2, '0')}:${minute}:00`;
};
const fromDatabaseTime = (value: string | null) => {
  if (!value) return '07:30 AM';
  const [hourText = '7', minute = '30'] = value.split(':');
  const hour = Number(hourText);
  return `${String(hour % 12 || 12).padStart(2, '0')}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
};
const exercises = [
  ['Jumping Jacks', 'Land softly on the balls of your feet and keep your core engaged.', '00:40', 'Full-body warm-up'],
  ['Arm Circles', 'Extend your arms at shoulder height and draw controlled circles.', '00:30', 'Shoulder mobility'],
  ['Cat-Cow Stretch', 'Move slowly between a rounded back and a gentle arch.', '00:40', 'Spine mobility'],
  ['Standing Knee Raises', 'Stand tall and lift each knee while keeping your core braced.', '00:40', 'Core activation'],
  ['Inchworm Walkouts', 'Hinge at your hips, walk your hands to a plank, then return.', '00:40', 'Full-body prep'],
  ['Bodyweight Squats', 'Keep your chest lifted, sit your hips back, and drive through your heels.', '00:40', 'Quads & glutes'],
  ['Mountain Climbers', 'Keep a strong plank and alternate bringing your knees forward.', '00:35', 'Cardio core drive'],
  ['Push-Ups', 'Keep your body in one line and lower with control.', '00:40', 'Chest & arms'],
  ['Reverse Lunges', 'Step back softly and lower until both knees are comfortably bent.', '00:40', 'Leg strength'],
  ['Glute Bridges', 'Press through your heels and squeeze your glutes at the top.', '00:40', 'Glutes & hips'],
  ['Plank Hold', 'Stack your shoulders above your elbows and brace your midsection.', '00:30', 'Core stability'],
  ['Bicycle Crunches', 'Rotate gently through your torso without pulling on your neck.', '00:40', 'Abdominal strength'],
  ['High Knees', 'Stay light on your feet and lift your knees at a steady pace.', '00:35', 'Cardio finisher'],
  ['Child’s Pose', 'Breathe slowly and let your shoulders and back relax.', '01:00', 'Cool-down'],
];

function Button({ label, onPress, secondary = false, trailing }: { label: string; onPress: () => void; secondary?: boolean; trailing?: string }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, secondary && s.buttonSecondary]}><Text style={[s.buttonLabel, secondary && s.buttonSecondaryLabel]}>{label}</Text>{trailing ? <Text style={[s.buttonTrail, secondary && s.buttonSecondaryLabel]}>{trailing}</Text> : null}</Pressable>;
}
function Card({ children, style }: { children: React.ReactNode; style?: object }) { return <View style={[s.card, style]}>{children}</View>; }
function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) { return <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onAction}><Text style={s.actionText}>{action}</Text></Pressable> : null}</View>; }
function Row({ label, value, onPress, premium = false }: { label: string; value?: string; onPress?: () => void; premium?: boolean }) { return <Pressable disabled={!onPress} onPress={onPress} style={s.row}><Text style={s.rowLabel}>{label}</Text><View style={s.rowEnd}>{premium ? <Text style={s.proPill}>PRO</Text> : null}{value ? <Text style={s.rowValue}>{value}</Text> : null}{onPress ? <Text style={s.chevron}>›</Text> : null}</View></Pressable>; }
function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) { return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ false: '#E6DDD3', true: '#DFA18E' }} thumbColor={value ? C.accent : '#FFFFFF'} /></View>; }

export default function MainApp({ profile, onResetProfile, onProfileUpdate, startOnPremium = false }: { profile: Answers; onResetProfile: () => void; onProfileUpdate: (profile: Answers) => void; startOnPremium?: boolean }) {
  useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold, SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold, SpaceGroteskBold: SpaceGrotesk_700Bold });
  const [screen, setScreen] = useState<Screen>(startOnPremium ? 'premium' : 'training');
  const [history, setHistory] = useState<Screen[]>([]);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [cloudPreferencesUserId, setCloudPreferencesUserId] = useState<string | null>(null);
  const [cloudPreferencesMessage, setCloudPreferencesMessage] = useState('');
  const [sessionSyncMessage, setSessionSyncMessage] = useState('');
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryItem[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const workoutStartedAt = useRef<number | null>(null);
  const workoutRunId = useRef(0);
  const timedExerciseCompletionRef = useRef<string | null>(null);
  const localSavedRunId = useRef<number | null>(null);
  const syncedWorkoutRunId = useRef<number | null>(null);
  const [program, setProgram] = useState('Full Body Reset');
  const [premium, setPremium] = useState(false);
  const [purchasedProgramSlugs, setPurchasedProgramSlugs] = useState<string[]>([]);
  const [plan, setPlan] = useState<Plan>('Yearly');
  const [sessionDurationSeconds, setSessionDurationSeconds] = useState(0);
  const [completedExercises, setCompletedExercises] = useState(0);
  const [completedDays, setCompletedDays] = useState(0);
  const [programProgress, setProgramProgress] = useState<Record<string, number>>({});
  const [selectedDay, setSelectedDay] = useState(1);
  const [remotePlanDay, setRemotePlanDay] = useState<RemotePlanDay | null>(null);
  const [paused, setPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(toSeconds(exercises[0][2]));
  const [restRemaining, setRestRemaining] = useState(20);
  const [restTotal, setRestTotal] = useState(20);
  const [language, setLanguage] = useState('English');
  const [languageSearch, setLanguageSearch] = useState('');
  const [workoutMode, setWorkoutMode] = useState<string>('Time');
  const [restSeconds, setRestSeconds] = useState(20);
  const [prepSeconds, setPrepSeconds] = useState(10);
  const [voice, setVoice] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [metric, setMetric] = useState(true);
  const [reminder, setReminder] = useState(false);
  const [streakProtection, setStreakProtection] = useState(false);
  const [reminderStatus, setReminderStatus] = useState('');
  const [reminderDays, setReminderDays] = useState([1, 2, 3, 4, 5]);
  const [reminderTime, setReminderTime] = useState('07:30 AM');
  const [workoutFeeling, setWorkoutFeeling] = useState('');
  const [profileName, setProfileName] = useState(profile.accountName || 'Alex Rivera');
  const [profileWeight, setProfileWeight] = useState(profile.weight);
  const workoutDetailsRef = useRef({ workoutFeeling, profileWeight });
  workoutDetailsRef.current = { workoutFeeling, profileWeight };
  const [customName, setCustomName] = useState('My Home Workout');
  const [customExercises, setCustomExercises] = useState(['Push-Ups', 'Plank Hold', 'Bodyweight Squats']);
  const [customWorkoutId, setCustomWorkoutId] = useState<string | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [savedRoutine, setSavedRoutine] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSessionEmail(data.session?.user.email ?? null);
        setAuthUserId(data.session?.user.id ?? null);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email ?? null);
      setAuthUserId(session?.user.id ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !authUserId) return;
    const client = supabase;
    const userId = authUserId;
    let active = true;
    let requestInFlight = false;
    const syncActivity = async () => {
      if (!active || requestInFlight) return;
      const day = new Date().toISOString().slice(0, 10);
      const storageKey = `home-workout-activity:${userId}`;
      requestInFlight = true;
      try {
        if (await AsyncStorage.getItem(storageKey) === day) return;
        const { error } = await client.rpc('record_app_activity');
        if (!error && active) await AsyncStorage.setItem(storageKey, day);
      } catch {
        // Activity analytics are best-effort; workouts remain usable offline.
      } finally {
        requestInFlight = false;
      }
    };

    if (AppState.currentState === 'active') void syncActivity();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncActivity();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [authUserId]);

  useEffect(() => {
    if (!storageReady) return;
    let active = true;
    syncWorkoutReminders({ workoutEnabled: reminder, days: reminderDays, time: reminderTime, eveningEncouragement: streakProtection })
      .then(({ status }) => {
        if (!active) return;
        if (status === 'permission-required') {
          setReminderStatus('Allow notifications for Home Workout in Android settings to receive reminders.');
        } else if (status === 'scheduled') {
          setReminderStatus(reminder && reminderDays.length === 0
            ? 'Choose at least one day for your workout reminder.'
            : 'Your selected reminders are scheduled.');
        } else {
          setReminderStatus('Workout reminders are off.');
        }
      })
      .catch(() => { if (active) setReminderStatus('Reminder scheduling failed. Try again.'); });
    return () => { active = false; };
  }, [storageReady, reminder, reminderDays, reminderTime, streakProtection]);

  useEffect(() => {
    if (!supabase || !authUserId) {
      setPremium(false);
      setPurchasedProgramSlugs([]);
      return;
    }
    setPremium(false);
    setPurchasedProgramSlugs([]);
    const client = supabase;
    let active = true;
    const loadEntitlements = async () => {
      const [{ data: subscriptions, error: subscriptionError }, { data: programs, error: programsError }] = await Promise.all([
        client.from('subscriptions').select('status,current_period_end,billing_country_code').eq('user_id', authUserId),
        client.from('programs').select('id,slug').eq('is_published', true),
      ]);
      if (!active) return;
      if (!subscriptionError) {
        const now = Date.now();
        setPremium((subscriptions ?? []).some((item) =>
          item.billing_country_code === 'ET'
          && ['trialing', 'active'].includes(item.status)
          && (!item.current_period_end || new Date(item.current_period_end).getTime() > now),
        ));
      }
      if (programsError || !programs?.length) return;
      const premiumProgramIds = programs.filter((item) => item.slug !== 'full-body-reset').map((item) => item.id);
      if (!premiumProgramIds.length) return;
      const { data: purchases, error: purchaseError } = await client
        .from('program_purchases')
        .select('program_id')
        .eq('user_id', authUserId)
        .eq('status', 'paid')
        .in('program_id', premiumProgramIds);
      if (!active || purchaseError) return;
      const purchasedIds = new Set((purchases ?? []).map((item) => item.program_id));
      setPurchasedProgramSlugs(programs.filter((item) => purchasedIds.has(item.id)).map((item) => item.slug));
    };
    loadEntitlements().catch(() => {});
    return () => { active = false; };
  }, [authUserId]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('home-workout-state').then((raw) => {
      if (!raw || !active) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (typeof saved.program === 'string') setProgram(saved.program);
      if (Array.isArray(saved.workoutHistory)) {
        setWorkoutHistory(saved.workoutHistory.filter((item): item is WorkoutHistoryItem => Boolean(item && typeof item === 'object' && 'id' in item && typeof item.id === 'string' && 'completedAt' in item && typeof item.completedAt === 'string' && 'durationSeconds' in item && typeof item.durationSeconds === 'number' && 'exerciseCount' in item && typeof item.exerciseCount === 'number' && 'program' in item && typeof item.program === 'string' && 'day' in item && typeof item.day === 'number')).slice(0, 365));
      }
      if (typeof saved.completedExercises === 'number') setCompletedExercises(saved.completedExercises);
      if (typeof saved.completedDays === 'number') setCompletedDays(saved.completedDays);
      if (saved.programProgress && typeof saved.programProgress === 'object') setProgramProgress(saved.programProgress as Record<string, number>);
      if (typeof saved.selectedDay === 'number') setSelectedDay(Math.max(1, Math.min(saved.selectedDay, 30)));
      if (typeof saved.language === 'string') setLanguage(saved.language);
      if (saved.workoutMode === 'Time' || saved.workoutMode === 'Reps') setWorkoutMode(saved.workoutMode);
      if (typeof saved.restSeconds === 'number') setRestSeconds(saved.restSeconds);
      if (typeof saved.prepSeconds === 'number') setPrepSeconds(saved.prepSeconds);
      if (typeof saved.voice === 'boolean') setVoice(saved.voice);
      if (typeof saved.autoPlay === 'boolean') setAutoPlay(saved.autoPlay);
      if (typeof saved.vibration === 'boolean') setVibration(saved.vibration);
      if (typeof saved.metric === 'boolean') setMetric(saved.metric);
      if (typeof saved.reminder === 'boolean') setReminder(saved.reminder);
      if (typeof saved.streakProtection === 'boolean') setStreakProtection(saved.streakProtection);
      if (Array.isArray(saved.reminderDays)) setReminderDays(saved.reminderDays.filter((day): day is number => typeof day === 'number' && day >= 0 && day <= 6));
      if (typeof saved.reminderTime === 'string') setReminderTime(saved.reminderTime);
      if (typeof saved.profileName === 'string') setProfileName(saved.profileName);
      if (typeof saved.profileWeight === 'string') setProfileWeight(saved.profileWeight);
      if (Array.isArray(saved.weightLogs)) {
        setWeightLogs(saved.weightLogs.filter((item): item is WeightLog => Boolean(item && typeof item === 'object' && 'id' in item && typeof item.id === 'string' && 'loggedAt' in item && typeof item.loggedAt === 'string' && 'kilograms' in item && typeof item.kilograms === 'number' && Number.isFinite(item.kilograms) && item.kilograms > 0)).slice(-365));
      } else {
        const initialWeight = typeof saved.profileWeight === 'string' ? Number(saved.profileWeight) : Number(profile.weight);
        if (Number.isFinite(initialWeight) && initialWeight > 0) setWeightLogs([{ id: 'baseline-weight', loggedAt: new Date().toISOString(), kilograms: initialWeight }]);
      }
      if (typeof saved.plan === 'string') setPlan(saved.plan as Plan);
      if (typeof saved.customName === 'string') setCustomName(saved.customName);
      if (Array.isArray(saved.customExercises)) setCustomExercises(saved.customExercises.filter((item): item is string => typeof item === 'string'));
      if (typeof saved.customWorkoutId === 'string') setCustomWorkoutId(saved.customWorkoutId);
      if (typeof saved.savedRoutine === 'boolean') setSavedRoutine(saved.savedRoutine);
      if (typeof saved.workoutFeeling === 'string') setWorkoutFeeling(saved.workoutFeeling);
    }).catch(() => {}).finally(() => { if (active) setStorageReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    const state = { program, workoutHistory, weightLogs, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, customName, customExercises, customWorkoutId, savedRoutine, workoutFeeling };
    AsyncStorage.setItem('home-workout-state', JSON.stringify(state)).catch(() => {});
  }, [storageReady, program, workoutHistory, weightLogs, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, customName, customExercises, customWorkoutId, savedRoutine, workoutFeeling]);

  useEffect(() => {
    if (!storageReady || screen !== 'training' || program === 'Full Body Reset') return;
    setProgram('Full Body Reset');
    setSelectedDay(Math.min(completedDays + 1, 30));
    setCompletedExercises(0);
  }, [storageReady, screen, program, completedDays]);

  useEffect(() => {
    if (!storageReady || !authUserId || !supabase) return;
    let active = true;
    setCloudPreferencesMessage('Loading account settings…');
    supabase.from('user_preferences').select('*').eq('user_id', authUserId).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setCloudPreferencesMessage('Account settings could not be loaded. They are still saved on this device.');
        return;
      }
      if (data) {
        setLanguage(({ en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português', ja: '日本語' } as Record<string, string>)[data.language_code] ?? data.language_code);
        setWorkoutMode(data.workout_mode === 'reps' ? 'Reps' : 'Time');
        setRestSeconds(data.rest_seconds);
        setPrepSeconds(data.preparation_seconds);
        setVoice(data.voice_coaching_enabled);
        setAutoPlay(data.autoplay_enabled);
        setVibration(data.vibration_enabled);
        setMetric(data.unit_system !== 'imperial');
        setReminder(data.reminder_enabled);
        setReminderDays(data.reminder_days);
        setReminderTime(fromDatabaseTime(data.reminder_time));
      }
      setCloudPreferencesUserId(authUserId);
      setCloudPreferencesMessage('');
    });
    return () => { active = false; };
  }, [storageReady, authUserId]);

  useEffect(() => {
    if (!storageReady || !authUserId || !supabase || (savedRoutine && !customWorkoutId)) return;
    const client = supabase;
    let active = true;
    const restoreCustomWorkout = async () => {
      const result = customWorkoutId
        ? await client.from('custom_workouts').select('id,name').eq('user_id', authUserId).eq('id', customWorkoutId).maybeSingle()
        : await client.from('custom_workouts').select('id,name').eq('user_id', authUserId).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!active || result.error || !result.data) return;
      const { data: rows, error } = await client.from('custom_workout_exercises').select('exercise_slug,sort_order').eq('custom_workout_id', result.data.id).order('sort_order');
      if (!active || error) return;
      setCustomWorkoutId(result.data.id);
      setCustomName(result.data.name);
      setCustomExercises((rows ?? []).map((row) => bodyweightExercises.find((item) => item.slug === row.exercise_slug)?.name ?? row.exercise_slug.split('-').map((part) => part ? part[0].toUpperCase() + part.slice(1) : '').join(' ')));
      setSavedRoutine(true);
    };
    restoreCustomWorkout();
    return () => { active = false; };
  }, [storageReady, authUserId, savedRoutine, customWorkoutId]);

  useEffect(() => {
    if (!storageReady || !authUserId || !supabase) return;
    const client = supabase;
    let active = true;
    client.from('workout_sessions').select('id,notes,started_at,completed_at,duration_seconds').eq('user_id', authUserId).eq('status', 'completed').order('completed_at', { ascending: false }).limit(365).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setCloudPreferencesMessage('Workout history could not be loaded. Local progress is still available.');
        return;
      }
      let remoteFullBodyDays = 0;
      const remoteProgramProgress: Record<string, number> = {};
      const remoteHistory: WorkoutHistoryItem[] = [];
      for (const row of data ?? []) {
        const match = row.notes?.match(/^(.+) · Day (\d+)$/);
        if (!match) continue;
        const day = Number(match[2]);
        if (!Number.isInteger(day) || day < 1 || day > 30) continue;
        const programName = match[1];
        remoteHistory.push({ id: `cloud-${row.id}`, completedAt: row.completed_at ?? row.started_at, durationSeconds: row.duration_seconds ?? 0, exerciseCount: 0, program: programName, day });
        if (programName === 'Full Body Reset') remoteFullBodyDays = Math.max(remoteFullBodyDays, day);
        else remoteProgramProgress[programName] = Math.max(remoteProgramProgress[programName] ?? 0, day);
      }
      setWorkoutHistory((current) => {
        const merged = [...current];
        for (const item of remoteHistory) {
          const key = localDayKey(new Date(item.completedAt));
          const duplicate = merged.some((existing) => existing.program === item.program && existing.day === item.day && localDayKey(new Date(existing.completedAt)) === key);
          if (!duplicate) merged.push(item);
        }
        return merged.sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 365);
      });
      setCompletedDays((current) => Math.max(current, remoteFullBodyDays));
      setProgramProgress((current) => {
        const merged = { ...current };
        for (const [name, day] of Object.entries(remoteProgramProgress)) merged[name] = Math.max(current[name] ?? 0, day);
        return merged;
      });
      setSelectedDay((current) => Math.max(current, Math.min(remoteFullBodyDays + 1, 30)));
      setCloudPreferencesMessage('Workout history synced from your account.');
    });
    return () => { active = false; };
  }, [storageReady, authUserId]);

  useEffect(() => {
    if (!storageReady || !authUserId || cloudPreferencesUserId !== authUserId || !supabase) return;
    const client = supabase;
    const languageCode = ({ English: 'en', Español: 'es', Français: 'fr', Deutsch: 'de', Português: 'pt', 日本語: 'ja' } as Record<string, string>)[language] ?? 'en';
    const timer = setTimeout(() => {
      client.from('user_preferences').upsert({
        user_id: authUserId,
        language_code: languageCode,
        unit_system: metric ? 'metric' : 'imperial',
        workout_mode: workoutMode.toLowerCase(),
        rest_seconds: restSeconds,
        preparation_seconds: prepSeconds,
        voice_coaching_enabled: voice,
        autoplay_enabled: autoPlay,
        vibration_enabled: vibration,
        reminder_enabled: reminder,
        reminder_days: reminderDays,
        reminder_time: reminder ? toDatabaseTime(reminderTime) : null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }, { onConflict: 'user_id' }).then(({ error }) => {
        setCloudPreferencesMessage(error ? 'Some settings could not be synced.' : 'Settings synced to your account.');
      });
    }, 700);
    return () => clearTimeout(timer);
  }, [storageReady, authUserId, cloudPreferencesUserId, language, metric, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, reminder, reminderDays, reminderTime]);

  const setWorkoutReminderEnabled = async (enabled: boolean) => {
    if (!enabled) { setReminder(false); return; }
    if (reminderDays.length === 0) {
      setReminderStatus('Choose at least one day for your workout reminder.');
      return;
    }
    try {
      const allowed = await requestWorkoutReminderPermission();
      if (!allowed) {
        setReminderStatus('Notifications are off. Allow them in Android settings to receive reminders.');
        Alert.alert('Notifications are off', 'Allow notifications for Home Workout in Android settings, then turn reminders on again.');
        return;
      }
      setReminder(true);
    } catch {
      setReminderStatus('Could not enable notifications. Please try again.');
    }
  };
  const setEveningReminderEnabled = async (enabled: boolean) => {
    if (!enabled) { setStreakProtection(false); return; }
    try {
      const allowed = await requestWorkoutReminderPermission();
      if (!allowed) {
        setReminderStatus('Notifications are off. Allow them in Android settings to receive reminders.');
        Alert.alert('Notifications are off', 'Allow notifications for Home Workout in Android settings, then turn reminders on again.');
        return;
      }
      setStreakProtection(true);
    } catch {
      setReminderStatus('Could not enable notifications. Please try again.');
    }
  };
  const push = (next: Screen) => { setHistory((current) => [...current, screen]); setScreen(next); };
  const back = () => {
    const prev = history[history.length - 1];
    if (prev === 'training' || !prev) {
      setProgram('Full Body Reset');
      setSelectedDay(Math.min(completedDays + 1, 30));
      if (program !== 'Full Body Reset') setCompletedExercises(0);
    }
    if (prev) { setScreen(prev); setHistory((current) => current.slice(0, -1)); }
    else setScreen('training');
  };
  const tab = (next: Screen) => { setHistory([]); if (next === 'training') { setProgram('Full Body Reset'); setSelectedDay(Math.min(completedDays + 1, 30)); } setScreen(next); };
  const activeProgress = program === 'Full Body Reset' ? completedDays : programProgress[program] ?? 0;
  const dayIndex = Math.max(1, Math.min(selectedDay, 30));
  const currentProgram = programCatalog.programs.find((item) => item.title === program) ?? programCatalog.programs[0];
  const hasProgramAccess = (slug: string) => slug === 'full-body-reset' || premium || purchasedProgramSlugs.includes(slug);
  const localPlanDay = currentProgram.days[dayIndex - 1];
  const remoteDayMatches = remotePlanDay?.programSlug === currentProgram.slug && remotePlanDay.dayNumber === dayIndex;
  const currentPlanDay = remoteDayMatches ? remotePlanDay : localPlanDay;
  const mappedExercises: WorkoutExercise[] = (currentPlanDay?.exercises ?? []).map((item) => {
    const exercise = bodyweightExercises.find((entry) => entry.slug === item.exerciseSlug);
    return [exercise?.name ?? item.exerciseSlug, item.coachingNote, toClock(item.durationSeconds ?? 40), exercise?.primaryMuscles.join(' · ') ?? '', item.exerciseSlug, item.repetitions ?? undefined];
  });
  const stitchDayOneExercises: WorkoutExercise[] = [
    ['Jumping Jacks', 'Full-body pulse raise', '00:40', '', 'jumping-jack'],
    ['Arm Circles', 'Shoulder mobility', '00:30', '', 'arm-circles-front-back'],
    ['Cat-Cow Stretch', 'Thoracic spine warm-up', '00:45', '', 'cat-camel'],
    ['Incline Push-Ups', 'Chest & triceps', '00:40', '', 'push-up', 14],
    ['Plank Shoulder Taps', 'Anti-rotation core', '00:40', '', 'hand-plank', 16],
    ['Bodyweight Squats', 'Quads & glutes', '00:40', '', 'bodyweight-squat', 15],
    ['Mountain Climbers', 'Cardio core drive', '00:35', '', 'mountain-climber'],
    ['Reverse Lunges', 'Alternating legs', '00:40', '', 'bodyweight-reverse-lunge', 12],
    ['Tricep Dips', 'Chair or floor support', '00:40', '', 'diamond-push-ups', 12],
    ['Bicycle Crunches', 'Obliques & lower abs', '00:40', '', 'bicycle-crunches', 20],
    ['Modified Burpees', 'Full-body finisher', '00:40', '', 'burpee', 10],
    ["Child's Pose", 'Lower back release', '00:45', '', 'abdominals-stretch-variation-one'],
    ['Standing Quad Stretch', '30s each side', '01:00', '', 'walking-knee-hugs'],
    ['Chest Opener Stretch', 'Deep recovery breathing', '00:40', '', 'supine-overhead-shoulder-flexion-test'],
  ];
  const useStitchDayOneFallback = program === 'Full Body Reset' && dayIndex === 1 && !remoteDayMatches;
  const activeExercises: WorkoutExercise[] = useStitchDayOneFallback ? stitchDayOneExercises : mappedExercises;
  const challengeDaySections = (() => {
    const warmupSlugs = new Set(['jumping-jack', 'arm-circles-front-back', 'cat-camel']);
    const cooldownSlugs = new Set(['abdominals-stretch-variation-one', 'walking-knee-hugs', 'supine-overhead-shoulder-flexion-test']);
    const sectionDefs = program === 'Full Body Reset' && dayIndex === 1
      ? [
          { title: 'Guided Warm-Up', slugs: warmupSlugs },
          { title: 'Main Workout', slugs: null },
          { title: 'Cool-Down', slugs: cooldownSlugs },
        ]
      : [{ title: `${currentPlanDay?.phaseTitle ?? 'Day'} Workout`, slugs: null }];
    return sectionDefs.map((section, index) => {
      const sectionExercises = section.slugs === warmupSlugs
        ? activeExercises.filter((item) => warmupSlugs.has(item[4] ?? ''))
        : section.slugs === cooldownSlugs
          ? activeExercises.filter((item) => cooldownSlugs.has(item[4] ?? ''))
          : sectionDefs.length === 3
            ? activeExercises.filter((item) => !warmupSlugs.has(item[4] ?? '') && !cooldownSlugs.has(item[4] ?? ''))
            : activeExercises;
      const sectionSeconds = sectionExercises.reduce((sum, item) => sum + toSeconds(item[2]), 0);
      return {
        title: `${index + 1}. ${section.title}`,
        summary: useStitchDayOneFallback
          ? ['3 min · 3 exercises', '12 min · 8 exercises', '3 min · 3 exercises'][index]
          : `${Math.max(1, Math.round(sectionSeconds / 60))} min · ${sectionExercises.length} exercises`,
        exercises: sectionExercises.map(([name, detail, duration, muscles, , repetitions]) => ({ name, detail, duration: repetitions ? `×${repetitions}` : duration, muscles })),
      };
    });
  })();
  const workoutDurationSeconds = activeExercises.reduce((sum, item) => sum + toSeconds(item[2]), 0);
  const workoutDurationMinutes = useStitchDayOneFallback ? 18 : Math.max(1, Math.round(workoutDurationSeconds / 60));
  const estimatedCalories = Math.max(1, Math.round(activeExercises.reduce((sum, item) => {
    const exercise = bodyweightExercises.find((entry) => entry.slug === item[4]);
    const met = Number(exercise?.met) || 4;
    return sum + (3.5 * met * (Number(profileWeight) || 65) / 200) * (toSeconds(item[2]) / 60);
  }, 0)));
  const exerciseIndex = Math.min(completedExercises, Math.max(activeExercises.length - 1, 0));
  const currentExercise = activeExercises[exerciseIndex] ?? exercises[0];
  const currentPlanExercise = currentPlanDay?.exercises.find((item) => item.exerciseSlug === currentExercise[4]);
  const targetRepetitions = currentPlanExercise?.repetitions ?? currentExercise[5] ?? 15;
  useEffect(() => { setTimeLeft(toSeconds(currentExercise[2])); }, [completedExercises, program, dayIndex]);
  useEffect(() => {
    if (!storageReady || !supabase) return;
    const client = supabase;
    let active = true;
    setRemotePlanDay(null);
    const loadPublishedPlanDay = async () => {
      const { data: plan } = await client.from('programs').select('id').eq('slug', currentProgram.slug).eq('is_published', true).maybeSingle();
      if (!plan) return;
      const { data: day } = await client.from('program_days').select('id,day_number,title,is_rest_day,phase_id').eq('program_id', plan.id).eq('day_number', dayIndex).maybeSingle();
      if (!day) return;
      const [{ data: phase }, { data: assignments }] = await Promise.all([
        day.phase_id ? client.from('program_phases').select('title').eq('id', day.phase_id).maybeSingle() : Promise.resolve({ data: null }),
        client.from('program_day_exercises').select('exercise_slug,sort_order,sets,repetitions,duration_seconds,rest_seconds,coaching_note').eq('program_day_id', day.id).order('sort_order'),
      ]);
      if (!active) return;
      setRemotePlanDay({
        programSlug: currentProgram.slug,
        id: day.id,
        dayNumber: day.day_number,
        title: day.title ?? localPlanDay.title,
        phaseTitle: phase?.title ?? localPlanDay.phaseTitle,
        isRestDay: day.is_rest_day,
        exercises: (assignments ?? []).map((row) => ({ exerciseSlug: row.exercise_slug, sortOrder: row.sort_order, sets: row.sets ?? 1, repetitions: row.repetitions, durationSeconds: row.duration_seconds, restSeconds: row.rest_seconds ?? 20, coachingNote: row.coaching_note ?? '' })),
      });
    };
    loadPublishedPlanDay().catch(() => {});
    return () => { active = false; };
  }, [storageReady, currentProgram.slug, dayIndex]);
  useEffect(() => {
    if (screen !== 'workout' || paused || timeLeft <= 0 || workoutMode === 'Reps') return;
    const timer = setInterval(() => setTimeLeft((value) => Math.max(value - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [screen, paused, timeLeft > 0, workoutMode]);
  useEffect(() => {
    if (screen !== 'rest') return;
    if (restRemaining <= 0) {
      setHistory([]);
      setScreen('workout');
      return;
    }
    const timer = setInterval(() => setRestRemaining((value) => Math.max(value - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [screen, restRemaining <= 0]);

  useEffect(() => {
    if (screen !== 'complete' || syncedWorkoutRunId.current === workoutRunId.current) return;
    const currentRunId = workoutRunId.current;
    syncedWorkoutRunId.current = currentRunId;
    let active = true;
    const syncCompletedWorkout = async () => {
      if (!supabase) {
        if (active) setSessionSyncMessage('Workout saved on this device.');
        return;
      }
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData.user) {
        if (active) setSessionSyncMessage('Workout saved on this device. Sign in to sync future sessions.');
        return;
      }

      const completedAt = new Date();
      const startedAt = workoutStartedAt.current ?? completedAt.getTime();
      const durationSeconds = Math.max(0, Math.floor((completedAt.getTime() - startedAt) / 1000));
      setSessionDurationSeconds(durationSeconds);
      const { data: session, error: sessionError } = await supabase.from('workout_sessions').insert({
        user_id: userData.user.id,
        status: 'completed',
        started_at: new Date(startedAt).toISOString(),
        completed_at: completedAt.toISOString(),
        duration_seconds: durationSeconds,
        feeling: workoutDetailsRef.current.workoutFeeling || null,
        notes: `${program} · Day ${dayIndex}`,
      }).select('id').single();
      if (sessionError) {
        if (active) setSessionSyncMessage('Workout saved on this device. Account backup is unavailable right now.');
        return;
      }

      const sessionExercises = activeExercises.map(([name, , duration, , slug], index) => ({
        session_id: session.id,
        exercise_slug: slug ?? bodyweightExercises.find((item) => item.name.toLowerCase() === name.toLowerCase())?.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        sort_order: index + 1,
        completed_duration_seconds: toSeconds(duration),
        skipped: false,
      }));
      const { error: exerciseError } = await supabase.from('workout_session_exercises').insert(sessionExercises);
      let weightSyncFailed = false;
      const loggedWeight = Number(workoutDetailsRef.current.profileWeight);
      if (Number.isFinite(loggedWeight) && loggedWeight > 0) {
        const { error: weightError } = await supabase.from('weight_logs').insert({ user_id: userData.user.id, weight_kg: loggedWeight });
        const { error: profileError } = await supabase.from('profiles').update({ current_weight_kg: loggedWeight }).eq('id', userData.user.id);
        weightSyncFailed = Boolean(weightError || profileError);
      }
      if (active) setSessionSyncMessage(exerciseError ? 'Workout saved. Exercise details could not be backed up.' : weightSyncFailed ? 'Workout synced; weight could not be backed up.' : 'Workout synced to your account.');
    };
    syncCompletedWorkout().catch(() => {
      if (active) setSessionSyncMessage('Workout saved on this device. Account backup is unavailable right now.');
    });
    return () => { active = false; };
  }, [screen, program, dayIndex]);
  const streak = useMemo(() => {
    const activeDays = new Set(workoutHistory.map((item) => localDayKey(new Date(item.completedAt))));
    let cursor = new Date();
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    if (!activeDays.has(localDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (activeDays.has(localDayKey(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [workoutHistory]);
  const totalMinutes = useMemo(() => Math.floor(workoutHistory.reduce((total, item) => total + item.durationSeconds, 0) / 60), [workoutHistory]);
  const weekActivity = useMemo(() => {
    const today = new Date();
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index);
      const minutes = Math.floor(workoutHistory.filter((item) => localDayKey(new Date(item.completedAt)) === localDayKey(date)).reduce((total, item) => total + item.durationSeconds, 0) / 60);
      return { label: date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 1), minutes };
    });
  }, [workoutHistory]);
  const weekMinutes = weekActivity.reduce((total, item) => total + item.minutes, 0);
  const weekMaxMinutes = Math.max(1, ...weekActivity.map((item) => item.minutes));
  const previousWeekMinutes = useMemo(() => {
    const today = new Date();
    const daysSinceMonday = (today.getDay() + 6) % 7;
    const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysSinceMonday);
    const previousMonday = new Date(currentMonday.getFullYear(), currentMonday.getMonth(), currentMonday.getDate() - 7);
    return workoutHistory.reduce((total, item) => {
      const date = new Date(item.completedAt);
      return date >= previousMonday && date < currentMonday ? total + Math.floor(item.durationSeconds / 60) : total;
    }, 0);
  }, [workoutHistory]);
  const isLockedProgramPreview = screen === 'challenge' && currentProgram.accessTier === 'premium' && !hasProgramAccess(currentProgram.slug);
  const isMainTab = ['training', 'reports', 'workoutHistory', 'settings', 'challengeDay'].includes(screen) || isLockedProgramPreview;
  const hasMainHeader = ['training', 'reports', 'settings'].includes(screen);
  const activeTab = ['challengeDay', 'challenge', 'challenges'].includes(screen) ? 'training' : ['profile', 'workoutSettings', 'language', 'reminder', 'subscription'].includes(screen) ? 'settings' : screen === 'workoutHistory' ? 'reports' : screen;
  const isWorkoutScreen = ['workout', 'rest', 'exit', 'complete'].includes(screen);
  const isSettingsRoute = ['profile', 'workoutSettings', 'language', 'reminder', 'subscription'].includes(screen);
  const navTitle = ({ challenge: program, challengeDay: `Day ${dayIndex} Overview`, challenges: '30-Day Challenges', workout: 'Active Workout', rest: 'Rest Interval', exit: 'End Workout?', complete: 'Session Complete', reports: 'Progress Reports', workoutHistory: 'History', settings: 'Settings', profile: 'My Profile', workoutSettings: 'Workout Settings', language: 'Language', reminder: 'Reminder', subscription: 'Subscription', customWorkout: 'Custom Workout Builder', premium: 'Go Pro', checkout: 'Confirm Payment', account: 'Account backup' } as Partial<Record<Screen, string>>)[screen] ?? 'Home Workout';

  const startWorkout = (resume = false) => {
    if (!resume) {
      setCompletedExercises(0);
      setTimeLeft(toSeconds(activeExercises[0]?.[2] ?? exercises[0][2]));
      workoutStartedAt.current = Date.now();
      workoutRunId.current += 1;
      localSavedRunId.current = null;
      syncedWorkoutRunId.current = null;
      setSessionDurationSeconds(0);
      setSessionSyncMessage('');
      setWorkoutFeeling('');
    } else if (!workoutStartedAt.current) {
      workoutStartedAt.current = Date.now();
    }
    setPaused(false);
    setHistory([]);
    setScreen('workout');
  };
  const finishExercise = () => {
    if (completedExercises >= activeExercises.length - 1) {
      const completedAt = new Date();
      const startedAt = workoutStartedAt.current ?? completedAt.getTime();
      const durationSeconds = Math.max(0, Math.floor((completedAt.getTime() - startedAt) / 1000));
      setSessionDurationSeconds(durationSeconds);
      if (localSavedRunId.current !== workoutRunId.current) {
        localSavedRunId.current = workoutRunId.current;
        setWorkoutHistory((current) => [{
          id: `local-${workoutRunId.current}`,
          completedAt: completedAt.toISOString(),
          durationSeconds,
          exerciseCount: activeExercises.length,
          program,
          day: dayIndex,
        }, ...current].slice(0, 365));
      }
      setCompletedExercises(activeExercises.length);
      setHistory([]);
      setScreen('complete');
      return;
    }
    setCompletedExercises((value) => value + 1);
    setRestRemaining(restSeconds);
    setRestTotal(restSeconds);
    setPaused(false);
    setHistory([]);
    setScreen('rest');
  };
  useEffect(() => {
    if (screen !== 'workout' || workoutMode !== 'Time' || paused || timeLeft > 0) return;
    const exerciseKey = `${workoutRunId.current}:${program}:${dayIndex}:${completedExercises}`;
    if (timedExerciseCompletionRef.current === exerciseKey) return;
    timedExerciseCompletionRef.current = exerciseKey;
    finishExercise();
  }, [screen, workoutMode, paused, timeLeft, program, dayIndex, completedExercises]);
  const notifyPaymentUnavailable = () => Alert.alert('Payments are coming soon', 'Chapa checkout is not connected yet. No payment will be taken, and Premium will not unlock until a verified purchase is available in Ethiopia.');
  const restorePurchases = async () => {
    if (!authUserId || !supabase) {
      Alert.alert('Sign in to check purchases', 'Your purchases can only be restored to the account used to buy them.');
      return;
    }
    const client = supabase;
    try {
    const [{ data: subscriptions, error: subscriptionError }, { data: programs, error: programsError }] = await Promise.all([
      client.from('subscriptions').select('status,current_period_end,billing_country_code').eq('user_id', authUserId),
      client.from('programs').select('id,slug').eq('is_published', true),
    ]);
    if (subscriptionError || programsError) {
      Alert.alert('Could not check purchases', 'Check your connection and try again.');
      return;
    }
    const now = Date.now();
    const hasSubscription = (subscriptions ?? []).some((item) => item.billing_country_code === 'ET' && ['trialing', 'active'].includes(item.status) && (!item.current_period_end || new Date(item.current_period_end).getTime() > now));
    const premiumProgramIds = (programs ?? []).filter((item) => item.slug !== 'full-body-reset').map((item) => item.id);
    const { data: purchases, error: purchaseError } = premiumProgramIds.length
      ? await client.from('program_purchases').select('program_id').eq('user_id', authUserId).eq('status', 'paid').in('program_id', premiumProgramIds)
      : { data: [], error: null };
    if (purchaseError) {
      Alert.alert('Could not check purchases', 'Check your connection and try again.');
      return;
    }
    const purchasedIds = new Set((purchases ?? []).map((item) => item.program_id));
    const restoredSlugs = (programs ?? []).filter((item) => purchasedIds.has(item.id)).map((item) => item.slug);
    setPremium(hasSubscription);
    setPurchasedProgramSlugs(restoredSlugs);
    Alert.alert('Purchases checked', hasSubscription || restoredSlugs.length ? 'Your verified purchases are active on this account.' : 'No verified purchases are linked to this account.');
    } catch {
      Alert.alert('Could not check purchases', 'Check your connection and try again.');
    }
  };
  const finishDay = () => { setProgramProgress((current) => ({ ...current, [program]: Math.max(current[program] ?? 0, dayIndex) })); if (program === 'Full Body Reset') setCompletedDays((value) => Math.max(value, dayIndex)); setSelectedDay(Math.min(dayIndex + 1, 30)); setCompletedExercises(0); setHistory([]); setScreen('challenge'); };
  const finishRecoveryDay = () => { setProgramProgress((current) => ({ ...current, [program]: Math.max(current[program] ?? 0, dayIndex) })); if (program === 'Full Body Reset') setCompletedDays((value) => Math.max(value, dayIndex)); setSelectedDay(Math.min(dayIndex + 1, 30)); setHistory([]); setScreen('challenge'); };
  const saveProfile = async () => {
    const weight = Number(profileWeight);
    if (!profileName.trim() || !Number.isFinite(weight) || weight <= 0) {
      setCloudPreferencesMessage('Enter a name and a valid current weight.');
      return;
    }
    const updatedProfile = { ...profile, accountName: profileName.trim(), weight: profileWeight };
    if (Number(profile.weight) !== weight) {
      setWeightLogs((current) => [...current, { id: `weight-${Date.now()}`, loggedAt: new Date().toISOString(), kilograms: weight }].slice(-365));
    }
    onProfileUpdate(updatedProfile);
    if (supabase && authUserId) {
      const { error } = await supabase.from('profiles').update({ display_name: profileName.trim(), current_weight_kg: weight }).eq('id', authUserId);
      setCloudPreferencesMessage(error ? 'Profile is saved on this device; account backup failed.' : 'Profile synced to your account.');
    } else {
      setCloudPreferencesMessage('Profile saved on this device. Sign in to back it up.');
    }
    back();
  };
  const saveWeightLog = async (value: number) => {
    if (!Number.isFinite(value) || value < 20 || value > 400) return;
    const rounded = Number(value.toFixed(1));
    setProfileWeight(rounded.toFixed(1));
    setWeightLogs((current) => [...current, { id: `weight-${Date.now()}`, loggedAt: new Date().toISOString(), kilograms: rounded }].slice(-365));
    onProfileUpdate({ ...profile, weight: rounded.toFixed(1) });
    if (supabase && authUserId) {
      const { error } = await supabase.from('profiles').update({ current_weight_kg: rounded }).eq('id', authUserId);
      setCloudPreferencesMessage(error ? 'Weight saved on this device; account backup failed.' : 'Weight saved and synced to your account.');
    } else {
      setCloudPreferencesMessage('Weight saved on this device. Sign in to back it up.');
    }
  };
  const saveRoutine = () => {
    const routineName = customName.trim();
    if (!routineName || customExercises.length === 0) {
      setCloudPreferencesMessage('Add a name and at least one exercise before saving the routine.');
      return;
    }
    setSavedRoutine(true);
    back();
    if (!supabase || !authUserId) {
      setCloudPreferencesMessage('Routine saved on this device. Sign in to back it up.');
      return;
    }
    const client = supabase;

    const syncRoutine = async () => {
      let routineId = customWorkoutId;
      if (routineId) {
        const { data, error } = await client.from('custom_workouts').update({ name: routineName }).eq('id', routineId).eq('user_id', authUserId).select('id').maybeSingle();
        if (error) throw error;
        if (!data) routineId = null;
      }
      if (!routineId) {
        const { data, error } = await client.from('custom_workouts').insert({ user_id: authUserId, name: routineName }).select('id').single();
        if (error) throw error;
        routineId = data.id;
        setCustomWorkoutId(routineId);
      }
      const { error: deleteError } = await client.from('custom_workout_exercises').delete().eq('custom_workout_id', routineId);
      if (deleteError) throw deleteError;
      const rows = customExercises.map((name, index) => ({
        custom_workout_id: routineId,
        exercise_slug: bodyweightExercises.find((item) => item.name === name)?.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        sort_order: index + 1,
        sets: 3,
        repetitions: 12,
        rest_seconds: restSeconds,
      }));
      const { error: insertError } = await client.from('custom_workout_exercises').insert(rows);
      if (insertError) throw insertError;
      setCloudPreferencesMessage('Custom workout synced to your account.');
    };
    syncRoutine().catch(() => setCloudPreferencesMessage('Routine is saved on this device; account backup failed.'));
  };
  const openProgram = (name: string) => {
    const nextDay = Math.min((name === 'Full Body Reset' ? completedDays : programProgress[name] ?? 0) + 1, 30);
    const resumeFullBodyWorkout = name === 'Full Body Reset'
      && program === 'Full Body Reset'
      && completedExercises > 0
      && completedExercises < activeExercises.length;
    setProgram(name);
    setSelectedDay(nextDay);
    if (name === 'Full Body Reset') {
      startWorkout(resumeFullBodyWorkout);
      return;
    }
    push('challenge');
  };

  return (
    <SafeAreaView style={[s.safeArea, (screen === 'workout' || screen === 'rest') && s.fullViewportWorkout]}>
      {screen !== 'workout' && screen !== 'rest' && screen !== 'exit' && screen !== 'complete' && screen !== 'premium' && screen !== 'checkout' && screen !== 'challengeDay' && !isLockedProgramPreview ? <View style={s.appHeader}>
        {hasMainHeader ? <>
          <View style={s.headerBrandWrap}><View style={s.brandMark}><AppIcon name="bolt" size={18} color={C.white} /></View><View><Text style={s.brandName}>Home Workout</Text></View></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Upgrade to Pro" onPress={() => push('premium')} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.accent }}><AppIcon name="workspacePremium" size={16} color={C.white} /><Text style={{ color: C.white, fontSize: 12, fontWeight: '600' }}>Pro</Text></Pressable>
        </> : <>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={isSettingsRoute ? s.settingsBackButton : s.headerIcon}><AppIcon name="arrowBack" size={20} color={C.ink} /></Pressable>
          <View style={[s.headerCenter, isSettingsRoute && s.settingsHeaderCenter]}>{!isLockedProgramPreview ? <Text style={s.headerTitle}>{navTitle}</Text> : null}{isWorkoutScreen ? <Text style={s.headerSubtitle}>Day {dayIndex} · {program}</Text> : null}</View>
          {screen === 'subscription' ? <View style={s.settingsPlanPill}><Text style={s.settingsPlanText}>{premium ? 'Pro Plan' : 'Free Plan'}</Text></View> : screen === 'workoutHistory' ? <Pressable accessibilityRole="button" accessibilityLabel="Upgrade to Pro" onPress={() => push('premium')} style={s.settingsProPill}><AppIcon name="workspacePremium" size={16} color={C.white} /><Text style={s.settingsProText}>Pro</Text></Pressable> : isSettingsRoute ? <Pressable accessibilityRole="button" accessibilityLabel="Upgrade to Pro" onPress={() => push('premium')} style={s.settingsProPill}><AppIcon name="workspacePremium" size={16} color={C.white} /><Text style={s.settingsProText}>Pro</Text></Pressable> : <View style={s.headerIcon} />}
        </>}
      </View> : null}
      <ScrollView contentContainerStyle={[s.content, isWorkoutScreen && s.workoutContent, screen === 'complete' && s.completeContent, (screen === 'training' || screen === 'settings') && s.dashboardContent, isSettingsRoute && s.settingsPage, (screen === 'challengeDay' || isLockedProgramPreview) && s.fullBleedContent, (screen === 'workout' || screen === 'rest' || screen === 'exit') && s.playerContent]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {screen === 'account' ? <AccountAccess profile={profile} onProfileChange={onProfileUpdate} onDone={(email) => { setSessionEmail(email); back(); }} /> : null}
        {screen === 'training' ? (
          <TodayScreen
            firstName={profileName.split(' ')[0] || 'there'}
            streak={streak}
            dayIndex={dayIndex}
            completedDays={completedDays}
            exerciseCount={activeExercises.length}
            nextExerciseName={activeExercises[completedExercises]?.[0] ?? activeExercises[0]?.[0] ?? 'Your next exercise'}
            sessionMinutes={workoutDurationMinutes}
            completedExercises={completedExercises}
            weekMinutes={weekMinutes}
            weekActivity={weekActivity}
            weekMaxMinutes={weekMaxMinutes}
            hasWorkoutHistory={workoutHistory.length > 0}
            canAccessProgram={hasProgramAccess}
            onStartWorkout={() => {
              const resume = program === 'Full Body Reset'
                && completedExercises > 0
                && completedExercises < activeExercises.length;
              setProgram('Full Body Reset');
              setSelectedDay(Math.min(completedDays + 1, 30));
              startWorkout(resume);
            }}
            onOpenChallenges={() => push('challenges')}
            onOpenProgram={openProgram}
            onOpenProgress={() => tab('reports')}
            onOpenReminders={() => push('reminder')}
          />
        ) : null}

        {screen === 'challenges' || screen === 'challenge' ? (
          <>
            {screen === 'challenges' ? (
              <ChallengeCatalogScreen
                programs={programCatalog.programs.map((item) => ({
                  slug: item.slug,
                  title: item.title,
                  description: item.description,
                  isFree: item.accessTier === 'free',
                  progress: item.title === 'Full Body Reset' ? completedDays : programProgress[item.title] ?? 0,
                  unlocked: hasProgramAccess(item.slug),
                }))}
                onSelect={openProgram}
              />
            ) : (
              currentProgram.accessTier === 'premium' && !hasProgramAccess(currentProgram.slug) ? (
                <PremiumLockedPreviewScreen
                  title={program}
                  phases={currentProgram.phases}
                  durationMinutes={workoutDurationMinutes}
                  estimatedCalories={estimatedCalories}
                  exercises={activeExercises.map(([name, detail, duration]) => ({ name, detail, duration }))}
                  onUnlock={() => push('premium')}
                  onBack={back}
                />
              ) : <ChallengeDetailsScreen
                title={program}
                description={currentProgram.description}
                fitnessLevel={profile.level || 'All levels'}
                isFree={currentProgram.accessTier === 'free'}
                unlocked={hasProgramAccess(currentProgram.slug)}
                completedDays={activeProgress}
                selectedDay={dayIndex}
                phases={currentProgram.phases}
                dayTitle={currentPlanDay.title}
                phaseTitle={currentPlanDay.phaseTitle}
                isRestDay={currentPlanDay.isRestDay}
                durationMinutes={workoutDurationMinutes}
                exerciseCount={activeExercises.length}
                exercises={activeExercises.map(([name, detail, duration]) => ({ name, detail, duration }))}
                onSelectDay={(day) => setSelectedDay(day)}
                onStartDay={() => push('challengeDay')}
                onCompleteRecovery={finishRecoveryDay}
                onUnlock={() => push('premium')}
              />
            )}
          </>
        ) : null}

        {screen === 'challengeDay' ? (
          <ChallengeDayView
            challengeName={program}
            dayTitle={currentPlanDay.title}
            phaseTitle={currentPlanDay.phaseTitle}
            dayNumber={dayIndex}
            completedDays={activeProgress}
            durationMinutes={workoutDurationMinutes}
            estimatedCalories={estimatedCalories}
            sections={challengeDaySections}
            hasAccess={hasProgramAccess(currentProgram.slug)}
            isRestDay={currentPlanDay.isRestDay}
            resume={completedExercises > 0 && completedExercises < activeExercises.length}
            onStart={() => startWorkout(completedExercises > 0 && completedExercises < activeExercises.length)}
            onCompleteRecovery={finishRecoveryDay}
            onUnlock={() => push('premium')}
            onAdjustSchedule={() => push('workoutSettings')}
            onBack={back}
          />
        ) : null}

        {screen === 'workout' ? <ActiveWorkoutPlayer
          exerciseName={currentExercise[0]}
          formCue={currentExercise[1]}
          exerciseNumber={completedExercises + 1}
          exerciseCount={activeExercises.length}
          durationSeconds={toSeconds(currentExercise[2])}
          remainingSeconds={timeLeft}
          repetitions={targetRepetitions}
          mode={workoutMode === 'Reps' ? 'Reps' : 'Time'}
          paused={paused}
          voiceEnabled={voice}
          demo={<ExerciseDemo
            exerciseName={currentExercise[0]}
            exerciseSlug={currentExercise[4]}
            stageHeight={380}
            audioEnabled={voice}
            posterSource={currentExercise[4] === 'jumping-jack'
              ? require('../../assets/images/stitch-workout-jumping-jacks.jpg')
              : currentExercise[4] === 'bodyweight-squat'
                ? require('../../assets/images/stitch-workout-bodyweight-squat.jpg')
                : undefined}
          />}
          onToggleMode={() => setWorkoutMode((value) => value === 'Time' ? 'Reps' : 'Time')}
          onTogglePause={() => setPaused((value) => !value)}
          onComplete={finishExercise}
          onPrevious={() => { setCompletedExercises((value) => Math.max(value - 1, 0)); setPaused(false); }}
          onExit={() => push('exit')}
          onHelp={() => Alert.alert(currentExercise[0], currentExercise[1] || 'Move with control and use a comfortable range of motion.')}
          onToggleVoice={() => setVoice((value) => !value)}
        /> : null}

        {screen === 'rest' ? (
          <WorkoutRestScreen
            nextExercise={currentExercise[0]}
            nextDetail={currentExercise[1]}
            nextDuration={currentExercise[5] ? `×${currentExercise[5]}` : currentExercise[2]}
            nextNumber={completedExercises + 1}
            exerciseCount={activeExercises.length}
            remainingSeconds={restRemaining}
            previewSource={require('../../assets/images/stitch-rest-arm-circles.jpg')}
            onAddTime={() => setRestRemaining((value) => value + 20)}
            onSetRestTime={(seconds) => { setRestSeconds(seconds); setRestRemaining(seconds); setRestTotal(seconds); }}
            onSkip={() => { setHistory([]); setScreen('workout'); }}
            onExit={() => push('exit')}
          />
        ) : null}

        {screen === 'exit' ? <WorkoutExitConfirmScreen
          backdrop={<ActiveWorkoutPlayer
            exerciseName={currentExercise[0]}
            formCue={currentExercise[1]}
            exerciseNumber={completedExercises + 1}
            exerciseCount={activeExercises.length}
            durationSeconds={toSeconds(currentExercise[2])}
            remainingSeconds={timeLeft}
            repetitions={targetRepetitions}
            mode={workoutMode === 'Reps' ? 'Reps' : 'Time'}
            paused={paused}
            voiceEnabled={voice}
            demo={<ExerciseDemo
              exerciseName={currentExercise[0]}
              exerciseSlug={currentExercise[4]}
              stageHeight={380}
              audioEnabled={false}
              posterSource={currentExercise[4] === 'jumping-jack'
                ? require('../../assets/images/stitch-workout-jumping-jacks.jpg')
                : currentExercise[4] === 'bodyweight-squat'
                  ? require('../../assets/images/stitch-workout-bodyweight-squat.jpg')
                  : undefined}
            />}
            onToggleMode={() => {}}
            onTogglePause={() => {}}
            onComplete={() => {}}
            onPrevious={() => {}}
            onExit={() => {}}
            onHelp={() => {}}
            onToggleVoice={() => {}}
          />}
          onKeepGoing={back}
          onEnd={() => { setHistory([]); setScreen('training'); }}
        /> : null}

        {screen === 'complete' ? <WorkoutCompleteScreen day={dayIndex} program={program} durationSeconds={sessionDurationSeconds} exerciseCount={activeExercises.length} feeling={workoutFeeling} onFeeling={setWorkoutFeeling} weight={profileWeight} height={Number(profile.height) || 170} metric={metric} onMetricChange={setMetric} onWeightChange={setProfileWeight} onEditHeight={() => push('profile')} onFinish={finishDay} /> : null}

        {screen === 'reports' ? <ReportsAnalyticsScreen sessions={workoutHistory} weekActivity={weekActivity} previousWeekMinutes={previousWeekMinutes} weight={profileWeight} height={Number(profile.height) || 170} weightLogs={weightLogs} onWeightChange={setProfileWeight} onWeightLog={saveWeightLog} onOpenHistory={() => push('workoutHistory')} onEditHeight={() => push('profile')} /> : null}
        {screen === 'workoutHistory' ? <WorkoutHistoryScreen sessions={workoutHistory} weight={Number(profileWeight) || 65} /> : null}

        {screen === 'settings' ? <>
          <Text style={s.pageHeading}>Settings</Text>
          <Pressable accessibilityRole="button" onPress={() => push('premium')} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 16, borderRadius: 12, backgroundColor: '#F5EBD8', borderWidth: 1, borderColor: '#AE4631' }, pressed && { opacity: 0.84 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#AE4631', alignItems: 'center', justifyContent: 'center' }}><AppIcon name="workspacePremium" size={22} color="#FFFFFF" /></View><View style={{ gap: 4 }}><Text style={{ color: C.ink, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' }}>Upgrade to Pro</Text><Text style={{ color: '#4A3723', fontSize: 12, lineHeight: 16, fontFamily: 'InterRegular' }}>No ads · All 6 programs · Save 67%</Text></View></View><AppIcon name="chevron" size={20} color="#AE4631" />
          </Pressable>
          <View style={s.settingsGroup}>
            {[
              { label: 'Subscription & Plan', value: premium ? 'Pro' : 'Free', icon: 'workspacePremium' as const, tone: 'secondary' as const, action: () => push('subscription') },
              { label: 'My Profile', icon: 'person' as const, tone: 'primary' as const, action: () => push('profile') },
              { label: 'Workout Settings', icon: 'settings' as const, tone: 'primary' as const, action: () => push('workoutSettings') },
              { label: 'Language', icon: 'language' as const, tone: 'neutral' as const, action: () => push('language') },
              { label: 'Reminder', icon: 'reminder' as const, tone: 'secondary' as const, action: () => push('reminder') },
            ].map((item, index) => <Pressable key={item.label} accessibilityRole="button" onPress={item.action} style={({ pressed }) => [s.settingsRow, index === 4 && s.settingsLastRow, pressed && s.settingsRowPressed]}>
              <View style={s.settingsRowLead}><View style={[s.settingsRowIcon, item.tone === 'secondary' && s.settingsRowIconSecondary, item.tone === 'neutral' && s.settingsRowIconNeutral]}><AppIcon name={item.icon} size={20} color={item.tone === 'secondary' ? '#4A3723' : item.tone === 'neutral' ? C.muted : C.accent} /></View><Text style={s.settingsRowLabel}>{item.label}</Text></View>
              <View style={s.settingsRowTrail}>{item.value ? <Text style={s.settingsRowValue}>{item.value}</Text> : null}<AppIcon name="chevron" size={18} color={C.muted} /></View>
            </Pressable>)}
          </View>
          <View style={s.settingsGroup}>
            {[
              { label: 'Share with friends', icon: 'share' as const, action: () => Alert.alert('Share Home Workout', 'Sharing will be available soon.') },
              { label: 'Rate us', icon: 'message' as const, action: () => Alert.alert('Rate Home Workout', 'App store rating will be available soon.') },
              { label: 'Feedback', icon: 'edit' as const, action: () => Alert.alert('Feedback', 'Feedback will be available soon.') },
              { label: 'Privacy Policy', icon: 'visibility' as const, action: () => Alert.alert('Privacy Policy', 'Privacy policy link will be available soon.') },
            ].map((item, index) => <Pressable key={item.label} accessibilityRole="button" onPress={item.action} style={({ pressed }) => [s.settingsRow, index === 3 && s.settingsLastRow, pressed && s.settingsRowPressed]}>
              <View style={s.settingsRowLead}><View style={s.settingsRowIconNeutral}><AppIcon name={item.icon} size={20} color={item.label === 'Rate us' ? '#B54B34' : C.muted} /></View><Text style={s.settingsRowLabel}>{item.label}</Text></View><AppIcon name="chevron" size={18} color={C.muted} />
            </Pressable>)}
          </View>
        </> : null}


        {screen === 'profile' ? <>
          <Text style={s.settingsSectionTitle}>Body &amp; Profile</Text>
          <View style={{ padding: 16, backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: C.line }}>
            <View style={s.row}><Text style={s.rowLabel}>Gender</Text><Text style={s.rowValue}>{profile.gender}</Text></View>
            <View style={s.row}><Text style={s.rowLabel}>Birth Year</Text><Text style={s.rowValue}>{profile.birthYear}</Text></View>
            <View style={s.row}><Text style={s.rowLabel}>Height</Text><Text style={s.rowValue}>{profile.height} cm</Text></View>
            <View style={[s.row, { borderBottomWidth: 0 }]}><Text style={s.rowLabel}>Current Weight</Text><View style={{ flexDirection: 'row', alignItems: 'center' }}><TextInput value={profileWeight} onChangeText={setProfileWeight} keyboardType="decimal-pad" style={[s.input, { width: 90, height: 40, marginTop: 0, textAlign: 'right' }]} /><Text style={s.rowValue}> kg</Text></View></View>
          </View><Button label="Save Profile" onPress={saveProfile} />
        </> : null}

        {screen === 'workoutSettings' ? <>
          <View style={s.settingsSection}><Text style={s.settingsHeading}>Pacing &amp; Timers</Text><View style={s.settingsGroup}>
            <View style={s.settingsControlRow}><View style={s.settingsControlLead}><AppIcon name="timer" size={20} color={C.accent} /><Text style={s.settingsControlLabel}>Workout Mode</Text></View><View style={s.segmentControl}>{['Reps', 'Time'].map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: workoutMode === value }} onPress={() => setWorkoutMode(value)} style={[s.segmentOption, workoutMode === value && s.segmentSelected]}><Text style={[s.segmentText, workoutMode === value && s.segmentTextSelected]}>{value}</Text></Pressable>)}</View></View>
            <View style={s.settingsControlRow}><View style={s.settingsControlLead}><AppIcon name="timer" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Rest Timer</Text></View><View style={s.settingsStepper}><Pressable accessibilityRole="button" accessibilityLabel="Decrease rest timer" onPress={() => setRestSeconds((v) => Math.max(0, v - 5))} style={s.settingsStepButton}><Text style={s.settingsStepText}>−</Text></Pressable><Text style={s.settingsStepValue}>{restSeconds}s</Text><Pressable accessibilityRole="button" accessibilityLabel="Increase rest timer" onPress={() => setRestSeconds((v) => v + 5)} style={s.settingsStepButton}><Text style={s.settingsStepText}>+</Text></Pressable></View></View>
            <View style={[s.settingsControlRow, s.settingsControlLast]}><View style={s.settingsControlLead}><AppIcon name="timer" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Preparation Countdown</Text></View><View style={s.settingsStepper}><Pressable accessibilityRole="button" accessibilityLabel="Decrease preparation countdown" onPress={() => setPrepSeconds((v) => Math.max(0, v - 5))} style={s.settingsStepButton}><Text style={s.settingsStepText}>−</Text></Pressable><Text style={s.settingsStepValue}>{prepSeconds}s</Text><Pressable accessibilityRole="button" accessibilityLabel="Increase preparation countdown" onPress={() => setPrepSeconds((v) => v + 5)} style={s.settingsStepButton}><Text style={s.settingsStepText}>+</Text></Pressable></View></View>
          </View></View>
          <View style={s.settingsSection}><Text style={s.settingsHeading}>Audio &amp; Player</Text><View style={s.settingsGroup}>
            <View style={s.settingsControlRow}><View style={s.settingsControlLead}><AppIcon name="audio" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Voice Coaching</Text></View><Switch value={voice} onValueChange={setVoice} trackColor={{ false: '#E5DDD4', true: C.accent }} thumbColor={C.white} /></View>
            <View style={s.settingsControlRow}><View style={s.settingsControlLead}><AppIcon name="skipNext" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Auto-Play Next Exercise</Text></View><Switch value={autoPlay} onValueChange={setAutoPlay} trackColor={{ false: '#E5DDD4', true: C.accent }} thumbColor={C.white} /></View>
            <View style={[s.settingsControlRow, s.settingsControlLast]}><View style={s.settingsControlLead}><AppIcon name="audio" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Sound &amp; Haptic Cues</Text></View><Switch value={vibration} onValueChange={setVibration} trackColor={{ false: '#E5DDD4', true: C.accent }} thumbColor={C.white} /></View>
          </View></View>
          <View style={s.settingsSection}><Text style={s.settingsHeading}>Units &amp; Integrations</Text><View style={s.settingsGroup}>
            <View style={s.settingsControlRow}><View style={s.settingsControlLead}><AppIcon name="monitorWeight" size={20} color={C.muted} /><Text style={s.settingsControlLabel}>Measurement Units</Text></View><View style={s.segmentControl}>{['Metric', 'Imperial'].map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: (value === 'Metric') === metric }} onPress={() => setMetric(value === 'Metric')} style={[s.segmentOption, (value === 'Metric') === metric && s.segmentSelected]}><Text style={[s.segmentText, (value === 'Metric') === metric && s.segmentTextSelected]}>{value}</Text></Pressable>)}</View></View>
            <View style={[s.settingsControlRow, s.settingsControlLast]}><View style={s.settingsControlLead}><AppIcon name="checkCircle" size={20} color="#7C5D3B" /><Text style={s.settingsControlLabel}>Apple Health / Google Fit</Text></View><Text style={s.settingsValue}>Connected</Text></View>
          </View></View>
          <Pressable accessibilityRole="button" onPress={() => Alert.alert('Restart challenge progress?', 'This resets saved progress across all 30-day challenges.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Restart', style: 'destructive', onPress: () => { setCompletedDays(0); setCompletedExercises(0); setProgramProgress({}); } }])} style={s.settingsDestructive}><AppIcon name="refresh" size={18} color="#8C1D18" /><Text style={s.settingsDestructiveText}>Restart All Challenge Progress</Text></Pressable>
        </> : null}

        {screen === 'language' ? <>
          <TextInput accessibilityLabel="Search languages" value={languageSearch} onChangeText={setLanguageSearch} placeholder="Search languages" placeholderTextColor={C.muted} style={s.input} />
          <View style={{ paddingHorizontal: 16, backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: C.line }}>
            {([['English', 'English (US)'], ['Español', 'Spanish'], ['Français', 'French'], ['Deutsch', 'German'], ['Português', 'Portuguese'], ['日本語', 'Japanese']] as const).filter(([name, native]) => `${name} ${native}`.toLowerCase().includes(languageSearch.trim().toLowerCase())).map(([name, native]) => <Pressable key={name} accessibilityRole="radio" accessibilityState={{ selected: language === name, disabled: name !== 'English' }} onPress={() => name === 'English' ? setLanguage(name) : Alert.alert(`${name} is coming soon`, 'English is the only available language in this version.')} style={s.row}><View><Text style={s.rowLabel}>{name}</Text><Text style={s.rowValue}>{name === 'English' ? native : `${native} · Coming soon`}</Text></View><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: language === name ? C.accent : '#B9B0A6', alignItems: 'center', justifyContent: 'center' }}>{language === name ? <View style={s.radioDot} /> : null}</View></Pressable>)}
          </View>
        </> : null}

        {screen === 'reminder' ? <>
          <View style={s.settingsGroup}>
            <View style={s.reminderIntro}><View style={s.reminderIntroCopy}><Text style={s.settingsSectionTitle}>Daily Workout Reminder</Text><Text style={s.settingsDescription}>Stay consistent with your 30-day streak</Text></View><Switch value={reminder} onValueChange={setWorkoutReminderEnabled} /></View>
            <View style={s.reminderTimes}>
              <View style={s.reminderTimeHeading}><Text style={s.settingsBodyText}>Reminder Time</Text><Text style={s.reminderTimeValue}>{reminderTime}</Text></View>
              <View style={s.reminderTimeOptions}>{['07:00 AM', '07:30 AM', '06:00 PM'].map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: reminderTime === value }} onPress={() => setReminderTime(value)} style={[s.reminderTimeOption, reminderTime === value && s.reminderTimeSelected]}><Text style={[s.reminderTimeText, reminderTime === value && s.reminderTimeTextSelected]}>{value}</Text></Pressable>)}</View>
            </View>
          </View>
          <View style={s.settingsGroup}>
            <View style={s.repeatHeading}><Text style={s.settingsSectionTitle}>Repeat Days</Text><Text style={s.settingsValue}>{reminderDays.length} days/wk</Text></View>
            <View style={s.repeatDays}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((value, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: reminderDays.includes(i) }} onPress={() => setReminderDays((current) => current.includes(i) ? current.filter((day) => day !== i) : [...current, i])} style={[s.repeatDay, reminderDays.includes(i) && s.repeatDaySelected]}><Text style={[s.repeatDayText, reminderDays.includes(i) && s.repeatDayTextSelected]}>{value}</Text></Pressable>)}</View>
          </View>
          <View style={s.reminderProtection}>
            <View style={s.reminderProtectionIcon}><AppIcon name="fire" size={20} color="#4A3723" /></View><View style={s.reminderIntroCopy}><Text style={s.settingsSectionTitle}>Streak Protection</Text><Text style={s.settingsDescription}>Alert at 8:00 PM if today is incomplete</Text></View><Switch value={streakProtection} onValueChange={setEveningReminderEnabled} />
          </View>
          {reminderStatus ? <Text accessibilityLiveRegion="polite" style={s.bodyCopy}>{reminderStatus}</Text> : null}
        </> : null}

        {screen === 'subscription' ? <>
          <View style={s.subscriptionPlanCard}>
            <View style={s.subscriptionPlanHeading}>
              <View style={s.subscriptionPlanCopy}><Text style={s.subscriptionPlanTitle}>Home Workout Free</Text><Text style={s.subscriptionPlanDescription}>Includes 30-Day Full Body Challenge and basic progress stats with ads.</Text></View>
              <View style={s.subscriptionPlanIcon}><AppIcon name="workspacePremium" size={22} color={C.accent} /></View>
            </View>
            <Button label="Upgrade to Pro" onPress={() => push('premium')} />
          </View>
          <View style={s.settingsSection}><Text style={s.settingsSectionTitle}>Pro Features</Text><View style={s.settingsGroup}>
            <View style={s.subscriptionFeatureRow}><View style={s.subscriptionFeatureLead}><View style={s.subscriptionFeatureIcon}><AppIcon name="cloudSync" size={20} color={C.accent} /></View><View style={s.subscriptionFeatureCopy}><Text style={s.settingsControlLabel}>Cloud Backup &amp; Sync</Text><Text style={s.settingsDescription}>Sync history across devices</Text></View></View><Text style={s.subscriptionFeatureBadge}>PRO</Text></View>
            <View style={[s.subscriptionFeatureRow, s.settingsControlLast]}><View style={s.subscriptionFeatureLead}><View style={s.subscriptionFeatureIcon}><AppIcon name="download" size={20} color={C.accent} /></View><View style={s.subscriptionFeatureCopy}><Text style={s.settingsControlLabel}>Offline Workouts</Text><Text style={s.settingsDescription}>Download videos &amp; audio</Text></View></View><Text style={s.subscriptionFeatureBadge}>PRO</Text></View>
          </View></View>
          <View style={s.settingsSection}><Text style={s.settingsSectionTitle}>Billing &amp; Purchases</Text><View style={s.settingsGroup}>
            <View style={s.settingsControlRow}><Text style={s.settingsControlLabel}>Payment Methods</Text><Text style={s.settingsDescription}>Chapa</Text></View>
            <Pressable accessibilityRole="button" onPress={restorePurchases} style={[s.settingsControlRow, s.settingsControlLast]}><Text style={[s.settingsControlLabel, { color: C.accent }]}>Restore Purchases</Text><AppIcon name="refresh" size={18} color={C.accent} /></Pressable>
          </View></View>
        </> : null}

        {screen === 'customWorkout' ? <><Text style={s.eyebrow}>BUILD YOUR SESSION</Text><Text style={s.pageHeading}>Custom Workout</Text><Card><Text style={s.fieldLabel}>Workout name</Text><TextInput value={customName} onChangeText={setCustomName} style={s.input} /><Text style={s.bodyCopy}>{customExercises.length} exercises · ~{customExercises.length * 4 + 2} min</Text></Card><SectionTitle title="Selected Exercises" />{customExercises.map((value) => <Card key={value} style={s.customExercise}><View style={s.exerciseCopy}><Text style={s.exerciseName}>{value}</Text><Text style={s.exerciseDetail}>3 sets · 12 reps · 20s rest</Text></View><Pressable onPress={() => setCustomExercises((items) => items.filter((item) => item !== value))}><Text style={s.closeGlyph}>×</Text></Pressable></Card>)}<SectionTitle title="Add exercises" />
<TextInput value={exerciseSearch} onChangeText={setExerciseSearch} placeholder="Search by exercise or muscle" style={s.input} />
{bodyweightExercises.filter((item) => !customExercises.includes(item.name) && (item.name.toLowerCase().includes(exerciseSearch.trim().toLowerCase()) || item.primaryMuscles.some((muscle) => muscle.toLowerCase().includes(exerciseSearch.trim().toLowerCase())))).slice(0, 30).map((item) => <Pressable key={item.slug} onPress={() => setCustomExercises((items) => [...items, item.name])} style={s.row}><View><Text style={s.rowLabel}>{item.name}</Text><Text style={s.exerciseDetail}>{item.primaryMuscles.join(', ')} · {item.difficulty}{item.durationSeconds ? ` · ${Math.round(item.durationSeconds)}s` : ''}</Text></View><Text style={s.actionText}>+ Add</Text></Pressable>)}{savedRoutine ? <Text style={s.savedMessage}>Routine saved on this device.</Text> : null}<Button label="Save Routine" onPress={saveRoutine} trailing="✓" /></> : null}

        {screen === 'premium' ? <PremiumUpgradeScreen programs={programs} plan={plan} onPlanChange={setPlan} onStart={() => push('checkout')} onContinueFree={() => tab('training')} onRestore={restorePurchases} onClose={() => tab('training')} /> : null}

        {screen === 'checkout' ? <PremiumCheckoutScreen plan={plan} onConfirm={notifyPaymentUnavailable} onBack={back} /> : null}
        {screen === 'complete' && sessionSyncMessage ? <Card><Text style={s.bodyCopy}>{sessionSyncMessage}</Text></Card> : null}
      </ScrollView>
      {isMainTab ? <View style={s.tabBar}>{([['training', 'strength', 'Training'], ['reports', 'chart', 'Reports'], ['settings', 'settings', 'Settings']] as const).map(([target, icon, label]) => <Pressable key={target} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: activeTab === target }} onPress={() => tab(target)} style={[s.tabItem, activeTab === target && s.tabItemActive]}><AppIcon name={icon} size={22} color={activeTab === target ? C.accent : C.muted} /><Text style={[s.tabLabel, activeTab === target && s.tabActive]}>{label}</Text></Pressable>)}</View> : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1, width: '100%', maxWidth: 390, alignSelf: 'center', backgroundColor: C.bg }, fullViewportWorkout: { maxWidth: Platform.OS === 'web' ? 390 : '100%', alignSelf: Platform.OS === 'web' ? 'center' : 'stretch' }, content: { paddingHorizontal: 20, paddingBottom: 30 }, fullBleedContent: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 16 }, dashboardContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 24 }, workoutContent: { paddingBottom: 32 }, completeContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 }, playerContent: { flexGrow: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  appHeader: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.line }, headerBrandWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandMark: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.accent, color: C.white, fontSize: 18, textAlign: 'center', textAlignVertical: 'center', fontWeight: '900', overflow: 'hidden' }, brandName: { color: C.ink, fontSize: 18, fontWeight: '600', letterSpacing: 0, fontFamily: 'SpaceGroteskSemiBold' }, brandCaption: { color: C.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.3, marginTop: 3 }, headerIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }, headerCenter: { flex: 1, alignItems: 'center' }, headerTitle: { color: C.ink, fontSize: 18, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' }, headerSubtitle: { color: C.muted, fontSize: 11, marginTop: 3 }, backGlyph: { color: C.ink, fontSize: 30, lineHeight: 33, marginTop: -4 }, closeGlyph: { color: C.ink, fontSize: 24, lineHeight: 26 }, bell: { color: C.ink, fontSize: 22 },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 19 }, eyebrow: { color: C.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 7 }, pageHeading: { color: C.ink, fontSize: 24, lineHeight: 28, letterSpacing: -0.2, fontWeight: '700', fontFamily: 'SpaceGroteskBold' }, greetingName: { color: C.ink, fontSize: 32, lineHeight: 36, letterSpacing: -1.1, fontWeight: '900' }, bodyCopy: { color: C.muted, fontSize: 14, lineHeight: 20, marginTop: 7, fontFamily: 'InterRegular' }, card: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 21, padding: 18, marginBottom: 15 }, sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 19, marginBottom: 12 }, sectionTitle: { color: C.ink, fontSize: 16, lineHeight: 22, fontWeight: '600', letterSpacing: 0, fontFamily: 'SpaceGroteskSemiBold' }, actionText: { color: C.accent, fontSize: 13, fontWeight: '800' },
  streakPill: { backgroundColor: '#FBE4DE', borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 8, gap: 5, borderWidth: 1, borderColor: '#F1D0C6' }, streakFire: { color: '#B94F3C', fontSize: 14 }, streakText: { color: '#783C30', fontSize: 10, fontWeight: '800' }, heroCard: { backgroundColor: C.dark, borderColor: C.dark, padding: 20, marginBottom: 16, overflow: 'hidden' }, heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, heroTag: { alignSelf: 'flex-start', borderRadius: 9, backgroundColor: '#434345', paddingHorizontal: 10, paddingVertical: 7 }, heroTagText: { color: '#F6EDE5', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, heroDayTag: { color: '#F08A72', fontSize: 10, fontWeight: '900', letterSpacing: 1 }, heroOrb: { position: 'absolute', right: -28, top: 43, width: 160, height: 160, borderRadius: 90, backgroundColor: '#414244', alignItems: 'center', justifyContent: 'center' }, heroOrbGlyph: { color: C.coral, fontSize: 68, fontWeight: '300', transform: [{ rotate: '8deg' }] }, heroTitle: { color: C.white, fontSize: 32, lineHeight: 34, fontWeight: '900', letterSpacing: -0.7, marginTop: 20 }, heroSub: { color: '#E3D9CE', fontSize: 13, marginTop: 8 }, heroStats: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 20, marginBottom: 2 }, heroStatItem: { gap: 3 }, heroStatValue: { color: C.white, fontSize: 14, fontWeight: '900' }, heroStatLabel: { color: '#D9CEC4', fontSize: 8, fontWeight: '800', letterSpacing: 1 }, heroStatDivider: { width: 1, height: 25, backgroundColor: '#5A5552' }, heroStat: { color: '#E8DED5', fontSize: 10, fontWeight: '600' }, progressMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 19, marginBottom: 8 }, progressCaption: { color: '#D4C9C0', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, progressTrack: { height: 7, borderRadius: 5, backgroundColor: '#575458', overflow: 'hidden' }, progressFill: { height: 7, backgroundColor: C.coral, borderRadius: 5 }, progressText: { color: C.white, fontSize: 11, fontWeight: '900' }, heroDayStrip: { color: '#D9CFC5', fontSize: 14, letterSpacing: 1, marginTop: 14, marginBottom: 1 }, heroDayCaption: { color: '#C6BBB2', fontSize: 9, letterSpacing: 1 },
  button: { minHeight: 54, borderRadius: 15, backgroundColor: C.coral, paddingHorizontal: 18, marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, buttonLabel: { color: C.ink, fontWeight: '900', fontSize: 14, flexShrink: 1 }, buttonTrail: { color: C.ink, fontSize: 21, marginLeft: 10 }, buttonSecondary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, buttonSecondaryLabel: { color: C.ink },
  programGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginBottom: 5 }, programCard: { width: '48%', minHeight: 137, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 14, shadowColor: '#302A27', shadowOpacity: 0.035, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 1 }, programIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 11 }, programEmoji: { fontSize: 17, color: C.ink }, programTitle: { color: C.ink, fontSize: 13, fontWeight: '800' }, programMeta: { color: C.muted, fontSize: 11, marginTop: 5 }, lockDot: { position: 'absolute', top: 14, right: 12 }, lockText: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.6 }, weekCard: { marginBottom: 20 }, weekTotal: { color: C.ink, fontSize: 25, fontWeight: '900', letterSpacing: -0.5 }, weekUnit: { color: C.muted, fontSize: 13, fontWeight: '500' }, weekBars: { height: 83, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', marginVertical: 13 }, weekCol: { alignItems: 'center', gap: 6 }, weekBar: { width: 16, borderRadius: 7 }, weekDay: { color: C.muted, fontSize: 10 },
  freeProgram: { marginTop: 13 }, freeTag: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, marginBottom: 8 }, cardHeading: { color: C.ink, fontSize: 18, fontWeight: '900' }, challengeProgress: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 14 }, statNumber: { color: C.ink, fontSize: 23, fontWeight: '900' }, statCaption: { color: C.muted, fontSize: 10, marginTop: 4 }, progressPercent: { color: C.accent, fontSize: 12, fontWeight: '900', marginLeft: 'auto' }, dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'space-between' }, dayTile: { width: '11.4%', aspectRatio: 1, borderRadius: 9, backgroundColor: '#F3EDE4', alignItems: 'center', justifyContent: 'center' }, dayTileActive: { backgroundColor: C.accent }, dayTileDone: { backgroundColor: '#F6D6CC' }, dayTileLocked: { backgroundColor: '#F7F3EC' }, dayTileText: { color: C.muted, fontSize: 11, fontWeight: '700' }, dayTileTextActive: { color: C.white }, dayCard: { marginTop: 14 }, phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, phaseNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, phaseNumberText: { color: C.accent, fontWeight: '900', fontSize: 11 }, challengeListCard: { minHeight: 68, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 11, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 11 }, challengeListCopy: { flex: 1 },
  exerciseListRow: { paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 }, exerciseNum: { width: 31, height: 31, borderRadius: 10, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, exerciseNumText: { color: C.accent, fontSize: 10, fontWeight: '900' }, exerciseCopy: { flex: 1 }, exerciseName: { color: C.ink, fontSize: 13, fontWeight: '800' }, exerciseDetail: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 3 }, exerciseTime: { color: C.muted, fontSize: 10 },
  workoutProgressHeader: { alignItems: 'center', marginTop: 5, paddingBottom: 2 }, exerciseCounter: { color: C.muted, fontSize: 12, marginTop: 2 }, workoutExerciseTitle: { color: C.ink, fontSize: 27, fontWeight: '900', textAlign: 'center', marginTop: 18, letterSpacing: -0.6 }, timerCircle: { width: 158, height: 158, borderRadius: 80, borderWidth: 7, borderColor: C.coral, backgroundColor: C.white, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 7, shadowColor: C.ink, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }, timerDigits: { color: C.ink, fontSize: 31, fontWeight: '900', letterSpacing: -1 }, timerLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginTop: 5 }, playerControls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 27, marginVertical: 16 }, playerSecondary: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }, playerGlyph: { color: C.ink, fontSize: 28 }, pauseButton: { width: 82, height: 82, borderRadius: 42, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: C.coral }, pauseGlyph: { color: C.coral, fontSize: 21, fontWeight: '900' }, pauseLabel: { color: C.white, fontSize: 9, fontWeight: '800', marginTop: 2 }, upNextCard: { marginTop: 8 },
  restHero: { alignItems: 'center', paddingVertical: 26 }, restIcon: { color: C.accent, fontSize: 50, marginBottom: 15 }, restTime: { color: C.ink, fontSize: 43, fontWeight: '900', marginTop: 13 }, exitCard: { marginTop: 35 }, errorMark: { backgroundColor: '#FCE8DF', color: C.red, fontSize: 22, fontWeight: '900', overflow: 'hidden', width: 38, height: 38, borderRadius: 20, textAlign: 'center', textAlignVertical: 'center', marginBottom: 16 }, completeHero: { alignItems: 'center', paddingVertical: 18 }, trophy: { color: C.gold, fontSize: 43, marginBottom: 13 }, summaryStats: { flexDirection: 'row', gap: 8, marginBottom: 13 }, summaryStatsItem: { flex: 1 }, feelRow: { flexDirection: 'row', gap: 7, marginTop: 11 }, feelChip: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#F4EEE6', flex: 1, alignItems: 'center' }, feelText: { color: C.ink, fontSize: 11, fontWeight: '700' }, input: { height: 48, borderRadius: 11, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, color: C.ink, marginTop: 8, backgroundColor: '#FFFCF8' },
  metricLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, metricStrong: { color: C.ink, fontWeight: '800', fontSize: 12 }, accountCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 43, height: 43, borderRadius: 23, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, avatarLarge: { width: 58, height: 58, borderRadius: 30, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 13 }, avatarText: { color: C.accent, fontSize: 20, fontWeight: '900' }, accountCopy: { flex: 1 }, accountName: { color: C.ink, fontSize: 14, fontWeight: '800' }, premiumBanner: { backgroundColor: '#FBE8E1', borderColor: '#F1D5CC' }, proBannerTag: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 }, row: { minHeight: 48, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F0EBE3', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, rowLabel: { color: C.ink, fontSize: 14, lineHeight: 18, fontWeight: '600', flexShrink: 1, fontFamily: 'InterSemiBold' }, rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 }, rowValue: { color: C.muted, fontSize: 12, lineHeight: 16, fontFamily: 'InterRegular' }, chevron: { color: '#938C84', fontSize: 21 }, proPill: { color: C.accent, backgroundColor: C.pale, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 3, fontSize: 8, fontWeight: '900', letterSpacing: 0.4 }, version: { textAlign: 'center', color: '#948C83', fontSize: 9, letterSpacing: 1, marginVertical: 20 },
  groupLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginTop: 14, marginBottom: 5 }, selectedChip: { backgroundColor: C.pale, borderWidth: 1, borderColor: C.accent }, selectedText: { color: C.accent }, stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 }, stepperSign: { color: C.accent, fontSize: 21, fontWeight: '800' }, profileMeta: { textAlign: 'center', color: C.muted, fontSize: 11, marginTop: 9, marginBottom: 16 }, fieldLabel: { color: C.ink, fontSize: 11, fontWeight: '800', marginTop: 10 },
  freeTagInline: { color: C.accent }, checkMark: { color: C.accent, fontWeight: '900', width: 25 }, premiumHero: { alignItems: 'center', paddingTop: 15, paddingBottom: 12 }, premiumList: { paddingHorizontal: 17 }, planCard: { minHeight: 68, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, padding: 13, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 12 }, planSelected: { borderColor: C.accent, backgroundColor: '#FCE8E1', borderWidth: 1.5 }, planRadio: { width: 20, height: 20, borderRadius: 11, borderWidth: 1.5, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 10, height: 10, borderRadius: 6, backgroundColor: C.accent }, planCopy: { flex: 1 }, planTitle: { color: C.ink, fontSize: 13, fontWeight: '800' }, planSub: { color: C.muted, fontSize: 10, marginTop: 4 }, legalCopy: { color: C.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 12 }, previewText: { color: C.muted, textDecorationLine: 'underline', fontSize: 11, textAlign: 'center', marginTop: 13, marginBottom: 10 },
  customExercise: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }, savedMessage: { color: C.accent, textAlign: 'center', fontWeight: '700', fontSize: 12, marginTop: 12 },
  settingsPage: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 24 }, settingsBackButton: { width: 36, height: 36, borderRadius: 8, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }, settingsHeaderCenter: { alignItems: 'flex-start' }, settingsProPill: { minHeight: 28, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', gap: 4 }, settingsProText: { color: C.white, fontSize: 12, lineHeight: 16, fontFamily: 'InterSemiBold' }, settingsPlanPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5EBD8' }, settingsPlanText: { color: '#4A3723', fontSize: 11, lineHeight: 14, fontFamily: 'InterSemiBold' }, settingsGroup: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, overflow: 'hidden' }, settingsRow: { minHeight: 60, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line }, settingsLastRow: { borderBottomWidth: 0 }, settingsRowPressed: { backgroundColor: '#F4EFE9' }, settingsRowLead: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }, settingsRowIcon: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' }, settingsRowIconSecondary: { backgroundColor: '#F5EBD8' }, settingsRowIconNeutral: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' }, settingsRowLabel: { color: C.ink, fontSize: 14, lineHeight: 20, fontFamily: 'InterRegular', flexShrink: 1 }, settingsRowTrail: { flexDirection: 'row', alignItems: 'center', gap: 4 }, settingsRowValue: { color: C.accent, fontSize: 12, lineHeight: 14, fontFamily: 'InterSemiBold' },
  subscriptionPlanCard: { padding: 16, gap: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12 }, subscriptionPlanHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }, subscriptionPlanCopy: { flex: 1, gap: 4 }, subscriptionPlanTitle: { color: C.ink, fontSize: 18, lineHeight: 24, fontFamily: 'SpaceGroteskSemiBold' }, subscriptionPlanDescription: { color: C.muted, fontSize: 12, lineHeight: 17, fontFamily: 'InterRegular' }, subscriptionPlanIcon: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' }, subscriptionFeatureRow: { minHeight: 68, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderBottomColor: C.line }, subscriptionFeatureLead: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }, subscriptionFeatureCopy: { flex: 1, gap: 2 }, subscriptionFeatureIcon: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' }, subscriptionFeatureBadge: { color: C.muted, fontSize: 10, lineHeight: 14, fontFamily: 'InterSemiBold', backgroundColor: '#EDE6DF', borderRadius: 99, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  settingsSection: { gap: 8 }, settingsHeading: { color: C.ink, fontSize: 18, lineHeight: 24, fontFamily: 'SpaceGroteskSemiBold' }, settingsControlRow: { minHeight: 60, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderBottomColor: C.line }, settingsControlLast: { borderBottomWidth: 0 }, settingsControlLead: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }, settingsControlLabel: { color: C.ink, fontSize: 14, lineHeight: 20, fontFamily: 'InterRegular', flexShrink: 1 }, segmentControl: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 6, backgroundColor: '#F4EFE9' }, segmentOption: { minHeight: 28, paddingHorizontal: 10, borderRadius: 4, alignItems: 'center', justifyContent: 'center' }, segmentSelected: { backgroundColor: C.accent }, segmentText: { color: C.muted, fontSize: 11, lineHeight: 14, fontFamily: 'InterSemiBold' }, segmentTextSelected: { color: C.white }, settingsStepper: { flexDirection: 'row', alignItems: 'center', gap: 8 }, settingsStepButton: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' }, settingsStepText: { color: C.ink, fontSize: 18, lineHeight: 22, fontFamily: 'JetBrainsMonoSemiBold' }, settingsStepValue: { color: C.ink, minWidth: 28, textAlign: 'center', fontSize: 12, lineHeight: 16, fontFamily: 'JetBrainsMonoSemiBold' }, settingsDestructive: { minHeight: 48, borderRadius: 999, backgroundColor: '#F9DEDC', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, settingsDestructiveText: { color: '#8C1D18', fontSize: 14, lineHeight: 20, fontFamily: 'InterSemiBold' },
  settingsSectionTitle: { color: C.ink, fontSize: 16, lineHeight: 22, fontFamily: 'SpaceGroteskSemiBold' }, settingsDescription: { color: C.muted, fontSize: 12, lineHeight: 16, fontFamily: 'InterRegular', marginTop: 2 }, settingsBodyText: { color: C.muted, fontSize: 14, lineHeight: 20, fontFamily: 'InterRegular' }, settingsValue: { color: C.accent, fontSize: 12, lineHeight: 16, fontFamily: 'JetBrainsMonoSemiBold' }, reminderIntro: { minHeight: 76, paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line }, reminderIntroCopy: { flex: 1, minWidth: 0 }, reminderTimes: { padding: 16, gap: 12 }, reminderTimeHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, reminderTimeValue: { color: C.accent, fontSize: 18, lineHeight: 24, fontFamily: 'JetBrainsMonoSemiBold' }, reminderTimeOptions: { flexDirection: 'row', gap: 8 }, reminderTimeOption: { flex: 1, minHeight: 40, borderRadius: 6, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }, reminderTimeSelected: { backgroundColor: '#F5EBD8', borderWidth: 2, borderColor: C.accent }, reminderTimeText: { color: C.ink, fontSize: 11, lineHeight: 16, fontFamily: 'JetBrainsMonoSemiBold' }, reminderTimeTextSelected: { color: C.accent }, repeatHeading: { paddingHorizontal: 16, paddingTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, repeatDays: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, flexDirection: 'row', gap: 6 }, repeatDay: { flex: 1, height: 40, borderRadius: 6, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }, repeatDaySelected: { backgroundColor: C.accent, borderColor: C.accent }, repeatDayText: { color: C.muted, fontSize: 12, lineHeight: 16, fontFamily: 'InterSemiBold' }, repeatDayTextSelected: { color: C.white }, reminderProtection: { minHeight: 72, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12 }, reminderProtectionIcon: { width: 40, height: 40, borderRadius: 6, backgroundColor: '#F5EBD8', alignItems: 'center', justifyContent: 'center' },
  tabBar: { height: 64, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 4 }, tabItem: { flex: 1, minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 4 }, tabItemActive: { backgroundColor: '#F7E6E0' }, tabIcon: { color: '#A1988F', fontSize: 20 }, tabLabel: { color: '#66625D', fontSize: 12, fontWeight: '600' }, tabActive: { color: '#7A2E1E', fontWeight: '600' },
});
