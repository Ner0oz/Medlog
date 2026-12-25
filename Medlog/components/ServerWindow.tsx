import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { onServerState, tryServerAgain } from '../services/server';
import type { ServerState } from '../utils/waker';

/** A server that is awake answers sooner than this, so most visitors never see the window. */
const SHOW_AFTER = 2000;

/** Tells the visitor of the online demo that the server is waking up, or down, instead of looking broken. */
export default function ServerWindow() {
  const [state, setState] = useState<ServerState>('ready');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => onServerState(setState), []);
  useEffect(() => {
    if (state !== 'waking') return;
    const started = Date.now();
    setSeconds(0);
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(timer);
  }, [state]);

  const down = state === 'down';
  if (!down && !(state === 'waking' && seconds * 1000 >= SHOW_AFTER)) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityRole="alert">
          {!down && <ActivityIndicator size="large" color="#007AC2" />}
          <Text style={styles.title}>{down ? 'الخادم لا يستجيب الآن' : 'الخادم يستيقظ'}</Text>
          <Text style={styles.message}>
            {down
              ? 'التطبيق سليم، لكن الخادم متوقف حالياً. تحقق من اتصالك بالإنترنت، أو حاول لاحقاً.'
              : 'يعمل العرض على استضافة مجانية تنام عند عدم الاستخدام. انتظر دقيقة أو دقيقتين وسيفتح التطبيق وحده.'}
          </Text>
          <View style={styles.line} />
          <Text style={styles.titleEn}>{down ? 'The server isn’t answering' : 'The server is waking up'}</Text>
          <Text style={styles.messageEn}>
            {down
              ? 'The app is fine, but its server is down right now. Check your internet connection, or try again later.'
              : 'This demo runs on free hosting that sleeps when idle. Give it a minute or two, and the app will open by itself.'}
          </Text>
          {down
            ? <Pressable style={styles.button} onPress={tryServerAgain} accessibilityRole="button"><Text style={styles.buttonText}>حاول مرة أخرى · Try again</Text></Pressable>
            : <Text style={styles.time}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</Text>}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,38,68,0.45)', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, alignSelf: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 22, gap: 10 },
  title: { fontSize: 19, fontWeight: '700', color: '#0F2644', textAlign: 'center' },
  message: { fontSize: 15, lineHeight: 24, color: '#374151', textAlign: 'center', writingDirection: 'rtl' },
  line: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 4 },
  titleEn: { fontSize: 16, fontWeight: '700', color: '#0F2644', textAlign: 'center' },
  messageEn: { fontSize: 14, lineHeight: 21, color: '#374151', textAlign: 'center' },
  time: { fontSize: 15, color: '#4B5563', textAlign: 'center', fontVariant: ['tabular-nums'] },
  button: { minHeight: 46, borderRadius: 12, backgroundColor: '#007AC2', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
