import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C, AppRadius as R } from '../constants/design-system';
import type { PremiumPlan } from './premium-upgrade-screen';
import { AppIcon } from './ui/app-icon';

type Props = { plan: PremiumPlan; onConfirm: () => void; onBack: () => void };

const prices: Record<PremiumPlan, { price: string; previous?: string; cadence: string }> = {
  Monthly: { price: 'ETB 1,583.22', cadence: '/mo' },
  Yearly: { price: 'ETB 6,339.20', previous: 'ETB 18,998.64', cadence: '/yr' },
  Lifetime: { price: 'ETB 12,699.00', cadence: ' once' },
};

export default function PremiumCheckoutScreen({ plan, onConfirm, onBack }: Props) {
  const selected = prices[plan];
  return <View style={styles.page}>
    <View style={styles.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.iconButton}><AppIcon name="chevron" size={21} color={C.ink} /></Pressable>
      <Text style={styles.topTitle}>Checkout — Home Workout Pro</Text>
      <View style={styles.iconButton} />
    </View>
    <Text style={styles.heading}>Confirm Payment</Text>
    <View style={styles.security}><AppIcon name="lock" size={16} color="#46836B" /><Text style={styles.securityText}>Encrypted</Text><View style={styles.saveBadge}><Text style={styles.saveText}>Save 67%</Text></View></View>
    <View style={styles.planCard}>
      <View style={styles.planRow}><Text style={styles.planName}>{plan} · Newcomer</Text><AppIcon name="workspacePremium" size={19} color={C.accent} /></View>
      <View style={styles.priceRow}><Text style={styles.price}>{selected.price}<Text style={styles.cadence}>{selected.cadence}</Text></Text>{selected.previous ? <Text style={styles.previous}>{selected.previous}</Text> : null}</View>
      <View style={styles.divider} />
      <View style={styles.dueRow}><Text style={styles.dueLabel}>{selected.price}</Text><Text style={styles.dueLabel}>Due today</Text></View>
    </View>
    <Text style={styles.sectionTitle}>Payment Method</Text>
    <View style={styles.methodCard}>
      <View style={styles.methodIcon}><AppIcon name="bolt" size={17} color={C.accent} /></View>
      <View style={styles.methodCopy}><Text style={styles.methodName}>Chapa</Text><Text style={styles.methodDetail}>Telebirr, CBE Birr, M-Pesa & Cards</Text></View>
      <View style={styles.radio}><View style={styles.radioDot} /></View>
    </View>
    <Pressable accessibilityRole="button" onPress={onConfirm} style={({ pressed }) => [styles.payButton, pressed && { opacity: 0.86 }]}>
      <Text style={styles.payText}>PAY {selected.price}</Text><AppIcon name="arrow" size={18} color={C.white} />
    </Pressable>
    <Text style={styles.footer}>Manage or cancel anytime in Subscription Settings.</Text>
  </View>;
}

const styles = StyleSheet.create({
  page: { paddingTop: 2, paddingBottom: 24, gap: 13 },
  topBar: { height: 37, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  iconButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: C.muted, fontSize: 10, fontWeight: '700' },
  heading: { color: C.ink, fontSize: 25, fontWeight: '900', letterSpacing: -0.5 },
  security: { flexDirection: 'row', alignItems: 'center', gap: 6 }, securityText: { color: '#46836B', fontSize: 10, fontWeight: '700' },
  saveBadge: { marginLeft: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#E7F2EA' }, saveText: { color: '#46836B', fontSize: 9, fontWeight: '900' },
  planCard: { padding: 16, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginTop: 5 },
  planRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, planName: { color: C.ink, fontSize: 13, fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 13 }, price: { color: C.ink, fontSize: 22, fontWeight: '900' }, cadence: { color: C.muted, fontSize: 12, fontWeight: '600' }, previous: { color: C.muted, fontSize: 11, textDecorationLine: 'line-through' },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 13 }, dueRow: { flexDirection: 'row', justifyContent: 'space-between' }, dueLabel: { color: C.ink, fontSize: 11, fontWeight: '700' },
  sectionTitle: { color: C.ink, fontSize: 14, fontWeight: '900', marginTop: 4 },
  methodCard: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.accent },
  methodIcon: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: C.accentSoft }, methodCopy: { flex: 1 }, methodName: { color: C.ink, fontSize: 12, fontWeight: '900' }, methodDetail: { color: C.muted, fontSize: 9, marginTop: 4 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent },
  payButton: { minHeight: 52, marginTop: 5, borderRadius: R.md, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }, payText: { color: C.white, fontSize: 12, fontWeight: '900', letterSpacing: 0.35 }, footer: { color: C.muted, fontSize: 9, textAlign: 'center', marginTop: 1 },
});

