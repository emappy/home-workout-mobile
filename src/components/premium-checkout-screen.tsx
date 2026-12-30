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
      <View style={styles.headerTitleGroup}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to plans" onPress={onBack} style={styles.iconButton}><AppIcon name="arrowBack" size={20} color={C.ink} /></Pressable>
        <Text style={styles.topTitle}>Confirm Payment</Text>
      </View>
      <View style={styles.security}><AppIcon name="verifiedUser" size={16} color="#7C5D3B" /><Text style={styles.securityText}>Encrypted</Text></View>
    </View>
    <View style={styles.planCard}>
      <View style={styles.saveBadge}><Text style={styles.saveText}>Save 67%</Text></View>
      <View style={styles.planRow}>
        <View style={styles.planCopy}>
          <Text style={styles.planName}>{plan === 'Yearly' ? 'Yearly · Newcomer' : plan}</Text>
          <View style={styles.rateRow}><Text style={styles.rate}>{selected.price}{selected.cadence}</Text>{selected.previous ? <Text style={styles.previous}>{selected.previous}/yr</Text> : null}</View>
        </View>
        <Text style={styles.price}>{selected.price}</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.dueRow}><Text style={styles.dueLabel}>Due today</Text><Text style={styles.dueAmount}>{selected.price}</Text></View>
    </View>
    <Text style={styles.sectionTitle}>Payment Method</Text>
    <View style={styles.methodCard}>
      <View style={styles.methodIcon}><AppIcon name="payments" size={20} color={C.accent} /></View>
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
  page: { flexGrow: 1, minHeight: 780, paddingTop: 2, paddingBottom: 24, gap: 13 },
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, borderBottomWidth: 1, borderBottomColor: C.line },
  headerTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  topTitle: { color: C.ink, fontSize: 18, lineHeight: 24, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  security: { flexDirection: 'row', alignItems: 'center', gap: 4 }, securityText: { color: '#7C5D3B', fontSize: 11, fontWeight: '600' },
  saveBadge: { position: 'absolute', right: 0, top: 0, paddingHorizontal: 12, paddingVertical: 4, borderBottomLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: '#F7E6E0' }, saveText: { color: '#7A2E1E', fontSize: 10, fontWeight: '600' },
  planCard: { position: 'relative', paddingHorizontal: 16, paddingTop: 32, paddingBottom: 16, borderRadius: R.md, backgroundColor: C.white, borderWidth: 2, borderColor: C.accent, gap: 8 },
  planRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, planCopy: { flex: 1, minWidth: 0, gap: 4 }, planName: { color: C.ink, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' },
  rateRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }, rate: { color: C.muted, fontSize: 12, lineHeight: 16 }, price: { color: C.accent, fontSize: 20, lineHeight: 26, fontWeight: '600', fontVariant: ['tabular-nums'], flexShrink: 0 }, previous: { color: C.muted, fontSize: 11, lineHeight: 16, textDecorationLine: 'line-through' },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 4 }, dueRow: { flexDirection: 'row', justifyContent: 'space-between' }, dueLabel: { color: C.muted, fontSize: 12, lineHeight: 16 }, dueAmount: { color: C.accent, fontSize: 12, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  sectionTitle: { color: C.ink, fontSize: 14, fontWeight: '900', marginTop: 4 },
  methodCard: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.accent },
  methodIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: C.accentSoft }, methodCopy: { flex: 1 }, methodName: { color: C.ink, fontSize: 16, lineHeight: 22, fontWeight: '600', fontFamily: 'SpaceGroteskSemiBold' }, methodDetail: { color: C.muted, fontSize: 12, lineHeight: 16, marginTop: 2 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent },
  payButton: { minHeight: 52, marginTop: 'auto', borderRadius: 999, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }, payText: { color: C.white, fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: 0.1 }, footer: { color: C.muted, fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 1 },
});

