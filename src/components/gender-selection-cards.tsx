import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';

const ACCENT = '#B64B3A';

const OPTIONS = [
  { label: 'Male', image: require('../../assets/images/onboarding/ethiopian-male-knee.png') },
  { label: 'Female', image: require('../../assets/images/onboarding/ethiopian-female-knee.png') },
] as const;

function GenderCard({
  label,
  image,
  selected,
  onPress,
  width,
  height,
}: {
  label: string;
  image: number;
  selected: boolean;
  onPress: () => void;
  width: number;
  height: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.spring(scale, {
      toValue: selected ? 1.025 : 1,
      useNativeDriver: true,
      stiffness: 260,
      damping: 20,
      mass: 0.7,
    });
    animation.start();
    return () => animation.stop();
  }, [scale, selected]);

  return (
    <Animated.View style={{ width, transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`${label} gender`}
        onPress={onPress}
        style={[
          styles.card,
          { height },
          selected && styles.cardSelected,
        ]}>
        <Image
          source={image}
          contentFit="contain"
          transition={180}
          style={[styles.character, { width: width + 18, height: height - 14 }]}
        />
        <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function GenderSelectionCards({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: 'Male' | 'Female') => void;
}) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const gap = 12;
  const cardWidth = Math.min(210, (screenWidth - 40 - gap) / 2);
  const cardHeight = Math.min(300, Math.max(250, screenHeight * 0.37));

  return (
    <View style={styles.row}>
      {OPTIONS.map(({ label, image }) => (
        <GenderCard
          key={label}
          label={label}
          image={image}
          selected={value === label}
          onPress={() => onChange(label)}
          width={cardWidth}
          height={cardHeight}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  card: {
    position: 'relative',
    overflow: 'visible',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderRadius: 26,
    backgroundColor: '#F8F6FB',
    borderColor: '#EEEAF2',
    borderWidth: 1.5,
    paddingBottom: 18,
  },
  cardSelected: {
    backgroundColor: '#F3EFF8',
    borderColor: ACCENT,
    shadowColor: ACCENT,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  character: { position: 'absolute', top: -34, alignSelf: 'center' },
  label: { color: '#27262A', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  labelSelected: { color: ACCENT },
});
