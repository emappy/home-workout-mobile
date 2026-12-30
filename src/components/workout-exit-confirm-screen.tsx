import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { AppColors as C } from '../constants/design-system';
import { AppIcon } from './ui/app-icon';

type Props = { backdrop: ReactNode; onKeepGoing: () => void; onEnd: () => void };

export default function WorkoutExitConfirmScreen({ backdrop, onKeepGoing, onEnd }: Props) {
  const [fontsLoaded] = useFonts({ InterRegular: Inter_400Regular, InterSemiBold: Inter_600SemiBold, SpaceGroteskBold: SpaceGrotesk_700Bold });

  return <View style={styles.page}>
    <View style={styles.backdrop} pointerEvents="none">{backdrop}</View>
    <View style={styles.scrim} />
    <View style={styles.dialogLayer}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss and return to workout" onPress={onKeepGoing} style={styles.dismissArea} />
      <View accessibilityRole="alert" style={styles.dialog}>
        <View style={styles.warningIcon}><AppIcon name="warning" size={24} color="#8C1D18" /></View>
        <View style={styles.copyBlock}>
          <Text style={[styles.heading, fontsLoaded && styles.fontSpaceBold]}>End this workout?</Text>
          <Text style={[styles.copy, fontsLoaded && styles.fontInterRegular]}>Your completed exercises are saved so you can resume where you left off.</Text>
        </View>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onKeepGoing} style={({ pressed }) => [styles.keep, pressed && styles.pressed]}><Text style={[styles.buttonText, fontsLoaded && styles.fontInterSemiBold]}>Keep Working Out</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={onEnd} style={({ pressed }) => [styles.end, pressed && styles.pressed]}><Text style={[styles.buttonText, fontsLoaded && styles.fontInterSemiBold]}>End Workout</Text></Pressable>
        </View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 840, position: 'relative', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(35,36,37,0.62)' },
  dialogLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, padding: 16, justifyContent: 'flex-end' },
  dismissArea: { flex: 1, width: '100%' },
  dialog: { gap: 16, padding: 24, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line },
  warningIcon: { width: 44, height: 44, borderRadius: 4, backgroundColor: '#F9DEDC', alignItems: 'center', justifyContent: 'center' },
  copyBlock: { gap: 4 },
  heading: { color: C.ink, fontSize: 24, lineHeight: 30 },
  copy: { color: C.muted, fontSize: 14, lineHeight: 20 },
  actions: { gap: 8 },
  keep: { minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, borderRadius: 999, backgroundColor: C.accent },
  end: { minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, borderRadius: 999, backgroundColor: '#BA1A1A' },
  buttonText: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  fontInterRegular: { fontFamily: 'InterRegular' },
  fontInterSemiBold: { fontFamily: 'InterSemiBold' },
  fontSpaceBold: { fontFamily: 'SpaceGroteskBold' },
});
