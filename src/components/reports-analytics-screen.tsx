import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

export type ReportSession = { id: string; completedAt: string; durationSeconds: number; exerciseCount: number; program: string; day: number };
export type ReportDay = { label: string; minutes: number };
export type WeightLog = { id: string; loggedAt: string; kilograms: number };
type Props = {
  sessions: ReportSession[];
  weekActivity: ReportDay[];
  previousWeekMinutes: number;
  weight: string;
  height: number;
  weightLogs: WeightLog[];
  onWeightChange: (value: string) => void;
  onWeightLog: (value: number) => void;
  onOpenHistory: () => void;
  onEditHeight: () => void;
};

const estimateCalories = (durationSeconds: number, weight: number) => Math.round((3.5 * 5 * weight / 200) * durationSeconds / 60);

export default function ReportsAnalyticsScreen({ sessions, weekActivity, previousWeekMinutes, weight, height, weightLogs, onWeightChange, onWeightLog, onOpenHistory, onEditHeight }: Props) {
  const [logging, setLogging] = useState(false);
  const [draft, setDraft] = useState(weight);
  const now = new Date();
  const totalMinutes = Math.floor(sessions.reduce((sum, item) => sum + item.durationSeconds, 0) / 60);
  const estimatedBurn = sessions.reduce((sum, item) => sum + estimateCalories(item.durationSeconds, Number(weight) || 65), 0);
  const weekMinutes = weekActivity.reduce((sum, day) => sum + day.minutes, 0);
  const weekCalories = Math.round(weekMinutes * 5 * 3.5 * Math.max(0, Number(weight) || 0) / 200);
  const weeklyChange = previousWeekMinutes > 0 ? Math.round(((weekMinutes - previousWeekMinutes) / previousWeekMinutes) * 100) : null;
  const bmi = Number(weight) / ((height / 100) ** 2);
  const displayWeek = weekActivity.length === 7 ? [weekActivity[6], ...weekActivity.slice(0, 6)] : weekActivity;
  const max = Math.max(1, ...displayWeek.map((item) => item.minutes));
  const peakMinutes = Math.max(0, ...displayWeek.map((item) => item.minutes));
  const sortedWeightLogs = useMemo(() => [...weightLogs].sort((a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime()), [weightLogs]);
  const startingWeight = sortedWeightLogs[0]?.kilograms ?? (Number(weight) || 0);
  const weightDelta = Number(weight) - startingWeight;
  const chartValues = sortedWeightLogs.length ? sortedWeightLogs.slice(-6).map((item) => item.kilograms) : [Number(weight) || 0];
  const chartWidth = 320;
  const chartHeight = 126;
  const minValue = Math.min(...chartValues, Number(weight) || 0) - 0.5;
  const maxValue = Math.max(...chartValues, Number(weight) || 0) + 0.5;
  const pointFor = (value: number, index: number) => {
    const x = chartValues.length < 2 ? chartWidth / 2 : 10 + (index / (chartValues.length - 1)) * (chartWidth - 20);
    const y = 12 + ((maxValue - value) / Math.max(maxValue - minValue, 0.01)) * (chartHeight - 38);
    return { x, y };
  };
  const chartPoints = chartValues.map(pointFor);
  const chartPath = chartPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const chartLabels = sortedWeightLogs.slice(-6);
  const saveWeight = () => {
    const next = Number(draft);
    if (!Number.isFinite(next) || next < 20 || next > 400) return;
    onWeightChange(next.toFixed(1));
    onWeightLog(next);
    setLogging(false);
  };

  return <View style={styles.page}>
    <View style={styles.metrics}>
      <View style={styles.metric}><Text style={styles.metricLabel}>TOTAL TIME</Text><Text style={[styles.metricValue, { color: C.accent }]}>{Math.floor(totalMinutes / 60)}h {String(totalMinutes % 60).padStart(2, '0')}m</Text><Text style={styles.metricFoot}>{totalMinutes} min</Text></View>
      <View style={styles.metric}><Text style={styles.metricLabel}>BURNED</Text><Text style={[styles.metricValue, { color: '#8E6A44' }]}>{estimatedBurn.toLocaleString()}</Text><Text style={styles.metricFoot}>kcal total</Text></View>
      <View style={styles.metric}><Text style={styles.metricLabel}>WORKOUTS</Text><Text style={[styles.metricValue, { color: '#7C5D3B' }]}>{sessions.length}</Text><Text style={styles.metricFoot}>sessions</Text></View>
    </View>

    <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Weekly Activity</Text><Text style={styles.growth}>{weeklyChange === null ? 'First week' : `${weeklyChange >= 0 ? '↗ +' : '↘ '}${weeklyChange}% vs last wk`}</Text></View>
    <View style={styles.card}>
      <View style={styles.chart}>{displayWeek.map((item, index) => <View key={`${item.label}-${index}`} style={styles.chartColumn}><View style={styles.barTrack}><View style={[styles.bar, item.minutes === peakMinutes && peakMinutes > 0 && styles.barPeak, { height: `${Math.max(5, Math.round(item.minutes / max * 100))}%` }]} /></View><Text style={styles.dayLabel}>{item.label}</Text></View>)}</View>
      <View style={styles.chartFooter}><Text style={styles.cardSub}>This week: {weekMinutes} min · {weekCalories.toLocaleString()} kcal</Text><Text style={styles.peak}>Peak: {peakMinutes}m</Text></View>
    </View>

    <Pressable accessibilityRole="button" onPress={onOpenHistory} style={styles.historyLink}><View><Text style={styles.sectionTitle}>Workout History</Text><Text style={styles.historyLinkSub}>See every completed workout</Text></View><View style={styles.historyLinkEnd}><Text style={styles.historyLinkLabel}>All records</Text><AppIcon name="chevron" size={20} color={C.muted} /></View></Pressable>

    <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Weight</Text><Pressable accessibilityRole="button" accessibilityState={{ expanded: logging }} onPress={() => { setDraft(weight); setLogging((value) => !value); }} style={styles.logButton}><AppIcon name="add" size={16} color={C.accent} /><Text style={styles.logLabel}>{logging ? 'Close' : 'Log Weight'}</Text></Pressable></View>
    {logging ? <View style={styles.card}>
      <Text style={styles.formLabel}>Current weight</Text>
      <View style={styles.weightEditor}><Pressable accessibilityRole="button" accessibilityLabel="Decrease weight by 0.1 kilograms" onPress={() => setDraft((Math.max(20, (Number(draft) || Number(weight) || 65) - 0.1)).toFixed(1))} style={styles.stepButton}><AppIcon name="remove" size={20} color={C.ink} /></Pressable><TextInput accessibilityLabel="Current weight in kilograms" value={draft} onChangeText={setDraft} keyboardType="decimal-pad" style={styles.weightInput} /><Text style={styles.unit}>kg</Text><Pressable accessibilityRole="button" accessibilityLabel="Increase weight by 0.1 kilograms" onPress={() => setDraft(((Number(draft) || Number(weight) || 65) + 0.1).toFixed(1))} style={styles.stepButton}><AppIcon name="add" size={20} color={C.ink} /></Pressable></View>
      <View style={styles.formActions}><Pressable accessibilityRole="button" onPress={() => setLogging(false)} style={styles.cancelButton}><Text style={styles.cancelLabel}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={saveWeight} style={styles.saveButton}><Text style={styles.saveLabel}>Save</Text></Pressable></View>
    </View> : null}
    <View style={styles.card}>
      <View style={styles.weightSummary}><View><Text style={styles.metricLabel}>CURRENT</Text><Text style={styles.weightCurrent}>{Number(weight || 0).toFixed(1)} <Text style={styles.unit}>kg</Text></Text></View><View style={styles.weightSummaryDivider} /><View><Text style={styles.metricLabel}>START</Text><Text style={styles.weightStart}>{startingWeight.toFixed(1)} kg</Text></View><View style={styles.deltaWrap}><AppIcon name={weightDelta <= 0 ? 'trendingDown' : 'arrow'} size={15} color={weightDelta <= 0 ? C.success : C.accent} /><Text style={[styles.delta, { color: weightDelta <= 0 ? C.success : C.accent }]}>{weightDelta > 0 ? '+' : ''}{weightDelta.toFixed(1)} kg</Text></View></View>
      <View style={styles.weightChart}><Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {[0, 1, 2].map((line) => <Line key={line} x1="0" x2={chartWidth} y1={22 + line * 30} y2={22 + line * 30} stroke="#EEE8E2" strokeWidth="1" />)}
        {chartPath ? <Path d={chartPath} fill="none" stroke={C.accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /> : null}
        {chartPoints.map((point, index) => <Circle key={`${point.x}-${index}`} cx={point.x} cy={point.y} r={4} fill={C.accent} stroke={C.white} strokeWidth={2} />)}
        {chartLabels.map((item, index) => { const point = chartPoints[index]; return point ? <SvgText key={item.id} x={point.x} y={chartHeight - 2} fill={C.muted} fontSize="9" textAnchor="middle">{new Date(item.loggedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</SvgText> : null; })}
      </Svg></View>
    </View>

    <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>BMI</Text><Pressable accessibilityRole="button" accessibilityLabel="Edit height" onPress={onEditHeight} style={styles.heightEdit}><Text style={styles.heightText}>{height} cm</Text><AppIcon name="edit" size={15} color={C.muted} /></Pressable></View>
    <View style={styles.card}>
      <View style={styles.bmiHeader}><View><Text style={styles.bmiValue}>{Number.isFinite(bmi) ? bmi.toFixed(1) : '—'} <Text style={styles.bmiUnit}>kg/m²</Text></Text><Text style={styles.bmiStatus}>{bmi >= 18.5 && bmi < 25 ? 'Healthy weight' : bmi < 18.5 ? 'Below healthy range' : 'Above healthy range'}</Text></View><AppIcon name="checkCircle" size={25} color={C.success} /></View>
      <View style={styles.bmiScale}><View style={styles.bmiSegmentUnder} /><View style={styles.bmiSegmentHealthy} /><View style={styles.bmiSegmentOver} /><View style={styles.bmiSegmentHigh} /><View style={[styles.bmiMarker, { left: `${Math.max(2, Math.min(98, ((bmi - 15) / 25) * 100))}%` }]} /></View>
      <View style={styles.bmiLabels}><Text>15</Text><Text>18.5</Text><Text>25</Text><Text>30</Text><Text>40</Text></View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 18, paddingBottom: 20 },
  metrics: { flexDirection: 'row', gap: 8 }, metric: { flex: 1, minHeight: 91, padding: 11, borderRadius: 15, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, metricLabel: { color: C.muted, fontSize: 9, lineHeight: 13, fontWeight: '700', letterSpacing: 0.7 }, metricValue: { fontSize: 16, lineHeight: 21, fontWeight: '700', marginTop: 6 }, metricFoot: { color: C.muted, fontSize: 10, lineHeight: 14, marginTop: 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, sectionTitle: { color: C.ink, fontSize: 18, lineHeight: 24, fontWeight: '700', fontFamily: 'SpaceGroteskSemiBold' }, card: { padding: 15, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, growth: { color: '#7C5D3B', fontSize: 11, lineHeight: 15, fontWeight: '700' },
  chart: { height: 112, flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 5 }, chartColumn: { flex: 1, alignItems: 'center', gap: 6 }, barTrack: { width: '100%', height: 82, justifyContent: 'flex-end', alignItems: 'center' }, bar: { width: 21, maxWidth: '80%', minHeight: 3, borderRadius: 8, backgroundColor: '#D99A85' }, barPeak: { backgroundColor: C.accent }, dayLabel: { color: C.muted, fontSize: 11, lineHeight: 15, fontWeight: '600' }, chartFooter: { marginTop: 10, paddingTop: 11, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, cardSub: { color: C.muted, fontSize: 10, lineHeight: 15, flexShrink: 1 }, peak: { color: C.accent, fontSize: 10, lineHeight: 15, fontWeight: '700' },
  historyLink: { minHeight: 66, paddingHorizontal: 15, paddingVertical: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, historyLinkSub: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 2 }, historyLinkEnd: { flexDirection: 'row', alignItems: 'center', gap: 3 }, historyLinkLabel: { color: C.accent, fontSize: 11, lineHeight: 15, fontWeight: '700' },
  logButton: { minHeight: 34, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 17, backgroundColor: C.accentSoft }, logLabel: { color: C.accent, fontSize: 11, lineHeight: 15, fontWeight: '700' }, formLabel: { color: C.muted, fontSize: 12, lineHeight: 18, fontWeight: '600' }, weightEditor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 10 }, stepButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F0EB' }, weightInput: { minWidth: 75, padding: 0, textAlign: 'center', color: C.ink, fontSize: 23, lineHeight: 30, fontWeight: '700' }, unit: { color: C.muted, fontSize: 12 }, formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 }, cancelButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 13 }, cancelLabel: { color: C.muted, fontSize: 12, fontWeight: '600' }, saveButton: { minHeight: 36, minWidth: 75, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, backgroundColor: C.accent, borderRadius: 18 }, saveLabel: { color: C.white, fontSize: 12, fontWeight: '700' },
  weightSummary: { flexDirection: 'row', alignItems: 'center', gap: 12 }, weightSummaryDivider: { width: 1, height: 37, backgroundColor: C.line }, weightCurrent: { color: C.ink, fontSize: 21, lineHeight: 28, fontWeight: '700', marginTop: 3 }, weightStart: { color: C.muted, fontSize: 14, lineHeight: 20, fontWeight: '600', marginTop: 5 }, deltaWrap: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 'auto' }, delta: { fontSize: 11, lineHeight: 16, fontWeight: '700' }, weightChart: { height: 126, marginTop: 15, paddingHorizontal: 1 },
  heightEdit: { flexDirection: 'row', alignItems: 'center', gap: 5 }, heightText: { color: C.muted, fontSize: 11, lineHeight: 16, fontWeight: '600' }, bmiHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, bmiValue: { color: C.ink, fontSize: 26, lineHeight: 32, fontWeight: '700' }, bmiUnit: { color: C.muted, fontSize: 11, fontWeight: '500' }, bmiStatus: { color: C.success, fontSize: 12, lineHeight: 17, fontWeight: '600', marginTop: 1 }, bmiScale: { height: 8, marginTop: 17, backgroundColor: '#EEE8E2', borderRadius: 6, position: 'relative', flexDirection: 'row', overflow: 'visible' }, bmiSegmentUnder: { width: '14%', backgroundColor: '#E3B36C', borderTopLeftRadius: 6, borderBottomLeftRadius: 6 }, bmiSegmentHealthy: { width: '26%', backgroundColor: '#76AA86' }, bmiSegmentOver: { width: '20%', backgroundColor: '#E7B064' }, bmiSegmentHigh: { flex: 1, backgroundColor: '#D77660', borderTopRightRadius: 6, borderBottomRightRadius: 6 }, bmiMarker: { position: 'absolute', top: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: C.ink, borderWidth: 2, borderColor: C.white }, bmiLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 }, bmiLabelsText: { color: C.muted, fontSize: 9, lineHeight: 13 },
});
