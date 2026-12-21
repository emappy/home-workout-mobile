import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppColors as C, AppRadius as R, AppSpace as S } from '../constants/design-system';
import programCatalog from '../data/program-catalog.json';
import { AppIcon } from './ui/app-icon';

type ActivityDay = { label: string; minutes: number };

type TodayScreenProps = {
  firstName: string;
  streak: number;
  dayIndex: number;
  completedDays: number;
  exerciseCount: number;
  sessionMinutes: number;
  completedExercises: number;
  weekMinutes: number;
  weekActivity: ActivityDay[];
  weekMaxMinutes: number;
  hasWorkoutHistory: boolean;
  canAccessProgram: (slug: string) => boolean;
  onStartWorkout: () => void;
  onOpenChallenges: () => void;
  onOpenProgram: (name: string) => void;
  onOpenProgress: () => void;
  onOpenReminders: () => void;
};

const greetings = [
  { before: 12, text: 'Good morning' },
  { before: 17, text: 'Good afternoon' },
  { before: 24, text: 'Good evening' },
];

function getGreeting() {
  const hour = new Date().getHours();
  return greetings.find((item) => hour < item.before)?.text ?? 'Hello';
}

function ChallengeCard({
  title,
  icon,
  index,
  unlocked,
  onPress,
}: {
  title: string;
  icon: 'cardio' | 'core' | 'fire' | 'mobility' | 'strength';
  index: number;
  unlocked: boolean;
  onPress: () => void;
}) {
  const palettes = [
    { background: '#F5E3DC', icon: '#A44939' },
    { background: '#EAE7DF', icon: '#56564F' },
    { background: '#EEE6D9', icon: '#947044' },
    { background: '#E6E9E4', icon: '#56705A' },
    { background: '#F2E2E0', icon: '#9C5148' },
  ];
  const palette = palettes[index % palettes.length];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, 30-day challenge, ${unlocked ? 'available' : 'Premium package'}`}
      onPress={onPress}
      style={({ pressed }) => [styles.challengeCard, pressed && styles.pressed]}>
      <View style={[styles.challengeArtwork, { backgroundColor: palette.background }]}>
        <View style={styles.artworkHalo} />
        <AppIcon name={icon} size={34} color={palette.icon} />
        {!unlocked ? (
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={styles.challengeTitle}>{title}</Text>
      <Text style={styles.challengeMeta}>{unlocked ? 'Continue plan' : '30 days · Premium'}</Text>
      <View style={styles.challengeArrow}>
        <AppIcon name="arrow" size={15} color={C.ink} />
      </View>
    </Pressable>
  );
}

export default function TodayScreen({
  firstName,
  streak,
  dayIndex,
  completedDays,
  exerciseCount,
  sessionMinutes,
  completedExercises,
  weekMinutes,
  weekActivity,
  weekMaxMinutes,
  hasWorkoutHistory,
  canAccessProgram,
  onStartWorkout,
  onOpenChallenges,
  onOpenProgram,
  onOpenProgress,
  onOpenReminders,
}: TodayScreenProps) {
  const greeting = useMemo(getGreeting, []);
  const todayIndex = (new Date().getDay() + 6) % 7;
  const dayProgress = Math.min(completedDays / 30, 1);
  const resumeWorkout = completedExercises > 0 && completedExercises < exerciseCount;
  const featuredPrograms = programCatalog.programs.filter((item) => item.accessTier === 'premium');
  const challengeIcons = ['core', 'fire', 'strength', 'cardio', 'mobility'] as const;

  return (
    <>
      <View style={styles.greetingRow}>
        <View style={styles.greetingCopy}>
          <Text style={styles.eyebrow}>YOUR DAILY RESET</Text>
          <Text style={styles.greetingTitle}>{greeting},</Text>
          <Text numberOfLines={1} style={styles.greetingName}>{firstName || 'there'}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open workout reminders"
          onPress={onOpenReminders}
          style={({ pressed }) => [styles.reminderButton, pressed && styles.pressed]}>
          <AppIcon name="reminder" size={20} color={C.ink} />
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.streakPill}>
          <AppIcon name="fire" size={16} color={C.accent} />
          <Text style={styles.streakCopy}>{streak ? `${streak} day streak` : 'Start a streak today'}</Text>
        </View>
        <Text style={styles.summaryNote}>A little progress adds up.</Text>
      </View>

      <View style={styles.heroCard}>
        <View pointerEvents="none" style={styles.heroArtwork}>
          <View style={styles.heroRingOuter} />
          <View style={styles.heroRingInner} />
          <View style={styles.heroFigure}>
            <AppIcon name="workout" size={47} color="#FFE9E1" />
          </View>
        </View>
        <View style={styles.heroContent}>
          <View style={styles.heroTopline}>
            <View style={styles.heroLabel}>
              <View style={styles.liveDot} />
              <Text style={styles.heroLabelText}>TODAY’S WORKOUT</Text>
            </View>
            <Text style={styles.heroDay}>DAY {dayIndex} / 30</Text>
          </View>

          <Text style={styles.heroTitle}>Full Body{ '\n' }Reset</Text>
          <Text style={styles.heroDescription}>Build strength at your own pace.</Text>

          <View style={styles.heroMetrics}>
            <View style={styles.heroMetric}>
              <AppIcon name="timer" size={15} color="#E7B1A2" />
              <Text style={styles.heroMetricText}>{sessionMinutes} min</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetric}>
              <AppIcon name="workout" size={15} color="#E7B1A2" />
              <Text style={styles.heroMetricText}>{exerciseCount} moves</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <Text style={styles.heroMetricText}>No equipment</Text>
          </View>

          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>30-DAY JOURNEY</Text>
            <Text style={styles.progressValue}>{completedDays} of 30 days</Text>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="30-day challenge progress"
            accessibilityValue={{ min: 0, max: 30, now: completedDays }}
            style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${dayProgress * 100}%` }]} />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onStartWorkout}
            style={({ pressed }) => [styles.startButton, pressed && styles.startButtonPressed]}>
            <Text style={styles.startButtonText}>{resumeWorkout ? 'Resume workout' : `Start day ${dayIndex}`}</Text>
            <View style={styles.startButtonIcon}>
              <AppIcon name="arrow" size={17} color={C.white} />
            </View>
          </Pressable>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>KEEP YOUR MOMENTUM</Text>
          <Text style={styles.sectionTitle}>More challenges</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpenChallenges} hitSlop={8}>
          <Text style={styles.sectionAction}>View all</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.challengeRail}>
        {featuredPrograms.map((item, index) => {
          const unlocked = canAccessProgram(item.slug);
          return (
            <ChallengeCard
              key={item.slug}
              title={item.title}
              icon={challengeIcons[index % challengeIcons.length]}
              index={index}
              unlocked={unlocked}
              onPress={() => onOpenProgram(item.title)}
            />
          );
        })}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>SMALL STEPS, REAL CHANGE</Text>
          <Text style={styles.sectionTitle}>This week</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpenProgress} hitSlop={8}>
          <Text style={styles.sectionAction}>Progress</Text>
        </Pressable>
      </View>

      <View style={styles.weekCard}>
        <View style={styles.weekSummary}>
          <View>
            <Text style={styles.weekTotal}>{weekMinutes}<Text style={styles.weekUnit}> min</Text></Text>
            <Text style={styles.weekCaption}>of movement this week</Text>
          </View>
          <View style={styles.weekGoalBadge}>
            <AppIcon name="chart" size={17} color={C.accent} />
          </View>
        </View>
        <View style={styles.weekBars}>
          {weekActivity.map((item, index) => {
            const hasActivity = item.minutes > 0;
            const height = hasActivity ? Math.max(14, Math.round((item.minutes / weekMaxMinutes) * 54)) : 7;
            return (
              <View key={`${item.label}-${index}`} style={styles.weekColumn}>
                <View style={styles.weekTrack}>
                  <View style={[styles.weekBar, { height, backgroundColor: hasActivity ? C.accent : C.line }]} />
                </View>
                <Text style={[styles.weekDay, index === todayIndex && styles.weekDayToday]}>{item.label}</Text>
                {index === todayIndex ? <View style={styles.todayDot} /> : <View style={styles.todayDotSpacer} />}
              </View>
            );
          })}
        </View>
        {!hasWorkoutHistory ? (
          <Text style={styles.weekEmpty}>Your activity will appear here after your first workout.</Text>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  greetingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.sm, marginBottom: S.xs },
  greetingCopy: { flexShrink: 1, paddingRight: S.md },
  eyebrow: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.45, marginBottom: S.xs },
  greetingTitle: { color: C.ink, fontSize: 27, lineHeight: 31, fontWeight: '600', letterSpacing: -0.8 },
  greetingName: { color: C.ink, fontSize: 33, lineHeight: 37, fontWeight: '800', letterSpacing: -1.25 },
  reminderButton: { width: 48, height: 48, borderRadius: R.md, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.lg, gap: S.sm },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: R.pill, backgroundColor: C.accentSoft, paddingHorizontal: 12, paddingVertical: 8 },
  streakCopy: { color: C.accentDark, fontSize: 11, fontWeight: '700' },
  summaryNote: { color: C.muted, fontSize: 11 },
  heroCard: { position: 'relative', backgroundColor: C.darkSurface, borderRadius: 28, overflow: 'hidden', marginBottom: S.sm },
  heroArtwork: { position: 'absolute', right: -15, top: 34, width: 166, height: 166, alignItems: 'center', justifyContent: 'center' },
  heroRingOuter: { position: 'absolute', width: 158, height: 158, borderRadius: 80, backgroundColor: '#383A3B' },
  heroRingInner: { position: 'absolute', width: 118, height: 118, borderRadius: 60, borderWidth: 1, borderColor: '#575352' },
  heroFigure: { width: 70, height: 70, borderRadius: 24, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-7deg' }] },
  heroContent: { padding: S.lg },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#3A3B3D', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: C.accentBright },
  heroLabelText: { color: '#F8F3EE', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  heroDay: { color: '#E7B1A2', fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  heroTitle: { color: C.white, fontSize: 34, lineHeight: 35, fontWeight: '800', letterSpacing: -1.1, marginTop: 26 },
  heroDescription: { color: '#D5D0CC', fontSize: 13, marginTop: 8 },
  heroMetrics: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 18, marginBottom: 1 },
  heroMetric: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heroMetricText: { color: '#F2EAE5', fontSize: 10, fontWeight: '600' },
  heroMetricDivider: { width: 1, height: 14, backgroundColor: '#625B58', marginHorizontal: 2 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 9 },
  progressLabel: { color: '#D5D0CC', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  progressValue: { color: C.white, fontSize: 10, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 4, backgroundColor: '#555253', overflow: 'hidden' },
  progressFill: { height: '100%', minWidth: 0, borderRadius: 4, backgroundColor: C.accentBright },
  startButton: { minHeight: 54, borderRadius: R.md, backgroundColor: C.accentBright, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: S.md, paddingRight: 8, marginTop: S.lg },
  startButtonPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  startButtonText: { color: C.ink, fontSize: 14, fontWeight: '800' },
  startButtonIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: S.xl, marginBottom: S.md },
  sectionEyebrow: { color: C.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.1, marginBottom: 4 },
  sectionTitle: { color: C.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.55 },
  sectionAction: { color: C.accent, fontSize: 12, fontWeight: '700', paddingBottom: 2 },
  challengeRail: { gap: S.sm, paddingRight: S.md, paddingBottom: 3 },
  challengeCard: { width: 176, minHeight: 206, borderRadius: R.lg, backgroundColor: C.surface, padding: 10, shadowColor: C.ink, shadowOpacity: 0.055, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  challengeArtwork: { height: 104, borderRadius: 19, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  artworkHalo: { position: 'absolute', width: 82, height: 82, borderRadius: 42, borderWidth: 1, borderColor: 'rgba(41,43,45,0.1)' },
  proBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: C.ink, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 4 },
  proBadgeText: { color: C.white, fontSize: 8, fontWeight: '900', letterSpacing: 0.5 },
  challengeTitle: { color: C.ink, fontSize: 13, lineHeight: 17, fontWeight: '700', marginTop: 10, paddingRight: 17, minHeight: 34 },
  challengeMeta: { color: C.muted, fontSize: 10, marginTop: 4 },
  challengeArrow: { position: 'absolute', right: 12, bottom: 13 },
  pressed: { opacity: 0.82 },
  weekCard: { borderRadius: R.lg, backgroundColor: C.surface, padding: S.md, shadowColor: C.ink, shadowOpacity: 0.05, shadowRadius: 13, shadowOffset: { width: 0, height: 4 }, elevation: 2, marginBottom: S.xl },
  weekSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekTotal: { color: C.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  weekUnit: { color: C.muted, fontSize: 13, fontWeight: '500', letterSpacing: 0 },
  weekCaption: { color: C.muted, fontSize: 11, marginTop: 1 },
  weekGoalBadge: { width: 40, height: 40, borderRadius: 14, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' },
  weekBars: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 85, marginTop: S.sm },
  weekColumn: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  weekTrack: { width: 27, height: 61, justifyContent: 'flex-end', alignItems: 'center' },
  weekBar: { width: 19, borderRadius: 10 },
  weekDay: { color: C.muted, fontSize: 10, marginTop: 7 },
  weekDayToday: { color: C.accent, fontWeight: '800' },
  todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.accent, marginTop: 4 },
  todayDotSpacer: { width: 4, height: 4, marginTop: 4 },
  weekEmpty: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 8 },
});
