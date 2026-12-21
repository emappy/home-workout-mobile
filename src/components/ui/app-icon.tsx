import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

export type AppIconName = 'arrow' | 'cardio' | 'chart' | 'core' | 'fire' | 'home' | 'mobility' | 'person' | 'reminder' | 'strength' | 'timer' | 'workout';

const iconNames: Record<AppIconName, NonNullable<SymbolViewProps['name']>> = {
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  cardio: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  chart: { ios: 'chart.bar.fill', android: 'bar_chart_4_bars', web: 'bar_chart_4_bars' },
  core: { ios: 'figure.core.training', android: 'exercise', web: 'exercise' },
  fire: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  mobility: { ios: 'figure.flexibility', android: 'self_improvement', web: 'self_improvement' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  reminder: { ios: 'bell', android: 'notifications', web: 'notifications' },
  strength: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  timer: { ios: 'clock', android: 'schedule', web: 'schedule' },
  workout: { ios: 'figure.strengthtraining.traditional', android: 'exercise', web: 'exercise' },
};

export function AppIcon({
  name,
  size = 20,
  color,
  style,
}: {
  name: AppIconName;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SymbolView
      accessibilityElementsHidden
      importantForAccessibility="no"
      name={iconNames[name]}
      size={size}
      tintColor={color}
      weight="semibold"
      style={style}
    />
  );
}
