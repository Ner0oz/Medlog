import React, { useEffect } from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { IS_DEMO } from '../services/server';

// Wider than any phone held upright.
const COMPUTER_WIDTH = 700;
const insideFrame = typeof window !== 'undefined' && window.self !== window.top;

/** On a computer, shows the app inside a phone. The app runs in a frame of its own, so it really has a phone's size. */
export default function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const framed = !insideFrame && width >= COMPUTER_WIDTH;
  // Screen readers and translators go by this. The app is in Arabic, the page around it mostly in English.
  useEffect(() => { document.documentElement.lang = framed ? 'en' : 'ar'; }, [framed]);
  if (!framed) return children;

  const phoneHeight = Math.min(844, height - 48);
  return (
    <View style={styles.page}>
      {width >= 960 && (
        <View style={styles.about}>
          <Text style={styles.name} accessibilityRole="header">MedLog</Text>
          <Text style={styles.english}>A family health app: medicine times, blood pressure and sugar, and warnings when medicines may clash.</Text>
          {IS_DEMO && <Text style={styles.english}>Everyone in this demo is made up. Your copy is private and deleted after 24 hours. The app is in Arabic.</Text>}
          <Text style={styles.arabic}>تطبيق لمتابعة صحة العائلة: مواعيد الأدوية، وضغط الدم والسكر، والتنبيه عند تعارض الأدوية.</Text>
          <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL('https://github.com/Ner0oz/Medlog')}>Code on GitHub</Text>
        </View>
      )}
      <View style={[styles.phone, { height: phoneHeight }]}>
        {React.createElement('iframe', {
          src: window.location.pathname + window.location.search,
          title: 'MedLog',
          allow: 'clipboard-write',
          style: { border: 0, width: '100%', height: '100%', display: 'block' },
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 72, backgroundColor: '#E6F3FA', padding: 24 },
  about: { width: 340, gap: 16 },
  name: { fontSize: 40, fontWeight: '700', color: '#0F2644' },
  english: { fontSize: 17, lineHeight: 26, color: '#374151' },
  arabic: { fontSize: 17, lineHeight: 29, color: '#374151', textAlign: 'right', writingDirection: 'rtl' },
  link: { fontSize: 16, fontWeight: '700', color: '#00629C', textDecorationLine: 'underline' },
  phone: { width: 406, borderWidth: 8, borderColor: '#0F2644', borderRadius: 44, overflow: 'hidden', backgroundColor: '#fff' },
});
