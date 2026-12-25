import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, colors } from './ui';

const TIPS = [
  ['تجنب المنشطات', 'تجنب الكافيين والنيكوتين وغيرهما من المنشطات لمدة 30 دقيقة على الأقل قبل القياس، لأنها قد ترفع ضغط الدم مؤقتًا.'],
  ['الراحة', 'استرخ لمدة خمس دقائق على الأقل قبل القياس.'],
  ['الوضعية الصحيحة', 'اجلس بشكل مريح مع وضع القدمين على الأرض والذراع على الطاولة بمستوى الصدر. ضع الجهاز على بشرتك وفي المكان نفسه كل مرة.'],
];

export default function MeasuringTips({ onClose }: { onClose: () => void }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>كيف تقيس ضغط الدم بدقة</Text>
          <ScrollView contentContainerStyle={{ gap: 18 }}>
            {TIPS.map(([title, text], i) => (
              <View key={title} style={styles.tip}>
                <View style={styles.number}><Text style={styles.numberText}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}><Text style={styles.title}>{title}</Text><Text style={styles.text}>{text}</Text></View>
              </View>
            ))}
          </ScrollView>
          <Button label="فهمت" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,38,68,0.45)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '85%', backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 36, gap: 20 },
  heading: { fontSize: 20, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  tip: { flexDirection: 'row-reverse', gap: 14 },
  number: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'right' },
  text: { fontSize: 15, lineHeight: 24, color: colors.quiet, textAlign: 'right', marginTop: 4 },
});
