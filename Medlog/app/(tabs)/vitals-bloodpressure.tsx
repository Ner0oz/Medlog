import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Dimensions, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function VitalsBloodPressure() {
    const [active, setActive] = useState(1);
    const [mode, setMode] = useState<'manual' | 'auto'>('auto');
    const [sys, setSys] = useState('');
    const [dia, setDia] = useState('');
    const [pulse, setPulse] = useState('');
    const BPImage = require("../../assets/images/bloodpressure.png");


    return (
        <View style={styles.container}>
            {/* Decorative Circles */}
            <View style={styles.topCircleBig} />
            <View style={styles.topCircleSmall} />
            <View style={styles.bottomCircleBig} />
            <View style={styles.bottomCircleSmall} />

            {/* Title */}
            <Text style={styles.title}>إدارة المؤشرات الحيوية</Text>

            {/* Vitals Box */}
            <View style={styles.vitalsBox}>
                {/* Left: Image */}


<Image
  source={BPImage}
  style={styles.vitalsImage}
  resizeMode="contain"
/>


                {/* Right: Text */}
                <View style={styles.vitalsInfo}>
                    <Text style={styles.vitalsTitle}>الضغط</Text>
                    <Text style={styles.vitalsStatus}>منخفض، طبيعي، مرتفع</Text>
                    <View style={styles.vitalsValues}>
                        <Text style={styles.valueText}>102 mmHg</Text>
                        <Text style={styles.valueText}>72 mmHg</Text>
                        <Text style={styles.valueText}>69 bpm</Text>
                    </View>
                </View>
            </View>

            {/* Add Information Section */}
            <View style={styles.addInfoBox}>
                <Text style={styles.sectionTitle}>إضافة المعلومات</Text>
                {/* Pill buttons */}
                <View style={styles.pillWrapper}>
                    <TouchableOpacity
                        style={[styles.pill, mode === 'manual' && styles.pillActive]}
                        onPress={() => setMode('manual')}
                    >
                        <Text style={mode === 'manual' ? styles.pillTextActive : styles.pillText}>يدوي</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.pill, mode === 'auto' && styles.pillActive]}
                        onPress={() => setMode('auto')}
                    >
                        <Text style={mode === 'auto' ? styles.pillTextActive : styles.pillText}>تلقائي</Text>
                    </TouchableOpacity>
                </View>

                {/* Manual input fields */}
                {mode === 'manual' && (
                    <View style={styles.inputFields}>
                        <TextInput
                            style={styles.input}
                            placeholder="SYS (mmHg)"
                            keyboardType="numeric"
                            value={sys}
                            onChangeText={setSys}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="DIA (mmHg)"
                            keyboardType="numeric"
                            value={dia}
                            onChangeText={setDia}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Pulse (bpm)"
                            keyboardType="numeric"
                            value={pulse}
                            onChangeText={setPulse}
                        />
                    </View>
                )}

                {/* More details */}
                <TouchableOpacity>
                    <Text style={styles.moreDetails}>المزيد من التفاصيل</Text>
                </TouchableOpacity>
            </View>

            {/* Bottom Nav */}
            <View style={styles.bottomNavWrapper}>
                <View style={styles.bottomNav}>
                    <NavItem
                        label="الرئيسية"
                        icon={<Ionicons name="chatbubble-ellipses-outline" size={22} />}
                        active={active === 0}
                        onPress={() => setActive(0)}
                    />
                    <NavItem
                        label="الخدمات"
                        icon={<Ionicons name="grid-outline" size={22} />}
                        active={active === 1}
                        onPress={() => setActive(1)}
                    />
                    <NavItem
                        label="فحص التفاعلات"
                        icon={<MaterialCommunityIcons name="clipboard-plus-outline" size={22} />}
                        active={active === 2}
                        onPress={() => setActive(2)}
                    />
                    <NavItem
                        label="حسابي"
                        icon={<Ionicons name="person-outline" size={22} />}
                        active={active === 3}
                        onPress={() => setActive(3)}
                    />
                </View>
            </View>

            {/* Home Indicator */}
            <View style={styles.homeIndicator} />
        </View>
    );
}

/* Bottom Nav Item */
function NavItem({ label, icon, active, onPress }: { label: string; icon: React.ReactElement<any>; active: boolean; onPress: () => void }) {
    return (
        <TouchableOpacity style={styles.navItem} activeOpacity={0.7} onPress={onPress}>
            <View style={styles.navIcon}>{React.cloneElement(icon, { color: active ? '#007AC2' : '#9CA3AF' })}</View>
            <Text style={[styles.navLabel, active && { color: '#007AC2', fontWeight: '700' }]}>{label}</Text>
            <View style={[styles.navUnderline, active ? { opacity: 1 } : { opacity: 0 }]} />
        </TouchableOpacity>
    );
}

/* Styles */
const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F4F7F9',
        alignItems: 'center',
    },
    title: {
        marginTop: scale(100),
        fontSize: 24,
        fontWeight: 'bold',
        color: '#007AC2',
    },
    vitalsBox: {
        flexDirection: 'row',
        backgroundColor: '#007AC2',
        borderRadius: 12,
        marginTop: scale(16),
        padding: 16,
        width: '90%',
        alignItems: 'center',
    },
    vitalsImage: {
        width: scale(60),
        height: scale(60),
        marginRight: 16,
    },
    vitalsInfo: {
        flex: 1,
    },
    vitalsTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    vitalsStatus: { color: '#fff', marginTop: 4 },
    vitalsValues: { flexDirection: 'row', marginTop: 8, justifyContent: 'space-between' },
    valueText: { color: '#fff', fontWeight: '700' },
    addInfoBox: {
        marginTop: scale(24),
        width: '90%',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 8,
    },
    pillWrapper: { flexDirection: 'row', marginBottom: 16 },
    pill: {
        borderWidth: 1,
        borderColor: '#007AC2',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 8,
    },
    pillActive: {
        backgroundColor: '#007AC2',
    },
    pillText: { color: '#007AC2', fontWeight: '700' },
    pillTextActive: { color: '#fff', fontWeight: '700' },
    inputFields: { marginBottom: 16 },
    input: {
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 8,
    },
    moreDetails: { color: '#007AC2', fontWeight: '700' },

    /* Decorations */
    topCircleBig: { position: 'absolute', top: -scale(90), left: -scale(140), width: scale(240), height: scale(240), borderRadius: scale(120), backgroundColor: '#007AC2' },
    topCircleSmall: { position: 'absolute', top: -scale(120), left: scale(20), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: '#007bc287', opacity: 0.9 },
    bottomCircleBig: { position: 'absolute', right: -scale(20), bottom: -scale(60), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: '#007bc287', opacity: 0.9 },
    bottomCircleSmall: { position: 'absolute', right: -scale(90), bottom: -scale(10), width: scale(180), height: scale(180), borderRadius: scale(90), backgroundColor: '#007AC2' },

    /* Bottom Nav */
    bottomNavWrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
    bottomNav: { height: scale(64), flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: scale(12) },
    navItem: { alignItems: 'center', justifyContent: 'center', flex: 1 },
    navIcon: { marginBottom: 4 },
    navLabel: { fontSize: 12, color: '#9CA3AF' },
    navUnderline: { marginTop: 4, width: scale(48), height: 3, borderRadius: 3, backgroundColor: '#007AC2' },

    /* Home Indicator */
    homeIndicator: { position: 'absolute', bottom: scale(4), alignSelf: 'center', width: scale(140), height: scale(5), borderRadius: scale(3), backgroundColor: '#D1D5DB' },
});
