import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';
import type { ReportSession } from './reports-analytics-screen';

type Props = { sessions: ReportSession[]; weight: number };
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export default function WorkoutHistoryScreen({ sessions, weight }: Props) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const days = useMemo(() => {
    const offset = month.getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [month]);
  const activeDates = useMemo(() => new Set(sessions.map((item) => dayKey(new Date(item.completedAt)))), [sessions]);
  const visibleSessions = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    if (!selectedDate) return sorted;
    return sorted.filter((item) => dayKey(new Date(item.completedAt)) === selectedDate);
  }, [selectedDate, sessions]);
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month);
  const moveMonth = (amount: number) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  const chooseDay = (day: number) => {
    const key = dayKey(new Date(month.getFullYear(), month.getMonth(), day));
    setSelectedDate((current) => current === key ? null : key);
  };

  return <View style={styles.page}>
    <View style={styles.monthHeading}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} style={styles.monthArrow}><AppIcon name="chevron" size={20} color={C.ink} style={{ transform: [{ rotate: '180deg' }] }} /></Pressable>
      <Text style={styles.monthTitle}>{monthLabel}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => moveMonth(1)} style={styles.monthArrow}><AppIcon name="chevron" size={20} color={C.ink} /></Pressable>
    </View>
    <View style={styles.calendarCard}>
      <View style={styles.weekdays}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => <Text key={`${label}-${index}`} style={styles.weekday}>{label}</Text>)}</View>
      <View style={styles.calendar}>{days.map((day, index) => {
        const date = day ? new Date(month.getFullYear(), month.getMonth(), day) : null;
        const marked = date ? activeDates.has(dayKey(date)) : false;
        const selected = date ? selectedDate === dayKey(date) : false;
        return <View key={`${day ?? 'empty'}-${index}`} style={styles.dayCell}>{day ? <Pressable accessibilityRole="button" accessibilityLabel={`${monthLabel} ${day}${marked ? ', workout completed' : ''}`} accessibilityState={{ selected }} onPress={() => chooseDay(day)} style={[styles.dayButton, marked && styles.dayMarked, selected && styles.daySelected]}><Text style={[styles.dayText, marked && styles.dayMarkedText, selected && styles.daySelectedText]}>{day}</Text>{marked ? <View style={[styles.dot, selected && styles.dotSelected]} /> : null}</Pressable> : null}</View>;
      })}</View>
    </View>

    <View style={styles.recordsHeading}><View><Text style={styles.sectionTitle}>{selectedDate ? 'Selected day' : 'All Records'}</Text><Text style={styles.recordCount}>{selectedDate ? `${visibleSessions.length} ${visibleSessions.length === 1 ? 'session' : 'sessions'}` : `${sessions.length} sessions`}</Text></View>{selectedDate ? <Pressable accessibilityRole="button" onPress={() => setSelectedDate(null)}><Text style={styles.clearFilter}>Show all</Text></Pressable> : null}</View>
    <View style={styles.recordsCard}>
      {visibleSessions.length ? visibleSessions.map((item, index) => {
        const minutes = Math.floor(item.durationSeconds / 60);
        const seconds = item.durationSeconds % 60;
        const date = new Date(item.completedAt);
        const calories = Math.round((3.5 * 5 * Math.max(30, weight) / 200) * item.durationSeconds / 60);
        const lower = item.program.toLowerCase();
        const icon = lower.includes('hiit') || lower.includes('burn') ? 'cardio' : lower.includes('core') || lower.includes('abs') ? 'core' : 'strength';
        return <View key={item.id} style={[styles.recordRow, index > 0 && styles.recordDivider]}>
          <View style={styles.recordIcon}><AppIcon name={icon} size={20} color={C.accent} /></View>
          <View style={styles.recordMain}><Text numberOfLines={1} style={styles.recordName}>{item.program} · Day {item.day}</Text><Text style={styles.recordDate}>{date.toLocaleDateString('en', { month: 'short', day: 'numeric' })} · {item.exerciseCount} exercises</Text></View>
          <View style={styles.recordStats}><Text style={styles.recordDuration}>{minutes}:{String(seconds).padStart(2, '0')}</Text><Text style={styles.recordCalories}>{calories} kcal</Text></View>
        </View>;
      }) : <View style={styles.emptyState}><View style={styles.emptyIcon}><AppIcon name="workout" size={22} color={C.muted} /></View><Text style={styles.emptyTitle}>{selectedDate ? 'No workout on this day' : 'No workouts yet'}</Text><Text style={styles.emptyBody}>{selectedDate ? 'Choose another date or show all records.' : 'Completed workouts will appear here.'}</Text></View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 16, paddingBottom: 20 },
  monthHeading: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, monthArrow: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, monthTitle: { color: C.ink, fontSize: 17, lineHeight: 23, fontWeight: '700', fontFamily: 'SpaceGroteskSemiBold' },
  calendarCard: { paddingHorizontal: 10, paddingTop: 14, paddingBottom: 12, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, weekdays: { flexDirection: 'row', marginBottom: 5 }, weekday: { flex: 1, textAlign: 'center', color: C.muted, fontSize: 11, lineHeight: 16, fontWeight: '600' }, calendar: { flexDirection: 'row', flexWrap: 'wrap' }, dayCell: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center' }, dayButton: { width: 36, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, dayMarked: { backgroundColor: '#F7E6E0' }, daySelected: { backgroundColor: C.accent }, dayText: { color: C.ink, fontSize: 12, lineHeight: 16, fontWeight: '500' }, dayMarkedText: { color: C.accent, fontWeight: '700' }, daySelectedText: { color: C.white }, dot: { position: 'absolute', bottom: 3, width: 3, height: 3, borderRadius: 2, backgroundColor: C.accent }, dotSelected: { backgroundColor: C.white },
  recordsHeading: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: C.ink, fontSize: 19, lineHeight: 25, fontWeight: '700', fontFamily: 'SpaceGroteskSemiBold' }, recordCount: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 1 }, clearFilter: { color: C.accent, fontSize: 12, lineHeight: 17, fontWeight: '700' },
  recordsCard: { paddingHorizontal: 13, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, recordRow: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 10 }, recordDivider: { borderTopWidth: 1, borderTopColor: '#F0EBE6' }, recordIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7E6E0', flexShrink: 0 }, recordMain: { flex: 1, minWidth: 0 }, recordName: { color: C.ink, fontSize: 12, lineHeight: 17, fontWeight: '700' }, recordDate: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 3 }, recordStats: { alignItems: 'flex-end', flexShrink: 0 }, recordDuration: { color: C.ink, fontSize: 12, lineHeight: 17, fontWeight: '700', fontFamily: 'JetBrainsMonoSemiBold' }, recordCalories: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 3 },
  emptyState: { minHeight: 165, alignItems: 'center', justifyContent: 'center', padding: 20 }, emptyIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23, backgroundColor: '#F2EEE9' }, emptyTitle: { color: C.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', marginTop: 10 }, emptyBody: { color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 3, textAlign: 'center' },
});
