import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Answers } from '../types/profile';

type Screen = 'training' | 'challenges' | 'challenge' | 'workout' | 'rest' | 'exit' | 'complete' | 'reports' | 'settings' | 'profile' | 'workoutSettings' | 'language' | 'reminder' | 'subscription' | 'customWorkout' | 'premium' | 'checkout';
type Plan = 'Monthly' | 'Yearly' | 'Lifetime';

const C = { ink: '#173C32', muted: '#718078', green: '#287A60', pale: '#E8F1E9', line: '#DCE5DD', white: '#FFFFFF', bg: '#F5F7F2', gold: '#DDAE56', red: '#A45239' };
const programs = ['Abs & Core Sculpt', 'Weight Loss Burn', 'Build Muscle', 'Upper Body Strength', 'Lower Body Power'];
const phases: Record<string, string[]> = {
  'Abs & Core Sculpt': ['Core Ignition', 'Oblique Burn', 'Full Shred'],
  'Weight Loss Burn': ['Move More', 'Metabolic Build', 'Peak Burn'],
  'Build Muscle': ['Strength Base', 'Progressive Build', 'Power Finish'],
  'Upper Body Strength': ['Push & Pull', 'Strength Builder', 'Upper Body Peak'],
  'Lower Body Power': ['Glute Activation', 'Leg Strength', 'Power & Endurance'],
};
const days = Array.from({ length: 30 }, (_, index) => index + 1);
const toSeconds = (value: string) => {
  const [minutes = '0', seconds = '0'] = value.split(':');
  return Number(minutes) * 60 + Number(seconds);
};
const toClock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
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
function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) { return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ false: '#D9E1DB', true: '#84B49C' }} thumbColor={value ? C.green : '#FFFFFF'} /></View>; }

