import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as Label } from 'react-native-svg';
import type { Slot } from '../utils/readings';
import { colors } from './ui';

export type Series = { name: string; color: string };

const HEIGHT = 230;
// Browsers would fall back to a serif font inside a drawing.
const FONT = Platform.OS === 'web' ? 'system-ui' : undefined;
const PAD = { top: 24, right: 14, bottom: 28, left: 34 };

/** One line per series. Days without readings are skipped, never drawn as zero. */
export default function ReadingsChart({ slots, series, title }: { slots: Slot[]; series: Series[]; title: string }) {
  const [width, setWidth] = useState(0);
  const numbers = slots.flatMap((s) => s.values).filter((v): v is number => v !== null);
  const low = Math.floor((Math.min(...numbers) - 8) / 20) * 20;
  const high = Math.ceil((Math.max(...numbers) + 8) / 20) * 20;
  const step = high - low > 120 ? 40 : 20;
  const ticks = Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, i) => low + i * step);
  const x = (i: number) => PAD.left + 12 + (i / Math.max(1, slots.length - 1)) * (width - PAD.left - PAD.right - 24);
  const y = (v: number) => PAD.top + (1 - (v - low) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
  // A month has too many days to name each one.
  const every = slots.length > 12 ? 5 : slots.length > 7 ? 2 : 1;
  const filled = slots.filter((s) => s.values[0] !== null).length;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={title}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {ticks.map((v) => (
            <React.Fragment key={v}>
              <Line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke={colors.line} strokeWidth={1} />
              <Label fontFamily={FONT} x={PAD.left - 6} y={y(v) + 4} fontSize={12} fill={colors.quiet} textAnchor="end">{v}</Label>
            </React.Fragment>
          ))}
          {slots.map((s, i) => i % every === 0 && <Label fontFamily={FONT} key={s.label} x={x(i)} y={HEIGHT - 6} fontSize={12} fill={colors.quiet} textAnchor="middle">{s.label}</Label>)}
          {series.map((line, n) => {
            const points = slots.map((s, i) => ({ i, v: s.values[n] })).filter((p): p is { i: number; v: number } => p.v !== null);
            return (
              <React.Fragment key={line.name}>
                <Polyline points={points.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} fill="none" stroke={line.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {points.map((p) => <Circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={filled > 12 ? 3 : 5} fill={line.color} stroke="#fff" strokeWidth={2} />)}
                {filled <= 12 && points.map((p) => <Label fontFamily={FONT} key={p.i} x={x(p.i)} y={y(p.v) - 10} fontSize={12} fontWeight="700" fill={colors.text} textAnchor="middle">{p.v}</Label>)}
              </React.Fragment>
            );
          })}
        </Svg>
      )}
      {series.length > 1 && (
        <View style={styles.legend}>
          {series.map((s) => <View key={s.name} style={styles.key}><View style={[styles.line, { backgroundColor: s.color }]} /><Text style={styles.keyText}>{s.name}</Text></View>)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row-reverse', justifyContent: 'center', gap: 20, marginTop: 6 },
  key: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  line: { width: 16, height: 3, borderRadius: 2 },
  keyText: { fontSize: 14, color: colors.quiet },
});
