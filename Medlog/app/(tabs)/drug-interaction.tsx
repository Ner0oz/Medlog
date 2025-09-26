import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Dimensions, LayoutChangeEvent, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// 🔹 Define drug interactions with hardcoded severities
const interactionMap: Record<string, { drug: string; severity: { label: string; color: string } }[]> = {
    aa: [
        { drug: "cc", severity: { label: "Minor", color: "#4CAF50" } },
        { drug: "dd", severity: { label: "Moderate", color: "#FFA500" } },
    ],
    bb: [
        { drug: "cc", severity: { label: "Serious", color: "#DC2626" } },
    ],
    cc: [
        { drug: "aa", severity: { label: "Minor", color: "#4CAF50" } },
        { drug: "bb", severity: { label: "Serious", color: "#DC2626" } },
        { drug: "dd", severity: { label: "Moderate", color: "#FFA500" } },
    ],
    dd: [
        { drug: "aa", severity: { label: "Moderate", color: "#FFA500" } },
        { drug: "cc", severity: { label: "Moderate", color: "#FFA500" } },
    ],
};


// 🔹 Severity levels
const severities = [
    { label: "Minor", color: "#4CAF50" }, // green
    { label: "Moderate", color: "#FFA500" }, // orange
    { label: "Serious", color: "#DC2626" }, // red
];

