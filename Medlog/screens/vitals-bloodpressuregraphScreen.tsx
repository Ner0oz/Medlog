import React, { useState, useCallback } from "react";
import {
  View, Text, StyleSheet, SafeAreaView, StatusBar,
  ActivityIndicator, Dimensions, TouchableOpacity
} from "react-native";
import { useRouter, useFocusEffect, useLocalSearchParams } from "expo-router";
import { LineChart } from "react-native-gifted-charts";
import { Ionicons } from "@expo/vector-icons";
import TopBar from "../components/TopBar";
import { VitalsService } from "../services/vitals";
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";

const BG = "#F7FAFC";
const SCREEN_WIDTH = Dimensions.get("window").width;
type TimeRange = 'week' | 'month' | 'year';

export default function VitalsBloodPressureGraphScreen() {
  const router = useRouter();
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

  const [loading, setLoading] = useState(true);
  const [sysData, setSysData] = useState<any[]>([]);
  const [diaData, setDiaData] = useState<any[]>([]);
  
  // --- NEW STATE FOR LAST READING ---
  const [latestSys, setLatestSys] = useState<number | null>(null);
  const [latestDia, setLatestDia] = useState<number | null>(null);

  const [range, setRange] = useState<TimeRange>('week');
  const [currentDate, setCurrentDate] = useState(new Date());


  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [range, currentDate, subjectIdFromRoute])
  );

  // --- NAVIGATION HELPER ---
  const changePeriod = (direction: -1 | 1) => {
    const newDate = new Date(currentDate);
    if (range === 'week') newDate.setDate(newDate.getDate() + (direction * 7));
    if (range === 'month') newDate.setMonth(newDate.getMonth() + direction);
    if (range === 'year') newDate.setFullYear(newDate.getFullYear() + direction);
    setCurrentDate(newDate);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const sid = subjectIdFromRoute || (await getSelfSubjectIdCached());
      if (!sid) { 
          setSysData([]); setDiaData([]); 
          setLatestSys(null); setLatestDia(null);
          return; 
      }

      const allVitals: any[] = await VitalsService.getVitalsBySubject(sid);
      
      // 1. Determine Start & End Dates based on currentDate
      const start = new Date(currentDate);
      const end = new Date(currentDate);

      if (range === 'week') {
        start.setDate(currentDate.getDate() - currentDate.getDay());
        start.setHours(0, 0, 0, 0);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
      } else if (range === 'month') {
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setMonth(start.getMonth() + 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
      } else if (range === 'year') {
        start.setMonth(0, 1);
        start.setHours(0, 0, 0, 0);
        end.setFullYear(start.getFullYear() + 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
      }

      // 2. Filter Data within this window
      let bpLogs = allVitals
        .filter((v) => v.type === 'BloodPressure')
        .filter((v) => {
            const d = new Date(v.recordedAt);
            return d >= start && d <= end;
        })
        .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

      // --- NEW: SET LATEST READING ---
      if (bpLogs.length > 0) {
        const last = bpLogs[bpLogs.length - 1];
        setLatestSys(last.value1);
        setLatestDia(last.value2);
      } else {
        setLatestSys(null);
        setLatestDia(null);
      }

      // 3. Group & Average Data
      const data = groupDataByRange(bpLogs, range, start);

      setSysData(data.map(d => ({ ...d, value: d.sys, dataPointText: d.sys > 0 ? String(d.sys) : '' })));
      setDiaData(data.map(d => ({ value: d.dia, dataPointText: d.dia > 0 ? String(d.dia) : '' })));

    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const groupDataByRange = (logs: any[], range: TimeRange, startDate: Date) => {
    const dataPoints: any[] = [];
    const daysAr = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

    if (range === 'week') {
        for (let i = 0; i < 7; i++) {
            const d = new Date(startDate);
            d.setDate(d.getDate() + i);
            
            const dailyLogs = logs.filter(l => {
                const ld = new Date(l.recordedAt);
                return ld.getDate() === d.getDate() && ld.getMonth() === d.getMonth();
            });

            if (dailyLogs.length > 0) {
                const avgSys = dailyLogs.reduce((sum, item) => sum + item.value1, 0) / dailyLogs.length;
                const avgDia = dailyLogs.reduce((sum, item) => sum + item.value2, 0) / dailyLogs.length;
                dataPoints.push({
                    sys: Math.round(avgSys),
                    dia: Math.round(avgDia),
                    label: daysAr[i],
                    labelTextStyle: { color: 'gray', fontSize: 10 }
                });
            } else {
                 dataPoints.push({ sys: 0, dia: 0, label: daysAr[i], hideDataPoint: true }); 
            }
        }
    } 
    else if (range === 'month') {
        const daysInMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= daysInMonth; i++) {
            const dailyLogs = logs.filter(l => new Date(l.recordedAt).getDate() === i);
            if (dailyLogs.length > 0) {
                const avgSys = dailyLogs.reduce((sum, item) => sum + item.value1, 0) / dailyLogs.length;
                const avgDia = dailyLogs.reduce((sum, item) => sum + item.value2, 0) / dailyLogs.length;
                dataPoints.push({
                    sys: Math.round(avgSys),
                    dia: Math.round(avgDia),
                    label: String(i),
                    labelTextStyle: { color: 'gray', fontSize: 9 }
                });
            } else {
                 // Optional: Push 0 for empty days or skip
            }
        }
        if(dataPoints.length === 0) return [];
    } 
    else if (range === 'year') {
        for (let i = 0; i < 12; i++) {
            const monthlyLogs = logs.filter(l => new Date(l.recordedAt).getMonth() === i);
            if (monthlyLogs.length > 0) {
                const avgSys = monthlyLogs.reduce((sum, item) => sum + item.value1, 0) / monthlyLogs.length;
                const avgDia = monthlyLogs.reduce((sum, item) => sum + item.value2, 0) / monthlyLogs.length;
                dataPoints.push({
                    sys: Math.round(avgSys),
                    dia: Math.round(avgDia),
                    label: monthsAr[i],
                    labelTextStyle: { color: 'gray', width: 40, fontSize: 10 }
                });
            } else {
                dataPoints.push({ sys: 0, dia: 0, label: monthsAr[i], hideDataPoint: true });
            }
        }
    }
    return dataPoints;
  };

  const getHeaderText = () => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    
    if (range === 'year') return `${y}`;
    if (range === 'month') return `${monthsAr[m]} ${y}`;
    
    // Week: "24 Nov - 30 Nov"
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return `${start.getDate()} ${monthsAr[start.getMonth()]} - ${end.getDate()} ${monthsAr[end.getMonth()]}`;
  }

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={BG} barStyle="dark-content" />
      <TopBar title="مخطط ضغط الدم" onBack={() => router.back()} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.backgroundDecorations}>
          <View style={styles.bottomCircleBig} />
          <View style={styles.bottomCircleSmall} />
        </View>

        <View style={styles.content}>
            {/* 1. Filter Tabs */}
            <View style={styles.filterContainer}>
                <FilterTab label="أسبوع" active={range === 'week'} onPress={() => setRange('week')} />
                <FilterTab label="شهر" active={range === 'month'} onPress={() => setRange('month')} />
                <FilterTab label="سنة" active={range === 'year'} onPress={() => setRange('year')} />
            </View>

            {/* 2. Date Navigation Header */}
            <View style={styles.dateNav}>
                <TouchableOpacity onPress={() => changePeriod(-1)} style={styles.navBtn}>
                    <Ionicons name="chevron-forward" size={20} color="#374151" />
                </TouchableOpacity>
                <Text style={styles.dateText}>{getHeaderText()}</Text>
                <TouchableOpacity onPress={() => changePeriod(1)} style={styles.navBtn}>
                    <Ionicons name="chevron-back" size={20} color="#374151" />
                </TouchableOpacity>
            </View>

          {loading ? (
            <ActivityIndicator size="large" color="#007AC2" style={{marginTop: 20}} />
          ) : sysData.length === 0 || sysData.every(d => d.value === 0) ? (
             <View style={styles.emptyState}>
                <Text style={styles.emptyText}>لا توجد قراءات في هذه الفترة</Text>
             </View>
          ) : (
            <>
               {/* --- NEW: LAST READING SECTION --- */}
               <View style={styles.headerBox}>
                  <Text style={styles.headerTitle}>آخر قراءة</Text>
                  <Text style={styles.headerValue}>
                     {latestSys ?? '--'}/{latestDia ?? '--'} <Text style={styles.unit}>mmHg</Text>
                  </Text>
               </View>

               {/* Legend */}
               <View style={styles.legend}>
                    <View style={styles.legendItem}>
                        <View style={[styles.dot, {backgroundColor: '#007AC2'}]} />
                        <Text style={styles.legendText}>SYS (انقباضي)</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.dot, {backgroundColor: '#EF4444'}]} />
                        <Text style={styles.legendText}>DIA (انبساطي)</Text>
                    </View>
               </View>

              {/* Chart */}
              <View style={styles.graphContainer}>
                {/* Added a wrapper View with overflow: 'hidden' to clip the chart */}
                <View style={{ overflow: 'hidden', width: SCREEN_WIDTH - 60, borderRadius: 16 }}>
                    <LineChart
                        data={sysData}
                        data2={diaData}
                        color="#007AC2"
                        color2="#EF4444"
                        thickness={3}
                        dataPointsColor="#007AC2"
                        dataPointsColor2="#EF4444"
                        yAxisTextStyle={{color: 'gray'}}
                        // Apply rotation logic only for 'year' filter
                        rotateLabel={range === 'year'}
                        xAxisLabelTextStyle={{
                            color: 'gray', 
                            fontSize: 10,
                            transform: range === 'year' ? [{rotate: '-45deg'}] : undefined 
                        }}
                        xAxisLabelsHeight={range === 'year' ? 35 : undefined}
                        noOfSections={5}
                        width={SCREEN_WIDTH - 60}
                        spacing={range === 'year' ? 30 : 40}
                        initialSpacing={20}
                        isAnimated
                    />
                </View>
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

