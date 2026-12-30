import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C, AppRadius as R } from '../constants/design-system';
import { AppIcon, type AppIconName } from './ui/app-icon';

export type ChallengeCatalogItem = {
  slug: string;
  title: string;
  description: string;
  isFree: boolean;
  progress: number;
  unlocked: boolean;
};

type ChallengeCatalogScreenProps = {
  programs: ChallengeCatalogItem[];
  onSelect: (title: string) => void;
};

const premiumIcons: AppIconName[] = ['strength', 'fire', 'cardio', 'mobility', 'core'];
const premiumTints = ['#F4E4DD', '#EEE7D9', '#E9EBE6', '#ECE6E0', '#F2E5E0'];

export default function ChallengeCatalogScreen({ programs, onSelect }: ChallengeCatalogScreenProps) {
  const freeProgram = programs.find((item) => item.isFree);
  const premiumPrograms = programs.filter((item) => !item.isFree);

  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>FIND YOUR NEXT GOAL</Text>
      <Text style={styles.heading}>30-Day Challenges</Text>
      <Text style={styles.intro}>Build a routine at home, one day at a time. Start free, then choose a new focus whenever you’re ready.</Text>

      {freeProgram ? (
        <View style={styles.featuredCard}>
          <View style={styles.featureTopline}>
            <View style={styles.freePill}><Text style={styles.freePillText}>FREE PLAN</Text></View>
            <Text style={styles.dayCount}>{String(freeProgram.progress).padStart(2, '0')}<Text style={styles.dayTotal}> / 30</Text></Text>
          </View>
          <View style={styles.featureArtwork}>
            <View style={styles.artRingLarge} />
            <View style={styles.artRingSmall} />
            <AppIcon name="core" size={43} color="#F9D6C9" />
            <View style={styles.artworkCaption}><Text style={styles.artworkCaptionText}>MOVE AT YOUR PACE</Text></View>
          </View>
          <Text style={styles.featureTitle}>{freeProgram.title}</Text>
          <Text style={styles.featureDescription}>{freeProgram.description}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${freeProgram.progress ? 'Continue' : 'Explore'} ${freeProgram.title}`}
            onPress={() => onSelect(freeProgram.title)}
            style={({ pressed }) => [styles.featureFooter, pressed && styles.actionPressed]}>
            <Text style={styles.featureAction}>{freeProgram.progress ? 'Continue challenge' : 'Explore challenge'}</Text>
            <View style={styles.arrowCircle}><AppIcon name="arrow" size={17} color={C.white} /></View>
          </Pressable>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(freeProgram.progress / 30, 1) * 100}%` }]} /></View>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>MORE WAYS TO TRAIN</Text>
          <Text style={styles.sectionTitle}>Premium challenges</Text>
        </View>
        <View style={styles.proBadge}><Text style={styles.proBadgeText}>PRO</Text></View>
      </View>
      <Text style={styles.sectionIntro}>Choose a package to see its 30-day plan and workouts.</Text>

      {premiumPrograms.map((item, index) => (
        <Pressable
          key={item.slug}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${item.unlocked ? 'available' : 'Premium package'}`}
          onPress={() => onSelect(item.title)}
          style={({ pressed }) => [styles.premiumCard, pressed && styles.pressed]}>
          <View style={[styles.premiumArtwork, { backgroundColor: premiumTints[index % premiumTints.length] }]}>
            <View style={styles.premiumHalo} />
            <AppIcon name={premiumIcons[index % premiumIcons.length]} size={27} color={index === 0 ? '#A74A38' : '#75655A'} />
          </View>
          <View style={styles.premiumCopy}>
            <View style={styles.premiumTitleRow}>
              <Text numberOfLines={1} style={styles.premiumTitle}>{item.title}</Text>
              <Text style={item.unlocked ? styles.availableLabel : styles.lockedLabel}>{item.unlocked ? 'UNLOCKED' : 'PRO'}</Text>
            </View>
            <Text numberOfLines={2} style={styles.premiumDescription}>{item.description}</Text>
            <Text style={styles.premiumMeta}>30 days · Bodyweight</Text>
          </View>
          <AppIcon name="arrow" size={16} color={C.muted} />
        </Pressable>
      ))}
      <Text style={styles.note}>Premium challenge packages are available with Home Workout Pro.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 4, paddingBottom: 20 },
  eyebrow: { color: C.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.4, marginBottom: 7 },
  heading: { color: C.ink, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.8 },
  intro: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 8, marginBottom: 19 },
  featuredCard: { backgroundColor: C.white, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginBottom: 25 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.994 }] },
  actionPressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  featureTopline: { minHeight: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  freePill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7, backgroundColor: '#F7E6E0' },
  freePillText: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  dayCount: { color: C.accent, fontSize: 13, fontWeight: '900' },
  dayTotal: { color: C.muted, fontSize: 10, fontWeight: '700' },
  featureArtwork: { height: 112, marginTop: 11, borderRadius: 20, backgroundColor: '#A74835', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  artRingLarge: { position: 'absolute', width: 138, height: 138, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  artRingSmall: { position: 'absolute', width: 90, height: 90, borderRadius: 46, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  artworkCaption: { position: 'absolute', right: 12, bottom: 10, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: 'rgba(50,30,25,0.24)' },
  artworkCaptionText: { color: '#FFF6F1', fontSize: 7, fontWeight: '900', letterSpacing: 1 },
  featureTitle: { color: C.ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.3, marginTop: 13 },
  featureDescription: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },
  featureFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 12 },
  featureAction: { color: C.accent, fontSize: 12, fontWeight: '900' },
  arrowCircle: { width: 32, height: 32, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 4, borderRadius: 4, backgroundColor: '#EEE8E2', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: C.accent },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sectionEyebrow: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 1.3, marginBottom: 4 },
  sectionTitle: { color: C.ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  proBadge: { backgroundColor: '#F7E6E0', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  proBadgeText: { color: C.accent, fontSize: 8, letterSpacing: 0.7, fontWeight: '900' },
  sectionIntro: { color: C.muted, fontSize: 11, lineHeight: 16, marginBottom: 10 },
  premiumCard: { minHeight: 80, borderRadius: 17, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, padding: 10, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 11 },
  premiumArtwork: { width: 57, height: 57, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  premiumHalo: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(90,70,60,0.12)' },
  premiumCopy: { flex: 1, minWidth: 0 },
  premiumTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  premiumTitle: { color: C.ink, fontSize: 12, fontWeight: '900', flexShrink: 1 },
  lockedLabel: { color: C.accent, fontSize: 7, fontWeight: '900', letterSpacing: 0.4 },
  availableLabel: { color: C.success, fontSize: 7, fontWeight: '900', letterSpacing: 0.4 },
  premiumDescription: { color: C.muted, fontSize: 9, lineHeight: 13, marginTop: 3 },
  premiumMeta: { color: '#938A80', fontSize: 8, fontWeight: '700', marginTop: 4 },
  note: { color: C.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 7, paddingHorizontal: 20 },
});