export default function DrugInteraction() {
    const [active, setActive] = useState(2);
    const [drugs, setDrugs] = useState<string[]>([]);
    const [input, setInput] = useState("");
    const [inputHeight, setInputHeight] = useState(0); // 🔹 dynamic height of input

    // 🔹 Compute interactions when drugs change
    const interactions = useMemo(() => {
        const pairs: { drug1: string; drug2: string; severity: any; description: string }[] = [];

        for (let i = 0; i < drugs.length; i++) {
            for (let j = i + 1; j < drugs.length; j++) {
                const d1 = drugs[i].toLowerCase();
                const d2 = drugs[j].toLowerCase();

                const found = interactionMap[d1]?.find((x) => x.drug === d2);

                if (found) {
                    pairs.push({
                        drug1: drugs[i],
                        drug2: drugs[j],
                        severity: found.severity,
                        description: `قد يحدث تفاعل بين ${drugs[i]} و ${drugs[j]} مما قد يؤثر على فعالية الدواء أو يسبب أعراض جانبية.`,
                    });
                }
            }
        }

        return pairs;
    }, [drugs]);

    // 🔹 Called when input container height changes
    const onInputLayout = (event: LayoutChangeEvent) => {
        const { height } = event.nativeEvent.layout;
        setInputHeight(height + 8); // add some margin
    };

    return (
        <View style={styles.container}>
            {/* Decorative Circles */}
            <View style={styles.topCircleBig} />
            <View style={styles.topCircleSmall} />
            <View style={styles.bottomCircleBig} />
            <View style={styles.bottomCircleSmall} />

            {/* Input fixed at top */}
            <View style={styles.inputWrapper} onLayout={onInputLayout}>
                <View style={styles.inputContainer}>
                    <View style={styles.pillsWrapper}>
                        {drugs.map((drug, index) => (
                            <View key={index} style={styles.drugPill}>
                                <Text style={styles.drugText}>{drug}</Text>
                                <TouchableOpacity onPress={() => setDrugs(drugs.filter((_, i) => i !== index))}>
                                    <Text style={styles.deleteX}>×</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                        <TextInput
                            style={styles.inputField}
                            placeholder="أدخل اسم الدواء"
                            value={input}
                            placeholderTextColor={"#007AC2"}
                            textAlign='right'
                            onChangeText={setInput}
                            blurOnSubmit={true} // allows onSubmitEditing to trigger even in multiline
                            onSubmitEditing={() => {
                                if (input.trim() && !drugs.includes(input.trim())) {
                                    setDrugs([...drugs, input.trim()]);
                                    setInput("");
                                }
                            }}
                        />


                        <TouchableOpacity style={styles.cameraInside}>
                            <Ionicons name="camera-outline" size={28} color="#007AC2"/>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Scrollable cards below input */}
            <ScrollView
                style={[styles.cardsWrapper, { marginTop: inputHeight }]} // 🔹 dynamic top margin
                contentContainerStyle={{ paddingBottom: scale(120) }}
                showsVerticalScrollIndicator={false}
            >
                {drugs.length >= 2 ? (
                    interactions.length > 0 ? (
                        interactions.map((inter, idx) => (
                            <View key={idx} style={styles.card}>
                                <View style={styles.cardContent}>
                                    {/* Left section: drugs + icon + severity */}
                                    <View style={styles.leftSection}>
                                        <Text style={styles.drugName}>{inter.drug1}</Text>

                                        <View style={styles.iconSeverity}>
                                            <Ionicons name="swap-vertical-outline" size={52} color="#007AC2"  />
                                            <View style={[styles.severityBadge, { backgroundColor: inter.severity.color }]}>
                                                <Text style={styles.severityText}>{inter.severity.label}</Text>
                                            </View>
                                        </View>

                                        <Text style={styles.drugName}>{inter.drug2}</Text>
                                    </View>

                                    {/* Right section: description */}
                                    <View style={styles.rightSection}>
                                        <Text style={styles.description}>{inter.description}</Text>
                                    </View>
                                </View>
                            </View>

                        ))
                    ) : (
                        <Text style={{ color: "gray", textAlign: "center", marginTop: 20 }}>
                            لا يوجد أي تعارضات
                        </Text>
                    )
                ) : null}
            </ScrollView>

            {/* Home Indicator */}
            <View style={styles.homeIndicator} />
        </View>
    );

}


/* Styles */
const { width } = Dimensions.get("window");
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F4F7F9",
        alignItems: "center",
    },
    /* Decorations */
    topCircleBig: {
        position: "absolute",
        top: -scale(90),
        left: -scale(140),
        width: scale(240),
        height: scale(240),
        borderRadius: scale(120),
        backgroundColor: "#007AC2",
    },
    topCircleSmall: {
        position: "absolute",
        top: -scale(120),
        left: scale(20),
        width: scale(200),
        height: scale(200),
        borderRadius: scale(100),
        backgroundColor: "#007bc287",
        opacity: 0.9,
    },
    bottomCircleBig: {
        position: "absolute",
        right: -scale(20),
        bottom: -scale(60),
        width: scale(200),
        height: scale(200),
        borderRadius: scale(100),
        backgroundColor: "#007bc287",
        opacity: 0.9,
    },
    bottomCircleSmall: {
        position: "absolute",
        right: -scale(90),
        bottom: -scale(10),
        width: scale(180),
        height: scale(180),
        borderRadius: scale(90),
        backgroundColor: "#007AC2",
    },

    /* Input Field Fixed at Top */
    inputWrapper: {
        position: "absolute",
        top: scale(80),
        left: 16,
        right: 16,
        zIndex: 10,
    },
    inputContainer: {
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 8,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
    },
    pillsWrapper: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        flex: 1,
        position: "relative",
    },
    drugPill: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#e5e7eb",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginRight: 4,
        marginBottom: 4,
    },
    drugText: { marginRight: 4, fontSize: 14,},
    deleteX: { color: "red", fontWeight: "bold", fontSize: 14, },
    inputFieldWrapper: {
        flex: 1,
        position: "relative",
        justifyContent: "center",
    },
    inputField: {
        flex: 1,
        padding: 8,
        paddingRight: 44,
        minWidth: 80,
        textAlignVertical: "top",
    },
    cameraInside: {
        position: "absolute",
        right: 8,
        top: "50%",
        transform: [{ translateY: -18 }]
    },

    /* Interaction Cards */
    cardsWrapper: {
        flex: 1, // take available space
        width: "100%",
        paddingHorizontal: 16,
        paddingTop: scale(100), // pushes cards down (works even if pills grow bigger)
    },
    cardContent: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    leftSection: {
        alignItems: "flex-start",
        justifyContent: "center",
        width: "40%", // adjust as needed
    },
    iconSeverity: {
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 8,
    },
    rightSection: {
        width: "55%", // remaining space for description
    },
    card: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: "column", // card itself is column, content inside is row
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 8,
    },
    drugName: { fontWeight: "bold", fontSize: 32, textAlign: "left", width: "100%" },
    severityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    severityText: { color: "#fff", fontWeight: "700" },
    description: { fontSize: 14, color: "#4B5563" },

    /* Home Indicator */
    homeIndicator: {
        position: "absolute",
        bottom: scale(4),
        alignSelf: "center",
        width: scale(140),
        height: scale(5),
        borderRadius: scale(3),
        backgroundColor: "#D1D5DB",
    },
});
