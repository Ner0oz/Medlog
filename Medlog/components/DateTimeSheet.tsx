import React, { createElement, useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ymd } from '../utils/dates';

type Props = {
  visible: boolean;
  mode: 'date' | 'time';
  title: string;
  value: Date;
  maximumDate?: Date;
  onConfirm: (value: Date) => void;
  onCancel: () => void;
};

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Asks for a date or a time: Android's own dialog, a wheel on iPhone, and a plain field in a browser. */
export default function DateTimeSheet({ visible, mode, title, value, maximumDate, onConfirm, onCancel }: Props) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (!visible) return;
    setDraft(value);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value, mode, maximumDate, is24Hour: false,
        onChange: (event, picked) => (event.type === 'set' && picked ? onConfirm(picked) : onCancel()),
      });
    }
    // Only opening matters. The value may change while the picker is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (Platform.OS === 'android') return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="إلغاء" />
      <View style={styles.sheet}>
        <Text style={styles.title}>{title}</Text>
        {Platform.OS === 'web'
          ? createElement('input', {
              type: mode,
              'aria-label': title,
              value: mode === 'date' ? ymd(draft) : hhmm(draft),
              max: maximumDate && ymd(maximumDate),
              style: { fontSize: 20, padding: 12, borderRadius: 12, border: '1px solid #D2D6DB', width: '100%', boxSizing: 'border-box' },
              onChange: (e: { target: { value: string } }) => {
                const [a, b, c] = e.target.value.split(/[-:]/).map(Number);
                if ([a, b].some(Number.isNaN) || !e.target.value) return;
                setDraft(mode === 'date' ? new Date(a, b - 1, c) : new Date(new Date().setHours(a, b, 0, 0)));
              },
            })
          : <DateTimePicker value={draft} mode={mode} display="spinner" is24Hour={false} maximumDate={maximumDate} textColor="#111827"
              onChange={(_, picked) => picked && setDraft(picked)} />}
        <View style={styles.actions}>
          <Pressable style={styles.confirm} onPress={() => onConfirm(draft)} accessibilityRole="button"><Text style={styles.confirmText}>تم</Text></Pressable>
          <Pressable style={styles.cancel} onPress={onCancel} accessibilityRole="button"><Text style={styles.cancelText}>إلغاء</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,38,68,0.35)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36, gap: 16 },
  title: { fontSize: 18, fontWeight: '700', color: '#0F2644', textAlign: 'center' },
  actions: { flexDirection: 'row-reverse', gap: 12 },
  confirm: { flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: '#007AC2', alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancel: { flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#0F2644', fontWeight: '600', fontSize: 16 },
});
