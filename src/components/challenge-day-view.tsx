import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type ChallengeDayExercise = {
  name: string;
  detail: string;
  duration: string;
  muscles?: string;
};

type ChallengeDayViewProps = {
  challengeName: string;
  dayTitle: string;
  phaseTitle: string;
  dayNumber: number;
  completedDays: number;
  durationMinutes: number;
  exercises: ChallengeDayExercise[];
  canStart: boolean;
  resume: boolean;
  onStart: () => void;
  onUnlock: () => void;
};

export default function ChallengeDayView({
  challengeName,
  dayTitle,
  phaseTitle,
  dayNumber,
  completedDays,
  durationMinutes,
  exercises,
  canStart,
  resume,
  onStart,
  onUnlock,
}: ChallengeDayViewProps) {
  const progress = Math.min(Math.max(completedDays, 0), 30);

  return (
    <View style={styles.page}>
      <View style={styles.progressHeader}>
        <View style={styles.progressTitleRow}>
          <Text style={styles.progressValue}>{progress}<Text style={styles.progressTotal}>/30</Text></Text>
          <Text style={styles.challengeLabel}>{challengeName} · 30-Day Challenge</Text>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={`${progress} of 30 challenge days complete`} accessibilityValue={{ min: 0, max: 30, now: progress }} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(progress / 30) * 100}%` }]} />
        </View>
      </View>

      <View style={styles.dayHeadingRow}>
        <View>
          <Text style={styles.dayEyebrow}>DAY {dayNumber} · {phaseTitle.toUpperCase()}</Text>
          <Text style={styles.dayTitle}>{dayTitle}</Text>
        </View>
        <View style={styles.dayMark}><Text style={styles.dayMarkNumber}>{String(dayNumber).padStart(2, '0')}</Text></View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <AppIcon name="timer" size={17} color={C.accent} />
          <Text style={styles.statValue}>{durationMinutes} min</Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <AppIcon name="workout" size={17} color={C.accent} />
          <Text style={styles.statValue}>{exercises.length}</Text>
          <Text style={styles.statLabel}>Exercises</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <AppIcon name="strength" size={17} color={C.accent} />
          <Text style={styles.statValue}>Bodyweight</Text>
          <Text style={styles.statLabel}>Equipment</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={canStart ? onStart : onUnlock}
        style={({ pressed }) => [styles.startButton, pressed && styles.startPressed]}>
        <Text style={styles.startLabel}>{canStart ? (resume ? 'Resume workout' : 'Start workout') : 'Unlock this challenge'}</Text>
        <View style={styles.startArrow}><AppIcon name="arrow" size={17} color={C.white} /></View>
      </Pressable>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionEyebrow}>YOUR SESSION</Text>
          <Text style={styles.sectionTitle}>Today’s workout</Text>
        </View>
        <Text style={styles.exerciseCount}>{exercises.length} MOVES</Text>
      </View>

      <View style={styles.exerciseList}>
        {exercises.map((exercise, index) => (
          <View key={`${exercise.name}-${index}`} style={[styles.exerciseRow, index === exercises.length - 1 && styles.lastExerciseRow]}>
            <View style={styles.exerciseNumber}><Text style={styles.exerciseNumberText}>{String(index + 1).padStart(2, '0')}</Text></View>
            <View style={styles.exerciseCopy}>
              <Text style={styles.exerciseName}>{exercise.name}</Text>
              <Text style={styles.exerciseDetail}>{exercise.muscles || exercise.detail}</Text>
            </View>
            <Text style={styles.exerciseDuration}>{exercise.duration}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 3, paddingBottom: 20 },
  progressHeader: { marginBottom: 23 },
  progressTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 10 },
  progressValue: { color: C.accent, fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  progressTotal: { color: C.muted, fontSize: 12, fontWeight: '700' },
  challengeLabel: { color: C.muted, fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 4, backgroundColor: '#E9E2DB', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: C.accent },
  dayHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  dayEyebrow: { color: C.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.25, marginBottom: 7 },
  dayTitle: { color: C.ink, fontSize: 26, lineHeight: 31, letterSpacing: -0.7, fontWeight: '900' },
  dayMark: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#F6E9E1', alignItems: 'center', justifyContent: 'center' },
  dayMarkNumber: { color: C.accent, fontSize: 21, fontWeight: '900' },
  statsRow: { minHeight: 84, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginBottom: 15 },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { color: C.ink, fontSize: 12, fontWeight: '900' },
  statLabel: { color: C.muted, fontSize: 9 },
  statDivider: { width: 1, height: 40, backgroundColor: C.line },
  startButton: { height: 58, borderRadius: 18, paddingHorizontal: 17, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 25 },
  startPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  startLabel: { color: C.white, fontSize: 15, fontWeight: '900' },
  startArrow: { width: 35, height: 35, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 11 },
  sectionEyebrow: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.25, marginBottom: 4 },
  sectionTitle: { color: C.ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.35 },
  exerciseCount: { color: C.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.8, paddingBottom: 3 },
  exerciseList: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 19, paddingHorizontal: 14 },
  exerciseRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  lastExerciseRow: { borderBottomWidth: 0 },
  exerciseNumber: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#F8EEE8', alignItems: 'center', justifyContent: 'center' },
  exerciseNumberText: { color: C.accent, fontSize: 10, fontWeight: '900' },
  exerciseCopy: { flex: 1 },
  exerciseName: { color: C.ink, fontSize: 12, fontWeight: '800' },
  exerciseDetail: { color: C.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  exerciseDuration: { color: C.muted, fontSize: 10, fontWeight: '700' },
});
