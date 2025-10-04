// import React from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   SafeAreaView,
//   ScrollView,
// } from "react-native";
// import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

// export default function Medicalrecord() {
//   return (
//     <SafeAreaView style={styles.safe}>
//       <ScrollView contentContainerStyle={styles.container}>
//         {/* Top metrics */}
//         <View style={styles.metricsRow}>
//           <View style={styles.metricBox}>
//             <MaterialCommunityIcons
//               name="human-male-height"
//               size={28}
//               color="#007AFF"
//             />
//             <Text style={styles.metricLabel}>الطول</Text>
//             <Text style={styles.metricValue}>--</Text>
//           </View>
//           <View style={styles.metricBox}>
//             <Ionicons name="fitness" size={28} color="#007AFF" />
//             <Text style={styles.metricLabel}>الوزن</Text>
//             <Text style={styles.metricValue}>--</Text>
//           </View>
//           <View style={styles.metricBox}>
//             <Ionicons name="water" size={28} color="#007AFF" />
//             <Text style={styles.metricLabel}>فصيلة الدم</Text>
//             <Text style={styles.metricValue}>--</Text>
//           </View>
//         </View>

//         {/* Records section */}
//         <View style={styles.recordBox}>
//           <View style={styles.recordRow}>
//             <Text style={styles.recordText}>المؤشرات الحيوية</Text>
//             <MaterialCommunityIcons
//               name="heart-pulse"
//               size={24}
//               color="#007AFF"
//             />
//           </View>
//           <Ionicons
//             name="chevron-back"
//             size={20}
//             color="#007AFF"
//           />
//         </View>

//         <View style={styles.recordBox}>
//           <View style={styles.recordRow}>
//             <Text style={styles.recordText}>الأدوية</Text>
//             <MaterialCommunityIcons name="pill" size={24} color="#007AFF" />
//           </View>
//           <Ionicons
//             name="chevron-back"
//             size={20}
//             color="#007AFF"
//           />
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: {
//     flex: 1,
//     backgroundColor: "#F7FAFC",
//   },
//   container: {
//     padding: 16,
//   },
//   metricsRow: {
//     flexDirection: "row-reverse",
//     justifyContent: "space-between",
//     marginBottom: 20,
//   },
//   metricBox: {
//     flex: 1,
//     backgroundColor: "#fff",
//     marginHorizontal: 6,
//     borderRadius: 12,
//     alignItems: "center",
//     padding: 16,
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 2,
//   },
//   metricLabel: {
//     fontSize: 14,
//     color: "#333",
//     marginTop: 8,
//   },
//   metricValue: {
//     fontSize: 16,
//     fontWeight: "600",
//     marginTop: 4,
//     color: "#444",
//   },
//   recordBox: {
//     flexDirection: "row-reverse",
//     backgroundColor: "#fff",
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 12,
//     alignItems: "center",
//     justifyContent: "space-between",
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 2,
//   },
//   recordRow: {
//     flexDirection: "row-reverse",
//     alignItems: "center",
//     gap: 10,
//   },
//   recordText: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#007AFF",
//   },
// });
// screens/MedicalRecord.tsx
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

type Props = {
  onPressVitals: () => void;
  onPressMeds: () => void;
};

export default function MedicalRecord({ onPressVitals, onPressMeds }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top metrics */}
        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <MaterialCommunityIcons
              name="human-male-height"
              size={28}
              color="#007AFF"
            />
            <Text style={styles.metricLabel}>الطول</Text>
            <Text style={styles.metricValue}>--</Text>
          </View>

          <View style={styles.metricBox}>
            <Ionicons name="fitness" size={28} color="#007AFF" />
            <Text style={styles.metricLabel}>الوزن</Text>
            <Text style={styles.metricValue}>--</Text>
          </View>

          <View style={styles.metricBox}>
            <Ionicons name="water" size={28} color="#007AFF" />
            <Text style={styles.metricLabel}>فصيلة الدم</Text>
            <Text style={styles.metricValue}>--</Text>
          </View>
        </View>

        {/* المؤشرات الحيوية */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPressVitals}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="إدارة المؤشرات الحيوية"
          style={styles.recordBox}
        >
          <View style={styles.recordRow}>
            <Text style={styles.recordText}>المؤشرات الحيوية</Text>
            <MaterialCommunityIcons name="heart-pulse" size={24} color="#007AFF" />
          </View>
          <Ionicons name="chevron-back" size={20} color="#007AFF" />
        </TouchableOpacity>

        {/* الأدوية */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPressMeds}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="الأدوية"
          style={styles.recordBox}
        >
          <View style={styles.recordRow}>
            <Text style={styles.recordText}>الأدوية</Text>
            <MaterialCommunityIcons name="pill" size={24} color="#007AFF" />
          </View>
          <Ionicons name="chevron-back" size={20} color="#007AFF" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7FAFC" },
  container: { padding: 16 },
  metricsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  metricBox: {
    flex: 1,
    backgroundColor: "#fff",
    marginHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  metricLabel: { fontSize: 14, color: "#333", marginTop: 8 },
  metricValue: { fontSize: 16, fontWeight: "600", marginTop: 4, color: "#444" },
  recordBox: {
    flexDirection: "row-reverse",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  recordRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  recordText: { fontSize: 16, fontWeight: "600", color: "#007AFF" },
});
