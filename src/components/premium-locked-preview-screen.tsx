import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type LockedPreviewExercise = { name: string; detail: string; duration: string };

type PremiumLockedPreviewScreenProps = {
  title: string;
  phases: string[];
  durationMinutes: number;
  estimatedCalories: number;
  exercises: LockedPreviewExercise[];
  onUnlock: () => void;
  onBack: () => void;
};

const challengeArtwork = (title: string) => {
  const normalized = title.toLowerCase();
  if (normalized.includes('weight')) return require('../../assets/images/challenge-weight-loss.jpg');
  if (normalized.includes('muscle')) return require('../../assets/images/challenge-build-muscle.jpg');
  if (normalized.includes('upper')) return require('../../assets/images/challenge-upper-body.jpg');
  if (normalized.includes('lower')) return require('../../assets/images/challenge-lower-body.jpg');
  return require('../../assets/images/challenge-abs.jpg');
};

export default function PremiumLockedPreviewScreen({
  title,
  phases,
  durationMinutes,
  estimatedCalories,
  exercises,
  onUnlock,
  onBack,
}: PremiumLockedPreviewScreenProps) {
  const [fontsLoaded] = useFonts({
    InterRegular: Inter_400Regular,
    InterSemiBold: Inter_600SemiBold,
    JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold,
    SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold,
    SpaceGroteskBold: SpaceGrotesk_700Bold,
  });
  const previewExercises = exercises.slice(0, 6);
  const phaseNames = phases.length ? phases : ['Foundation', 'Progression', 'Peak'];

  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <Image source={challengeArtwork(title)} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" accessibilityLabel={`${title} workout`} />
        <LinearGradient pointerEvents="none" colors={['rgba(40,42,44,0.55)', 'rgba(40,42,44,0.15)', 'rgba(40,42,44,0.45)']} style={StyleSheet.absoluteFill} />
        <View style={styles.heroTopline}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Training" onPress={onBack} style={styles.heroButton}><AppIcon name="arrowBack" size={20} color="#FFFFFF" /></Pressable>
          <View style={styles.premiumPill}><AppIcon name="lock" size={14} color="#4A3723" /><Text style={[styles.premiumPillText, fontsLoaded && styles.fontInterSemiBold]}>PRO</Text></View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.overview}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={[styles.challengeLabel, fontsLoaded && styles.fontInterSemiBold]} numberOfLines={1}>{title} · 30-Day Challenge</Text>
              <Text style={[styles.title, fontsLoaded && styles.fontSpaceBold]}>DAY 1</Text>
            </View>
            <View accessibilityLabel="Locked challenge" style={styles.lockBadge}><AppIcon name="lock" size={20} color={C.muted} /></View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}><AppIcon name="timer" size={16} color={C.muted} /><Text style={[styles.statText, fontsLoaded && styles.fontMono]}>{durationMinutes} mins</Text></View>
            <View style={styles.stat}><AppIcon name="fire" size={16} color={C.muted} /><Text style={[styles.statText, fontsLoaded && styles.fontMono]}>{exercises.length} Exercises</Text></View>
            <View style={styles.stat}><AppIcon name="bolt" size={16} color="#7C5D3B" /><Text style={[styles.statTextAccent, fontsLoaded && styles.fontMono]}>{estimatedCalories} kcal</Text></View>
          </View>

          <View style={styles.phaseRow} accessibilityLabel="Challenge phases preview">
            {phaseNames.slice(0, 3).map((phase, index) => (
              <View key={`${phase}-${index}`} style={styles.phaseCard}>
                <Text style={[styles.phaseRange, index === 0 && styles.phaseRangeActive, fontsLoaded && styles.fontMono]}>Days {index * 10 + 1}–{Math.min((index + 1) * 10, 30)}</Text>
                <Text numberOfLines={2} style={[styles.phaseName, fontsLoaded && styles.fontInterSemiBold]}>{phase}</Text>
              </View>
            ))}
          </View>

          <Pressable accessibilityRole="button" onPress={onUnlock} style={({ pressed }) => [styles.unlockButton, pressed && styles.pressed]}>
            <AppIcon name="unlock" size={20} color="#FFFFFF" />
            <Text style={[styles.unlockText, fontsLoaded && styles.fontInterSemiBold]}>Unlock Now</Text>
          </Pressable>
        </View>

        <View style={styles.exerciseSection}>
          <View style={styles.sectionHeading}>
            <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>Exercise Preview</Text>
            <Text style={[styles.summary, fontsLoaded && styles.fontMono]}>{durationMinutes} min · {exercises.length} exercises</Text>
          </View>
          <View style={styles.exerciseList}>
            {previewExercises.map((exercise, index) => (
              <View key={`${exercise.name}-${index}`} style={[styles.exerciseRow, index === previewExercises.length - 1 && styles.exerciseLast]}>
                <View style={styles.exerciseIcon}><AppIcon name={index === 0 ? 'air' : index === 1 ? 'mobility' : index === 2 ? 'core' : index === 3 ? 'fire' : index === 4 ? 'workout' : 'mobility'} size={18} color={index === 3 ? '#7C5D3B' : C.accent} /></View>
                <View style={styles.exerciseCopy}><Text numberOfLines={1} style={[styles.exerciseName, fontsLoaded && styles.fontSpaceSemiBold]}>{exercise.name}</Text><Text numberOfLines={1} style={[styles.exerciseDetail, fontsLoaded && styles.fontInterRegular]}>{exercise.detail}</Text></View>
                <Text style={[styles.exerciseDuration, fontsLoaded && styles.fontMono]}>{exercise.duration}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.benefitsCard}>
          <View style={styles.benefitsHeading}><Text style={[styles.benefitsTitle, fontsLoaded && styles.fontSpaceSemiBold]}>Included with Pro</Text><View style={styles.saveBadge}><Text style={[styles.saveBadgeText, fontsLoaded && styles.fontInterSemiBold]}>Save 67%</Text></View></View>
          {[
            'All 5 Pro 30-day challenges: Abs, Weight Loss, Build Muscle, Upper & Lower Body',
            'Unlimited custom plans & exclusive challenges',
            'Ad-free workouts, offline access & cloud backup',
          ].map((benefit) => <View key={benefit} style={styles.benefitRow}><AppIcon name="checkCircle" size={18} color={C.accent} /><Text style={[styles.benefitText, fontsLoaded && styles.fontInterRegular]}>{benefit}</Text></View>)}
          <Pressable accessibilityRole="button" onPress={onUnlock} style={({ pressed }) => [styles.unlockButton, styles.bottomUnlockButton, pressed && styles.pressed]}>
            <AppIcon name="unlock" size={20} color="#FFFFFF" />
            <Text style={[styles.unlockText, fontsLoaded && styles.fontInterSemiBold]}>Unlock Now</Text>
            <AppIcon name="arrow" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FAF7F2' },
  hero: { height: 224, overflow: 'hidden', backgroundColor: '#292B2D' },
  heroTopline: { position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(40,42,44,0.7)', alignItems: 'center', justifyContent: 'center' },
  premiumPill: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: '#F5EBD8' },
  premiumPillText: { color: '#4A3723', fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  sheet: { zIndex: 1, marginTop: -24, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24, gap: 24, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: '#FAF7F2' },
  overview: { gap: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  titleCopy: { flex: 1, minWidth: 0, gap: 3 },
  challengeLabel: { color: C.accent, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
  title: { color: C.ink, fontSize: 32, lineHeight: 38, letterSpacing: -0.4 },
  lockBadge: { width: 36, height: 36, borderRadius: 4, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statText: { color: C.muted, fontSize: 12, lineHeight: 16 },
  statTextAccent: { color: '#7C5D3B', fontSize: 12, lineHeight: 16 },
  phaseRow: { flexDirection: 'row', gap: 8 },
  phaseCard: { flex: 1, minWidth: 0, minHeight: 60, justifyContent: 'center', gap: 5, padding: 10, borderRadius: 4, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line },
  phaseRange: { color: C.muted, fontSize: 11, lineHeight: 14 },
  phaseRangeActive: { color: C.accent },
  phaseName: { color: C.ink, fontSize: 12, lineHeight: 16 },
  unlockButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20, borderRadius: 999, backgroundColor: C.accent },
  unlockText: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  exerciseSection: { gap: 10 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: C.ink, fontSize: 18, lineHeight: 24 },
  summary: { color: C.muted, fontSize: 11, lineHeight: 15, flexShrink: 0 },
  exerciseList: { overflow: 'hidden', borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line },
  exerciseRow: { minHeight: 64, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  exerciseLast: { borderBottomWidth: 0 },
  exerciseIcon: { width: 36, height: 36, borderRadius: 4, backgroundColor: '#F4EFE9', alignItems: 'center', justifyContent: 'center' },
  exerciseCopy: { flex: 1, minWidth: 0, gap: 2 },
  exerciseName: { color: C.ink, fontSize: 14, lineHeight: 18 },
  exerciseDetail: { color: C.muted, fontSize: 12, lineHeight: 16 },
  exerciseDuration: { color: C.ink, fontSize: 12, lineHeight: 16 },
  benefitsCard: { gap: 12, padding: 16, borderRadius: 8, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line },
  benefitsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  benefitsTitle: { color: C.ink, fontSize: 16, lineHeight: 22 },
  saveBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5EBD8' },
  saveBadgeText: { color: '#4A3723', fontSize: 11, lineHeight: 14 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  benefitText: { flex: 1, color: C.ink, fontSize: 12, lineHeight: 17 },
  bottomUnlockButton: { marginTop: 2, justifyContent: 'flex-start' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontMono: { fontFamily: 'JetBrainsMonoSemiBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
});
