import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { AppIcon } from './ui/app-icon';

const C = { primary: '#AE4631', background: '#FAF6F2', surfaceLow: '#F4EFE9', surfaceHigh: '#E5DDD4', ink: '#232425', muted: '#66625D', outline: '#756F69', line: '#EAE3DC', white: '#FFFFFF' };

type Props = {
  nextExercise: string;
  nextDetail: string;
  nextDuration: string;
  nextNumber: number;
  exerciseCount: number;
  remainingSeconds: number;
  onAddTime: () => void;
  onSetRestTime: (seconds: number) => void;
  onSkip: () => void;
  onExit: () => void;
  previewSource: ImageSource;
};

const formatTime = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

export default function WorkoutRestScreen({ nextExercise, nextDetail, nextDuration, nextNumber, exerciseCount, remainingSeconds, onAddTime, onSetRestTime, onSkip, onExit, previewSource }: Props) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cueExpanded, setCueExpanded] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [fontsLoaded] = useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold, JetBrainsMonoBold: JetBrainsMono_700Bold, SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold });

  return <View style={styles.page}>
    <View style={styles.stage}>
      <Image source={previewSource} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" accessibilityLabel={`Athlete demonstrating ${nextExercise}`} />
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)']} style={styles.stageShade} />
      <View style={styles.stageControls}>
        <Pressable accessibilityRole="button" accessibilityLabel="Exit workout" onPress={onExit} style={styles.stageButton}><AppIcon name="close" size={20} color={C.ink} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={soundEnabled ? 'Mute countdown sound' : 'Enable countdown sound'} accessibilityState={{ checked: soundEnabled }} onPress={() => setSoundEnabled((value) => !value)} style={styles.stageButton}><AppIcon name={soundEnabled ? 'audio' : 'audioOff'} size={20} color={soundEnabled ? C.primary : C.muted} /></Pressable>
      </View>
    </View>

    <View style={styles.sheet}>
      <View style={styles.nextHeader}>
        <View style={styles.nextCopy}>
          <Text style={[styles.nextEyebrow, fontsLoaded && styles.fontInterSemiBold]}>NEXT {nextNumber}/{exerciseCount}</Text>
          <View style={styles.exerciseHeading}>
            <Text numberOfLines={1} style={[styles.exerciseTitle, fontsLoaded && styles.fontSpaceSemiBold]}>{nextExercise}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next exercise form instructions" accessibilityState={{ expanded: cueExpanded }} onPress={() => setCueExpanded((value) => !value)} style={styles.helpButton}><AppIcon name="help" size={14} color={C.muted} /></Pressable>
          </View>
          {cueExpanded ? <Text style={[styles.cueText, fontsLoaded && styles.fontInterRegular]}>{nextDetail}</Text> : null}
        </View>
        <Text style={[styles.duration, fontsLoaded && styles.fontJetBrainsSemiBold]}>{nextDuration}</Text>
      </View>

      <View style={styles.restCenter}>
        <View style={styles.restLabelGroup}>
          <Text style={[styles.restLabel, fontsLoaded && styles.fontInterSemiBold]}>REST</Text>
          <Text accessibilityLiveRegion="polite" style={[styles.restTimer, fontsLoaded && styles.fontJetBrainsBold]}>{formatTime(remainingSeconds)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: presetsOpen }} onPress={() => setPresetsOpen((value) => !value)} style={styles.editButton}>
          <Text style={[styles.editButtonText, fontsLoaded && styles.fontInterSemiBold]}>Edit Rest Time</Text>
        </Pressable>
        {presetsOpen ? <View style={styles.presetRow}>{[15, 20, 30].map((seconds) => <Pressable key={seconds} accessibilityRole="button" accessibilityLabel={`Set rest time to ${seconds} seconds`} onPress={() => { onSetRestTime(seconds); setPresetsOpen(false); }} style={styles.presetButton}><Text style={[styles.presetText, fontsLoaded && styles.fontJetBrainsSemiBold]}>{seconds}s</Text></Pressable>)}</View> : null}
      </View>

      <View style={styles.actionRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Add 20 seconds to rest" onPress={onAddTime} style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}><Text style={[styles.actionText, fontsLoaded && styles.fontInterSemiBold]}>+20 sec</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={remainingSeconds === 0 ? 'Start next exercise' : 'Skip rest'} onPress={onSkip} style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}><Text style={[styles.skipText, fontsLoaded && styles.fontInterSemiBold]}>{remainingSeconds === 0 ? 'Start Next' : 'Skip Rest'}</Text><AppIcon name="skipNext" size={20} color={C.white} /></Pressable>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', minHeight: '100%', backgroundColor: C.background },
  stage: { height: 380, width: '100%', backgroundColor: C.white, overflow: 'hidden', flexShrink: 0, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, borderBottomWidth: 1, borderBottomColor: C.line },
  stageShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 80 },
  stageControls: { position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  stageButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: 'rgba(234,227,220,0.6)', alignItems: 'center', justifyContent: 'center' },
  sheet: { flex: 1, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, justifyContent: 'space-between', gap: 16, backgroundColor: C.background },
  nextHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  nextCopy: { flex: 1, minWidth: 0, gap: 4 },
  nextEyebrow: { color: '#7C5D3B', fontSize: 12, lineHeight: 16, letterSpacing: 0.8, fontVariant: ['tabular-nums'] },
  exerciseHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exerciseTitle: { color: C.ink, fontSize: 20, lineHeight: 24, letterSpacing: -0.1, textTransform: 'uppercase', flexShrink: 1 },
  helpButton: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: C.outline, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cueText: { color: C.muted, fontSize: 12, lineHeight: 16, maxWidth: 260 },
  duration: { color: C.ink, fontSize: 18, lineHeight: 22, paddingTop: 20, fontVariant: ['tabular-nums'], flexShrink: 0 },
  restCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  restLabelGroup: { alignItems: 'center', gap: 4 },
  restLabel: { color: C.muted, fontSize: 14, lineHeight: 18, letterSpacing: 1.8 },
  restTimer: { color: C.ink, fontSize: 56, lineHeight: 56, letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  editButton: { minHeight: 34, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: C.surfaceLow, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  editButtonText: { color: C.ink, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  presetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  presetButton: { minHeight: 26, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: C.surfaceLow, borderWidth: 1, borderColor: C.line },
  presetText: { color: C.ink, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  actionRow: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 },
  addButton: { width: '38%', height: 56, borderRadius: 999, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: C.ink, fontSize: 14, lineHeight: 18, letterSpacing: 0.1, fontVariant: ['tabular-nums'] },
  skipButton: { flex: 1, height: 56, paddingHorizontal: 24, borderRadius: 999, backgroundColor: C.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  skipText: { color: C.white, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontJetBrainsSemiBold: { fontFamily: 'JetBrainsMonoSemiBold' },
  fontJetBrainsBold: { fontFamily: 'JetBrainsMonoBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
});
