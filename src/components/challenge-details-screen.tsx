import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C, AppRadius as R } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type ChallengeDetailsExercise = { name: string; detail: string; duration: string };

type ChallengeDetailsScreenProps = {
  title: string;
  description: string;
  fitnessLevel: string;
  isFree: boolean;
  unlocked: boolean;
  completedDays: number;
  selectedDay: number;
  phases: string[];
  dayTitle: string;
  phaseTitle: string;
  isRestDay: boolean;
  durationMinutes: number;
  exerciseCount: number;
  exercises: ChallengeDetailsExercise[];
  onSelectDay: (day: number) => void;
  onStartDay: () => void;
  onCompleteRecovery: () => void;
  onUnlock: () => void;
};

export default function ChallengeDetailsScreen({
  title,
  description,
  fitnessLevel,
  isFree,
  unlocked,
  completedDays,
  selectedDay,
  phases,
  dayTitle,
  phaseTitle,
  isRestDay,
  durationMinutes,
  exerciseCount,
  exercises,
  onSelectDay,
  onStartDay,
  onCompleteRecovery,
  onUnlock,
}: ChallengeDetailsScreenProps) {
  const progress = Math.min(Math.max(completedDays, 0), 30);
  const canSelect = (day: number) => unlocked && day <= progress + 1;
  const visibleExercises = unlocked ? exercises : exercises.slice(0, 3);

  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <View style={styles.heroTopline}>
          <View style={[styles.tierPill, !isFree && styles.proPill]}>
            <Text style={[styles.tierText, !isFree && styles.proText]}>{isFree ? 'FREE CHALLENGE' : 'HOME WORKOUT PRO'}</Text>
          </View>
          <View style={styles.durationPill}><AppIcon name="timer" size={13} color={C.muted} /><Text style={styles.durationText}>30 DAYS</Text></View>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}><AppIcon name="strength" size={15} color={C.accent} /><Text style={styles.metaText}>{fitnessLevel}</Text></View>
          <View style={styles.metaDot} />
          <View style={styles.metaItem}><AppIcon name="core" size={15} color={C.accent} /><Text style={styles.metaText}>No equipment</Text></View>
        </View>
        {!unlocked ? (
          <View style={styles.lockedMessage}>
            <AppIcon name="fire" size={15} color={C.accent} />
            <Text style={styles.lockedMessageText}>Preview the first day, then unlock the full plan with Pro.</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.progressCard}>
        <View style={styles.progressTopline}>
          <View>
            <Text style={styles.sectionEyebrow}>YOUR 30-DAY JOURNEY</Text>
            <Text style={styles.progressCount}>{progress}<Text style={styles.progressTotal}> / 30 days complete</Text></Text>
          </View>
          <View style={styles.progressBadge}><Text style={styles.progressPercent}>{Math.round((progress / 30) * 100)}%</Text></View>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={`${progress} of 30 days complete`} accessibilityValue={{ min: 0, max: 30, now: progress }} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(progress / 30) * 100}%` }]} />
        </View>
        <View style={styles.calendar}>
          {Array.from({ length: 30 }, (_, index) => index + 1).map((day) => {
            const done = day <= progress;
            const current = day === selectedDay;
            const available = canSelect(day) || (!unlocked && day === 1);
            const lockedPreview = !unlocked && day > 1;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={`Day ${day}${done ? ', completed' : current ? ', selected' : available ? ', available' : ', locked'}`}
                accessibilityState={{ selected: current, disabled: !available && !lockedPreview }}
                disabled={!available && !lockedPreview}
                onPress={() => available ? onSelectDay(day) : onUnlock()}
                style={({ pressed }) => [styles.dayCell, done && styles.dayDone, current && styles.dayCurrent, !available && styles.dayUnavailable, pressed && styles.dayPressed]}>
                {done ? <AppIcon name="arrow" size={12} color={C.white} /> : <Text style={[styles.dayNumber, current && styles.dayNumberCurrent, !available && styles.dayNumberUnavailable]}>{day}</Text>}
              </Pressable>
            );
          })}
        </View>
        <View style={styles.calendarLegend}>
          <View style={styles.legendItem}><View style={[styles.legendDot, styles.legendDone]} /><Text style={styles.legendText}>Done</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, styles.legendToday]} /><Text style={styles.legendText}>Selected</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, styles.legendLocked]} /><Text style={styles.legendText}>Locked</Text></View>
        </View>
      </View>

      {phases.length ? (
        <View style={styles.phaseCard}>
          <View style={styles.phaseHeader}>
            <View><Text style={styles.sectionEyebrow}>THE PLAN</Text><Text style={styles.phaseTitle}>Progressive training phases</Text></View>
          </View>
          <View style={styles.phaseTrack}>
            {phases.map((phase, index) => (
              <View key={`${phase}-${index}`} style={styles.phaseRow}>
                <View style={[styles.phaseMarker, index === 0 && styles.phaseMarkerActive]}><Text style={[styles.phaseMarkerText, index === 0 && styles.phaseMarkerActiveText]}>{String(index + 1).padStart(2, '0')}</Text></View>
                <View style={styles.phaseCopy}><Text style={styles.phaseName}>{phase}</Text><Text style={styles.phaseDays}>Days {index * 10 + 1}–{Math.min((index + 1) * 10, 30)}</Text></View>
                {index < phases.length - 1 ? <View style={styles.phaseConnector} /> : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.daySectionHeading}>
        <View><Text style={styles.sectionEyebrow}>SELECTED DAY · {String(selectedDay).padStart(2, '0')}</Text><Text style={styles.daySectionTitle}>{isRestDay ? 'Recovery day' : dayTitle}</Text></View>
        <View style={styles.phasePill}><Text style={styles.phasePillText}>{isRestDay ? 'REST' : phaseTitle.toUpperCase()}</Text></View>
      </View>

      <View style={styles.dayCard}>
        <View style={styles.daySummary}>
          <View style={styles.dayArtwork}><View style={styles.dayArtworkRing} /><AppIcon name={isRestDay ? 'mobility' : 'workout'} size={25} color={C.accent} /></View>
          <View style={styles.daySummaryCopy}>
            <Text style={styles.daySummaryTitle}>{isRestDay ? 'Recovery & reset' : `${durationMinutes} min · ${exerciseCount} exercises`}</Text>
            <Text style={styles.daySummaryText}>{isRestDay ? 'Rest is part of getting stronger. Take it easy today.' : 'Equipment-free moves selected for your challenge plan.'}</Text>
          </View>
        </View>
        {!isRestDay && visibleExercises.length ? (
          <View style={styles.exercisePreview}>
            {visibleExercises.map((exercise, index) => (
              <View key={`${exercise.name}-${index}`} style={[styles.exerciseRow, index === visibleExercises.length - 1 && styles.exerciseLast]}>
                <View style={styles.exerciseIndex}><Text style={styles.exerciseIndexText}>{String(index + 1).padStart(2, '0')}</Text></View>
                <View style={styles.exerciseCopy}><Text style={styles.exerciseName}>{exercise.name}</Text><Text style={styles.exerciseDetail}>{exercise.detail}</Text></View>
                <Text style={styles.exerciseDuration}>{exercise.duration}</Text>
              </View>
            ))}
            {!unlocked && exerciseCount > visibleExercises.length ? <Text style={styles.moreExercises}>+ {exerciseCount - visibleExercises.length} more exercises in the full plan</Text> : null}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={!unlocked ? onUnlock : isRestDay ? onCompleteRecovery : onStartDay}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}>
          <Text style={styles.primaryButtonText}>{!unlocked ? 'Unlock all 5 challenges' : isRestDay ? 'Complete recovery day' : `Start Day ${selectedDay}`}</Text>
          <View style={styles.primaryArrow}><AppIcon name="arrow" size={16} color={C.white} /></View>
        </Pressable>
      </View>
      {!unlocked ? <Text style={styles.unlockNote}>Your first day is a free preview. No payment is taken until verified checkout is available.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 3, paddingBottom: 22 },
  hero: { padding: 18, paddingBottom: 17, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginBottom: 13 },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  tierPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, backgroundColor: '#EAF1EC' },
  tierText: { color: C.success, fontSize: 8, fontWeight: '900', letterSpacing: 0.75 },
  proPill: { backgroundColor: '#F7E6E0' },
  proText: { color: C.accent },
  durationPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F5F0EA', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 },
  durationText: { color: C.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.55 },
  title: { color: C.ink, fontSize: 26, lineHeight: 31, fontWeight: '900', letterSpacing: -0.7 },
  description: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 13 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { color: C.ink, fontSize: 10, fontWeight: '700' },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#B8B0A7' },
  lockedMessage: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FBF1EA', padding: 10, borderRadius: 12, marginTop: 13 },
  lockedMessageText: { flex: 1, color: C.accentDark, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  progressCard: { padding: 16, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginBottom: 13 },
  progressTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  sectionEyebrow: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 1.15, marginBottom: 4 },
  progressCount: { color: C.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3 },
  progressTotal: { color: C.muted, fontSize: 10, fontWeight: '600', letterSpacing: 0 },
  progressBadge: { minWidth: 46, height: 31, borderRadius: 10, backgroundColor: '#F7E6E0', alignItems: 'center', justifyContent: 'center' },
  progressPercent: { color: C.accent, fontSize: 11, fontWeight: '900' },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: '#EEE8E2', overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: C.accent },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  dayCell: { width: '18%', minWidth: 44, maxWidth: 50, aspectRatio: 1, borderRadius: 12, backgroundColor: '#F5F1EB', alignItems: 'center', justifyContent: 'center' },
  dayDone: { backgroundColor: C.accent },
  dayCurrent: { backgroundColor: '#F7E6E0', borderWidth: 1.5, borderColor: C.accent },
  dayUnavailable: { backgroundColor: '#F8F6F2' },
  dayPressed: { opacity: 0.72 },
  dayNumber: { color: C.ink, fontSize: 10, fontWeight: '800' },
  dayNumberCurrent: { color: C.accent, fontWeight: '900' },
  dayNumberUnavailable: { color: '#BDB7AF' },
  calendarLegend: { flexDirection: 'row', gap: 16, marginTop: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendDone: { backgroundColor: C.accent },
  legendToday: { backgroundColor: '#F7E6E0', borderWidth: 1, borderColor: C.accent },
  legendLocked: { backgroundColor: '#E9E5DE' },
  legendText: { color: C.muted, fontSize: 8, fontWeight: '600' },
  phaseCard: { padding: 15, borderRadius: R.lg, backgroundColor: '#F1EBE3', marginBottom: 20 },
  phaseHeader: { marginBottom: 7 },
  phaseTitle: { color: C.ink, fontSize: 14, fontWeight: '900', letterSpacing: -0.2 },
  phaseTrack: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  phaseRow: { flex: 1, alignItems: 'flex-start', position: 'relative' },
  phaseMarker: { width: 26, height: 26, borderRadius: 10, backgroundColor: '#E6DED5', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  phaseMarkerActive: { backgroundColor: C.accent },
  phaseMarkerText: { color: C.muted, fontSize: 8, fontWeight: '900' },
  phaseMarkerActiveText: { color: C.white },
  phaseConnector: { position: 'absolute', height: 1, backgroundColor: '#D6CCC1', left: 30, right: 4, top: 13 },
  phaseCopy: { paddingRight: 5, marginTop: 7 },
  phaseName: { color: C.ink, fontSize: 9, fontWeight: '900' },
  phaseDays: { color: C.muted, fontSize: 8, marginTop: 3 },
  daySectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 },
  daySectionTitle: { color: C.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.35 },
  phasePill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, backgroundColor: '#F4EDE6' },
  phasePillText: { color: C.accent, fontSize: 7, fontWeight: '900', letterSpacing: 0.65 },
  dayCard: { padding: 14, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  daySummary: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  dayArtwork: { width: 47, height: 47, borderRadius: 15, backgroundColor: '#F8E9E2', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  dayArtworkRing: { position: 'absolute', width: 37, height: 37, borderRadius: 20, borderWidth: 1, borderColor: '#E9CBBF' },
  daySummaryCopy: { flex: 1 },
  daySummaryTitle: { color: C.ink, fontSize: 13, fontWeight: '900' },
  daySummaryText: { color: C.muted, fontSize: 9, lineHeight: 13, marginTop: 3 },
  exercisePreview: { marginTop: 4, marginBottom: 11 },
  exerciseRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  exerciseLast: { borderBottomWidth: 0 },
  exerciseIndex: { width: 27, height: 27, borderRadius: 9, backgroundColor: '#F8EEE8', alignItems: 'center', justifyContent: 'center' },
  exerciseIndexText: { color: C.accent, fontSize: 8, fontWeight: '900' },
  exerciseCopy: { flex: 1 },
  exerciseName: { color: C.ink, fontSize: 10, fontWeight: '800' },
  exerciseDetail: { color: C.muted, fontSize: 8, lineHeight: 12, marginTop: 2 },
  exerciseDuration: { color: C.muted, fontSize: 8, fontWeight: '700' },
  moreExercises: { color: C.accent, fontSize: 9, fontWeight: '800', paddingVertical: 8 },
  primaryButton: { minHeight: 53, borderRadius: 16, backgroundColor: C.accent, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  primaryButtonText: { color: C.white, fontSize: 13, fontWeight: '900' },
  primaryArrow: { width: 31, height: 31, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  unlockNote: { color: C.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 9, paddingHorizontal: 12 },
});
