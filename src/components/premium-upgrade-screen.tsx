import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { AppIcon } from './ui/app-icon';

export type PremiumPlan = 'Monthly' | 'Yearly' | 'Lifetime';
type Props = { programs: string[]; plan: PremiumPlan; onPlanChange: (plan: PremiumPlan) => void; onStart: () => void; onContinueFree: () => void; onRestore: () => void; onClose: () => void };
const C = { primary: '#AE4631', ink: '#232425', muted: '#66625D', line: '#EAE3DC', surface: '#FFFFFF', low: '#F4EFE9' };
const benefits = ['All 5 Pro 30-day challenges (Abs, Weight Loss, Build Muscle, Upper & Lower Body)', 'Unlimited custom workout plans', 'Ad-free workouts'];
const prices: Record<PremiumPlan, string> = { Monthly: 'ETB 1,583.22/month', Yearly: 'ETB 6,339.20/year', Lifetime: 'ETB 12,699.00 forever · All future content' };

export default function PremiumUpgradeScreen({ programs, plan, onPlanChange, onStart, onContinueFree, onRestore, onClose }: Props) {
  const [fontsLoaded] = useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, SpaceGroteskSemiBold: SpaceGrotesk_600SemiBold, SpaceGroteskBold: SpaceGrotesk_700Bold });
  return <View style={styles.page}>
    <View style={styles.topline}><Pressable accessibilityRole="button" accessibilityLabel="Close Pro offer" onPress={onClose} style={styles.close}><AppIcon name="close" size={20} color={C.ink} /></Pressable><Pressable accessibilityRole="button" onPress={onRestore}><Text style={[styles.restore, fontsLoaded && styles.fontInterSemiBold]}>Restore Purchases</Text></Pressable></View>
    <Text style={[styles.title, fontsLoaded && styles.fontSpaceBold]}>Unlock All 5 Pro 30-Day Challenges</Text>
    <Text style={[styles.subtitle, fontsLoaded && styles.fontInterRegular]}>Full Body Reset is always free. Upgrade to Pro to unlock Abs, Weight Loss, Build Muscle, Upper Body, and Lower Body.</Text>
    <View style={styles.programCard}><View style={styles.programHeading}><AppIcon name="workspacePremium" size={20} color={C.primary} /><Text style={[styles.programTitle, fontsLoaded && styles.fontSpaceSemiBold]}>All 5 Pro Challenges</Text></View><View style={styles.programGrid}>{programs.map((name) => <View key={name} style={styles.programItem}><AppIcon name="check" size={16} color={C.primary} /><Text style={[styles.programName, fontsLoaded && styles.fontInterSemiBold]}>{name}</Text></View>)}</View></View>
    <Text style={[styles.sectionTitle, fontsLoaded && styles.fontSpaceSemiBold]}>Choose your plan</Text>
    {(['Monthly', 'Yearly', 'Lifetime'] as PremiumPlan[]).map((value) => {
      const active = plan === value;
      return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => onPlanChange(value)} style={[styles.plan, active && styles.planActive]}>
        <View style={[styles.radio, active && styles.radioActive]}>{active ? <View style={styles.radioDot} /> : null}</View>
        <View style={styles.planCopy}><View style={styles.planTitleRow}><Text style={[styles.planTitle, fontsLoaded && styles.fontInterSemiBold]}>{value}{value === 'Yearly' ? ' · Newcomer' : ''}</Text>{value === 'Yearly' ? <Text style={styles.saveBadge}>Best Value · Save 67%</Text> : null}</View><Text style={[styles.planPrice, fontsLoaded && styles.fontInterSemiBold]}>{prices[value]}</Text>{value === 'Yearly' ? <Text style={styles.oldPrice}>ETB 18,998.64/year</Text> : value === 'Lifetime' ? null : null}</View>
      </Pressable>;
    })}
    <View style={styles.benefits}><Text style={[styles.moreTitle, fontsLoaded && styles.fontSpaceSemiBold]}>More You Can Get</Text>{benefits.map((item) => <View key={item} style={styles.benefitRow}><AppIcon name={item.startsWith('All 5') ? 'lock' : item.startsWith('Unlimited') ? 'workout' : 'check'} size={18} color={C.primary} /><Text style={[styles.benefit, fontsLoaded && styles.fontInterRegular]}>{item}</Text></View>)}</View>
    <Text style={[styles.join, fontsLoaded && styles.fontInterRegular]}>Join 100M+ Happy Users</Text>
    <Pressable accessibilityRole="button" onPress={onStart} style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}><Text style={[styles.startText, fontsLoaded && styles.fontInterSemiBold]}>CONTINUE · {plan === 'Yearly' ? 'ETB 6,339.20/YR' : plan === 'Monthly' ? 'ETB 1,583.22/MO' : 'ETB 12,699.00'}</Text><AppIcon name="arrow" size={18} color="#FFFFFF" /></Pressable>
    <Pressable accessibilityRole="button" onPress={onContinueFree} style={styles.freeButton}><Text style={[styles.freeText, fontsLoaded && styles.fontInterSemiBold]}>Continue with Free Plan · Full Body Only</Text></Pressable>
    <Text style={[styles.paymentNote, fontsLoaded && styles.fontInterRegular]}>Pay with Chapa</Text>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 12, paddingTop: 4, paddingBottom: 24 },
  topline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  close: { width: 40, height: 40, borderRadius: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  restore: { color: C.primary, fontSize: 12, lineHeight: 16 },
  title: { color: C.ink, fontSize: 28, lineHeight: 32, letterSpacing: -0.25 },
  subtitle: { color: C.muted, fontSize: 14, lineHeight: 20 },
  programCard: { padding: 16, borderRadius: 12, backgroundColor: C.low, gap: 12 },
  programHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  programTitle: { color: C.ink, fontSize: 16, lineHeight: 22 },
  programGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  programItem: { width: '48%', minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 6 },
  programName: { flex: 1, color: C.ink, fontSize: 12, lineHeight: 16 },
  sectionTitle: { color: C.ink, fontSize: 18, lineHeight: 22, marginTop: 4 },
  plan: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface },
  planActive: { borderColor: C.primary, backgroundColor: '#F7E6E0', borderWidth: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#756F69', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: C.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary },
  planCopy: { flex: 1, gap: 4 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  planTitle: { color: C.ink, fontSize: 14, lineHeight: 18 },
  saveBadge: { color: '#4A3723', fontSize: 10, fontWeight: '700', flexShrink: 0 },
  planPrice: { color: C.ink, fontSize: 14, lineHeight: 18 },
  oldPrice: { color: C.muted, fontSize: 12, lineHeight: 16, textDecorationLine: 'line-through' },
  benefits: { gap: 8, paddingVertical: 4 },
  moreTitle: { color: C.ink, fontSize: 16, lineHeight: 22 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefit: { flex: 1, color: C.ink, fontSize: 13, lineHeight: 18 },
  join: { color: C.muted, fontSize: 12, lineHeight: 16, textAlign: 'center' },
  startButton: { minHeight: 56, paddingHorizontal: 20, borderRadius: 999, backgroundColor: C.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  startText: { color: '#FFFFFF', fontSize: 14, lineHeight: 18 },
  freeButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  freeText: { color: C.ink, fontSize: 14, lineHeight: 18 },
  paymentNote: { color: C.muted, textAlign: 'center', fontSize: 12, lineHeight: 16 },
  pressed: { opacity: 0.84 },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontSpaceSemiBold: { fontFamily: 'SpaceGroteskSemiBold' },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
});
