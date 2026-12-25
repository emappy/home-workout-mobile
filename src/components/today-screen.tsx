import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './ui/app-icon';

type Props = {
  firstName: string;
  streak: number;
  dayIndex: number;
  completedDays: number;
  exerciseCount: number;
  nextExerciseName: string;
  sessionMinutes: number;
  completedExercises: number;
  weekMinutes: number;
  weekActivity: { label: string; minutes: number }[];
  weekMaxMinutes: number;
  hasWorkoutHistory: boolean;
  canAccessProgram: (slug: string) => boolean;
  onStartWorkout: () => void;
  onOpenChallenges: () => void;
  onOpenProgram: (name: string) => void;
  onOpenProgress: () => void;
  onOpenReminders: () => void;
};

const palette = { primary: '#AE4631', inverse: '#282A2C', inverseText: '#FAF6F2', inversePrimary: '#E88B72', white: '#FFFFFF', background: '#FAF6F2', surfaceLow: '#F4EFE9', onSurface: '#232425', muted: '#66625D', line: '#EAE3DC' };
const packages = [
  { slug: 'abs-core-sculpt', name: 'Abs & Core Sculpt', title: 'Abs', meta: '30 days · 12–18 min · Beginner', image: require('../../assets/images/challenge-abs.jpg') },
  { slug: 'weight-loss-burn', name: 'Weight Loss Burn', title: 'Weight Loss', meta: '30 days · 20–30 min · HIIT', image: require('../../assets/images/challenge-weight-loss.jpg') },
  { slug: 'build-muscle', name: 'Build Muscle', title: 'Build Muscle', meta: '30 days · 25–35 min · Interm.', image: require('../../assets/images/challenge-build-muscle.jpg') },
  { slug: 'upper-body-strength', name: 'Upper Body Strength', title: 'Upper Body', meta: '30 days · 18–24 min · Push/Pull', image: require('../../assets/images/challenge-upper-body.jpg') },
  { slug: 'lower-body-power', name: 'Lower Body Power', title: 'Lower Body', meta: '30 days · 18–25 min · Glutes', image: require('../../assets/images/challenge-lower-body.jpg') },
];

