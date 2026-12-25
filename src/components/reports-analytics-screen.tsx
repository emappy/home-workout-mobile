import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppColors as C, AppRadius as R } from '../constants/design-system';

export type ReportSession = { id: string; completedAt: string; durationSeconds: number; exerciseCount: number; program: string; day: number };
export type ReportDay = { label: string; minutes: number };
type Props = { sessions: ReportSession[]; weekActivity: ReportDay[]; previousWeekMinutes: number; weight: string; height: number; onWeightChange: (value: string) => void; onLogWeight: () => void };

export default function ReportsAnalyticsScreen({ sessions, weekActivity, previousWeekMinutes, weight, height, onWeightChange, onLogWeight }: Props) {
  const [period, setPeriod] = useState<7 | 30 | 90 | 365>(30);
  const [periodOpen, setPeriodOpen] = useState(false);
  const now = new Date();
  const filteredSessions = useMemo(() => sessions.filter((item) => now.getTime() - new Date(item.completedAt).getTime() <= period * 86400000), [period, sessions]);
  const totalMinutes = filteredSessions.reduce((sum, item) => sum + Math.floor(item.durationSeconds / 60), 0);
  const estimatedBurn = Math.round(totalMinutes * 5 * 3.5 * Math.max(0, Number(weight) || 0) / 200);
  const weekMinutes = weekActivity.reduce((sum, day) => sum + day.minutes, 0);
  const weekCalories = Math.round(weekMinutes * 5 * 3.5 * Math.max(0, Number(weight) || 0) / 200);
  const weeklyChange = previousWeekMinutes > 0 ? Math.round(((weekMinutes - previousWeekMinutes) / previousWeekMinutes) * 100) : null;
  const bmi = useMemo(() => {
    const value = Number(weight) / ((height / 100) ** 2);
    return Number.isFinite(value) ? value : 0;
  }, [height, weight]);
  const days = useMemo(() => {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const offset = (start.getDay() + 6) % 7;
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, []);
  const activeDates = new Set(filteredSessions.filter((item) => {
    const date = new Date(item.completedAt);
    const now = new Date();
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).map((item) => new Date(item.completedAt).getDate()));
  const max = Math.max(1, ...weekActivity.map((item) => item.minutes));
  return <View style={styles.page}>
    <View style={styles.titleRow}><View><Text style={styles.kicker}>YOUR TRAINING, AT A GLANCE</Text><Text style={styles.title}>Progress Reports</Text></View><View><Pressable accessibilityRole="button" accessibilityState={{ expanded: periodOpen }} onPress={() => setPeriodOpen((value) => !value)} style={styles.period}><Text style={styles.periodText}>Last {period === 365 ? 'Year' : `${period} Days`}⌄</Text></Pressable>{periodOpen ? <View style={styles.periodMenu}>{([7, 30, 90, 365] as const).map((value) => <Pressable key={value} onPress={() => { setPeriod(value); setPeriodOpen(false); }} style={styles.periodOption}><Text style={[styles.periodText, period === value && { color: C.accent }]}>{value === 365 ? 'Last Year' : `Last ${value} Days`}</Text></Pressable>)}</View> : null}</View></View>
    <View style={styles.metrics}>
      <View style={[styles.metric, styles.metricAccent]}><Text style={[styles.metricLabel, styles.lightText]}>TOTAL TIME</Text><Text style={[styles.metricValue, styles.lightText]}>{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</Text><Text style={[styles.metricFoot, styles.lightText]}>{totalMinutes} min</Text></View>
      <View style={styles.metric}><Text style={styles.metricLabel}>BURNED</Text><Text style={styles.metricValue}>{estimatedBurn.toLocaleString()}</Text><Text style={styles.metricFoot}>estimated kcal</Text></View>
      <View style={styles.metric}><Text style={styles.metricLabel}>WORKOUTS</Text><Text style={styles.metricValue}>{filteredSessions.length}</Text><Text style={styles.metricFoot}>sessions</Text></View>
    </View>
    <View style={styles.card}>
      <View style={styles.cardHeading}><Text style={styles.cardTitle}>Weekly Activity</Text><Text style={styles.growth}>{weeklyChange === null ? 'First week' : `${weeklyChange >= 0 ? '↗ +' : '↘ '}${weeklyChange}% vs last wk`}</Text></View>
      <Text style={styles.cardSub}>This week: {weekMinutes} min · {weekCalories.toLocaleString()} kcal est.</Text>
      <View style={styles.chart}>{weekActivity.map((item, index) => <View key={`${item.label}-${index}`} style={styles.chartColumn}><View style={styles.barTrack}><View style={[styles.bar, { height: `${Math.max(5, Math.round(item.minutes / max * 100))}%` }]} /></View><Text style={styles.dayLabel}>{item.label}</Text></View>)}</View>
      <Text style={styles.peak}>Peak: {Math.max(0, ...weekActivity.map((item) => item.minutes))}m</Text>
    </View>
    <View style={styles.card}>
      <View style={styles.cardHeading}><Text style={styles.cardTitle}>Workout History</Text><Text style={styles.month}>{new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(now)}</Text></View>
      <View style={styles.calendarWeek}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => <Text key={`${label}-${index}`} style={styles.calendarWeekText}>{label}</Text>)}</View>
      <View style={styles.calendar}>{days.map((day, index) => <View key={`${day ?? 'blank'}-${index}`} style={styles.calendarCell}>{day ? <View style={[styles.date, activeDates.has(day) && styles.activeDate]}><Text style={[styles.dateText, activeDates.has(day) && styles.activeDateText]}>{day}</Text></View> : null}</View>)}</View>
      {filteredSessions.length ? <View style={styles.historyList}>{filteredSessions.slice(0, 3).map((item) => <View key={item.id} style={styles.historyRow}><View><Text style={styles.historyName}>{item.program} · Day {item.day}</Text><Text style={styles.historyDetail}>{new Date(item.completedAt).toLocaleDateString()} · {Math.floor(item.durationSeconds / 60)} min · {item.exerciseCount} exercises</Text></View><Text style={styles.historyCheck}>✓</Text></View>)}</View> : <Text style={styles.empty}>Your completed workouts will appear here.</Text>}
    </View>
    <View style={styles.card}>
      <View style={styles.cardHeading}><Text style={styles.cardTitle}>Weight & BMI</Text><Pressable accessibilityRole="button" onPress={onLogWeight}><Text style={styles.logLabel}>LOG WEIGHT</Text></Pressable></View>
      <View style={styles.weightRow}><View><Text style={styles.metricLabel}>WEIGHT</Text><View style={styles.weightInputRow}><TextInput accessibilityLabel="Weight in kilograms" value={weight} onChangeText={onWeightChange} keyboardType="decimal-pad" style={styles.weightInput} /><Text style={styles.unit}>kg</Text></View><Text style={styles.delta}>Track your trend over time</Text></View><View style={styles.vDivider} /><View><Text style={styles.metricLabel}>HEIGHT</Text><Text style={styles.staticValue}>{height} cm</Text><Text style={styles.delta}>BMI {bmi.toFixed(1)} · {bmi >= 18.5 && bmi < 25 ? 'Healthy' : 'Keep tracking'}</Text></View></View>
      <View style={styles.bmiTrack}><View style={[styles.bmiMarker, { left: `${Math.max(2, Math.min(98, ((bmi - 15) / 25) * 100))}%` }]} /></View><View style={styles.bmiLabels}><Text>18.5</Text><Text>25.0</Text><Text>30.0</Text></View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 14, paddingBottom: 18 }, titleRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, kicker: { color: C.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.7 }, title: { color: C.ink, fontSize: 23, fontWeight: '900', marginTop: 3 }, period: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 9, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, periodMenu: { position: 'absolute', zIndex: 4, right: 0, top: 35, minWidth: 102, paddingVertical: 5, borderRadius: 9, backgroundColor: C.white, borderColor: C.line, borderWidth: 1, elevation: 4 }, periodOption: { paddingHorizontal: 10, paddingVertical: 7 }, periodText: { color: C.ink, fontSize: 8, fontWeight: '700' },
  metrics: { flexDirection: 'row', gap: 7 }, metric: { flex: 1, minHeight: 85, padding: 9, borderRadius: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, metricAccent: { backgroundColor: C.darkSurface, borderColor: C.darkSurface }, metricLabel: { color: C.muted, fontSize: 7, fontWeight: '900', letterSpacing: 0.55 }, metricValue: { color: C.ink, fontSize: 15, fontWeight: '900', marginTop: 9 }, metricFoot: { color: C.muted, fontSize: 8, marginTop: 3 }, lightText: { color: C.white },
  card: { padding: 13, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, cardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, cardTitle: { color: C.ink, fontSize: 13, fontWeight: '900' }, growth: { color: '#41815D', fontSize: 8, fontWeight: '800' }, cardSub: { color: C.muted, fontSize: 8, marginTop: 5 }, chart: { height: 92, flexDirection: 'row', alignItems: 'flex-end', gap: 7, marginTop: 10 }, chartColumn: { flex: 1, alignItems: 'center', gap: 5 }, barTrack: { width: '100%', height: 72, justifyContent: 'flex-end', alignItems: 'center' }, bar: { width: '64%', minHeight: 3, borderRadius: 4, backgroundColor: C.accent }, dayLabel: { color: C.muted, fontSize: 7 }, peak: { position: 'absolute', right: 13, bottom: 12, color: C.muted, fontSize: 7 },
  month: { color: C.muted, fontSize: 8, fontWeight: '700' }, calendarWeek: { flexDirection: 'row', marginTop: 12 }, calendarWeekText: { flex: 1, textAlign: 'center', color: C.muted, fontSize: 7, fontWeight: '800' }, calendar: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 }, calendarCell: { width: `${100 / 7}%`, height: 25, alignItems: 'center', justifyContent: 'center' }, date: { width: 21, height: 21, alignItems: 'center', justifyContent: 'center', borderRadius: 11 }, dateText: { color: C.ink, fontSize: 8 }, activeDate: { backgroundColor: C.accent }, activeDateText: { color: C.white, fontWeight: '900' }, historyList: { marginTop: 8 }, historyRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: C.line }, historyName: { color: C.ink, fontSize: 9, fontWeight: '800' }, historyDetail: { color: C.muted, fontSize: 7, marginTop: 2 }, historyCheck: { color: '#41815D', fontWeight: '900' }, empty: { color: C.muted, fontSize: 9, marginTop: 12 },
  logLabel: { color: C.accent, fontSize: 7, fontWeight: '900', letterSpacing: 0.5 }, weightRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 12 }, weightInputRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 3 }, weightInput: { minWidth: 51, padding: 0, color: C.ink, fontSize: 19, fontWeight: '900' }, unit: { color: C.muted, fontSize: 9 }, staticValue: { color: C.ink, fontSize: 16, fontWeight: '900', marginTop: 6 }, delta: { color: C.muted, fontSize: 7, marginTop: 3 }, vDivider: { width: 1, height: 42, backgroundColor: C.line }, bmiTrack: { height: 6, backgroundColor: '#E9E4DF', borderRadius: 4, marginTop: 15, position: 'relative' }, bmiMarker: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.accent, borderWidth: 2, borderColor: C.white, position: 'absolute', top: -3 }, bmiLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }, bmiLabelsText: { color: C.muted, fontSize: 7 },
});
