import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

type Props = {
  day: number;
  program: string;
  durationSeconds: number;
  exerciseCount: number;
  feeling: string;
  onFeeling: (value: string) => void;
  weight: string;
  height: number;
  metric: boolean;
  onMetricChange: (value: boolean) => void;
  onWeightChange: (value: string) => void;
  onEditHeight: () => void;
  onFinish: () => void;
};

const clock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

export default function WorkoutCompleteScreen({
  day, program, durationSeconds, exerciseCount, feeling, onFeeling, weight, height,
  metric, onMetricChange, onWeightChange, onEditHeight, onFinish,
}: Props) {
  const numericWeight = Number(weight);
  const validWeight = weight.trim() !== '' && Number.isFinite(numericWeight) && numericWeight > 0;
  const bmi = validWeight ? numericWeight / ((height / 100) ** 2) : 0;
  const validBmi = Number.isFinite(bmi) && bmi > 0;
  const bmiPosition = validBmi ? `${Math.max(2, Math.min(98, ((bmi - 15) / 25) * 100))}%` : '34%';
  const displayWeight = validWeight ? (metric ? numericWeight : numericWeight * 2.20462).toFixed(1) : '';
  const bmiStatus = !validBmi ? 'Add your weight' : bmi < 18.5 ? 'Below healthy range' : bmi < 25 ? 'Healthy weight' : bmi < 30 ? 'Above healthy range' : 'High BMI';
  const selectedFeeling = feeling || 'Just Right';
  const [fontsLoaded] = useFonts({
    InterRegular: Inter_400Regular,
    InterSemiBold: Inter_600SemiBold,
    JetBrainsMonoSemiBold: JetBrainsMono_600SemiBold,
    SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold,
    SpaceGroteskBold: SpaceGrotesk_700Bold,
  });

  const adjustWeight = (direction: -1 | 1) => {
    const currentKg = validWeight ? numericWeight : 0;
    const stepKg = metric ? 0.1 : 1 / 2.20462;
    onWeightChange(Math.max(0, currentKg + direction * stepKg).toFixed(1));
  };

  return <View style={styles.page}>
    <View style={styles.hero}>
      <Image
        accessibilityLabel="Athlete celebrating workout completion"
        source={require('../../assets/images/workout-complete-hero.jpg')}
        contentFit="cover"
        contentPosition="top"
        style={styles.heroImage}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(250,246,242,0.55)', 'rgba(250,246,242,0.4)', '#FAF6F2']}
        locations={[0, 0.48, 1]}
        style={styles.heroFade}
      />

      <View style={styles.heroHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Share workout summary" onPress={() => Share.share({ message: `I completed Day ${day} of ${program} in ${clock(durationSeconds)}!` })} style={styles.shareButton}>
          <AppIcon name="share" size={20} color={C.ink} />
        </Pressable>
      </View>

      <View style={styles.heroTitle}>
        <Text style={[styles.title, fontsLoaded && styles.fontSpaceBold]}>Workout Finished!</Text>
        <View style={styles.heroCopy}>
          <Text style={[styles.dayTitle, fontsLoaded && styles.fontSpaceSemiBold]}>Day {day}</Text>
          <Text style={[styles.subtitle, fontsLoaded && styles.fontInterRegular]}>{program} · {exerciseCount} of {exerciseCount} exercises</Text>
        </View>
      </View>

      <View style={styles.stats} accessibilityLabel="Session metrics">
        <View style={styles.stat}>
          <AppIcon name="timer" size={20} color={C.accent} />
          <Text style={[styles.statValue, fontsLoaded && styles.fontMono]}>{clock(durationSeconds)}</Text>
          <Text style={[styles.statLabel, fontsLoaded && styles.fontInterSemiBold]}>Duration</Text>
        </View>
        <View style={styles.stat}>
          <AppIcon name="fire" size={20} color="#E88B72" />
          <Text style={[styles.statValue, fontsLoaded && styles.fontMono]}>{Math.round(durationSeconds / 60 * 5.6)}</Text>
          <Text style={[styles.statLabel, fontsLoaded && styles.fontInterSemiBold]}>kcal</Text>
        </View>
        <View style={styles.stat}>
          <AppIcon name="checkCircle" size={20} color="#7C5D3B" />
          <Text style={[styles.statValue, fontsLoaded && styles.fontMono]}>{exerciseCount}</Text>
          <Text style={[styles.statLabel, fontsLoaded && styles.fontInterSemiBold]}>Exercises</Text>
        </View>
      </View>
    </View>

    <View style={styles.main}>
      <View style={styles.effortSection}>
        <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>How did that feel?</Text>
        <View style={styles.feelings} accessibilityRole="radiogroup" accessibilityLabel="Workout effort rating">
          {([
            { label: 'Easy', icon: 'sentimentSatisfied' as const },
            { label: 'Just Right', icon: 'thumbUp' as const },
            { label: 'Hard', icon: 'fire' as const },
          ]).map(({ label, icon }) => {
            const selected = selectedFeeling === label;
            return <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => onFeeling(label)} style={styles.feel}>
              <View style={[styles.feelCircle, selected && styles.feelCircleSelected]}>
                <AppIcon name={icon} size={24} color={selected ? C.accent : C.muted} />
                {selected ? <View style={styles.feelCheck}><AppIcon name="check" size={13} color={C.white} /></View> : null}
              </View>
              <Text style={[styles.feelText, fontsLoaded && styles.fontInterSemiBold, selected && styles.feelTextSelected]}>{label}</Text>
            </Pressable>;
          })}
        </View>
      </View>

      <View style={styles.weightCard}>
        <View style={styles.weightSection}>
          <View style={styles.weightHeader}>
            <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>Weight</Text>
            <View style={styles.unitSwitch} accessibilityRole="radiogroup" accessibilityLabel="Weight unit">
              <Pressable accessibilityRole="radio" accessibilityState={{ selected: metric }} onPress={() => onMetricChange(true)} style={[styles.unitOption, metric && styles.unitOptionSelected]}><Text style={[styles.unitText, fontsLoaded && styles.fontInterSemiBold, metric && styles.unitTextSelected]}>KG</Text></Pressable>
              <Pressable accessibilityRole="radio" accessibilityState={{ selected: !metric }} onPress={() => onMetricChange(false)} style={[styles.unitOption, !metric && styles.unitOptionSelected]}><Text style={[styles.unitText, fontsLoaded && styles.fontInterSemiBold, !metric && styles.unitTextSelected]}>LB</Text></Pressable>
            </View>
          </View>

          <View style={styles.weightControl}>
            <Pressable accessibilityRole="button" accessibilityLabel="Decrease weight" onPress={() => adjustWeight(-1)} style={styles.weightStep}><AppIcon name="remove" size={18} color={C.ink} /></Pressable>
            <View style={styles.weightInputRow}>
              <TextInput
                accessibilityLabel={metric ? 'Current weight in kilograms' : 'Current weight in pounds'}
                value={displayWeight}
                onChangeText={(value) => onWeightChange(metric || !value ? value : String(Number(value) / 2.20462))}
                keyboardType="decimal-pad"
                style={[styles.weightInput, fontsLoaded && styles.fontMono]}
              />
              <Text style={[styles.weightUnit, fontsLoaded && styles.fontInterSemiBold]}>{metric ? 'kg' : 'lb'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Increase weight" onPress={() => adjustWeight(1)} style={styles.weightStep}><AppIcon name="add" size={18} color={C.ink} /></Pressable>
          </View>
        </View>

        <View style={styles.rule} />

        <View style={styles.bmiSection}>
          <View style={styles.bmiHeading}>
            <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>BMI (kg/m²)</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Edit height for BMI" onPress={onEditHeight} style={styles.heightEdit}>
              <Text style={[styles.heightText, fontsLoaded && styles.fontInterSemiBold]}>{height} cm</Text>
              <AppIcon name="edit" size={15} color={C.muted} />
            </Pressable>
          </View>

          <View style={styles.bmiCard}>
            <View style={styles.bmiValueRow}>
              <View style={styles.bmiValueGroup}>
                <Text style={[styles.bmiValue, fontsLoaded && styles.fontMono]}>{validBmi ? bmi.toFixed(1) : '—'}</Text>
                <Text style={[styles.bmiUnit, fontsLoaded && styles.fontInterSemiBold]}>kg/m²</Text>
              </View>
              <View style={styles.bmiStatus}>
                <View style={[styles.bmiDot, { backgroundColor: validBmi && bmi >= 18.5 && bmi < 25 ? '#7C5D3B' : C.accent }]} />
                <Text numberOfLines={1} style={[styles.bmiStatusText, fontsLoaded && styles.fontInterSemiBold]}>{bmiStatus}</Text>
              </View>
            </View>

            <View style={styles.bmiSpectrum}>
              <View style={styles.bmiTrack}>
                <View style={[styles.bmiSegment, { backgroundColor: '#D9CFC4' }]} />
                <View style={[styles.bmiSegment, { backgroundColor: '#7C5D3B' }]} />
                <View style={[styles.bmiSegment, { backgroundColor: C.accent }]} />
                <View style={[styles.bmiSegment, { backgroundColor: '#E88B72' }]} />
                <View style={[styles.bmiSegment, { backgroundColor: '#BA1A1A' }]} />
                <View style={[styles.bmiMarker, { left: bmiPosition }]} />
              </View>
              <View style={styles.bmiScale}>
                <Text style={[styles.scaleText, fontsLoaded && styles.fontMono]}>15</Text>
                <Text style={[styles.scaleText, styles.scale20, fontsLoaded && styles.fontMono]}>18.5</Text>
                <Text style={[styles.scaleText, styles.scale40, fontsLoaded && styles.fontMono]}>25</Text>
                <Text style={[styles.scaleText, styles.scale60, fontsLoaded && styles.fontMono]}>30</Text>
                <Text style={[styles.scaleText, styles.scale80, fontsLoaded && styles.fontMono]}>35</Text>
                <Text style={[styles.scaleText, fontsLoaded && styles.fontMono]}>40</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>

    <View style={styles.footer}>
      <Pressable accessibilityRole="button" onPress={onFinish} style={({ pressed }) => [styles.finish, pressed && styles.pressed]}>
        <Text style={[styles.finishText, fontsLoaded && styles.fontInterSemiBold]}>Finish</Text>
      </Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, width: '100%', maxWidth: 390, alignSelf: 'center', backgroundColor: C.background },
  hero: { position: 'relative', overflow: 'hidden', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 16 },
  heroImage: { ...StyleSheet.absoluteFill, opacity: 0.2 },
  heroFade: { ...StyleSheet.absoluteFill },
  heroHeader: { zIndex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'flex-end' },
  shareButton: { width: 36, height: 36, borderRadius: 4, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { zIndex: 1, alignItems: 'center', textAlign: 'center', gap: 8, paddingTop: 12 },
  title: { color: C.ink, fontSize: 28, lineHeight: 32, letterSpacing: -0.25, textTransform: 'uppercase', textAlign: 'center' },
  heroCopy: { alignItems: 'center', gap: 4 },
  dayTitle: { color: C.ink, fontSize: 20, lineHeight: 24, letterSpacing: -0.1, textTransform: 'uppercase' },
  subtitle: { color: C.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  stats: { zIndex: 1, flexDirection: 'row', alignItems: 'stretch', gap: 8, paddingTop: 4 },
  stat: { flex: 1, minHeight: 82, padding: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', gap: 4 },
  statValue: { color: C.ink, fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] },
  statLabel: { color: C.muted, fontSize: 12, lineHeight: 14 },
  main: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 24 },
  effortSection: { gap: 12 },
  sectionTitle: { color: C.ink, fontSize: 16, lineHeight: 22 },
  feelings: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  feel: { flex: 1, alignItems: 'center', gap: 4 },
  feelCircle: { position: 'relative', width: 56, height: 56, borderRadius: 28, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  feelCircleSelected: { backgroundColor: '#F5EBD8', borderWidth: 2, borderColor: C.accent },
  feelCheck: { position: 'absolute', top: -4, right: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  feelText: { color: C.muted, fontSize: 12, lineHeight: 16 },
  feelTextSelected: { color: C.ink },
  weightCard: { gap: 16, padding: 16, borderRadius: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  weightSection: { gap: 8 },
  weightHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  unitSwitch: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 4, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line },
  unitOption: { minHeight: 24, minWidth: 42, paddingHorizontal: 12, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  unitOptionSelected: { backgroundColor: C.accent },
  unitText: { color: C.muted, fontSize: 12, lineHeight: 14 },
  unitTextSelected: { color: C.white },
  weightControl: { minHeight: 48, padding: 4, borderRadius: 4, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  weightStep: { width: 40, height: 40, borderRadius: 4, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  weightInputRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  weightInput: { width: 64, padding: 0, color: C.ink, fontSize: 24, lineHeight: 28, textAlign: 'center', fontVariant: ['tabular-nums'] },
  weightUnit: { color: C.muted, fontSize: 12, lineHeight: 16 },
  rule: { height: 1, backgroundColor: C.line },
  bmiSection: { gap: 8 },
  bmiHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heightEdit: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line },
  heightText: { color: C.muted, fontSize: 12, lineHeight: 16 },
  bmiCard: { gap: 12, padding: 12, borderRadius: 4, backgroundColor: '#F4EFE9', borderWidth: 1, borderColor: C.line },
  bmiValueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  bmiValueGroup: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  bmiValue: { color: C.ink, fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] },
  bmiUnit: { color: C.muted, fontSize: 12, lineHeight: 16 },
  bmiStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '62%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  bmiDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  bmiStatusText: { color: C.ink, fontSize: 12, lineHeight: 14, flexShrink: 1 },
  bmiSpectrum: { gap: 4 },
  bmiTrack: { height: 18, paddingVertical: 4, flexDirection: 'row', gap: 4, position: 'relative' },
  bmiSegment: { flex: 1, height: 10, borderRadius: 999 },
  bmiMarker: { position: 'absolute', top: 1, width: 16, height: 16, marginLeft: -8, borderRadius: 8, backgroundColor: '#282A2C', borderWidth: 2, borderColor: C.white },
  bmiScale: { height: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative' },
  scaleText: { color: C.muted, fontSize: 12, lineHeight: 16 },
  scale20: { position: 'absolute', left: '20%', transform: [{ translateX: -10 }] },
  scale40: { position: 'absolute', left: '40%', transform: [{ translateX: -8 }] },
  scale60: { position: 'absolute', left: '60%', transform: [{ translateX: -8 }] },
  scale80: { position: 'absolute', left: '80%', transform: [{ translateX: -8 }] },
  footer: { paddingHorizontal: 16, paddingBottom: 16 },
  finish: { minHeight: 42, borderRadius: 999, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  finishText: { color: C.white, fontSize: 14, lineHeight: 18 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontMono: { fontFamily: 'JetBrainsMonoSemiBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
});