function FilterTab({ label, active, onPress }: { label: string, active: boolean, onPress: () => void }) {
    return (
        <TouchableOpacity style={[styles.filterTab, active && styles.filterTabActive]} onPress={onPress}>
            <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  safe: { flex: 1 },
  content: { padding: 20 },
  
  backgroundDecorations: { ...StyleSheet.absoluteFillObject, zIndex: -1 },
  bottomCircleBig: { position: "absolute", right: -20, bottom: -130, width: 200, height: 200, backgroundColor: "#007bc287", borderRadius: 100 },
  bottomCircleSmall: { position: "absolute", right: -90, bottom: -70, width: 180, height: 180, backgroundColor: "#007AC2", borderRadius: 100 },

  filterContainer: { flexDirection: 'row-reverse', backgroundColor: '#FFF', borderRadius: 12, padding: 4, marginBottom: 16, elevation: 2 },
  filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  filterTabActive: { backgroundColor: '#007AC2' },
  filterText: { color: '#6B7280', fontWeight: '600', fontSize: 13 },
  filterTextActive: { color: '#FFF', fontWeight: '700' },

  dateNav: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 1 },
  navBtn: { padding: 4 },
  dateText: { fontSize: 16, fontWeight: '700', color: '#111827' },

  // --- NEW HEADER STYLES ---
  headerBox: { marginBottom: 20, alignItems: 'flex-end' },
  headerTitle: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  headerValue: { fontSize: 32, fontWeight: '700', color: '#111827' },
  unit: { fontSize: 16, color: '#9CA3AF', fontWeight: '400' },

  legend: { flexDirection: 'row-reverse', gap: 16, marginBottom: 10, justifyContent: 'center' },
  legendItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '600', color: '#374151'},

  graphContainer: { backgroundColor: '#FFF', borderRadius: 16, paddingVertical: 20, paddingHorizontal: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, alignItems: 'center' },
  emptyState: { marginTop: 100, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#6B7280' }
});