import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { setDialogHost, type Dialog } from '../services/dialogs';

/** Shows the app's dialogs in a browser, one after the other. Phones use their own. */
export default function DialogHost() {
  const [queue, setQueue] = useState<Dialog[]>([]);

  useEffect(() => {
    setDialogHost((dialog) => setQueue((all) => [...all, dialog]));
    return () => setDialogHost(null);
  }, []);

  const dialog = queue[0];
  if (!dialog) return null;
  const close = (confirmed: boolean) => {
    setQueue((all) => all.slice(1));
    dialog.close(confirmed);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => close(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{dialog.title}</Text>
          {!!dialog.message && <Text style={styles.message}>{dialog.message}</Text>}
          <View style={styles.actions}>
            <Pressable style={[styles.button, dialog.destructive && styles.danger]} onPress={() => close(true)} accessibilityRole="button">
              <Text style={styles.buttonText}>{dialog.confirm ?? 'حسنًا'}</Text>
            </Pressable>
            {!!dialog.confirm && (
              <Pressable style={[styles.button, styles.plain]} onPress={() => close(false)} accessibilityRole="button">
                <Text style={styles.plainText}>إلغاء</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,38,68,0.45)', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, alignSelf: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 20, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#0F2644', textAlign: 'right' },
  message: { fontSize: 15, lineHeight: 23, color: '#374151', textAlign: 'right' },
  actions: { flexDirection: 'row-reverse', gap: 10, marginTop: 8 },
  button: { flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: '#007AC2', alignItems: 'center', justifyContent: 'center' },
  danger: { backgroundColor: '#B91C1C' },
  plain: { backgroundColor: '#F3F4F6' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  plainText: { color: '#0F2644', fontWeight: '600', fontSize: 15 },
});
