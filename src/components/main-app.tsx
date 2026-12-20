import { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AccountAccess from './account-access';
import ExerciseDemo from './exercise-demo';
import { supabase } from '../lib/supabase';
import { requestWorkoutReminderPermission, syncWorkoutReminders } from '../lib/workout-reminders';
import exerciseCatalog from '../data/exercises-bodyweight.json';
import programCatalog from '../data/program-catalog.json';
import type { Answers } from '../types/profile';

type Screen = 'training' | 'challenges' | 'challenge' | 'workout' | 'rest' | 'exit' | 'complete' | 'reports' | 'settings' | 'profile' | 'workoutSettings' | 'language' | 'reminder' | 'subscription' | 'customWorkout' | 'premium' | 'checkout' | 'account';
type Plan = 'Monthly' | 'Yearly' | 'Lifetime';
type ProgramPlanExercise = { exerciseSlug: string; sortOrder: number; sets: number; repetitions: number | null; durationSeconds: number | null; restSeconds: number; coachingNote: string };
type ProgramPlanDay = { dayNumber: number; title: string; phaseTitle: string; isRestDay: boolean; exercises: ProgramPlanExercise[] };
type RemotePlanDay = ProgramPlanDay & { programSlug: string; id: string };
type WorkoutExercise = [string, string, string, string, string?];
type WorkoutHistoryItem = { id: string; completedAt: string; durationSeconds: number; exerciseCount: number; program: string; day: number };

const C = { ink: '#292B2D', muted: '#77746F', accent: '#B94F3C', pale: '#FCE8E1', line: '#EAE3DA', white: '#FFFFFF', bg: '#F7F3EC', gold: '#C17B37', red: '#B54735', coral: '#F08A72', dark: '#292B2D' };
const programs = programCatalog.programs.filter((item) => item.accessTier === 'premium').map((item) => item.title);
const bodyweightExercises = exerciseCatalog.exercises;
const days = Array.from({ length: 30 }, (_, index) => index + 1);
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
  const [screen, setScreen] = useState<Screen>(startOnPremium ? 'premium' : 'training');
  const [history, setHistory] = useState<Screen[]>([]);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [cloudPreferencesUserId, setCloudPreferencesUserId] = useState<string | null>(null);
  const [cloudPreferencesMessage, setCloudPreferencesMessage] = useState('');
  const [sessionSyncMessage, setSessionSyncMessage] = useState('');
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryItem[]>([]);
  const workoutStartedAt = useRef<number | null>(null);
  const workoutRunId = useRef(0);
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
  const [language, setLanguage] = useState('English');
  const [workoutMode, setWorkoutMode] = useState('Time');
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
      if (typeof saved.workoutMode === 'string') setWorkoutMode(saved.workoutMode);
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
    const state = { program, workoutHistory, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, customName, customExercises, customWorkoutId, savedRoutine, workoutFeeling };
    AsyncStorage.setItem('home-workout-state', JSON.stringify(state)).catch(() => {});
  }, [storageReady, program, workoutHistory, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, customName, customExercises, customWorkoutId, savedRoutine, workoutFeeling]);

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
  const back = () => { const prev = history[history.length - 1]; if (prev) { setScreen(prev); setHistory((current) => current.slice(0, -1)); } else setScreen('training'); };
  const tab = (next: Screen) => { setHistory([]); if (next === 'training') { setProgram('Full Body Reset'); setSelectedDay(Math.min(completedDays + 1, 30)); } setScreen(next); };
  const activeProgress = program === 'Full Body Reset' ? completedDays : programProgress[program] ?? 0;
  const dayIndex = Math.max(1, Math.min(selectedDay, 30));
  const currentProgram = programCatalog.programs.find((item) => item.title === program) ?? programCatalog.programs[0];
  const hasProgramAccess = (slug: string) => slug === 'full-body-reset' || premium || purchasedProgramSlugs.includes(slug);
  const localPlanDay = currentProgram.days[dayIndex - 1];
  const remoteDayMatches = remotePlanDay?.programSlug === currentProgram.slug && remotePlanDay.dayNumber === dayIndex;
  const currentPlanDay = remoteDayMatches ? remotePlanDay : localPlanDay;
  const activeExercises: WorkoutExercise[] = (currentPlanDay?.exercises ?? []).map((item) => {
    const exercise = bodyweightExercises.find((entry) => entry.slug === item.exerciseSlug);
    return [exercise?.name ?? item.exerciseSlug, item.coachingNote, toClock(item.durationSeconds ?? 40), exercise?.primaryMuscles.join(' · ') ?? '', item.exerciseSlug];
  });
  const exerciseIndex = Math.min(completedExercises, Math.max(activeExercises.length - 1, 0));
  const currentExercise = activeExercises[exerciseIndex] ?? exercises[0];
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
  const isMainTab = ['training', 'reports', 'settings'].includes(screen);
  const isWorkoutScreen = ['workout', 'rest', 'exit', 'complete'].includes(screen);
  const navTitle = ({ challenge: program, challenges: '30-Day Challenges', workout: 'Active Workout', rest: 'Rest Interval', exit: 'End Workout?', complete: 'Session Complete', reports: 'Progress Reports', settings: 'Settings', profile: 'My Profile', workoutSettings: 'Workout Settings', language: 'Language', reminder: 'Reminder', subscription: 'Subscription & Plan', customWorkout: 'Custom Workout Builder', premium: 'Go Pro', checkout: 'Confirm Payment', account: 'Account backup' } as Partial<Record<Screen, string>>)[screen] ?? 'Home Workout';

  const startWorkout = (resume = false) => {
    if (!resume) {
      setCompletedExercises(0);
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
    setPaused(false);
    setHistory([]);
    setScreen('rest');
  };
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
    onProfileUpdate(updatedProfile);
    if (supabase && authUserId) {
      const { error } = await supabase.from('profiles').update({ display_name: profileName.trim(), current_weight_kg: weight }).eq('id', authUserId);
      setCloudPreferencesMessage(error ? 'Profile is saved on this device; account backup failed.' : 'Profile synced to your account.');
    } else {
      setCloudPreferencesMessage('Profile saved on this device. Sign in to back it up.');
    }
    back();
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
  const openProgram = (name: string) => { setProgram(name); setSelectedDay(Math.min((name === 'Full Body Reset' ? completedDays : programProgress[name] ?? 0) + 1, 30)); push('challenge'); };

  return (
    <SafeAreaView style={s.safeArea}>
      <View style={s.appHeader}>
        {isMainTab ? <>
          <View style={s.headerBrandWrap}><Text style={s.brandMark}>H</Text><View><Text style={s.brandName}>HOME WORKOUT</Text><Text style={s.brandCaption}>MOVE AT YOUR PACE</Text></View></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open workout reminders" onPress={() => push('reminder')} style={s.headerIcon}><Text style={s.bell}>◷</Text></Pressable>
        </> : <>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={s.headerIcon}><Text style={s.backGlyph}>‹</Text></Pressable>
          <View style={s.headerCenter}><Text style={s.headerTitle}>{navTitle}</Text>{isWorkoutScreen ? <Text style={s.headerSubtitle}>Day {dayIndex} · {program}</Text> : null}</View>
          {screen === 'workout' || screen === 'rest' ? <Pressable accessibilityRole="button" accessibilityLabel="End workout" onPress={() => push('exit')} style={s.headerIcon}><Text style={s.closeGlyph}>×</Text></Pressable> : <View style={s.headerIcon} />}
        </>}
      </View>
      <ScrollView contentContainerStyle={[s.content, isWorkoutScreen && s.workoutContent]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {screen === 'account' ? <AccountAccess profile={profile} onProfileChange={onProfileUpdate} onDone={(email) => { setSessionEmail(email); back(); }} /> : null}
        {screen === 'training' ? (
          <>
            <View style={s.greeting}><View><Text style={s.eyebrow}>YOUR DAILY RESET</Text><Text style={s.pageHeading}>Good morning,</Text><Text style={s.greetingName}>{profileName.split(' ')[0] || 'there'}</Text></View><View style={s.streakPill}><Text style={s.streakFire}>✦</Text><Text style={s.streakText}>{streak ? `${streak} day streak` : 'Start a streak'}</Text></View></View>
            <Card style={s.heroCard}>
              <View style={s.heroOrb}><Text style={s.heroOrbGlyph}>↗</Text></View>
              <View style={s.heroTopline}><View style={s.heroTag}><Text style={s.heroTagText}>YOUR FREE PLAN</Text></View><Text style={s.heroDayTag}>DAY {dayIndex} / 30</Text></View>
              <Text style={s.heroTitle}>Full Body{ '\n' }Reset</Text>
              <Text style={s.heroSub}>A stronger you, one day at a time.</Text>
              <View style={s.heroStats}><View style={s.heroStatItem}><Text style={s.heroStatValue}>{Math.max(1, Math.round(activeExercises.reduce((sum, item) => sum + toSeconds(item[2]), 0) / 60))}</Text><Text style={s.heroStatLabel}>MIN</Text></View><View style={s.heroStatDivider} /><View style={s.heroStatItem}><Text style={s.heroStatValue}>{activeExercises.length}</Text><Text style={s.heroStatLabel}>MOVES</Text></View><View style={s.heroStatDivider} /><View style={s.heroStatItem}><Text style={s.heroStatValue}>0</Text><Text style={s.heroStatLabel}>EQUIPMENT</Text></View></View>
              <View style={s.progressMeta}><Text style={s.progressCaption}>YOUR 30-DAY JOURNEY</Text><Text style={s.progressText}>{completedDays} / 30</Text></View><View style={s.progressTrack}><View style={[s.progressFill, { width: `${Math.min(completedDays / 30 * 100, 100)}%` }]} /></View>
              <Button label={completedExercises > 0 && completedExercises < 14 ? 'Resume workout' : completedDays ? `Start day ${dayIndex}` : 'Start your first workout'} onPress={() => completedExercises > 0 && completedExercises < 14 ? startWorkout(true) : startWorkout(false)} trailing="→" />
            </Card>
            <SectionTitle title="More 30-Day Challenges" action="See all" onAction={() => push('challenges')} />
            <View style={s.programGrid}>
              {programs.map((item, index) => {
                const slug = programCatalog.programs.find((candidate) => candidate.title === item)?.slug ?? '';
                const owned = hasProgramAccess(slug);
                return <Pressable key={item} onPress={() => openProgram(item)} style={s.programCard}><View style={[s.programIcon, { backgroundColor: ['#FBE2D7', '#F4E8D5', '#F9EBDD', '#EDE5DE', '#F7DFD9'][index] }]}><Text style={s.programEmoji}>{['◈', '↗', '◆', '⬡', '◌'][index]}</Text></View><Text style={s.programTitle}>{item}</Text><Text style={s.programMeta}>30 days · {owned ? 'Start challenge' : 'Premium package'}</Text>{!owned ? <View style={s.lockDot}><Text style={s.lockText}>PRO</Text></View> : null}</Pressable>;
              })}
            </View>
            <SectionTitle title="Your week" action="Reports" onAction={() => tab('reports')} />
            <Card style={s.weekCard}><Text style={s.weekTotal}>{weekMinutes} <Text style={s.weekUnit}>min this week</Text></Text><View style={s.weekBars}>{weekActivity.map((item, index) => <View key={`${item.label}-${index}`} style={s.weekCol}><View style={[s.weekBar, { height: Math.max(7, Math.round(item.minutes / weekMaxMinutes * 48)), backgroundColor: item.minutes ? C.accent : C.pale }]} /><Text style={s.weekDay}>{item.label}</Text></View>)}</View>{workoutHistory.length ? null : <Text style={s.exerciseDetail}>Finish a workout to see your activity here.</Text>}</Card>
          </>
        ) : null}

        {screen === 'challenges' || screen === 'challenge' ? (
          <>
            {screen === 'challenges' ? (
              <>
                <Text style={s.eyebrow}>FIND YOUR NEXT GOAL</Text>
                <Text style={s.pageHeading}>30-Day Challenges</Text>
                <Text style={s.bodyCopy}>Choose a plan that fits your training goals. Premium unlocks all five challenge packages.</Text>
                {programCatalog.programs.map((item, index) => (
                  <Pressable key={item.slug} onPress={() => openProgram(item.title)} style={s.challengeListCard}>
                    <View style={[s.programIcon, { backgroundColor: item.accessTier === 'free' ? C.pale : ['#FBE2D7', '#F4E8D5', '#F9EBDD', '#EDE5DE', '#F7DFD9'][index - 1] }]}>
                      <Text style={s.programEmoji}>{['✦', '◈', '↗', '◆', '⬡', '◌'][index]}</Text>
                    </View>
                    <View style={s.challengeListCopy}>
                      <Text style={s.programTitle}>{item.title}</Text>
                      <Text style={s.programMeta}>{item.accessTier === 'free' ? 'Free' : hasProgramAccess(item.slug) ? 'Purchased' : 'Premium package'} · 30 days · Bodyweight</Text>
                    </View>
                    <Text style={item.accessTier === 'premium' && !hasProgramAccess(item.slug) ? s.proPill : s.chevron}>{item.accessTier === 'premium' && !hasProgramAccess(item.slug) ? 'PRO' : '›'}</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <>
                <Text style={s.eyebrow}>{currentProgram.accessTier === 'free' ? 'FREE 30-DAY CHALLENGE' : hasProgramAccess(currentProgram.slug) ? 'PREMIUM CHALLENGE' : 'PREMIUM · LOCKED PREVIEW'}</Text>
                <Text style={s.pageHeading}>{program}</Text>
                <Text style={s.bodyCopy}>{currentProgram.description} · {profile.level || 'All levels'}</Text>
                {currentProgram.accessTier === 'premium' && !hasProgramAccess(currentProgram.slug) ? (
                  <Card>
                    <Text style={s.freeTag}>PROGRAM PHASES</Text>
                    {currentProgram.phases.map((phase, index) => <View key={phase} style={s.phaseRow}><View style={s.phaseNumber}><Text style={s.phaseNumberText}>{index + 1}</Text></View><View><Text style={s.exerciseName}>Days {index * 10 + 1}–{index * 10 + 10}</Text><Text style={s.exerciseDetail}>{phase}</Text></View></View>)}
                    <Button label="Unlock all 5 premium challenges" onPress={() => push('premium')} trailing="→" />
                  </Card>
                ) : null}
                <Card>
                  <View style={s.challengeProgress}><Text style={s.statNumber}>{activeProgress}</Text><Text style={s.statCaption}> / 30 days complete</Text><Text style={s.progressPercent}>{Math.round((activeProgress / 30) * 100)}%</Text></View>
                  <View style={s.dayGrid}>{days.map((day) => <Pressable key={day} onPress={() => { if (day <= activeProgress + 1 && hasProgramAccess(currentProgram.slug)) setSelectedDay(day); }} style={[s.dayTile, day === dayIndex && s.dayTileActive, day <= activeProgress && s.dayTileDone, day > activeProgress + 1 && s.dayTileLocked]}><Text style={[s.dayTileText, (day === dayIndex || day <= activeProgress) && s.dayTileTextActive]}>{day > activeProgress + 1 ? '·' : day}</Text></Pressable>)}</View>
                </Card>
                {currentPlanDay.isRestDay ? (
                  <Card style={s.dayCard}><Text style={s.eyebrow}>DAY {dayIndex} · RECOVERY</Text><Text style={s.cardHeading}>{currentPlanDay.title}</Text><Text style={s.bodyCopy}>Take a recovery day. A gentle walk and light stretching are optional.</Text>{hasProgramAccess(currentProgram.slug) ? <Button label="Complete recovery day" onPress={finishRecoveryDay} trailing="→" /> : <Button label="View Premium plans" onPress={() => push('premium')} trailing="→" />}</Card>
                ) : (
                  <Card style={s.dayCard}><Text style={s.eyebrow}>DAY {dayIndex} · {currentPlanDay.phaseTitle}</Text><Text style={s.cardHeading}>{currentPlanDay.title}</Text><Text style={s.bodyCopy}>About {Math.round(activeExercises.reduce((sum, item) => sum + toSeconds(item[2]), 0) / 60)} min · {activeExercises.length} exercises · No equipment</Text>{hasProgramAccess(currentProgram.slug) ? <Button label={completedExercises > 0 && completedExercises < activeExercises.length ? 'Resume Day' : `Start Day ${dayIndex}`} onPress={() => startWorkout(completedExercises > 0)} trailing="→" /> : <Button label="View Premium plans" onPress={() => push('premium')} trailing="→" />}</Card>
                )}
                <SectionTitle title={currentPlanDay.isRestDay ? 'Recovery guidance' : `Day ${dayIndex} workout`} />
                {currentPlanDay.isRestDay ? <Text style={s.bodyCopy}>Rest supports recovery and helps you return ready for your next workout.</Text> : activeExercises.slice(0, currentProgram.accessTier === 'premium' && !hasProgramAccess(currentProgram.slug) ? 3 : activeExercises.length).map(([name, detail, time], index) => <View key={`${name}-${index}`} style={s.exerciseListRow}><View style={s.exerciseNum}><Text style={s.exerciseNumText}>{String(index + 1).padStart(2, '0')}</Text></View><View style={s.exerciseCopy}><Text style={s.exerciseName}>{name}</Text><Text style={s.exerciseDetail}>{detail}</Text></View><Text style={s.exerciseTime}>{time}</Text></View>)}
              </>
            )}
          </>
        ) : null}

        {screen === 'workout' ? <>
          <View style={s.workoutProgressHeader}><Text style={s.eyebrow}>{completedExercises === 5 ? '2. MAIN WORKOUT · RESUMED' : '1. GUIDED WARM-UP'}</Text><Text style={s.exerciseCounter}>Exercise {completedExercises + 1} of {activeExercises.length} · {completedExercises} done</Text></View>
          <ExerciseDemo exerciseName={currentExercise[0]} exerciseSlug={currentExercise[4]} />
          <Text style={s.workoutExerciseTitle}>{currentExercise[0]}</Text><Text style={s.bodyCopy}>{currentExercise[1]}</Text>
          <View style={s.timerCircle}><Text style={s.timerDigits}>{workoutMode === 'Reps' ? '× 15' : paused ? 'PAUSED' : toClock(timeLeft)}</Text><Text style={s.timerLabel}>{workoutMode === 'Reps' ? 'REPS' : timeLeft === 0 ? 'TIME COMPLETE' : 'TIME'}</Text></View>
          <View style={s.playerControls}><Pressable accessibilityLabel="Previous exercise" onPress={() => { setCompletedExercises((value) => Math.max(value - 1, 0)); setPaused(false); }} style={s.playerSecondary}><Text style={s.playerGlyph}>‹</Text></Pressable><Pressable onPress={() => setPaused((value) => !value)} style={s.pauseButton}><Text style={s.pauseGlyph}>{paused ? '▶' : 'Ⅱ'}</Text><Text style={s.pauseLabel}>{paused ? 'Resume' : 'Pause'}</Text></Pressable><Pressable accessibilityLabel="Complete exercise" onPress={finishExercise} style={s.playerSecondary}><Text style={s.playerGlyph}>›</Text></Pressable></View>
          <Card style={s.upNextCard}><Text style={s.eyebrow}>UP NEXT · {restSeconds}s REST</Text><Text style={s.cardHeading}>{activeExercises[Math.min(completedExercises + 1, activeExercises.length - 1)]?.[0] ?? 'Workout complete'}</Text><Text style={s.bodyCopy}>{activeExercises[Math.min(completedExercises + 1, activeExercises.length - 1)]?.[3] ?? ''}</Text></Card>
          <Button label="Complete exercise" onPress={finishExercise} trailing="✓" />
        </> : null}

        {screen === 'rest' ? <><View style={s.restHero}><Text style={s.restIcon}>◌</Text><Text style={s.eyebrow}>TAKE A BREATH · RECOVER</Text><Text style={s.restTime}>{toClock(restRemaining)}</Text><Text style={s.bodyCopy}>Great pace on {activeExercises[Math.max(completedExercises - 1, 0)]?.[0] ?? 'your workout'}. Shake out your shoulders before the next set.</Text><Button label="+20 seconds" secondary onPress={() => setRestRemaining((value) => value + 20)} /></View><Card style={s.upNextCard}><Text style={s.eyebrow}>UP NEXT · EXERCISE {completedExercises + 1}</Text><Text style={s.cardHeading}>{currentExercise[0]}</Text><Text style={s.bodyCopy}>{currentExercise[3]} · {currentExercise[2]}</Text></Card><Button label="Skip Rest" onPress={() => { setHistory([]); setScreen('workout'); }} trailing="→" /></> : null}

        {screen === 'exit' ? <Card style={s.exitCard}><Text style={s.errorMark}>!</Text><Text style={s.cardHeading}>End this workout?</Text><Text style={s.bodyCopy}>Your {completedExercises} completed exercises are saved. You can resume where you left off.</Text><Button label="Keep working out" onPress={back} /><Button label="End workout" secondary onPress={() => { setHistory([]); setScreen('training'); }} /></Card> : null}

        {screen === 'complete' ? <><View style={s.completeHero}><Text style={s.trophy}>✦</Text><Text style={s.eyebrow}>SESSION COMPLETE</Text><Text style={s.pageHeading}>Day {dayIndex} Complete</Text><Text style={s.bodyCopy}>{program} · {activeExercises.length} of {activeExercises.length} exercises finished</Text></View><View style={s.summaryStats}><Card><Text style={s.statNumber}>{toClock(sessionDurationSeconds)}</Text><Text style={s.statCaption}>Duration</Text></Card><Card><Text style={s.statNumber}>{activeExercises.length}</Text><Text style={s.statCaption}>Movements</Text></Card><Card><Text style={s.statNumber}>{dayIndex} / 30</Text><Text style={s.statCaption}>Challenge day</Text></Card></View><Card><Text style={s.cardHeading}>How did that feel?</Text><View style={s.feelRow}>{['Easy', 'Just right', 'Hard'].map((value) => <Pressable key={value} onPress={() => setWorkoutFeeling(value)} style={[s.feelChip, workoutFeeling === value && s.selectedChip]}><Text style={[s.feelText, workoutFeeling === value && s.selectedText]}>{value}</Text></Pressable>)}</View><Text style={[s.cardHeading, { marginTop: 20 }]}>Log your weight</Text><TextInput keyboardType="numeric" value={profileWeight} onChangeText={setProfileWeight} style={s.input} /><Text style={s.exerciseDetail}>BMI { (Number(profileWeight) / ((Number(profile.height) / 100) ** 2)).toFixed(1) }</Text></Card><Button label="Finish Day" onPress={finishDay} trailing="→" /></> : null}

        {screen === 'reports' ? <><Text style={s.eyebrow}>YOUR TRAINING, AT A GLANCE</Text><Text style={s.pageHeading}>Progress</Text><View style={s.summaryStats}><Card><Text style={s.statNumber}>{totalMinutes} min</Text><Text style={s.statCaption}>Workout time</Text></Card><Card><Text style={s.statNumber}>{workoutHistory.length}</Text><Text style={s.statCaption}>Sessions</Text></Card></View><Card><SectionTitle title="Weekly Activity" action={weekMinutes ? `${weekMinutes} min` : undefined} /><View style={s.weekBars}>{weekActivity.map((item, index) => <View key={`${item.label}-${index}`} style={s.weekCol}><View style={[s.weekBar, { height: Math.max(7, Math.round(item.minutes / weekMaxMinutes * 48)), backgroundColor: item.minutes ? C.accent : C.pale }]} /><Text style={s.weekDay}>{item.label}</Text></View>)}</View><Text style={s.bodyCopy}>{weekMinutes ? `${weekMinutes} minutes of movement this week.` : 'Your weekly activity will appear after your first workout.'}</Text></Card><Card><SectionTitle title="Workout History" />{workoutHistory.length ? workoutHistory.slice(0, 5).map((item) => <View key={item.id} style={s.metricLine}><View><Text style={s.rowLabel}>{item.program} · Day {item.day}</Text><Text style={s.exerciseDetail}>{new Date(item.completedAt).toLocaleDateString()} · {toClock(item.durationSeconds)}</Text></View><Text style={s.actionText}>✓</Text></View>) : <Text style={s.bodyCopy}>Your completed workouts will appear here.</Text>}</Card><Card><SectionTitle title="Weight & BMI Log" /><View style={s.metricLine}><Text style={s.rowLabel}>Weight</Text><Text style={s.metricStrong}>{profileWeight} kg</Text></View><View style={s.metricLine}><Text style={s.rowLabel}>Height</Text><Text style={s.metricStrong}>{profile.height} cm</Text></View><View style={s.metricLine}><Text style={s.rowLabel}>BMI</Text><Text style={s.metricStrong}>{(Number(profileWeight) / ((Number(profile.height) / 100) ** 2)).toFixed(1)}</Text></View></Card></> : null}

        {screen === 'settings' ? <><Text style={s.eyebrow}>YOUR ACCOUNT</Text><Text style={s.pageHeading}>Settings</Text><Card style={s.accountCard}><View style={s.avatar}><Text style={s.avatarText}>{profileName.slice(0, 1)}</Text></View><View style={s.accountCopy}><Text style={s.accountName}>{profileName}</Text><Text style={s.bodyCopy}>{profile.level} · Goal: {profile.goal}</Text></View><Text style={s.chevron}>›</Text></Card><Pressable onPress={() => push('premium')}><Card style={s.premiumBanner}><Text style={s.proBannerTag}>HOME WORKOUT PRO</Text><Text style={s.cardHeading}>{premium ? 'Premium is active' : 'Explore Premium plans'}</Text><Text style={s.bodyCopy}>Five premium challenge packages · Bodyweight training · Progress insights</Text><Text style={s.actionText}>{premium ? 'Manage plan' : 'View plans  →'}</Text></Card></Pressable><Card><SectionTitle title="Training" /><Row label="My Profile" onPress={() => push('profile')} /><Row label="Workout Settings" onPress={() => push('workoutSettings')} /><Row label="Language" value={language} onPress={() => push('language')} /><Row label="Reminder" value={reminderTime} onPress={() => push('reminder')} /></Card><Card><SectionTitle title="Account" /><Row label="Subscription & Plan" value={premium ? 'Premium' : 'Free plan'} onPress={() => push('subscription')} /><Row label="Custom Workout Builder" onPress={() => push('customWorkout')} /><Row label="Restore Purchases" onPress={restorePurchases} /></Card><Button label={sessionEmail ? "Sign out" : "Reset local profile"} onPress={sessionEmail ? () => { supabase?.auth.signOut().then(({ error }) => setCloudPreferencesMessage(error ? "Could not sign out. Try again." : "Signed out. Your local workout data is still here.")); } : onResetProfile} secondary /><Text style={s.version}>Exercise metadata by MoveKit · CC BY 4.0</Text><Text style={s.version}>HOME WORKOUT · VERSION 1.0</Text></> : null}
        {screen === 'settings' ? <Card><SectionTitle title="Account backup" /><Row label={sessionEmail ? 'Signed in' : 'Sign in to sync'} value={sessionEmail ?? 'Local only'} onPress={sessionEmail ? undefined : () => push('account')} />{cloudPreferencesMessage ? <Text style={s.bodyCopy}>{cloudPreferencesMessage}</Text> : null}</Card> : null}

        {screen === 'profile' ? <><Text style={s.eyebrow}>YOUR DETAILS</Text><Text style={s.pageHeading}>My Profile</Text><Card><View style={s.avatarLarge}><Text style={s.avatarText}>{profileName.slice(0, 1)}</Text></View><TextInput value={profileName} onChangeText={setProfileName} style={s.input} placeholder="Full name" /><Text style={s.profileMeta}>{premium ? 'PRO' : 'FREE'} · {profile.level} · {profile.goal}</Text><SectionTitle title="Personal Metrics" /><Row label="Gender" value={profile.gender} /><Row label="Birth year" value={profile.birthYear} /><Row label="Height" value={`${profile.height} cm`} /><Text style={s.fieldLabel}>Current weight (kg)</Text><TextInput value={profileWeight} onChangeText={setProfileWeight} keyboardType="numeric" style={s.input} /></Card><Button label="Save Profile" onPress={saveProfile} trailing="✓" /></> : null}

        {screen === 'workoutSettings' ? <><Text style={s.eyebrow}>PACING & TIMERS</Text><Text style={s.pageHeading}>Workout Settings</Text><Card><Text style={s.groupLabel}>WORKOUT MODE</Text><View style={s.feelRow}>{['Reps', 'Time'].map((value) => <Pressable key={value} onPress={() => setWorkoutMode(value)} style={[s.feelChip, workoutMode === value && s.selectedChip]}><Text style={[s.feelText, workoutMode === value && s.selectedText]}>{value}</Text></Pressable>)}</View><View style={s.row}><Text style={s.rowLabel}>Rest timer</Text><View style={s.stepper}><Pressable onPress={() => setRestSeconds((v) => Math.max(0, v - 5))}><Text style={s.stepperSign}>−</Text></Pressable><Text style={s.rowValue}>{restSeconds}s</Text><Pressable onPress={() => setRestSeconds((v) => v + 5)}><Text style={s.stepperSign}>+</Text></Pressable></View></View><View style={s.row}><Text style={s.rowLabel}>Preparation timer</Text><View style={s.stepper}><Pressable onPress={() => setPrepSeconds((v) => Math.max(0, v - 5))}><Text style={s.stepperSign}>−</Text></Pressable><Text style={s.rowValue}>{prepSeconds}s</Text><Pressable onPress={() => setPrepSeconds((v) => v + 5)}><Text style={s.stepperSign}>+</Text></Pressable></View></View></Card><Card><SectionTitle title="Audio & Player" /><ToggleRow label="Voice coaching" value={voice} onChange={setVoice} /><ToggleRow label="Auto-play next exercise" value={autoPlay} onChange={setAutoPlay} /><ToggleRow label="Vibration cues" value={vibration} onChange={setVibration} /></Card><Card><SectionTitle title="Units" /><View style={s.feelRow}>{['Metric', 'Imperial'].map((value) => <Pressable key={value} onPress={() => setMetric(value === 'Metric')} style={[s.feelChip, (value === 'Metric') === metric && s.selectedChip]}><Text style={[s.feelText, (value === 'Metric') === metric && s.selectedText]}>{value}</Text></Pressable>)}</View></Card></> : null}

        {screen === 'language' ? <><Text style={s.pageHeading}>Language</Text><TextInput placeholder="Search languages" style={s.input} /><Card>{['English', 'Español', 'Français', 'Deutsch', 'Português', '日本語'].map((value) => <Pressable key={value} onPress={() => setLanguage(value)} style={s.row}><View><Text style={s.rowLabel}>{value}</Text><Text style={s.rowValue}>{({ English: 'English (US)', Español: 'Spanish', Français: 'French', Deutsch: 'German', Português: 'Portuguese', 日本語: 'Japanese' } as Record<string, string>)[value]}</Text></View><Text style={language === value ? s.selectedText : s.chevron}>{language === value ? '✓' : '○'}</Text></Pressable>)}</Card></> : null}

        {screen === 'reminder' ? <><Text style={s.pageHeading}>Workout reminders</Text><Text style={s.bodyCopy}>Choose when you’d like a gentle nudge to move.</Text><Card><ToggleRow label="Workout reminder" value={reminder} onChange={setWorkoutReminderEnabled} /><Text style={s.groupLabel}>REMINDER TIME</Text><View style={s.feelRow}>{['07:00 AM', '07:30 AM', '06:00 PM'].map((value) => <Pressable key={value} onPress={() => setReminderTime(value)} style={[s.feelChip, reminderTime === value && s.selectedChip]}><Text style={[s.feelText, reminderTime === value && s.selectedText]}>{value}</Text></Pressable>)}</View><Text style={s.groupLabel}>REPEAT DAYS</Text><View style={s.dayGrid}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((value, i) => <Pressable key={`${value}${i}`} accessibilityRole="button" accessibilityState={{ selected: reminderDays.includes(i) }} onPress={() => setReminderDays((current) => current.includes(i) ? current.filter((day) => day !== i) : [...current, i])} style={[s.dayTile, reminderDays.includes(i) && s.dayTileActive]}><Text style={[s.dayTileText, reminderDays.includes(i) && s.dayTileTextActive]}>{value}</Text></Pressable>)}</View></Card><Card><ToggleRow label="Evening encouragement" value={streakProtection} onChange={setEveningReminderEnabled} /><Text style={s.bodyCopy}>A gentle daily movement reminder at 8:00 PM.</Text></Card>{reminderStatus ? <Text accessibilityLiveRegion="polite" style={s.bodyCopy}>{reminderStatus}</Text> : null}<Button label="Done" onPress={back} /></> : null}

        {screen === 'subscription' ? <><Text style={s.eyebrow}>YOUR PLAN</Text><Text style={s.pageHeading}>Subscription</Text><Card><Text style={s.freeTag}>{premium ? 'PREMIUM PLAN' : 'FREE PLAN'}</Text><Text style={s.cardHeading}>Home Workout {premium ? 'Pro' : 'Free'}</Text><Text style={s.bodyCopy}>{premium ? 'Your verified Ethiopia subscription is active.' : 'Includes the 30-Day Full Body Reset and basic progress tracking.'}</Text></Card><Card><SectionTitle title="Premium features" /><Row label="Five Premium challenge packages" value={premium ? 'Unlocked' : 'PRO'} premium={!premium} /><Row label="Extra 30-day training plans" value={premium ? 'On' : 'PRO'} premium={!premium} /><Row label="Equipment-free workouts" value={premium ? 'On' : 'PRO'} premium={!premium} /></Card>{premium ? <Button label="Manage subscription" onPress={() => Alert.alert('Subscription management', 'Subscription changes will be available after Chapa billing is connected.')} secondary /> : <Button label="View Premium plans" onPress={() => push('premium')} trailing="→" />}<Button label="Restore purchases" onPress={restorePurchases} secondary /></> : null}

        {screen === 'customWorkout' ? <><Text style={s.eyebrow}>BUILD YOUR SESSION</Text><Text style={s.pageHeading}>Custom Workout</Text><Card><Text style={s.fieldLabel}>Workout name</Text><TextInput value={customName} onChangeText={setCustomName} style={s.input} /><Text style={s.bodyCopy}>{customExercises.length} exercises · ~{customExercises.length * 4 + 2} min</Text></Card><SectionTitle title="Selected Exercises" />{customExercises.map((value) => <Card key={value} style={s.customExercise}><View style={s.exerciseCopy}><Text style={s.exerciseName}>{value}</Text><Text style={s.exerciseDetail}>3 sets · 12 reps · 20s rest</Text></View><Pressable onPress={() => setCustomExercises((items) => items.filter((item) => item !== value))}><Text style={s.closeGlyph}>×</Text></Pressable></Card>)}<SectionTitle title="Add exercises" />
<TextInput value={exerciseSearch} onChangeText={setExerciseSearch} placeholder="Search by exercise or muscle" style={s.input} />
{bodyweightExercises.filter((item) => !customExercises.includes(item.name) && (item.name.toLowerCase().includes(exerciseSearch.trim().toLowerCase()) || item.primaryMuscles.some((muscle) => muscle.toLowerCase().includes(exerciseSearch.trim().toLowerCase())))).slice(0, 30).map((item) => <Pressable key={item.slug} onPress={() => setCustomExercises((items) => [...items, item.name])} style={s.row}><View><Text style={s.rowLabel}>{item.name}</Text><Text style={s.exerciseDetail}>{item.primaryMuscles.join(', ')} · {item.difficulty}{item.durationSeconds ? ` · ${Math.round(item.durationSeconds)}s` : ''}</Text></View><Text style={s.actionText}>+ Add</Text></Pressable>)}{savedRoutine ? <Text style={s.savedMessage}>Routine saved on this device.</Text> : null}<Button label="Save Routine" onPress={saveRoutine} trailing="✓" /></> : null}

        {screen === 'premium' ? <><View style={s.premiumHero}><Text style={s.proPill}>HOME WORKOUT PRO</Text><Text style={s.pageHeading}>Unlock every challenge</Text><Text style={s.bodyCopy}>Full Body Reset is always free. Premium includes all five 30-day challenge packages. Available in Ethiopia, priced in ETB.</Text></View><Card style={s.premiumList}>{programs.map((value) => <View key={value} style={s.row}><Text style={s.checkMark}>✓</Text><Text style={s.rowLabel}>{value}</Text></View>)}</Card><SectionTitle title="Choose your plan" />{(['Monthly', 'Yearly', 'Lifetime'] as Plan[]).map((value) => <Pressable key={value} onPress={() => setPlan(value)} style={[s.planCard, plan === value && s.planSelected]}><View style={s.planRadio}>{plan === value ? <View style={s.radioDot} /> : null}</View><View style={s.planCopy}><Text style={s.planTitle}>{value}{value === 'Yearly' ? ' · Best value' : ''}</Text><Text style={s.planSub}>{value === 'Monthly' ? 'ETB 1,583.22 / month' : value === 'Yearly' ? 'ETB 6,339.20 / year' : 'ETB 12,699 · one-time'}</Text></View></Pressable>)}<Text style={s.legalCopy}>Payment setup is coming soon. No payment will be taken in this version.</Text><Button label="View payment options" onPress={() => push('checkout')} trailing="→" /><Pressable onPress={restorePurchases}><Text style={s.previewText}>Restore purchases</Text></Pressable></> : null}

        {screen === 'checkout' ? <><Text style={s.eyebrow}>PAYMENT OPTIONS</Text><Text style={s.pageHeading}>Premium checkout</Text><Card><View style={s.row}><Text style={s.rowLabel}>Selected plan</Text><Text style={s.metricStrong}>{plan}</Text></View><View style={s.row}><Text style={s.rowLabel}>Price</Text><Text style={s.metricStrong}>{plan === 'Yearly' ? 'ETB 6,339.20 / year' : plan === 'Monthly' ? 'ETB 1,583.22 / month' : 'ETB 12,699.00 once'}</Text></View><Text style={s.bodyCopy}>For users in Ethiopia. Your Premium access will start only after a payment is verified.</Text></Card><SectionTitle title="Payment provider" /><Card><View style={s.row}><Text style={s.planTitle}>Chapa</Text><Text style={s.proPill}>COMING SOON</Text></View><Text style={s.bodyCopy}>Local payment options will appear here after Chapa is connected.</Text></Card><Button label="Payments coming soon" onPress={notifyPaymentUnavailable} trailing="→" /><Text style={s.legalCopy}>No payment is taken in this version. Premium remains locked until checkout is configured and verified.</Text></> : null}
        {screen === 'complete' && sessionSyncMessage ? <Card><Text style={s.bodyCopy}>{sessionSyncMessage}</Text></Card> : null}
      </ScrollView>
      {isMainTab ? <View style={s.tabBar}>{([['training', '⌂', 'Today'], ['reports', '▥', 'Progress'], ['settings', '⚙', 'Profile']] as const).map(([target, icon, label]) => <Pressable key={target} accessibilityRole="button" accessibilityState={{ selected: screen === target }} onPress={() => tab(target)} style={[s.tabItem, screen === target && s.tabItemActive]}><Text style={[s.tabIcon, screen === target && s.tabActive]}>{icon}</Text><Text style={[s.tabLabel, screen === target && s.tabActive]}>{label}</Text></Pressable>)}</View> : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg }, content: { paddingHorizontal: 20, paddingBottom: 30 }, workoutContent: { paddingBottom: 32 },
  appHeader: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, backgroundColor: C.bg }, headerBrandWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandMark: { width: 38, height: 38, borderRadius: 14, backgroundColor: C.ink, color: C.coral, fontSize: 18, textAlign: 'center', textAlignVertical: 'center', fontWeight: '900', overflow: 'hidden' }, brandName: { color: C.ink, fontSize: 11, fontWeight: '900', letterSpacing: 1.1 }, brandCaption: { color: C.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.3, marginTop: 3 }, headerIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }, headerCenter: { flex: 1, alignItems: 'center' }, headerTitle: { color: C.ink, fontSize: 15, fontWeight: '800' }, headerSubtitle: { color: C.muted, fontSize: 11, marginTop: 3 }, backGlyph: { color: C.ink, fontSize: 30, lineHeight: 33, marginTop: -4 }, closeGlyph: { color: C.ink, fontSize: 24, lineHeight: 26 }, bell: { color: C.ink, fontSize: 22 },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 19 }, eyebrow: { color: C.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 7 }, pageHeading: { color: C.ink, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, fontWeight: '800' }, greetingName: { color: C.ink, fontSize: 32, lineHeight: 36, letterSpacing: -1.1, fontWeight: '900' }, bodyCopy: { color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 7 }, card: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 21, padding: 18, marginBottom: 15 }, sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 19, marginBottom: 12 }, sectionTitle: { color: C.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.35 }, actionText: { color: C.accent, fontSize: 13, fontWeight: '800' },
  streakPill: { backgroundColor: '#FBE4DE', borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 8, gap: 5, borderWidth: 1, borderColor: '#F1D0C6' }, streakFire: { color: '#B94F3C', fontSize: 14 }, streakText: { color: '#783C30', fontSize: 10, fontWeight: '800' }, heroCard: { backgroundColor: C.dark, borderColor: C.dark, padding: 20, marginBottom: 16, overflow: 'hidden' }, heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, heroTag: { alignSelf: 'flex-start', borderRadius: 9, backgroundColor: '#434345', paddingHorizontal: 10, paddingVertical: 7 }, heroTagText: { color: '#F6EDE5', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, heroDayTag: { color: '#F08A72', fontSize: 10, fontWeight: '900', letterSpacing: 1 }, heroOrb: { position: 'absolute', right: -28, top: 43, width: 160, height: 160, borderRadius: 90, backgroundColor: '#414244', alignItems: 'center', justifyContent: 'center' }, heroOrbGlyph: { color: C.coral, fontSize: 68, fontWeight: '300', transform: [{ rotate: '8deg' }] }, heroTitle: { color: C.white, fontSize: 32, lineHeight: 34, fontWeight: '900', letterSpacing: -0.7, marginTop: 20 }, heroSub: { color: '#E3D9CE', fontSize: 13, marginTop: 8 }, heroStats: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 20, marginBottom: 2 }, heroStatItem: { gap: 3 }, heroStatValue: { color: C.white, fontSize: 14, fontWeight: '900' }, heroStatLabel: { color: '#D9CEC4', fontSize: 8, fontWeight: '800', letterSpacing: 1 }, heroStatDivider: { width: 1, height: 25, backgroundColor: '#5A5552' }, heroStat: { color: '#E8DED5', fontSize: 10, fontWeight: '600' }, progressMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 19, marginBottom: 8 }, progressCaption: { color: '#D4C9C0', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, progressTrack: { height: 7, borderRadius: 5, backgroundColor: '#575458', overflow: 'hidden' }, progressFill: { height: 7, backgroundColor: C.coral, borderRadius: 5 }, progressText: { color: C.white, fontSize: 11, fontWeight: '900' }, heroDayStrip: { color: '#D9CFC5', fontSize: 14, letterSpacing: 1, marginTop: 14, marginBottom: 1 }, heroDayCaption: { color: '#C6BBB2', fontSize: 9, letterSpacing: 1 },
  button: { minHeight: 54, borderRadius: 15, backgroundColor: C.coral, paddingHorizontal: 18, marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, buttonLabel: { color: C.ink, fontWeight: '900', fontSize: 14, flexShrink: 1 }, buttonTrail: { color: C.ink, fontSize: 21, marginLeft: 10 }, buttonSecondary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, buttonSecondaryLabel: { color: C.ink },
  programGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginBottom: 5 }, programCard: { width: '48%', minHeight: 137, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 14, shadowColor: '#302A27', shadowOpacity: 0.035, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 1 }, programIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 11 }, programEmoji: { fontSize: 17, color: C.ink }, programTitle: { color: C.ink, fontSize: 13, fontWeight: '800' }, programMeta: { color: C.muted, fontSize: 11, marginTop: 5 }, lockDot: { position: 'absolute', top: 14, right: 12 }, lockText: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.6 }, weekCard: { marginBottom: 20 }, weekTotal: { color: C.ink, fontSize: 25, fontWeight: '900', letterSpacing: -0.5 }, weekUnit: { color: C.muted, fontSize: 13, fontWeight: '500' }, weekBars: { height: 83, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', marginVertical: 13 }, weekCol: { alignItems: 'center', gap: 6 }, weekBar: { width: 16, borderRadius: 7 }, weekDay: { color: C.muted, fontSize: 10 },
  freeProgram: { marginTop: 13 }, freeTag: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, marginBottom: 8 }, cardHeading: { color: C.ink, fontSize: 18, fontWeight: '900' }, challengeProgress: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 14 }, statNumber: { color: C.ink, fontSize: 23, fontWeight: '900' }, statCaption: { color: C.muted, fontSize: 10, marginTop: 4 }, progressPercent: { color: C.accent, fontSize: 12, fontWeight: '900', marginLeft: 'auto' }, dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'space-between' }, dayTile: { width: '11.4%', aspectRatio: 1, borderRadius: 9, backgroundColor: '#F3EDE4', alignItems: 'center', justifyContent: 'center' }, dayTileActive: { backgroundColor: C.accent }, dayTileDone: { backgroundColor: '#F6D6CC' }, dayTileLocked: { backgroundColor: '#F7F3EC' }, dayTileText: { color: C.muted, fontSize: 11, fontWeight: '700' }, dayTileTextActive: { color: C.white }, dayCard: { marginTop: 14 }, phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, phaseNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, phaseNumberText: { color: C.accent, fontWeight: '900', fontSize: 11 }, challengeListCard: { minHeight: 68, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 11, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 11 }, challengeListCopy: { flex: 1 },
  exerciseListRow: { paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 }, exerciseNum: { width: 31, height: 31, borderRadius: 10, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, exerciseNumText: { color: C.accent, fontSize: 10, fontWeight: '900' }, exerciseCopy: { flex: 1 }, exerciseName: { color: C.ink, fontSize: 13, fontWeight: '800' }, exerciseDetail: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 3 }, exerciseTime: { color: C.muted, fontSize: 10 },
  workoutProgressHeader: { alignItems: 'center', marginTop: 5, paddingBottom: 2 }, exerciseCounter: { color: C.muted, fontSize: 12, marginTop: 2 }, workoutExerciseTitle: { color: C.ink, fontSize: 27, fontWeight: '900', textAlign: 'center', marginTop: 18, letterSpacing: -0.6 }, timerCircle: { width: 158, height: 158, borderRadius: 80, borderWidth: 7, borderColor: C.coral, backgroundColor: C.white, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 7, shadowColor: C.ink, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }, timerDigits: { color: C.ink, fontSize: 31, fontWeight: '900', letterSpacing: -1 }, timerLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginTop: 5 }, playerControls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 27, marginVertical: 16 }, playerSecondary: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }, playerGlyph: { color: C.ink, fontSize: 28 }, pauseButton: { width: 82, height: 82, borderRadius: 42, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: C.coral }, pauseGlyph: { color: C.coral, fontSize: 21, fontWeight: '900' }, pauseLabel: { color: C.white, fontSize: 9, fontWeight: '800', marginTop: 2 }, upNextCard: { marginTop: 8 },
  restHero: { alignItems: 'center', paddingVertical: 26 }, restIcon: { color: C.accent, fontSize: 50, marginBottom: 15 }, restTime: { color: C.ink, fontSize: 43, fontWeight: '900', marginTop: 13 }, exitCard: { marginTop: 35 }, errorMark: { backgroundColor: '#FCE8DF', color: C.red, fontSize: 22, fontWeight: '900', overflow: 'hidden', width: 38, height: 38, borderRadius: 20, textAlign: 'center', textAlignVertical: 'center', marginBottom: 16 }, completeHero: { alignItems: 'center', paddingVertical: 18 }, trophy: { color: C.gold, fontSize: 43, marginBottom: 13 }, summaryStats: { flexDirection: 'row', gap: 8, marginBottom: 13 }, summaryStatsItem: { flex: 1 }, feelRow: { flexDirection: 'row', gap: 7, marginTop: 11 }, feelChip: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#F4EEE6', flex: 1, alignItems: 'center' }, feelText: { color: C.ink, fontSize: 11, fontWeight: '700' }, input: { height: 48, borderRadius: 11, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, color: C.ink, marginTop: 8, backgroundColor: '#FFFCF8' },
  metricLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, metricStrong: { color: C.ink, fontWeight: '800', fontSize: 12 }, accountCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 43, height: 43, borderRadius: 23, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, avatarLarge: { width: 58, height: 58, borderRadius: 30, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 13 }, avatarText: { color: C.accent, fontSize: 20, fontWeight: '900' }, accountCopy: { flex: 1 }, accountName: { color: C.ink, fontSize: 14, fontWeight: '800' }, premiumBanner: { backgroundColor: '#FBE8E1', borderColor: '#F1D5CC' }, proBannerTag: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 }, row: { minHeight: 48, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F0EBE3', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, rowLabel: { color: C.ink, fontSize: 13, fontWeight: '600', flexShrink: 1 }, rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 }, rowValue: { color: C.muted, fontSize: 11 }, chevron: { color: '#938C84', fontSize: 21 }, proPill: { color: C.accent, backgroundColor: C.pale, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 3, fontSize: 8, fontWeight: '900', letterSpacing: 0.4 }, version: { textAlign: 'center', color: '#948C83', fontSize: 9, letterSpacing: 1, marginVertical: 20 },
  groupLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginTop: 14, marginBottom: 5 }, selectedChip: { backgroundColor: C.pale, borderWidth: 1, borderColor: C.accent }, selectedText: { color: C.accent }, stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 }, stepperSign: { color: C.accent, fontSize: 21, fontWeight: '800' }, profileMeta: { textAlign: 'center', color: C.muted, fontSize: 11, marginTop: 9, marginBottom: 16 }, fieldLabel: { color: C.ink, fontSize: 11, fontWeight: '800', marginTop: 10 },
  freeTagInline: { color: C.accent }, checkMark: { color: C.accent, fontWeight: '900', width: 25 }, premiumHero: { alignItems: 'center', paddingTop: 15, paddingBottom: 12 }, premiumList: { paddingHorizontal: 17 }, planCard: { minHeight: 68, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, padding: 13, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 12 }, planSelected: { borderColor: C.accent, backgroundColor: '#FCE8E1', borderWidth: 1.5 }, planRadio: { width: 20, height: 20, borderRadius: 11, borderWidth: 1.5, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 10, height: 10, borderRadius: 6, backgroundColor: C.accent }, planCopy: { flex: 1 }, planTitle: { color: C.ink, fontSize: 13, fontWeight: '800' }, planSub: { color: C.muted, fontSize: 10, marginTop: 4 }, legalCopy: { color: C.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 12 }, previewText: { color: C.muted, textDecorationLine: 'underline', fontSize: 11, textAlign: 'center', marginTop: 13, marginBottom: 10 },
  customExercise: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }, savedMessage: { color: C.accent, textAlign: 'center', fontWeight: '700', fontSize: 12, marginTop: 12 }, tabBar: { height: 76, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 5 }, tabItem: { minWidth: 82, minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabItemActive: { backgroundColor: '#F8E8E1' }, tabIcon: { color: '#A1988F', fontSize: 20 }, tabLabel: { color: '#817970', fontSize: 10, fontWeight: '700' }, tabActive: { color: C.accent, fontWeight: '900' },
});