export default function TodayScreen({ dayIndex, completedDays, exerciseCount, nextExerciseName, completedExercises, canAccessProgram, onStartWorkout, onOpenChallenges, onOpenProgram }: Props) {
  const [fontsLoaded] = useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold, SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold, SpaceGroteskBold: SpaceGrotesk_700Bold });
  const resume = completedExercises > 0 && completedExercises < exerciseCount;
  const progressValue = resume ? completedExercises / Math.max(1, exerciseCount) : completedDays / 30;
  const progress = Math.max(0, Math.min(1, progressValue));

  return <View style={styles.page}>
    <Pressable accessibilityRole="button" onPress={onOpenChallenges} style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
      <View style={styles.heroTopline}>
        <Text style={[styles.days, fontsLoaded && styles.fontMono]}>30 Days</Text>
        {resume ? <Text style={[styles.done, fontsLoaded && styles.fontMono]}>{completedExercises}/{exerciseCount} DONE</Text> : null}
      </View>
      <View style={styles.titleRow}>
        <Text style={[styles.heroTitle, fontsLoaded && styles.fontSpaceBold]}>Full Body Reset</Text>
        <View style={styles.chevron}><AppIcon name="chevron" size={16} color={palette.inverseText} /></View>
      </View>
      <Text style={[styles.heroDescription, fontsLoaded && styles.fontInterRegular]}>A stronger you, one day at a time.</Text>
      {resume ? <View style={styles.resumeCallout}><Text style={[styles.resumeText, fontsLoaded && styles.fontInterRegular]}>Next up: {nextExerciseName} (Exercise {completedExercises + 1} of {exerciseCount})</Text></View> : null}
      <View style={styles.progressHeading}>
        <Text style={[styles.progressLabel, fontsLoaded && styles.fontInterSemiBold]}>{resume ? `Day ${dayIndex} Progress` : 'Your 30-Day Journey'}</Text>
        <Text style={[styles.progressValue, fontsLoaded && styles.fontMono]}>{resume ? `${Math.round(progress * 100)}%` : `${completedDays} / 30`}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Challenge progress" accessibilityValue={{ min: 0, max: resume ? 100 : 30, now: resume ? Math.round(progress * 100) : completedDays }} style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress * 100}%` }]} /></View>
      <Pressable accessibilityRole="button" onPress={(event) => { event.stopPropagation(); onStartWorkout(); }} style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}>
        <Text style={[styles.startText, fontsLoaded && styles.fontInterSemiBold]}>{resume ? 'Resume Workout' : `Start Day ${dayIndex}`}</Text>
        <View style={styles.startArrow}><AppIcon name="arrow" size={18} color={palette.inverseText} /></View>
      </Pressable>
    </Pressable>

    <View style={styles.sectionHeading}>
      <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>More 30-Day Challenges</Text>
      <Pressable accessibilityRole="button" onPress={onOpenChallenges} hitSlop={8}><Text style={[styles.packageCount, fontsLoaded && styles.fontInterSemiBold]}>5 Packages</Text></Pressable>
    </View>

    <View style={styles.packageList}>
      {packages.map((item) => {
        const unlocked = canAccessProgram(item.slug);
        return <Pressable key={item.slug} accessibilityRole="button" accessibilityLabel={`${item.title}, 30-day challenge, ${unlocked ? 'available' : 'locked Pro package'}`} onPress={() => onOpenProgram(item.name)} style={({ pressed }) => [styles.packageCard, pressed && styles.pressed]}>
          <Image source={item.image} contentFit="cover" style={styles.packageImage} accessibilityLabel={`${item.title} workout`} />
          <View style={styles.packageCopy}><Text style={[styles.packageTitle, fontsLoaded && styles.fontSpaceSemiBold]}>{item.title}</Text><Text style={[styles.packageMeta, fontsLoaded && styles.fontInterRegular]}>{item.meta}</Text></View>
          <AppIcon name={unlocked ? 'chevron' : 'lock'} size={18} color={palette.muted} />
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 24 },
  hero: { padding: 24, gap: 16, borderRadius: 16, backgroundColor: palette.inverse },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  days: { color: palette.inversePrimary, fontSize: 12, lineHeight: 16, letterSpacing: 1, textTransform: 'uppercase' },
  done: { color: palette.inversePrimary, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroTitle: { color: palette.inverseText, flexShrink: 1, fontSize: 28, lineHeight: 32, letterSpacing: -0.25 },
  chevron: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(250,246,242,0.15)', alignItems: 'center', justifyContent: 'center' },
  heroDescription: { color: 'rgba(250,246,242,0.8)', fontSize: 14, lineHeight: 20 },
  resumeCallout: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(250,246,242,0.15)' },
  resumeText: { color: palette.inverseText, fontSize: 14, lineHeight: 20 },
  progressHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  progressLabel: { color: 'rgba(250,246,242,0.75)', fontSize: 12, lineHeight: 14, letterSpacing: 0.3, textTransform: 'capitalize' },
  progressValue: { color: palette.inverseText, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: 'rgba(250,246,242,0.15)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: palette.inversePrimary },
  startButton: { minHeight: 40, paddingLeft: 24, paddingRight: 8, borderRadius: 999, backgroundColor: '#E88B72', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  startText: { color: '#232425', fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  startArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(35,36,37,0.15)', alignItems: 'center', justifyContent: 'center' },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: palette.onSurface, fontSize: 18, lineHeight: 22, flexShrink: 1 },
  packageCount: { color: palette.primary, fontSize: 12, lineHeight: 14, letterSpacing: 0.3 },
  packageList: { gap: 8 },
  packageCard: { minHeight: 80, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white },
  packageImage: { width: 88, height: 56, borderRadius: 12, backgroundColor: palette.surfaceLow },
  packageCopy: { flex: 1, minWidth: 0, gap: 2 },
  packageTitle: { color: palette.onSurface, fontSize: 16, lineHeight: 22 },
  packageMeta: { color: palette.muted, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.86 },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontMono: { fontFamily: 'JetBrainsMonoSemiBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
});
