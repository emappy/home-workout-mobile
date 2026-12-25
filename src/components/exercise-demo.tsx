import { useEffect, useState } from 'react';
import { useEvent } from 'expo';
import { Image, type ImageSource } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

const PREVIEW_BASE_URL = 'https://previews.movekit.com/exercises';

export default function ExerciseDemo({ exerciseName, exerciseSlug, stageHeight, posterSource, audioEnabled = false }: { exerciseName: string; exerciseSlug?: string; stageHeight?: number; posterSource?: ImageSource; audioEnabled?: boolean }) {
  const previewEnabled = __DEV__ && Boolean(exerciseSlug);
  const posterUrl = previewEnabled ? `${PREVIEW_BASE_URL}/${exerciseSlug}/poster-thumb.webp` : null;
  const videoUrl = previewEnabled ? `${PREVIEW_BASE_URL}/${exerciseSlug}/video.mp4` : null;
  const [playing, setPlaying] = useState(previewEnabled);
  const player = useVideoPlayer(videoUrl, (videoPlayer) => {
    videoPlayer.loop = true;
    videoPlayer.muted = !audioEnabled;
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  useEffect(() => {
    setPlaying(previewEnabled);
  }, [exerciseSlug, previewEnabled]);

  useEffect(() => {
    if (!previewEnabled) return;
    if (playing && status === 'readyToPlay') player.play();
    else player.pause();
  }, [playing, previewEnabled, player, status, videoUrl]);

  useEffect(() => {
    player.muted = !audioEnabled;
  }, [audioEnabled, player]);

  return (
    <View style={[styles.frame, stageHeight ? { height: stageHeight, marginTop: 0, borderRadius: 0 } : null]} accessibilityLabel={`Exercise demonstration: ${exerciseName}`}>
      {posterSource || posterUrl ? (
        <Image
          source={posterSource ?? { uri: posterUrl! }}
          style={StyleSheet.absoluteFill}
          contentFit={stageHeight ? 'cover' : 'contain'}
          cachePolicy="memory-disk"
          accessibilityLabel={`${exerciseName} demonstration image`}
        />
      ) : null}

      {playing && videoUrl && status !== 'error' ? (
        <>
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit={stageHeight ? 'cover' : 'contain'}
            nativeControls={!stageHeight}
            surfaceType="textureView"
            accessibilityLabel={`${exerciseName} demonstration video`}
          />
          {status !== 'readyToPlay' && !posterSource ? (
            <View pointerEvents="none" style={styles.loadingOverlay}>
              <ActivityIndicator color="#B94F3C" size="large" />
              <Text style={styles.loadingText}>Loading demonstration…</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {!playing || status === 'error' ? (
        <View style={styles.overlay}>
          {previewEnabled ? (
            <>
              <Pressable accessibilityRole="button" accessibilityLabel={`Play ${exerciseName} demonstration`} onPress={() => setPlaying(true)} style={styles.playButton}>
                <Text style={styles.playIcon}>▶</Text>
              </Pressable>
              <Text style={styles.caption}>{status === 'error' ? 'Preview unavailable · follow the cues below' : 'WATCH MOVEMENT DEMO'}</Text>
            </>
          ) : (
            <>
              <Text style={styles.figure}>✦</Text>
              <Text style={styles.caption}>MOVEMENT CUES BELOW</Text>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 210, borderRadius: 24, overflow: 'hidden', backgroundColor: '#F1E5DA', marginTop: 18, alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(247,243,236,0.26)' },
  loadingOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: 'rgba(247,243,236,0.55)' },
  loadingText: { color: '#292B2D', fontSize: 11, fontWeight: '700' },
  playButton: { width: 58, height: 58, borderRadius: 30, backgroundColor: '#292B2D', alignItems: 'center', justifyContent: 'center', marginBottom: 11 },
  playIcon: { color: '#F08A72', fontSize: 20, marginLeft: 3 },
  figure: { color: '#B94F3C', fontSize: 78, marginBottom: 9 },
  caption: { color: '#292B2D', backgroundColor: 'rgba(255,255,255,0.82)', overflow: 'hidden', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13, fontSize: 9, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
});
