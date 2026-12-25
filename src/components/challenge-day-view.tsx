import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type ChallengeDayExercise = {
  name: string;
  detail: string;
  duration: string;
  muscles?: string;
};

export type ChallengeDaySection = {
  title: string;
  summary: string;
  exercises: ChallengeDayExercise[];
};

type ChallengeDayViewProps = {
  challengeName: string;
  dayTitle: string;
  phaseTitle: string;
  dayNumber: number;
  completedDays: number;
  durationMinutes: number;
  estimatedCalories: number;
  sections: ChallengeDaySection[];
  hasAccess: boolean;
  isRestDay: boolean;
  resume: boolean;
  onStart: () => void;
  onCompleteRecovery: () => void;
  onUnlock: () => void;
  onAdjustSchedule: () => void;
  onBack: () => void;
};

export default function ChallengeDayView({
  challengeName,
  dayTitle,
  phaseTitle,
  dayNumber,
  completedDays,
  durationMinutes,
  estimatedCalories,
  sections,
  hasAccess,
  isRestDay,
  resume,
  onStart,
  onCompleteRecovery,
  onUnlock,
  onAdjustSchedule,
  onBack,
}: ChallengeDayViewProps) {
  const progress = Math.min(Math.max(completedDays, 0), 30);
  const exerciseCount = sections.reduce((total, section) => total + section.exercises.length, 0);

  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <Image source={require('../../assets/images/stitch-challenge-day-hero.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessibilityLabel="Athlete preparing for today’s workout" />
        <LinearGradient pointerEvents="none" colors={['rgba(25,25,25,0.42)', 'rgba(25,25,25,0.02)', 'rgba(25,25,25,0.30)']} style={StyleSheet.absoluteFill} />
        <View style={styles.heroControls}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Training" onPress={onBack} style={styles.heroButton}><AppIcon name="arrowBack" size={19} color="#FFFFFF" /></Pressable>
          <View accessibilityRole="progressbar" accessibilityLabel={`${progress} of 30 challenge days complete`} accessibilityValue={{ min: 0, max: 30, now: progress }} style={styles.progressBadge}>
            <Text style={styles.progressValue}>{progress}<Text style={styles.progressTotal}>/30</Text></Text>
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.dayHeadingRow}>
          <View style={styles.dayHeadingCopy}>
            <Text style={styles.challengeLabel}>{challengeName} · 30-Day Challenge</Text>
            <Text style={styles.dayTitle}>{dayNumber === 1 ? 'DAY 1' : dayTitle.toUpperCase()}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Workout settings" onPress={onAdjustSchedule} style={({ pressed }) => [styles.scheduleButton, pressed && styles.startPressed]}>
            <AppIcon name="tune" size={19} color="#282522" />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}><AppIcon name="timer" size={16} color="#625E59" /><Text style={styles.statValue}>{isRestDay ? 'Recovery' : `${durationMinutes} mins`}</Text></View>
          <View style={styles.statItem}><AppIcon name="fire" size={16} color="#625E59" /><Text style={styles.statValue}>{isRestDay ? 'Rest' : `${exerciseCount} Exercises`}</Text></View>
          <View style={styles.statItem}><AppIcon name="bolt" size={16} color="#9A6A39" /><Text style={styles.statValue}>{isRestDay ? 'Easy day' : `${estimatedCalories} kcal`}</Text></View>
        </View>

        <Pressable accessibilityRole="button" onPress={!hasAccess ? onUnlock : isRestDay ? onCompleteRecovery : onStart} style={({ pressed }) => [styles.startButton, pressed && styles.startPressed]}>
          <AppIcon name={!hasAccess ? 'lock' : 'play'} size={20} color={C.white} />
          <Text style={styles.startLabel}>{!hasAccess ? 'Unlock this challenge' : isRestDay ? 'Complete recovery day' : resume ? 'Resume workout' : 'Start'}</Text>
        </Pressable>

        {isRestDay ? <View style={styles.recoveryNote}><AppIcon name="mobility" size={20} color={C.accent} /><Text style={styles.recoveryCopy}>A gentle walk and a little stretching are optional. Rest helps you return ready for the next workout.</Text></View> : sections.map((section, sectionIndex) => (
        <View key={section.title} style={styles.exerciseSection}>
          <View style={styles.exerciseSectionHeading}>
            <View style={styles.exerciseSectionCopy}>
              <Text style={styles.exerciseSectionTitle}>{section.title}</Text>
              <Text style={styles.exerciseSectionSummary}>{section.summary}</Text>
            </View>
          </View>
          <View style={styles.exerciseList}>
            {section.exercises.map((exercise, index) => (
              <View key={`${exercise.name}-${index}`} style={[styles.exerciseRow, index === section.exercises.length - 1 && styles.lastExerciseRow]}>
                <View style={styles.exerciseNumber}><AppIcon name={sectionIndex === 0 ? 'mobility' : sectionIndex === sections.length - 1 ? 'air' : index === 0 ? 'strength' : 'core'} size={17} color={sectionIndex === sections.length - 1 ? '#8E6A44' : C.accent} /></View>
                <View style={styles.exerciseCopy}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.exerciseDetail}>{exercise.muscles || exercise.detail}</Text>
                </View>
                <Text style={styles.exerciseDuration}>{exercise.duration}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F8F7F5', paddingBottom: 16 },
  hero: { height: 224, backgroundColor: '#716B63', overflow: 'hidden' },
  heroControls: { position: 'absolute', top: 14, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(38,36,34,0.62)', alignItems: 'center', justifyContent: 'center' },
  progressBadge: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#F2E7D9' },
  progressValue: { color: '#4C3827', fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  progressTotal: { color: '#796A5B', fontSize: 11, fontWeight: '600' },
  sheet: { marginTop: -24, paddingHorizontal: 16, paddingTop: 24, gap: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: '#F8F7F5' },
  dayHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  dayHeadingCopy: { flex: 1, gap: 6 },
  challengeLabel: { color: '#6A625A', fontSize: 11, fontWeight: '600' },
  dayTitle: { color: '#242322', fontSize: 29, lineHeight: 34, letterSpacing: -0.55, fontWeight: '700' },
  scheduleButton: { width: 36, height: 36, borderRadius: 6, backgroundColor: C.white, borderWidth: 1, borderColor: '#DED9D3', alignItems: 'center', justifyContent: 'center' },
  statsRow: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statValue: { color: '#58534E', fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  startButton: { height: 48, borderRadius: 999, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  startLabel: { color: C.white, fontSize: 14, fontWeight: '600' },
  exerciseSection: { gap: 8 },
  exerciseSectionHeading: { minHeight: 30, flexDirection: 'row', alignItems: 'center' },
  exerciseSectionCopy: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  exerciseSectionTitle: { color: '#272523', fontSize: 16, fontWeight: '600' },
  exerciseSectionSummary: { color: '#67615B', fontSize: 10, fontWeight: '500', fontVariant: ['tabular-nums'] },
  recoveryNote: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: '#DED9D3', padding: 14 },
  recoveryCopy: { flex: 1, color: C.muted, fontSize: 11, lineHeight: 16 },
  exerciseList: { backgroundColor: C.white, borderWidth: 1, borderColor: '#DED9D3', borderRadius: 8, paddingHorizontal: 12 },
  exerciseRow: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DED9D3' },
  lastExerciseRow: { borderBottomWidth: 0 },
  exerciseNumber: { width: 34, height: 34, borderRadius: 5, backgroundColor: '#F2EEE9', alignItems: 'center', justifyContent: 'center' },
  exerciseCopy: { flex: 1, minWidth: 0 },
  exerciseName: { color: '#292725', fontSize: 13, fontWeight: '600' },
  exerciseDetail: { color: '#69635D', fontSize: 10, lineHeight: 14, marginTop: 2 },
  exerciseDuration: { color: '#47423D', fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
