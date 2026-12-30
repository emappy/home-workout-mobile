import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

export type AppIconName = 'accessibility' | 'add' | 'air' | 'arrow' | 'arrowBack' | 'audio' | 'audioOff' | 'bolt' | 'block' | 'cake' | 'cardio' | 'chart' | 'check' | 'checkCircle' | 'chevron' | 'close' | 'cloudSync' | 'core' | 'download' | 'edit' | 'error' | 'fire' | 'height' | 'help' | 'home' | 'language' | 'lightbulb' | 'lock' | 'message' | 'mobility' | 'monitorWeight' | 'music' | 'musicOff' | 'pause' | 'payments' | 'person' | 'play' | 'refresh' | 'reminder' | 'remove' | 'sentimentSatisfied' | 'settings' | 'share' | 'skipNext' | 'skipPrevious' | 'strength' | 'swap' | 'thumbUp' | 'timer' | 'trendingDown' | 'trophy' | 'tune' | 'unlock' | 'verifiedUser' | 'visibility' | 'visibilityOff' | 'warning' | 'workout' | 'workspacePremium';

const iconNames: Record<AppIconName, NonNullable<SymbolViewProps['name']>> = {
  accessibility: { ios: 'figure.stand', android: 'accessibility_new', web: 'accessibility_new' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  air: { ios: 'wind', android: 'air', web: 'air' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  arrowBack: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  audio: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  audioOff: { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' },
  block: { ios: 'nosign', android: 'block', web: 'block' },
  bolt: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  cake: { ios: 'birthday.cake', android: 'cake', web: 'cake' },
  cardio: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  chart: { ios: 'chart.bar.fill', android: 'bar_chart_4_bars', web: 'bar_chart_4_bars' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  cloudSync: { ios: 'icloud.and.arrow.up.fill', android: 'cloud_sync', web: 'cloud_sync' },
  core: { ios: 'figure.core.training', android: 'exercise', web: 'exercise' },
  download: { ios: 'arrow.down.to.line', android: 'offline_pin', web: 'offline_pin' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  error: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  fire: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  height: { ios: 'arrow.up.and.down', android: 'height', web: 'height' },
  help: { ios: 'questionmark', android: 'question_mark', web: 'question_mark' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  language: { ios: 'globe', android: 'language', web: 'language' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  message: { ios: 'message.fill', android: 'sms', web: 'sms' },
  lightbulb: { ios: 'lightbulb.fill', android: 'lightbulb', web: 'lightbulb' },
  mobility: { ios: 'figure.flexibility', android: 'self_improvement', web: 'self_improvement' },
  monitorWeight: { ios: 'scalemass', android: 'monitor_weight', web: 'monitor_weight' },
  music: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  musicOff: { ios: 'music.note', android: 'music_off', web: 'music_off' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  payments: { ios: 'creditcard.fill', android: 'payments', web: 'payments' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  reminder: { ios: 'bell', android: 'notifications', web: 'notifications' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
  sentimentSatisfied: { ios: 'face.smiling', android: 'sentiment_satisfied', web: 'sentiment_satisfied' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  skipNext: { ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' },
  skipPrevious: { ios: 'backward.end.fill', android: 'skip_previous', web: 'skip_previous' },
  strength: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  thumbUp: { ios: 'hand.thumbsup.fill', android: 'thumb_up', web: 'thumb_up' },
  timer: { ios: 'clock', android: 'schedule', web: 'schedule' },
  trendingDown: { ios: 'chart.line.downtrend.xyaxis', android: 'trending_down', web: 'trending_down' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' },
  tune: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' },
  unlock: { ios: 'lock.open.fill', android: 'lock_open', web: 'lock_open' },
  verifiedUser: { ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' },
  visibility: { ios: 'eye.fill', android: 'visibility', web: 'visibility' },
  visibilityOff: { ios: 'eye.slash.fill', android: 'visibility_off', web: 'visibility_off' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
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
