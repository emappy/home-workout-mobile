import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { AppIcon } from './ui/app-icon';

const W = {
  primary: '#AE4631',
  background: '#FAF6F2',
  surfaceLow: '#F4EFE9',
  surfaceHigh: '#E5DDD4',
  onSurface: '#232425',
  onSurfaceVariant: '#66625D',
  outline: '#756F69',
  outlineVariant: '#EAE3DC',
  white: '#FFFFFF',
};

export type WorkoutMode = 'Time' | 'Reps';

type Props = {
  exerciseName: string;
  formCue: string;
  exerciseNumber: number;
  exerciseCount: number;
  durationSeconds: number;
  remainingSeconds: number;
  repetitions: number;
  mode: WorkoutMode;
  paused: boolean;
  voiceEnabled: boolean;
  demo: ReactNode;
  onToggleMode: () => void;
  onTogglePause: () => void;
  onComplete: () => void;
  onPrevious: () => void;
  onExit: () => void;
  onHelp: () => void;
  onToggleVoice: () => void;
};

const toClock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

export default function ActiveWorkoutPlayer({
  exerciseName, formCue, exerciseNumber, exerciseCount, durationSeconds, remainingSeconds,
  repetitions, mode, paused, voiceEnabled, demo, onToggleMode, onTogglePause, onComplete,
  onPrevious, onExit, onHelp, onToggleVoice,
}: Props) {
  const completedProgressSteps = exerciseNumber <= 1 ? 1 : exerciseNumber - 1;
  const progress = exerciseCount > 0 ? Math.min(completedProgressSteps / exerciseCount, 1) : 0;
  const timeProgress = durationSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / durationSeconds)) : 0;
  const [fontsLoaded] = useFonts({
    InterRegular: Inter_400Regular,
    InterSemiBold: Inter_600SemiBold,
    InterBold: Inter_700Bold,
    JetBrainsMonoBold: JetBrainsMono_700Bold,
    SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold,
    SpaceGroteskBold: SpaceGrotesk_700Bold,
  });
  return <View style={styles.page}>
    <View style={styles.stage}>
      {demo}
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)']} style={styles.topShade} />
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.20)']} style={styles.bottomShade} />
      <View style={styles.stageTop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Exit workout" onPress={onExit} style={styles.stageButton}><AppIcon name="arrowBack" size={20} color={W.onSurface} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={voiceEnabled ? 'Mute workout audio' : 'Enable workout audio'} accessibilityState={{ checked: voiceEnabled }} onPress={onToggleVoice} style={[styles.stageButton, voiceEnabled && styles.stageButtonActive]}><AppIcon name={voiceEnabled ? 'music' : 'musicOff'} size={20} color={voiceEnabled ? W.primary : W.onSurface} /></Pressable>
      </View>
    </View>

    <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityLabel={`Workout progress: exercise ${exerciseNumber} of ${exerciseCount}`} accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}><View style={[styles.progressFill, { width: `${progress * 100}%` }]} /></View>

    <View style={[styles.controlSheet, mode === 'Reps' && styles.repsControlSheet]}>
      <View style={mode === 'Time' ? styles.timerContent : styles.repsContent}>
        <View style={styles.exerciseHeading}>
          <View style={styles.exerciseTitleGroup}>
            <View style={styles.exerciseTitleLine}><Text numberOfLines={2} style={[styles.exerciseTitle, fontsLoaded && styles.fontSpaceBold]}>{exerciseName}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Show ${exerciseName} form cue`} onPress={onHelp} style={styles.helpDot}><AppIcon name="help" size={15} color={W.onSurfaceVariant} /></Pressable></View>
            <Text style={[styles.formCue, fontsLoaded && styles.fontInterRegular]}>{formCue || 'Move with control and keep your breathing steady.'}</Text>
          </View>
        </View>

      <View style={[styles.targetArea, mode === 'Reps' && styles.repsTargetArea]}>
        {mode === 'Time' ? (
          <View style={styles.timerRing}>
            <Svg width={144} height={144} viewBox="0 0 144 144" style={styles.svgRing}>
              <Circle cx={72} cy={72} r={62} stroke={W.surfaceHigh} strokeWidth={10} fill="none" />
              <Circle cx={72} cy={72} r={62} stroke={W.primary} strokeWidth={10} strokeLinecap="round" strokeDasharray={2 * Math.PI * 62} strokeDashoffset={2 * Math.PI * 62 * (1 - timeProgress)} fill="none" />
            </Svg>
            <View style={styles.timerFace}><Text accessibilityLiveRegion="polite" style={[styles.timerMetric, fontsLoaded && styles.fontJetBrainsMonoBold]}>{toClock(remainingSeconds)}</Text><Text style={[styles.timerCaption, fontsLoaded && styles.fontInterSemiBold]}>{paused ? 'PAUSED' : `of ${toClock(durationSeconds)}`}</Text></View>
          </View>
        ) : <View style={styles.repsReadout}><Text style={[styles.repsMetric, fontsLoaded && styles.fontJetBrainsMonoBold]}>×{repetitions}</Text></View>}
        <Pressable accessibilityRole="button" accessibilityLabel="Switch between Timer and Reps" onPress={onToggleMode} style={({ pressed }) => [styles.modeToggle, pressed && styles.pressed]}>
          <Text style={[styles.modeText, fontsLoaded && styles.fontInterSemiBold]}>{mode}</Text><AppIcon name="swap" size={18} color={W.onSurfaceVariant} />
        </Pressable>
      </View>
      </View>

      <View style={[styles.transport, mode === 'Reps' && styles.repsTransport]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous exercise" onPress={onPrevious} disabled={exerciseNumber <= 1} style={({ pressed }) => [styles.sideButton, exerciseNumber <= 1 && styles.disabled, pressed && styles.pressed]}><AppIcon name="skipPrevious" size={24} color={W.onSurface} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={mode === 'Time' ? paused ? 'Resume timer' : 'Pause timer' : 'Complete repetitions and start rest'} onPress={mode === 'Time' ? onTogglePause : onComplete} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
          <AppIcon name={mode === 'Reps' ? 'check' : paused ? 'play' : 'pause'} size={mode === 'Reps' ? 28 : 24} color={W.white} />
          {mode === 'Time' ? <Text style={[styles.primaryLabel, fontsLoaded && styles.fontInterSemiBold]}>{paused ? 'Resume' : 'Pause'}</Text> : null}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={mode === 'Time' ? 'Finish exercise and start rest' : 'Skip to rest'} onPress={onComplete} style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}><AppIcon name="skipNext" size={24} color={W.onSurface} /></Pressable>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 390, alignSelf: 'center', minHeight: '100%', backgroundColor: W.white },
  stage: { height: 380, width: '100%', backgroundColor: W.surfaceLow, overflow: 'hidden', flexShrink: 0 },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 80, zIndex: 1 },
  bottomShade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 64, zIndex: 1 },
  stageTop: { position: 'absolute', top: 16, left: 16, right: 16, zIndex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stageButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: 'rgba(234,227,220,0.6)', alignItems: 'center', justifyContent: 'center' },
  stageButtonActive: { backgroundColor: 'rgba(255,255,255,0.9)' },
  progressTrack: { height: 6, width: '100%', backgroundColor: W.surfaceHigh, overflow: 'hidden', flexShrink: 0 },
  progressFill: { height: '100%', backgroundColor: W.primary, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  controlSheet: { flex: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, justifyContent: 'space-between', gap: 12, backgroundColor: W.white },
  repsControlSheet: { paddingTop: 24, gap: 16 },
  timerContent: { flex: 1, justifyContent: 'space-evenly' },
  repsContent: { gap: 16 },
  exerciseHeading: { alignItems: 'center' },
  exerciseTitleGroup: { alignItems: 'center', gap: 4 },
  exerciseTitleLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, maxWidth: '100%' },
  exerciseTitle: { color: W.onSurface, fontSize: 24, lineHeight: 28, letterSpacing: -0.2, textTransform: 'uppercase', textAlign: 'center', flexShrink: 1 },
  helpDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: W.outline, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  formCue: { color: W.onSurfaceVariant, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 300 },
  targetArea: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 4 },
  repsTargetArea: { paddingVertical: 8 },
  timerRing: { width: 144, height: 144, alignItems: 'center', justifyContent: 'center' },
  svgRing: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  timerFace: { alignItems: 'center', justifyContent: 'center' },
  repsReadout: { alignItems: 'center', justifyContent: 'center' },
  timerMetric: { color: W.onSurface, fontSize: 28, lineHeight: 32, letterSpacing: -0.25, fontVariant: ['tabular-nums'] },
  repsMetric: { color: W.onSurface, fontSize: 52, lineHeight: 56, letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  timerCaption: { color: W.onSurfaceVariant, fontSize: 12, lineHeight: 14, letterSpacing: 0.3, textTransform: 'lowercase', marginTop: 2 },
  modeToggle: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: W.surfaceLow, borderWidth: 1, borderColor: W.outlineVariant },
  modeText: { color: W.onSurface, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  transport: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12 },
  repsTransport: { paddingTop: 8 },
  sideButton: { width: 64, height: 56, borderRadius: 999, backgroundColor: W.white, borderWidth: 1, borderColor: W.outlineVariant, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  disabled: { opacity: 0.3 },
  primaryButton: { flex: 1, height: 56, borderRadius: 999, backgroundColor: W.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primaryLabel: { color: W.white, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontJetBrainsMonoBold: { fontFamily: 'JetBrainsMonoBold' },
});
