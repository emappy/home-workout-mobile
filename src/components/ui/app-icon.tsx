import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

export type AppIconName = 'accessibility' | 'air' | 'arrow' | 'arrowBack' | 'audio' | 'audioOff' | 'bolt' | 'cardio' | 'chart' | 'check' | 'chevron' | 'close' | 'core' | 'fire' | 'help' | 'home' | 'lightbulb' | 'lock' | 'mobility' | 'music' | 'musicOff' | 'pause' | 'person' | 'play' | 'reminder' | 'settings' | 'share' | 'skipNext' | 'skipPrevious' | 'strength' | 'swap' | 'timer' | 'tune' | 'visibility' | 'visibilityOff' | 'workout' | 'workspacePremium';

const iconNames: Record<AppIconName, NonNullable<SymbolViewProps['name']>> = {
  accessibility: { ios: 'figure.stand', android: 'accessibility_new', web: 'accessibility_new' },
  air: { ios: 'wind', android: 'air', web: 'air' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  arrowBack: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  audio: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  audioOff: { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' },
  bolt: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  cardio: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  chart: { ios: 'chart.bar.fill', android: 'bar_chart_4_bars', web: 'bar_chart_4_bars' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  core: { ios: 'figure.core.training', android: 'exercise', web: 'exercise' },
  fire: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  help: { ios: 'questionmark', android: 'question_mark', web: 'question_mark' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  lightbulb: { ios: 'lightbulb.fill', android: 'lightbulb', web: 'lightbulb' },
  mobility: { ios: 'figure.flexibility', android: 'self_improvement', web: 'self_improvement' },
  music: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  musicOff: { ios: 'music.note', android: 'music_off', web: 'music_off' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  reminder: { ios: 'bell', android: 'notifications', web: 'notifications' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  skipNext: { ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' },
  skipPrevious: { ios: 'backward.end.fill', android: 'skip_previous', web: 'skip_previous' },
  strength: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  timer: { ios: 'clock', android: 'schedule', web: 'schedule' },
  tune: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' },
  visibility: { ios: 'eye.fill', android: 'visibility', web: 'visibility' },
  visibilityOff: { ios: 'eye.slash.fill', android: 'visibility_off', web: 'visibility_off' },
  workout: { ios: 'figure.strengthtraining.traditional', android: 'exercise', web: 'exercise' },
  workspacePremium: { ios: 'crown.fill', android: 'workspace_premium', web: 'workspace_premium' },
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
