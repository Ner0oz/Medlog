import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export type Country = { name: string; flag: string; code: string };

/** Listed by how likely they are here. Any other code can be typed into the search. */
export const COUNTRIES: Country[] = [
  ['السعودية', '🇸🇦', '966'], ['الإمارات', '🇦🇪', '971'], ['الكويت', '🇰🇼', '965'], ['البحرين', '🇧🇭', '973'], ['قطر', '🇶🇦', '974'],
  ['عُمان', '🇴🇲', '968'], ['اليمن', '🇾🇪', '967'], ['مصر', '🇪🇬', '20'], ['السودان', '🇸🇩', '249'], ['الأردن', '🇯🇴', '962'],
  ['سوريا', '🇸🇾', '963'], ['لبنان', '🇱🇧', '961'], ['فلسطين', '🇵🇸', '970'], ['العراق', '🇮🇶', '964'], ['المغرب', '🇲🇦', '212'],
  ['الجزائر', '🇩🇿', '213'], ['تونس', '🇹🇳', '216'], ['ليبيا', '🇱🇾', '218'], ['موريتانيا', '🇲🇷', '222'], ['الصومال', '🇸🇴', '252'],
  ['الهند', '🇮🇳', '91'], ['باكستان', '🇵🇰', '92'], ['بنغلاديش', '🇧🇩', '880'], ['الفلبين', '🇵🇭', '63'], ['إندونيسيا', '🇮🇩', '62'],
  ['نيبال', '🇳🇵', '977'], ['سريلانكا', '🇱🇰', '94'], ['إثيوبيا', '🇪🇹', '251'], ['كينيا', '🇰🇪', '254'], ['تركيا', '🇹🇷', '90'],
  ['ماليزيا', '🇲🇾', '60'], ['الولايات المتحدة وكندا', '🇺🇸', '1'], ['بريطانيا', '🇬🇧', '44'], ['فرنسا', '🇫🇷', '33'], ['ألمانيا', '🇩🇪', '49'],
].map(([name, flag, code]) => ({ name, flag, code }));

export default function CountryCodeSheet({ visible, onSelect, onClose }: {
  visible: boolean; onSelect: (country: Country) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const text = query.trim().replace(/^\+|^00/, '');
  const found = COUNTRIES.filter((c) => c.name.includes(text) || c.code.startsWith(text));
  const typed = /^[1-9]\d{0,2}$/.test(text) && !found.some((c) => c.code === text) ? [{ name: 'رمز آخر', flag: '🌍', code: text }] : [];
  const choose = (country: Country) => { setQuery(''); onSelect(country); };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="إغلاق" />
      <View style={styles.sheet}>
        <TextInput style={styles.search} value={query} onChangeText={setQuery} placeholder="ابحث باسم الدولة أو رمزها" placeholderTextColor="#6C737F" textAlign="right" />
        <FlatList
          data={[...typed, ...found]}
          keyExtractor={(c) => c.code}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => choose(item)} accessibilityRole="button">
              <Text style={styles.name}>{item.flag}  {item.name}</Text>
              <Text style={styles.code}>+{item.code}</Text>
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.empty}>لا توجد نتيجة. اكتب رمز الدولة، مثل 39.</Text>}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,38,68,0.35)' },
  sheet: { height: '70%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 8 },
  search: { height: 48, borderWidth: 1, borderColor: '#D2D6DB', borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: '#111827' },
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', minHeight: 50, borderBottomWidth: 1, borderBottomColor: '#EEF2F6' },
  name: { fontSize: 16, color: '#111827' },
  code: { fontSize: 16, color: '#4B5563' },
  empty: { textAlign: 'center', color: '#4B5563', paddingVertical: 24 },
});
