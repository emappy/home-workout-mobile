import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C, AppRadius as R } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type LockedPreviewExercise = { name: string; detail: string; duration: string };

type PremiumLockedPreviewScreenProps = {
  title: string;
  phases: string[];
  durationMinutes: number;
  estimatedCalories: number;
  exercises: LockedPreviewExercise[];
  onUnlock: () => void;
};

export default function PremiumLockedPreviewScreen({
  title,
  phases,
  durationMinutes,
  estimatedCalories,
  exercises,
  onUnlock,
}: PremiumLockedPreviewScreenProps) {
  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <View style={styles.heroTopline}>
          <View style={styles.premiumPill}><AppIcon name="lock" size={12} color={C.accent} /><Text style={styles.premiumPillText}>PRO</Text></View>
          <View style={styles.lockBadge}><Text style={styles.lockBadgeText}>DAY 1</Text></View>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>30-Day Challenge</Text>
        <View style={styles.phaseTrack}>
          {phases.map((phase, index) => (
            <View key={`${phase}-${index}`} style={styles.phaseItem}>
              <View style={[styles.phaseMarker, index === 0 && styles.phaseMarkerActive]}><Text style={[styles.phaseMarkerText, index === 0 && styles.phaseMarkerTextActive]}>{String(index + 1).padStart(2, '0')}</Text></View>
              <Text style={styles.phaseRange}>Days {index * 10 + 1}–{Math.min((index + 1) * 10, 30)}</Text>
              <Text numberOfLines={2} style={styles.phaseName}>{phase}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <View><Text style={styles.sectionEyebrow}>DAY 1</Text><Text style={styles.sectionTitle}>Exercise Preview</Text></View>
        <Text style={styles.previewSummary}>{durationMinutes} min · {exercises.length} exercises</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}><AppIcon name="timer" size={15} color={C.accent} /><Text style={styles.statValue}>{durationMinutes} mins</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}><AppIcon name="workout" size={15} color={C.accent} /><Text style={styles.statValue}>{exercises.length} Exercises</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}><AppIcon name="fire" size={15} color={C.accent} /><Text style={styles.statValue}>{estimatedCalories} kcal</Text></View>
      </View>

      <View style={styles.exerciseCard}>
        <View style={styles.cardHeadingRow}><Text style={styles.cardHeading}>Exercise list preview</Text><Text style={styles.cardCount}>{exercises.length} MOVES</Text></View>
        {exercises.map((exercise, index) => (
          <View key={`${exercise.name}-${index}`} style={[styles.exerciseRow, index === exercises.length - 1 && styles.exerciseLast]}>
            <View style={styles.exerciseNumber}><Text style={styles.exerciseNumberText}>{String(index + 1).padStart(2, '0')}</Text></View>
            <View style={styles.exerciseCopy}><Text style={styles.exerciseName}>{exercise.name}</Text><Text style={styles.exerciseDetail}>{exercise.detail}</Text></View>
            <Text style={styles.exerciseDuration}>{exercise.duration}</Text>
          </View>
        ))}
      </View>

      <View style={styles.benefitsCard}>
        <View style={styles.benefitsHeading}><AppIcon name="fire" size={15} color={C.accent} /><Text style={styles.benefitsTitle}>Included with Pro</Text><View style={styles.saveBadge}><Text style={styles.saveBadgeText}>Save 67%</Text></View></View>
        <View style={styles.benefitRow}><AppIcon name="core" size={16} color={C.accent} /><Text style={styles.benefitText}>All 5 premium 30-day challenges</Text></View>
        <View style={styles.benefitRow}><AppIcon name="workout" size={16} color={C.accent} /><Text style={styles.benefitText}>Unlimited custom workouts & exclusive challenges</Text></View>
        <View style={styles.benefitRow}><AppIcon name="home" size={16} color={C.accent} /><Text style={styles.benefitText}>Ad-free training, offline access & cloud backup</Text></View>
      </View>

      <Pressable accessibilityRole="button" onPress={onUnlock} style={({ pressed }) => [styles.unlockButton, pressed && styles.pressed]}>
        <Text style={styles.unlockButtonText}>Unlock Now</Text>
        <View style={styles.unlockArrow}><AppIcon name="arrow" size={16} color={C.white} /></View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 3, paddingBottom: 22 },
  hero: { padding: 16, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginBottom: 17 },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  premiumPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCE8E1', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 6 },
  premiumPillText: { color: C.accent, fontSize: 7, fontWeight: '900', letterSpacing: 0.55 },
  lockBadge: { backgroundColor: '#F1ECE6', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 5 },
  lockBadgeText: { color: C.muted, fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  title: { color: C.ink, fontSize: 24, lineHeight: 30, fontWeight: '900', letterSpacing: -0.65 },
  subtitle: { color: C.accent, fontSize: 10, fontWeight: '800', marginTop: 3 },
  phaseTrack: { flexDirection: 'row', justifyContent: 'space-between', gap: 7, marginTop: 16 },
  phaseItem: { flex: 1, minWidth: 0, padding: 8, borderRadius: 12, backgroundColor: '#F7F3EC' },
  phaseMarker: { width: 23, height: 23, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E9E2DB', marginBottom: 7 },
  phaseMarkerActive: { backgroundColor: C.accent },
  phaseMarkerText: { color: C.muted, fontSize: 7, fontWeight: '900' },
  phaseMarkerTextActive: { color: C.white },
  phaseRange: { color: C.muted, fontSize: 7, fontWeight: '700' },
  phaseName: { color: C.ink, fontSize: 8, lineHeight: 11, fontWeight: '900', marginTop: 3 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  sectionEyebrow: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.95, marginBottom: 4 },
  sectionTitle: { color: C.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.25 },
  previewSummary: { color: C.muted, fontSize: 8, fontWeight: '700' },
  beginnerTag: { backgroundColor: '#F1ECE6', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  beginnerText: { color: C.muted, fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  statsRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 16, marginBottom: 10 },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statValue: { color: C.ink, fontSize: 10, fontWeight: '900' },
  statDivider: { width: 1, height: 35, backgroundColor: C.line },
  exerciseCard: { padding: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: R.md, marginBottom: 10 },
  cardHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  cardHeading: { color: C.ink, fontSize: 12, fontWeight: '900' },
  cardCount: { color: C.muted, fontSize: 7, fontWeight: '900', letterSpacing: 0.6 },
  exerciseRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  exerciseLast: { borderBottomWidth: 0 },
  exerciseNumber: { width: 27, height: 27, borderRadius: 9, backgroundColor: '#F8EEE8', alignItems: 'center', justifyContent: 'center' },
  exerciseNumberText: { color: C.accent, fontSize: 8, fontWeight: '900' },
  exerciseCopy: { flex: 1 },
  exerciseName: { color: C.ink, fontSize: 9, fontWeight: '800' },
  exerciseDetail: { color: C.muted, fontSize: 8, marginTop: 2 },
  exerciseDuration: { color: C.muted, fontSize: 8, fontWeight: '700' },
  benefitsCard: { padding: 13, backgroundColor: '#F5EFE8', borderRadius: R.md, marginBottom: 11 },
  benefitsHeading: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  benefitsTitle: { color: C.ink, fontSize: 11, fontWeight: '900' },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  benefitText: { color: C.ink, fontSize: 9, lineHeight: 13, fontWeight: '700', flex: 1 },
  saveBadge: { marginLeft: 'auto', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5EBD8' },
  saveBadgeText: { color: '#4A3723', fontSize: 8, fontWeight: '900' },
  unlockButton: { minHeight: 54, borderRadius: 17, paddingHorizontal: 14, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: 0.83, transform: [{ scale: 0.99 }] },
  unlockButtonText: { color: C.white, fontSize: 13, fontWeight: '900' },
  unlockArrow: { width: 32, height: 32, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
});
