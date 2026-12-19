import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'workout-reminders';
const REMINDER_SOURCE = 'home-workout-reminder';

type ReminderOptions = {
  workoutEnabled: boolean;
  days: number[];
  time: string;
  eveningEncouragement: boolean;
};

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Workout reminders',
    description: 'Reminders you choose for your home workouts.',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 120],
    lightColor: '#B94F3C',
  });
}

export async function requestWorkoutReminderPermission() {
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

function parseTime(value: string) {
  const [clock = '07:30', period = 'AM'] = value.split(' ');
  const [hourText = '7', minuteText = '30'] = clock.split(':');
  let hour = Number(hourText) % 12;
  if (period.toUpperCase() === 'PM') hour += 12;
  return { hour, minute: Number(minuteText) };
}

export async function syncWorkoutReminders(options: ReminderOptions) {
  await ensureAndroidChannel();
  const notifications = await Notifications.getAllScheduledNotificationsAsync();
  const managed = notifications.filter((item) => item.content.data?.source === REMINDER_SOURCE);

  if (!options.workoutEnabled && !options.eveningEncouragement) {
    await Promise.all(managed.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)));
    return { status: 'disabled' as const };
  }

  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return { status: 'permission-required' as const };

  await Promise.all(managed.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)));
  const { hour, minute } = parseTime(options.time);
  const channel = Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};

  if (options.workoutEnabled) {
    for (const day of [...new Set(options.days)].filter((item) => item >= 0 && item <= 6)) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Time for your workout',
          body: 'A short home workout is ready whenever you are.',
          data: { source: REMINDER_SOURCE, kind: 'workout' },
          sound: false,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: day + 1, hour, minute, ...channel },
      });
    }
  }

  if (options.eveningEncouragement) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'A little movement counts',
        body: 'Take a moment for yourself. Every bit of movement is a win.',
        data: { source: REMINDER_SOURCE, kind: 'evening-encouragement' },
        sound: false,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 0, ...channel },
    });
  }

  return { status: 'scheduled' as const };
}
