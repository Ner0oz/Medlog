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

export default function VitalsGlucoseGraphScreen() {
  const router = useRouter();
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<any[]>([]);
  const [latestValue, setLatestValue] = useState<number | null>(null);
  const [range, setRange] = useState<TimeRange>('week');
  const [currentDate, setCurrentDate] = useState(new Date());


  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [range, currentDate, subjectIdFromRoute])
  );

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
      if (!sid) { setChartData([]); setLatestValue(null); return; }

      const allVitals: any[] = await VitalsService.getVitalsBySubject(sid);
      
      // Define Start/End based on currentDate & Range
      const start = new Date(currentDate);
      const end = new Date(currentDate);

      if (range === 'week') {
        start.setDate(currentDate.getDate() - currentDate.getDay()); // Sunday
        start.setHours(0, 0, 0, 0);
        end.setDate(start.getDate() + 6); // Saturday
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

      // Filter & Sort
      let glucoseLogs = allVitals
        .filter((v) => v.type === 'BloodSugar')
        .filter((v) => {
            const d = new Date(v.recordedAt);
            return d >= start && d <= end;
        })
        .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

      if (glucoseLogs.length > 0) {
        setLatestValue(glucoseLogs[glucoseLogs.length - 1].value1);
      } else {
        setLatestValue(null);
      }

      const data = groupDataByRange(glucoseLogs, range, start);
      setChartData(data);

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
                const avg = dailyLogs.reduce((sum, item) => sum + item.value1, 0) / dailyLogs.length;
                dataPoints.push({
                    value: Math.round(avg),
                    label: daysAr[i],
                    dataPointText: String(Math.round(avg)),
                    labelTextStyle: { color: 'gray', width: 30, fontSize: 10 }
                });
            } else {
                 dataPoints.push({ value: 0, label: daysAr[i], hideDataPoint: true, showStrip: false }); 
            }
        }
    } 
    else if (range === 'month') {
        const daysInMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= daysInMonth; i++) {
            const dailyLogs = logs.filter(l => new Date(l.recordedAt).getDate() === i);
            if (dailyLogs.length > 0) {
                const avg = dailyLogs.reduce((sum, item) => sum + item.value1, 0) / dailyLogs.length;
                dataPoints.push({
                    value: Math.round(avg),
                    label: String(i),
                    dataPointText: String(Math.round(avg)),
                    labelTextStyle: { color: 'gray', fontSize: 9 }
                });
            } else {
                 // Optional: Push 0 for empty days
            }
        }
        if(dataPoints.length === 0) return [];
    } 
    else if (range === 'year') {
        for (let i = 0; i < 12; i++) {
            const monthlyLogs = logs.filter(l => new Date(l.recordedAt).getMonth() === i);
            if (monthlyLogs.length > 0) {
                const avg = monthlyLogs.reduce((sum, item) => sum + item.value1, 0) / monthlyLogs.length;
                dataPoints.push({
                    value: Math.round(avg),
                    label: monthsAr[i],
                    dataPointText: String(Math.round(avg)),
                    labelTextStyle: { color: 'gray', width: 30, fontSize: 10 }
                });
            } else {
                dataPoints.push({ value: 0, label: monthsAr[i], hideDataPoint: true });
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
    
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return `${start.getDate()} ${monthsAr[start.getMonth()]} - ${end.getDate()} ${monthsAr[end.getMonth()]}`;
  }

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={BG} barStyle="dark-content" />
      <TopBar title="مخطط السكر" onBack={() => router.back()} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.backgroundDecorations}>
          <View style={styles.bottomCircleBig} />
          <View style={styles.bottomCircleSmall} />
        </View>

        <View style={styles.content}>
            <View style={styles.filterContainer}>
                <FilterTab label="أسبوع" active={range === 'week'} onPress={() => setRange('week')} />
                <FilterTab label="شهر" active={range === 'month'} onPress={() => setRange('month')} />
                <FilterTab label="سنة" active={range === 'year'} onPress={() => setRange('year')} />
            </View>

            {/* Date Navigation Header */}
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
            <ActivityIndicator size="large" color="#007AC2" style={{marginTop: 50}} />
          ) : chartData.length === 0 || chartData.every(d => d.value === 0) ? (
             <View style={styles.emptyState}>
                <Text style={styles.emptyText}>لا توجد قراءات في هذه الفترة</Text>
             </View>
          ) : (
            <>
              <View style={styles.headerBox}>
                <Text style={styles.headerTitle}>آخر قراءة</Text>
                <Text style={styles.headerValue}>{latestValue ?? '--'} <Text style={styles.unit}>mg/dL</Text></Text>
              </View>

              <View style={styles.graphContainer}>
                {/* Added wrapper with overflow hidden to clip chart lines */}
                <View style={{ overflow: 'hidden', width: SCREEN_WIDTH - 60, borderRadius: 16 }}>
                    <LineChart
                    data={chartData}
                    color="#D97706"
                    thickness={3}
                    dataPointsColor="#D97706"
                    startFillColor="rgba(217, 119, 6, 0.3)"
                    endFillColor="rgba(217, 119, 6, 0.01)"
                    startOpacity={0.9}
                    endOpacity={0.2}
                    areaChart
                    yAxisTextStyle={{color: 'gray'}}
                    // Apply rotation logic only for 'year' filter
                    rotateLabel={range === 'year'}
                    xAxisLabelTextStyle={{
                        color: 'gray', 
                        fontSize: 10,
                        transform: range === 'year' ? [{rotate: '-45deg'}] : undefined 
                    }}
                    xAxisLabelsHeight={range === 'year' ? 35 : undefined}
                    noOfSections={4}
                    width={SCREEN_WIDTH - 60}
                    spacing={range === 'month' ? 20 : (range === 'year' ? 30 : 45)}
                    initialSpacing={10}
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

  filterContainer: { flexDirection: 'row-reverse', backgroundColor: '#FFF', borderRadius: 12, padding: 4, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4 },
  filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  filterTabActive: { backgroundColor: '#007AC2' },
  filterText: { color: '#6B7280', fontWeight: '600', fontSize: 13 },
  filterTextActive: { color: '#FFF', fontWeight: '700' },

  dateNav: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 1 },
  navBtn: { padding: 4 },
  dateText: { fontSize: 16, fontWeight: '700', color: '#111827' },

  headerBox: { marginBottom: 30, alignItems: 'flex-end' },
  headerTitle: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  headerValue: { fontSize: 32, fontWeight: '700', color: '#111827' },
  unit: { fontSize: 16, color: '#9CA3AF', fontWeight: '400' },

  graphContainer: { backgroundColor: '#FFF', borderRadius: 16, paddingVertical: 20, paddingHorizontal: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, alignItems: 'center' },
  emptyState: { marginTop: 100, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#6B7280' }
});