export default function MainApp({ profile, onResetProfile }: { profile: Answers; onResetProfile: () => void }) {
  const [screen, setScreen] = useState<Screen>('training');
  const [history, setHistory] = useState<Screen[]>([]);
  const [program, setProgram] = useState('Full Body Reset');
  const [premium, setPremium] = useState(false);
  const [plan, setPlan] = useState<Plan>('Yearly');
  const [payment, setPayment] = useState('Chapa');
  const [completedExercises, setCompletedExercises] = useState(0);
  const [completedDays, setCompletedDays] = useState(0);
  const [programProgress, setProgramProgress] = useState<Record<string, number>>({});
  const [selectedDay, setSelectedDay] = useState(1);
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
  const [reminder, setReminder] = useState(true);
  const [streakProtection, setStreakProtection] = useState(true);
  const [reminderDays, setReminderDays] = useState([1, 2, 3, 4, 5]);
  const [reminderTime, setReminderTime] = useState('07:30 AM');
  const [workoutFeeling, setWorkoutFeeling] = useState('');
  const [profileName, setProfileName] = useState(profile.accountName || 'Alex Rivera');
  const [profileWeight, setProfileWeight] = useState(profile.weight);
  const [customName, setCustomName] = useState('My Home Workout');
  const [customExercises, setCustomExercises] = useState(['Push-Ups', 'Plank Hold', 'Bodyweight Squats']);
  const [savedRoutine, setSavedRoutine] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('home-workout-state').then((raw) => {
      if (!raw || !active) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (typeof saved.premium === 'boolean') setPremium(saved.premium);
      if (typeof saved.program === 'string') setProgram(saved.program);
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
      if (typeof saved.payment === 'string') setPayment(saved.payment);
      if (typeof saved.customName === 'string') setCustomName(saved.customName);
      if (Array.isArray(saved.customExercises)) setCustomExercises(saved.customExercises.filter((item): item is string => typeof item === 'string'));
      if (typeof saved.savedRoutine === 'boolean') setSavedRoutine(saved.savedRoutine);
      if (typeof saved.workoutFeeling === 'string') setWorkoutFeeling(saved.workoutFeeling);
    }).catch(() => {}).finally(() => { if (active) setStorageReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    const state = { premium, program, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, payment, customName, customExercises, savedRoutine, workoutFeeling };
    AsyncStorage.setItem('home-workout-state', JSON.stringify(state)).catch(() => {});
  }, [storageReady, premium, program, completedExercises, completedDays, programProgress, selectedDay, language, workoutMode, restSeconds, prepSeconds, voice, autoPlay, vibration, metric, reminder, streakProtection, reminderDays, reminderTime, profileName, profileWeight, plan, payment, customName, customExercises, savedRoutine, workoutFeeling]);

  const push = (next: Screen) => { setHistory((current) => [...current, screen]); setScreen(next); };
  const back = () => { const prev = history[history.length - 1]; if (prev) { setScreen(prev); setHistory((current) => current.slice(0, -1)); } else setScreen('training'); };
  const tab = (next: Screen) => { setHistory([]); if (next === 'training') { setProgram('Full Body Reset'); setSelectedDay(Math.min(completedDays + 1, 30)); } setScreen(next); };
  const activeProgress = program === 'Full Body Reset' ? completedDays : programProgress[program] ?? 0;
  const dayIndex = Math.max(1, Math.min(selectedDay, 30));
  const exerciseIndex = Math.min(completedExercises, exercises.length - 1);
  const currentExercise = exercises[exerciseIndex];
  useEffect(() => { setTimeLeft(toSeconds(currentExercise[2])); }, [completedExercises]);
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
  const streak = completedDays ? Math.min(completedDays + 1, 9) : 0;
  const totalMinutes = useMemo(() => completedDays * 18 + Math.floor(completedExercises * 1.3), [completedDays, completedExercises]);
  const isMainTab = ['training', 'reports', 'settings'].includes(screen);
  const isWorkoutScreen = ['workout', 'rest', 'exit', 'complete'].includes(screen);
  const navTitle = ({ challenge: program, challenges: '30-Day Challenges', workout: 'Active Workout', rest: 'Rest Interval', exit: 'End Workout?', complete: 'Session Complete', reports: 'Progress Reports', settings: 'Settings', profile: 'My Profile', workoutSettings: 'Workout Settings', language: 'Language', reminder: 'Reminder', subscription: 'Subscription & Plan', customWorkout: 'Custom Workout Builder', premium: 'Go Pro', checkout: 'Confirm Payment' } as Partial<Record<Screen, string>>)[screen] ?? 'Home Workout';

  const startWorkout = (resume = false) => {
    if (!resume) setCompletedExercises(0);
    setPaused(false);
    setHistory([]);
    setScreen('workout');
  };
  const finishExercise = () => {
    if (completedExercises >= exercises.length - 1) {
      setCompletedExercises(exercises.length);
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
  const buyPremium = () => { setPremium(true); setHistory([]); setProgram('Full Body Reset'); setSelectedDay(Math.min(completedDays + 1, 30)); setScreen('training'); };
  const finishDay = () => { setProgramProgress((current) => ({ ...current, [program]: Math.max(current[program] ?? 0, dayIndex) })); if (program === 'Full Body Reset') setCompletedDays((value) => Math.max(value, dayIndex)); setSelectedDay(Math.min(dayIndex + 1, 30)); setCompletedExercises(0); setProgram('Full Body Reset'); setSelectedDay(Math.min((program === 'Full Body Reset' ? dayIndex : completedDays) + 1, 30)); setHistory([]); setScreen('training'); };
  const openProgram = (name: string) => { setProgram(name); setSelectedDay(Math.min((name === 'Full Body Reset' ? completedDays : programProgress[name] ?? 0) + 1, 30)); push('challenge'); };

  return (
    <SafeAreaView style={s.safeArea}>
      <View style={s.appHeader}>
        {screen !== 'training' && screen !== 'reports' && screen !== 'settings' ? <Pressable onPress={back} style={s.headerIcon}><Text style={s.backGlyph}>‹</Text></Pressable> : <Text style={s.brandMark}>HW</Text>}
        <View style={s.headerCenter}><Text style={s.headerTitle}>{navTitle}</Text>{isWorkoutScreen ? <Text style={s.headerSubtitle}>Day {dayIndex} · {program}</Text> : null}</View>
        {isMainTab ? <Pressable onPress={() => push('reminder')} style={s.headerIcon}><Text style={s.bell}>♧</Text></Pressable> : screen === 'workout' || screen === 'rest' ? <Pressable onPress={() => push('exit')} style={s.headerIcon}><Text style={s.closeGlyph}>×</Text></Pressable> : <View style={s.headerIcon} />}
      </View>
      <ScrollView contentContainerStyle={[s.content, isWorkoutScreen && s.workoutContent]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {screen === 'training' ? (
          <>
            <View style={s.greeting}><View><Text style={s.eyebrow}>YOUR TRAINING</Text><Text style={s.pageHeading}>Today’s Training</Text></View><View style={s.streakPill}><Text style={s.streakFire}>✦</Text><Text style={s.streakText}>{streak}d streak</Text></View></View>
            <Pressable onPress={() => push('challenge')}>
              <Card style={s.heroCard}>
                <View style={s.heroTag}><Text style={s.heroTagText}>FREE · DAY {dayIndex}</Text></View>
                <Text style={s.heroTitle}>Full Body Reset</Text>
                <Text style={s.heroSub}>Your 30-day bodyweight challenge</Text>
                <View style={s.heroStats}><Text style={s.heroStat}>◷  18 min</Text><Text style={s.heroStat}>•  14 exercises</Text><Text style={s.heroStat}>•  No equipment</Text></View>
                <View style={s.progressRow}><View style={s.progressTrack}><View style={[s.progressFill, { width: `${Math.min(completedDays / 30 * 100, 100)}%` }]} /></View><Text style={s.progressText}>{completedDays}/30</Text></View>
                <Text style={s.heroDayStrip}>{days.slice(0, 7).map((day) => day <= completedDays ? '● ' : day === dayIndex ? '◉ ' : '○ ').join('')}  <Text style={s.heroDayCaption}>WEEK 1</Text></Text>
                <Button label={completedExercises > 0 && completedExercises < 14 ? 'Resume Workout' : completedDays ? `Start Day ${dayIndex}` : 'Start Day 1'} onPress={() => completedExercises > 0 && completedExercises < 14 ? startWorkout(true) : startWorkout(false)} trailing="→" />
              </Card>
            </Pressable>
            <SectionTitle title="More 30-Day Challenges" action="See all" onAction={() => push('challenges')} />
            <View style={s.programGrid}>
              {programs.map((item, index) => <Pressable key={item} onPress={() => openProgram(item)} style={s.programCard}><View style={[s.programIcon, { backgroundColor: ['#F8E9DC', '#F7ECDD', '#E8F1E9', '#E6EEF4', '#F2E8F0'][index] }]}><Text style={s.programEmoji}>{['◈', '↗', '◆', '⬡', '◌'][index]}</Text></View><Text style={s.programTitle}>{item}</Text><Text style={s.programMeta}>30 days · {premium ? 'Start challenge' : 'Premium'}</Text>{!premium ? <View style={s.lockDot}><Text style={s.lockText}>PRO</Text></View> : null}</Pressable>)}
            </View>
            <SectionTitle title="Your week" action="Reports" onAction={() => tab('reports')} />
            <Card style={s.weekCard}><Text style={s.weekTotal}>{totalMinutes} <Text style={s.weekUnit}>min this week</Text></Text><View style={s.weekBars}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => <View key={`${day}-${i}`} style={s.weekCol}><View style={[s.weekBar, { height: i === 2 && totalMinutes ? 43 : completedDays && i === 0 ? 25 : 8, backgroundColor: i === 2 && totalMinutes ? C.green : C.pale }]} /><Text style={s.weekDay}>{day}</Text></View>)}</View></Card>
          </>
        ) : null}

        {screen === 'challenges' || screen === 'challenge' ? (
          <>
            {screen === 'challenges' ? <><Text style={s.eyebrow}>FIND YOUR NEXT GOAL</Text><Text style={s.pageHeading}>30-Day Challenges</Text><Text style={s.bodyCopy}>Your Full Body Reset is free. Premium unlocks every other challenge.</Text><Card style={s.freeProgram}><Text style={s.freeTag}>FREE FOR EVERYONE</Text><Text style={s.cardHeading}>Full Body Reset</Text><Text style={s.bodyCopy}>30 days · 14 exercises each day · No equipment</Text><Button label="View challenge" onPress={() => { setProgram('Full Body Reset'); push('challenge'); }} trailing="→" /></Card><SectionTitle title="Premium packages" /></> : <><Text style={s.eyebrow}>{program === 'Full Body Reset' ? 'FREE 30-DAY CHALLENGE' : premium ? 'PREMIUM CHALLENGE' : 'PREMIUM · LOCKED PREVIEW'}</Text><Text style={s.pageHeading}>{program}</Text><Text style={s.bodyCopy}>30-Day Challenge · {profile.level || 'All levels'}</Text>{program !== 'Full Body Reset' && !premium ? <Card><Text style={s.freeTag}>30-DAY PROGRAM PHASES</Text>{(phases[program] ?? ['Foundation', 'Build', 'Finish Strong']).map((phase, index) => <View key={phase} style={s.phaseRow}><View style={s.phaseNumber}><Text style={s.phaseNumberText}>{index + 1}</Text></View><View><Text style={s.exerciseName}>Days {index * 10 + 1}–{index * 10 + 10}</Text><Text style={s.exerciseDetail}>{phase}</Text></View></View>)}<Button label="Unlock this and all 5 challenges" onPress={() => push('premium')} trailing="→" /></Card> : null}<Card><View style={s.challengeProgress}><Text style={s.statNumber}>{activeProgress}</Text><Text style={s.statCaption}> / 30 days complete</Text><Text style={s.progressPercent}>{Math.round((activeProgress / 30) * 100)}%</Text></View><View style={s.dayGrid}>{days.map((day) => <Pressable key={day} onPress={() => { if (day <= activeProgress + 1 && (program === 'Full Body Reset' || premium)) setSelectedDay(day); }} style={[s.dayTile, day === dayIndex && s.dayTileActive, day <= activeProgress && s.dayTileDone, day > activeProgress + 1 && s.dayTileLocked]}><Text style={[s.dayTileText, (day === dayIndex || day <= activeProgress) && s.dayTileTextActive]}>{day > activeProgress + 1 ? '·' : day}</Text></Pressable>)}</View></Card><Card style={s.dayCard}><Text style={s.eyebrow}>DAY {dayIndex} · {program}</Text><Text style={s.cardHeading}>{program === 'Full Body Reset' ? 'Full Body Reset' : program}</Text><Text style={s.bodyCopy}>18 min · 14 exercises · Est. burn 195 kcal</Text>{premium || program === 'Full Body Reset' ? <Button label={completedExercises > 0 && completedExercises < 14 ? 'Resume Day' : `Start Day ${dayIndex}`} onPress={() => startWorkout(completedExercises > 0)} trailing="→" /> : <Button label="Unlock with Premium" onPress={() => push('premium')} trailing="→" />}</Card><SectionTitle title={program === 'Full Body Reset' ? 'Day 1 workout' : 'Exercise preview'} />{(program === 'Full Body Reset' || premium ? exercises : exercises.slice(5, 10)).map(([name, detail, time], i) => <View key={name} style={s.exerciseListRow}><View style={s.exerciseNum}><Text style={s.exerciseNumText}>{String(i + 1).padStart(2, '0')}</Text></View><View style={s.exerciseCopy}><Text style={s.exerciseName}>{name}</Text><Text style={s.exerciseDetail}>{detail}</Text></View><Text style={s.exerciseTime}>{time}</Text></View>)}</>}
            {screen === 'challenges' ? programs.map((item, index) => <Pressable key={item} onPress={() => openProgram(item)} style={s.challengeListCard}><View style={[s.programIcon, { backgroundColor: C.pale }]}><Text style={s.programEmoji}>{['◈', '↗', '◆', '⬡', '◌'][index]}</Text></View><View style={s.challengeListCopy}><Text style={s.programTitle}>{item}</Text><Text style={s.programMeta}>30 days · 12–20 min/day</Text></View><Text style={premium ? s.chevron : s.proPill}>{premium ? '›' : 'PRO'}</Text></Pressable>) : null}
          </>
        ) : null}

        {screen === 'workout' ? <>
          <View style={s.workoutProgressHeader}><Text style={s.eyebrow}>{completedExercises === 5 ? '2. MAIN WORKOUT · RESUMED' : '1. GUIDED WARM-UP'}</Text><Text style={s.exerciseCounter}>Exercise {completedExercises + 1} of 14 · {completedExercises} done</Text></View>
          <View style={s.exerciseVisual}><Text style={s.exerciseFigure}>⌁</Text><Text style={s.exerciseVisualCaption}>HOME WORKOUT · FOLLOW ALONG</Text></View>
          <Text style={s.workoutExerciseTitle}>{currentExercise[0]}</Text><Text style={s.bodyCopy}>{currentExercise[1]}</Text>
          <View style={s.timerCircle}><Text style={s.timerDigits}>{workoutMode === 'Reps' ? '× 15' : paused ? 'PAUSED' : toClock(timeLeft)}</Text><Text style={s.timerLabel}>{workoutMode === 'Reps' ? 'REPS' : timeLeft === 0 ? 'TIME COMPLETE' : 'TIME'}</Text></View>
          <View style={s.playerControls}><Pressable accessibilityLabel="Previous exercise" onPress={() => { setCompletedExercises((value) => Math.max(value - 1, 0)); setPaused(false); }} style={s.playerSecondary}><Text style={s.playerGlyph}>‹</Text></Pressable><Pressable onPress={() => setPaused((value) => !value)} style={s.pauseButton}><Text style={s.pauseGlyph}>{paused ? '▶' : 'Ⅱ'}</Text><Text style={s.pauseLabel}>{paused ? 'Resume' : 'Pause'}</Text></Pressable><Pressable accessibilityLabel="Complete exercise" onPress={finishExercise} style={s.playerSecondary}><Text style={s.playerGlyph}>›</Text></Pressable></View>
          <Card style={s.upNextCard}><Text style={s.eyebrow}>UP NEXT · {restSeconds}s REST</Text><Text style={s.cardHeading}>{exercises[Math.min(completedExercises + 1, 13)][0]}</Text><Text style={s.bodyCopy}>{exercises[Math.min(completedExercises + 1, 13)][3]}</Text></Card>
          <Button label="Complete exercise" onPress={finishExercise} trailing="✓" />
        </> : null}

        {screen === 'rest' ? <><View style={s.restHero}><Text style={s.restIcon}>◌</Text><Text style={s.eyebrow}>TAKE A BREATH · RECOVER</Text><Text style={s.restTime}>{toClock(restRemaining)}</Text><Text style={s.bodyCopy}>Great pace on {exercises[Math.max(completedExercises - 1, 0)][0]}. Shake out your shoulders before the next set.</Text><Button label="+20 seconds" secondary onPress={() => setRestRemaining((value) => value + 20)} /></View><Card style={s.upNextCard}><Text style={s.eyebrow}>UP NEXT · EXERCISE {completedExercises + 1}</Text><Text style={s.cardHeading}>{currentExercise[0]}</Text><Text style={s.bodyCopy}>{currentExercise[3]} · {currentExercise[2]}</Text></Card><Button label="Skip Rest" onPress={() => { setHistory([]); setScreen('workout'); }} trailing="→" /></> : null}

        {screen === 'exit' ? <Card style={s.exitCard}><Text style={s.errorMark}>!</Text><Text style={s.cardHeading}>End this workout?</Text><Text style={s.bodyCopy}>Your {completedExercises} completed exercises are saved. You can resume where you left off.</Text><Button label="Keep working out" onPress={back} /><Button label="End workout" secondary onPress={() => { setHistory([]); setScreen('training'); }} /></Card> : null}

        {screen === 'complete' ? <><View style={s.completeHero}><Text style={s.trophy}>✦</Text><Text style={s.eyebrow}>SESSION COMPLETE</Text><Text style={s.pageHeading}>Day {dayIndex} Complete</Text><Text style={s.bodyCopy}>{program} · 14 of 14 required exercises finished</Text></View><View style={s.summaryStats}><Card><Text style={s.statNumber}>18:24</Text><Text style={s.statCaption}>Duration</Text></Card><Card><Text style={s.statNumber}>240</Text><Text style={s.statCaption}>kcal</Text></Card><Card><Text style={s.statNumber}>14</Text><Text style={s.statCaption}>Exercises</Text></Card></View><Card><Text style={s.cardHeading}>How did that feel?</Text><View style={s.feelRow}>{['Easy', 'Just right', 'Hard'].map((value) => <Pressable key={value} onPress={() => setWorkoutFeeling(value)} style={[s.feelChip, workoutFeeling === value && s.selectedChip]}><Text style={[s.feelText, workoutFeeling === value && s.selectedText]}>{value}</Text></Pressable>)}</View><Text style={[s.cardHeading, { marginTop: 20 }]}>Log your weight</Text><TextInput keyboardType="numeric" value={profileWeight} onChangeText={setProfileWeight} style={s.input} /><Text style={s.exerciseDetail}>BMI { (Number(profileWeight) / ((Number(profile.height) / 100) ** 2)).toFixed(1) } · Healthy range</Text></Card><Button label="Finish Day" onPress={finishDay} trailing="→" /></> : null}

        {screen === 'reports' ? <><Text style={s.eyebrow}>LAST 30 DAYS</Text><Text style={s.pageHeading}>Progress Reports</Text><View style={s.summaryStats}><Card><Text style={s.statNumber}>{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</Text><Text style={s.statCaption}>Total time</Text></Card><Card><Text style={s.statNumber}>{completedDays * 240 + completedExercises * 18}</Text><Text style={s.statCaption}>kcal burned</Text></Card></View><Card><SectionTitle title="Weekly Activity" action="+18%" /><View style={s.weekBars}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => <View key={`${day}-${i}`} style={s.weekCol}><View style={[s.weekBar, { height: [20, 32, 48, 27, 42, 12, 8][i], backgroundColor: i < completedDays ? C.green : C.pale }]} /><Text style={s.weekDay}>{day}</Text></View>)}</View><Text style={s.bodyCopy}>This week: {totalMinutes} min · {completedDays * 240} kcal</Text></Card><Card><SectionTitle title="Workout History" /><Text style={s.bodyCopy}>{completedDays ? `Day ${completedDays} · Full Body Reset · 18 min · Completed` : 'Your completed workouts will appear here.'}</Text></Card><Card><SectionTitle title="Weight & BMI Log" /><View style={s.metricLine}><Text style={s.rowLabel}>Weight</Text><Text style={s.metricStrong}>{profileWeight} kg</Text></View><View style={s.metricLine}><Text style={s.rowLabel}>Height</Text><Text style={s.metricStrong}>{profile.height} cm</Text></View><View style={s.metricLine}><Text style={s.rowLabel}>BMI</Text><Text style={s.metricStrong}>{(Number(profileWeight) / ((Number(profile.height) / 100) ** 2)).toFixed(1)} · Healthy</Text></View></Card></> : null}

        {screen === 'settings' ? <><Text style={s.eyebrow}>YOUR ACCOUNT</Text><Text style={s.pageHeading}>Settings</Text><Card style={s.accountCard}><View style={s.avatar}><Text style={s.avatarText}>{profileName.slice(0, 1)}</Text></View><View style={s.accountCopy}><Text style={s.accountName}>{profileName}</Text><Text style={s.bodyCopy}>{profile.level} · Goal: {profile.goal}</Text></View><Text style={s.chevron}>›</Text></Card><Pressable onPress={() => push('premium')}><Card style={s.premiumBanner}><Text style={s.proBannerTag}>HOME WORKOUT PRO</Text><Text style={s.cardHeading}>{premium ? 'Premium is active' : 'Upgrade to Pro'}</Text><Text style={s.bodyCopy}>All 5 challenge packages · Offline workouts · Cloud backup</Text><Text style={s.actionText}>{premium ? 'Manage plan' : '7 days free  →'}</Text></Card></Pressable><Card><SectionTitle title="Training" /><Row label="My Profile" onPress={() => push('profile')} /><Row label="Workout Settings" onPress={() => push('workoutSettings')} /><Row label="Language" value={language} onPress={() => push('language')} /><Row label="Reminder" value={reminderTime} onPress={() => push('reminder')} /></Card><Card><SectionTitle title="Account" /><Row label="Subscription & Plan" value={premium ? 'Premium' : 'Free plan'} onPress={() => push('subscription')} /><Row label="Custom Workout Builder" onPress={() => push('customWorkout')} /><Row label="Restore Purchases" onPress={() => push('subscription')} /></Card><Button label="Sign out" onPress={onResetProfile} secondary /><Text style={s.version}>HOME WORKOUT · VERSION 1.0</Text></> : null}

        {screen === 'profile' ? <><Text style={s.eyebrow}>YOUR DETAILS</Text><Text style={s.pageHeading}>My Profile</Text><Card><View style={s.avatarLarge}><Text style={s.avatarText}>{profileName.slice(0, 1)}</Text></View><TextInput value={profileName} onChangeText={setProfileName} style={s.input} placeholder="Full name" /><Text style={s.profileMeta}>{premium ? 'PRO' : 'FREE'} · {profile.level} · {profile.goal}</Text><SectionTitle title="Personal Metrics" /><Row label="Gender" value={profile.gender} /><Row label="Birth year" value={profile.birthYear} /><Row label="Height" value={`${profile.height} cm`} /><Text style={s.fieldLabel}>Current weight (kg)</Text><TextInput value={profileWeight} onChangeText={setProfileWeight} keyboardType="numeric" style={s.input} /></Card><Button label="Save Profile" onPress={back} trailing="✓" /></> : null}

        {screen === 'workoutSettings' ? <><Text style={s.eyebrow}>PACING & TIMERS</Text><Text style={s.pageHeading}>Workout Settings</Text><Card><Text style={s.groupLabel}>WORKOUT MODE</Text><View style={s.feelRow}>{['Reps', 'Time'].map((value) => <Pressable key={value} onPress={() => setWorkoutMode(value)} style={[s.feelChip, workoutMode === value && s.selectedChip]}><Text style={[s.feelText, workoutMode === value && s.selectedText]}>{value}</Text></Pressable>)}</View><View style={s.row}><Text style={s.rowLabel}>Rest timer</Text><View style={s.stepper}><Pressable onPress={() => setRestSeconds((v) => Math.max(0, v - 5))}><Text style={s.stepperSign}>−</Text></Pressable><Text style={s.rowValue}>{restSeconds}s</Text><Pressable onPress={() => setRestSeconds((v) => v + 5)}><Text style={s.stepperSign}>+</Text></Pressable></View></View><View style={s.row}><Text style={s.rowLabel}>Preparation timer</Text><View style={s.stepper}><Pressable onPress={() => setPrepSeconds((v) => Math.max(0, v - 5))}><Text style={s.stepperSign}>−</Text></Pressable><Text style={s.rowValue}>{prepSeconds}s</Text><Pressable onPress={() => setPrepSeconds((v) => v + 5)}><Text style={s.stepperSign}>+</Text></Pressable></View></View></Card><Card><SectionTitle title="Audio & Player" /><ToggleRow label="Voice coaching" value={voice} onChange={setVoice} /><ToggleRow label="Auto-play next exercise" value={autoPlay} onChange={setAutoPlay} /><ToggleRow label="Vibration cues" value={vibration} onChange={setVibration} /></Card><Card><SectionTitle title="Units" /><View style={s.feelRow}>{['Metric', 'Imperial'].map((value) => <Pressable key={value} onPress={() => setMetric(value === 'Metric')} style={[s.feelChip, (value === 'Metric') === metric && s.selectedChip]}><Text style={[s.feelText, (value === 'Metric') === metric && s.selectedText]}>{value}</Text></Pressable>)}</View></Card></> : null}

        {screen === 'language' ? <><Text style={s.pageHeading}>Language</Text><TextInput placeholder="Search languages" style={s.input} /><Card>{['English', 'Español', 'Français', 'Deutsch', 'Português', '日本語'].map((value) => <Pressable key={value} onPress={() => setLanguage(value)} style={s.row}><View><Text style={s.rowLabel}>{value}</Text><Text style={s.rowValue}>{({ English: 'English (US)', Español: 'Spanish', Français: 'French', Deutsch: 'German', Português: 'Portuguese', 日本語: 'Japanese' } as Record<string, string>)[value]}</Text></View><Text style={language === value ? s.selectedText : s.chevron}>{language === value ? '✓' : '○'}</Text></Pressable>)}</Card></> : null}

        {screen === 'reminder' ? <><Text style={s.pageHeading}>Daily Workout Reminder</Text><Text style={s.bodyCopy}>Stay consistent with your 30-day streak.</Text><Card><ToggleRow label="Workout reminder" value={reminder} onChange={setReminder} /><Text style={s.groupLabel}>REMINDER TIME</Text><View style={s.feelRow}>{['07:00 AM', '07:30 AM', '06:00 PM'].map((value) => <Pressable key={value} onPress={() => setReminderTime(value)} style={[s.feelChip, reminderTime === value && s.selectedChip]}><Text style={[s.feelText, reminderTime === value && s.selectedText]}>{value}</Text></Pressable>)}</View><Text style={s.groupLabel}>REPEAT DAYS</Text><View style={s.dayGrid}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((value, i) => <Pressable key={`${value}${i}`} onPress={() => setReminderDays((current) => current.includes(i) ? current.filter((day) => day !== i) : [...current, i])} style={[s.dayTile, reminderDays.includes(i) && s.dayTileActive]}><Text style={[s.dayTileText, reminderDays.includes(i) && s.dayTileTextActive]}>{value}</Text></Pressable>)}</View></Card><Card><ToggleRow label="Streak protection alert" value={streakProtection} onChange={setStreakProtection} /><Text style={s.bodyCopy}>Remind me at 8:00 PM if today’s workout is incomplete.</Text></Card><Button label="Save Reminder" onPress={back} /></> : null}

        {screen === 'subscription' ? <><Text style={s.eyebrow}>YOUR PLAN</Text><Text style={s.pageHeading}>Subscription</Text><Card><Text style={s.freeTag}>{premium ? 'PREMIUM PLAN' : 'FREE PLAN'}</Text><Text style={s.cardHeading}>Home Workout {premium ? 'Pro' : 'Free'}</Text><Text style={s.bodyCopy}>{premium ? 'All 6 programs and premium features are unlocked.' : 'Includes the 30-Day Full Body Reset and basic progress stats.'}</Text></Card><Card><SectionTitle title="Premium features" /><Row label="All challenge programs" value={premium ? 'Unlocked' : 'PRO'} premium={!premium} /><Row label="Cloud backup & sync" value={premium ? 'On' : 'PRO'} premium={!premium} /><Row label="Offline workouts" value={premium ? 'On' : 'PRO'} premium={!premium} /></Card>{premium ? <Button label="Manage subscription" onPress={() => push('premium')} secondary /> : <Button label="Upgrade to Pro · 7 days free" onPress={() => push('premium')} trailing="→" />}<Button label="Restore purchases" onPress={() => {}} secondary /></> : null}

        {screen === 'customWorkout' ? <><Text style={s.eyebrow}>BUILD YOUR SESSION</Text><Text style={s.pageHeading}>Custom Workout</Text><Card><Text style={s.fieldLabel}>Workout name</Text><TextInput value={customName} onChangeText={setCustomName} style={s.input} /><Text style={s.bodyCopy}>{customExercises.length} exercises · ~{customExercises.length * 4 + 2} min</Text></Card><SectionTitle title="Selected Exercises" />{customExercises.map((value) => <Card key={value} style={s.customExercise}><View style={s.exerciseCopy}><Text style={s.exerciseName}>{value}</Text><Text style={s.exerciseDetail}>3 sets · 12 reps · 20s rest</Text></View><Pressable onPress={() => setCustomExercises((items) => items.filter((item) => item !== value))}><Text style={s.closeGlyph}>×</Text></Pressable></Card>)}<SectionTitle title="Add exercises" />{exercises.slice(0, 8).filter(([value]) => !customExercises.includes(value)).map(([value, detail]) => <Pressable key={value} onPress={() => setCustomExercises((items) => [...items, value])} style={s.row}><View><Text style={s.rowLabel}>{value}</Text><Text style={s.exerciseDetail}>{detail}</Text></View><Text style={s.actionText}>+ Add</Text></Pressable>)}{savedRoutine ? <Text style={s.savedMessage}>Routine saved on this device.</Text> : null}<Button label="Save Routine" onPress={() => { setSavedRoutine(true); back(); }} trailing="✓" /></> : null}

        {screen === 'premium' ? <><View style={s.premiumHero}><Text style={s.proPill}>HOME WORKOUT PRO</Text><Text style={s.pageHeading}>Unlock every challenge</Text><Text style={s.bodyCopy}>Full Body Reset is always free. Premium unlocks all five 30-day challenge packages.</Text></View><Card style={s.premiumList}>{programs.map((value) => <View key={value} style={s.row}><Text style={s.checkMark}>✓</Text><Text style={s.rowLabel}>{value}</Text></View>)}</Card><SectionTitle title="Choose your plan" />{(['Monthly', 'Yearly', 'Lifetime'] as Plan[]).map((value) => <Pressable key={value} onPress={() => setPlan(value)} style={[s.planCard, plan === value && s.planSelected]}><View style={s.planRadio}>{plan === value ? <View style={s.radioDot} /> : null}</View><View style={s.planCopy}><Text style={s.planTitle}>{value}{value === 'Yearly' ? ' · Best value' : ''}</Text><Text style={s.planSub}>{value === 'Monthly' ? 'ETB 1,583.22 / month' : value === 'Yearly' ? '7 days free, then ETB 6,339.20 / year' : 'ETB 12,699 · one-time'}</Text></View></Pressable>)}<Text style={s.legalCopy}>Cancel anytime during your free trial. Subscription terms will be shown before purchase.</Text><Button label={plan === 'Yearly' ? 'Start 7-day free trial' : `Continue with ${plan}`} onPress={() => push('checkout')} trailing="→" /><Pressable onPress={() => {}}><Text style={s.previewText}>Restore purchases</Text></Pressable></> : null}

        {screen === 'checkout' ? <><Text style={s.eyebrow}>SECURE CHECKOUT</Text><Text style={s.pageHeading}>Confirm Payment</Text><Card><View style={s.row}><Text style={s.rowLabel}>Selected plan</Text><Text style={s.metricStrong}>{plan}</Text></View><View style={s.row}><Text style={s.rowLabel}>Due today</Text><Text style={s.metricStrong}>{plan === 'Yearly' ? 'ETB 0.00' : plan === 'Monthly' ? 'ETB 1,583.22' : 'ETB 12,699.00'}</Text></View><Text style={s.bodyCopy}>{plan === 'Yearly' ? '7-day free trial, then ETB 6,339.20/year.' : 'You can review your plan before confirming.'}</Text></Card><SectionTitle title="Payment method" />{[['Chapa', 'Telebirr, CBE Birr, M-Pesa & Cards'], ['Afropay', 'Afropay Wallet & Instant Transfer']].map(([value, detail]) => <Pressable key={value} onPress={() => setPayment(value)} style={[s.planCard, payment === value && s.planSelected]}><View style={s.planRadio}>{payment === value ? <View style={s.radioDot} /> : null}</View><View style={s.planCopy}><Text style={s.planTitle}>{value}</Text><Text style={s.planSub}>{detail}</Text></View></Pressable>)}<Button label={plan === 'Yearly' ? 'Start 7-day free trial' : 'Confirm payment'} onPress={buyPremium} trailing="→" /><Text style={s.legalCopy}>Demo checkout: this prototype does not charge a payment method.</Text></> : null}
      </ScrollView>
      {isMainTab ? <View style={s.tabBar}><Pressable onPress={() => tab('training')} style={s.tabItem}><Text style={[s.tabIcon, screen === 'training' && s.tabActive]}>⌂</Text><Text style={[s.tabLabel, screen === 'training' && s.tabActive]}>Training</Text></Pressable><Pressable onPress={() => tab('reports')} style={s.tabItem}><Text style={[s.tabIcon, screen === 'reports' && s.tabActive]}>▥</Text><Text style={[s.tabLabel, screen === 'reports' && s.tabActive]}>Reports</Text></Pressable><Pressable onPress={() => tab('settings')} style={s.tabItem}><Text style={[s.tabIcon, screen === 'settings' && s.tabActive]}>⚙</Text><Text style={[s.tabLabel, screen === 'settings' && s.tabActive]}>Settings</Text></Pressable></View> : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg }, content: { paddingHorizontal: 21, paddingBottom: 28 }, workoutContent: { paddingBottom: 28 },
  appHeader: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, backgroundColor: C.bg }, headerIcon: { width: 36, height: 36, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }, brandMark: { width: 35, height: 35, borderRadius: 12, backgroundColor: C.ink, color: C.white, fontSize: 11, textAlign: 'center', textAlignVertical: 'center', fontWeight: '900', overflow: 'hidden' }, headerCenter: { flex: 1, alignItems: 'center' }, headerTitle: { color: C.ink, fontSize: 14, fontWeight: '800' }, headerSubtitle: { color: C.muted, fontSize: 10, marginTop: 2 }, backGlyph: { color: C.ink, fontSize: 30, lineHeight: 33, marginTop: -4 }, closeGlyph: { color: C.ink, fontSize: 24, lineHeight: 26 }, bell: { color: C.ink, fontSize: 18 },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, marginBottom: 14 }, eyebrow: { color: C.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 7 }, pageHeading: { color: C.ink, fontSize: 27, lineHeight: 33, letterSpacing: -0.7, fontWeight: '900' }, bodyCopy: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6 }, card: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 17, padding: 16, marginBottom: 13 }, sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, marginBottom: 10 }, sectionTitle: { color: C.ink, fontSize: 16, fontWeight: '800' }, actionText: { color: C.green, fontSize: 12, fontWeight: '800' },
  streakPill: { backgroundColor: '#FFF1DD', borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 7, gap: 5 }, streakFire: { color: '#C47834', fontSize: 14 }, streakText: { color: '#81501F', fontSize: 11, fontWeight: '800' }, heroCard: { backgroundColor: C.ink, borderColor: C.ink, padding: 18, marginBottom: 15 }, heroTag: { alignSelf: 'flex-start', borderRadius: 10, backgroundColor: '#2D574A', paddingHorizontal: 10, paddingVertical: 6 }, heroTagText: { color: '#D9EBDD', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, heroTitle: { color: C.white, fontSize: 25, fontWeight: '900', marginTop: 13 }, heroSub: { color: '#C4D5CB', fontSize: 12, marginTop: 3 }, heroStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 16 }, heroStat: { color: '#E0EAE2', fontSize: 10, fontWeight: '600' }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 17 }, progressTrack: { flex: 1, height: 5, borderRadius: 4, backgroundColor: '#456358', overflow: 'hidden' }, progressFill: { height: 5, backgroundColor: '#A9D8B4', borderRadius: 4 }, progressText: { color: C.white, fontSize: 10, fontWeight: '800' }, heroDayStrip: { color: '#BBD3C4', fontSize: 14, letterSpacing: 1, marginTop: 14, marginBottom: 1 }, heroDayCaption: { color: '#A9C4B1', fontSize: 9, letterSpacing: 1 },
  button: { minHeight: 52, borderRadius: 13, backgroundColor: C.ink, paddingHorizontal: 16, marginTop: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, buttonLabel: { color: C.white, fontWeight: '800', fontSize: 14, flexShrink: 1 }, buttonTrail: { color: C.white, fontSize: 20, marginLeft: 10 }, buttonSecondary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, buttonSecondaryLabel: { color: C.ink },
  programGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 5 }, programCard: { width: '48%', minHeight: 126, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 15, padding: 12 }, programIcon: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }, programEmoji: { fontSize: 16, color: C.ink }, programTitle: { color: C.ink, fontSize: 12, fontWeight: '800' }, programMeta: { color: C.muted, fontSize: 10, marginTop: 4 }, lockDot: { position: 'absolute', top: 13, right: 11 }, lockText: { color: C.green, fontSize: 8, fontWeight: '900', letterSpacing: 0.6 }, weekCard: { marginBottom: 20 }, weekTotal: { color: C.ink, fontSize: 22, fontWeight: '900' }, weekUnit: { color: C.muted, fontSize: 12, fontWeight: '500' }, weekBars: { height: 83, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', marginVertical: 13 }, weekCol: { alignItems: 'center', gap: 6 }, weekBar: { width: 14, borderRadius: 5 }, weekDay: { color: C.muted, fontSize: 10 },
  freeProgram: { marginTop: 13 }, freeTag: { color: C.green, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, marginBottom: 8 }, cardHeading: { color: C.ink, fontSize: 18, fontWeight: '900' }, challengeProgress: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 14 }, statNumber: { color: C.ink, fontSize: 23, fontWeight: '900' }, statCaption: { color: C.muted, fontSize: 10, marginTop: 4 }, progressPercent: { color: C.green, fontSize: 12, fontWeight: '900', marginLeft: 'auto' }, dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'space-between' }, dayTile: { width: '11.4%', aspectRatio: 1, borderRadius: 9, backgroundColor: '#F0F4EF', alignItems: 'center', justifyContent: 'center' }, dayTileActive: { backgroundColor: C.green }, dayTileDone: { backgroundColor: '#D6EADF' }, dayTileLocked: { backgroundColor: '#F4F5F1' }, dayTileText: { color: C.muted, fontSize: 11, fontWeight: '700' }, dayTileTextActive: { color: C.white }, dayCard: { marginTop: 14 }, phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, phaseNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, phaseNumberText: { color: C.green, fontWeight: '900', fontSize: 11 }, challengeListCard: { minHeight: 68, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 11, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 11 }, challengeListCopy: { flex: 1 },
  exerciseListRow: { paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 }, exerciseNum: { width: 31, height: 31, borderRadius: 10, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, exerciseNumText: { color: C.green, fontSize: 10, fontWeight: '900' }, exerciseCopy: { flex: 1 }, exerciseName: { color: C.ink, fontSize: 13, fontWeight: '800' }, exerciseDetail: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 3 }, exerciseTime: { color: C.muted, fontSize: 10 },
  workoutProgressHeader: { alignItems: 'center', marginTop: 5 }, exerciseCounter: { color: C.muted, fontSize: 11 }, exerciseVisual: { height: 195, borderRadius: 20, backgroundColor: '#E7EFE8', marginTop: 17, alignItems: 'center', justifyContent: 'center' }, exerciseFigure: { color: '#85A994', fontSize: 105 }, exerciseVisualCaption: { color: C.green, fontSize: 9, fontWeight: '900', letterSpacing: 1.3 }, workoutExerciseTitle: { color: C.ink, fontSize: 25, fontWeight: '900', textAlign: 'center', marginTop: 19 }, timerCircle: { width: 145, height: 145, borderRadius: 75, borderWidth: 6, borderColor: '#BFD5C5', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 7 }, timerDigits: { color: C.ink, fontSize: 28, fontWeight: '900' }, timerLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginTop: 4 }, playerControls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24, marginVertical: 14 }, playerSecondary: { width: 46, height: 46, borderRadius: 24, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }, playerGlyph: { color: C.ink, fontSize: 27 }, pauseButton: { width: 74, height: 74, borderRadius: 40, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }, pauseGlyph: { color: C.white, fontSize: 21, fontWeight: '900' }, pauseLabel: { color: C.white, fontSize: 9, fontWeight: '800', marginTop: 2 }, upNextCard: { marginTop: 8 },
  restHero: { alignItems: 'center', paddingVertical: 26 }, restIcon: { color: C.green, fontSize: 50, marginBottom: 15 }, restTime: { color: C.ink, fontSize: 43, fontWeight: '900', marginTop: 13 }, exitCard: { marginTop: 35 }, errorMark: { backgroundColor: '#FCE8DF', color: C.red, fontSize: 22, fontWeight: '900', overflow: 'hidden', width: 38, height: 38, borderRadius: 20, textAlign: 'center', textAlignVertical: 'center', marginBottom: 16 }, completeHero: { alignItems: 'center', paddingVertical: 18 }, trophy: { color: C.gold, fontSize: 43, marginBottom: 13 }, summaryStats: { flexDirection: 'row', gap: 8, marginBottom: 13 }, summaryStatsItem: { flex: 1 }, feelRow: { flexDirection: 'row', gap: 7, marginTop: 11 }, feelChip: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#F1F4F0', flex: 1, alignItems: 'center' }, feelText: { color: C.ink, fontSize: 11, fontWeight: '700' }, input: { height: 48, borderRadius: 11, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, color: C.ink, marginTop: 8, backgroundColor: '#FCFDFC' },
  metricLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }, metricStrong: { color: C.ink, fontWeight: '800', fontSize: 12 }, accountCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 43, height: 43, borderRadius: 23, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, avatarLarge: { width: 58, height: 58, borderRadius: 30, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 13 }, avatarText: { color: C.green, fontSize: 20, fontWeight: '900' }, accountCopy: { flex: 1 }, accountName: { color: C.ink, fontSize: 14, fontWeight: '800' }, premiumBanner: { backgroundColor: '#EAF2E8', borderColor: '#D7E6D8' }, proBannerTag: { color: C.green, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 }, row: { minHeight: 48, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#EEF1ED', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, rowLabel: { color: C.ink, fontSize: 13, fontWeight: '600', flexShrink: 1 }, rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 }, rowValue: { color: C.muted, fontSize: 11 }, chevron: { color: '#99A79D', fontSize: 21 }, proPill: { color: C.green, backgroundColor: C.pale, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 3, fontSize: 8, fontWeight: '900', letterSpacing: 0.4 }, version: { textAlign: 'center', color: '#9BA79F', fontSize: 9, letterSpacing: 1, marginVertical: 20 },
  groupLabel: { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginTop: 14, marginBottom: 5 }, selectedChip: { backgroundColor: C.pale, borderWidth: 1, borderColor: C.green }, selectedText: { color: C.green }, stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 }, stepperSign: { color: C.green, fontSize: 21, fontWeight: '800' }, profileMeta: { textAlign: 'center', color: C.muted, fontSize: 11, marginTop: 9, marginBottom: 16 }, fieldLabel: { color: C.ink, fontSize: 11, fontWeight: '800', marginTop: 10 },
  freeTagInline: { color: C.green }, checkMark: { color: C.green, fontWeight: '900', width: 25 }, premiumHero: { alignItems: 'center', paddingTop: 15, paddingBottom: 12 }, premiumList: { paddingHorizontal: 17 }, planCard: { minHeight: 68, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, padding: 13, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 12 }, planSelected: { borderColor: C.green, backgroundColor: '#F0F6F0', borderWidth: 1.5 }, planRadio: { width: 20, height: 20, borderRadius: 11, borderWidth: 1.5, borderColor: C.green, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 10, height: 10, borderRadius: 6, backgroundColor: C.green }, planCopy: { flex: 1 }, planTitle: { color: C.ink, fontSize: 13, fontWeight: '800' }, planSub: { color: C.muted, fontSize: 10, marginTop: 4 }, legalCopy: { color: C.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 12 }, previewText: { color: C.muted, textDecorationLine: 'underline', fontSize: 11, textAlign: 'center', marginTop: 13, marginBottom: 10 },
  customExercise: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }, savedMessage: { color: C.green, textAlign: 'center', fontWeight: '700', fontSize: 12, marginTop: 12 }, tabBar: { height: 62, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }, tabItem: { minWidth: 65, alignItems: 'center', gap: 1 }, tabIcon: { color: '#98A49B', fontSize: 19 }, tabLabel: { color: '#98A49B', fontSize: 9, fontWeight: '700' }, tabActive: { color: C.green, fontWeight: '900' },
});
