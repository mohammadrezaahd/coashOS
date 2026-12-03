import type { PropsWithChildren, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/tokens";
export const palette = colors.dark;
export function Screen({ children }: PropsWithChildren) {
  return <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 36, gap: spacing.lg }}>{children}</ScrollView>;
}
export function Heading({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return <View style={styles.heading}><View style={{ flex: 1, gap: 4 }}><Text style={styles.title}>{title}</Text>{subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}</View>{right}</View>;
}
export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}
export function Label({ children }: PropsWithChildren) { return <Text style={styles.label}>{children}</Text>; }
export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; multiline?: boolean; keyboardType?: "default" | "numeric" | "decimal-pad" }) {
  return <View style={{ gap: 7 }}><Label>{label}</Label><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={palette.muted} multiline={multiline} keyboardType={keyboardType} style={[styles.input, multiline && { minHeight: 90, textAlignVertical: "top" }]} /></View>;
}
export function Action({ title, onPress, secondary, disabled }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable onPress={onPress} disabled={disabled} style={[styles.action, secondary && styles.secondary, disabled && { opacity: .45 }]}><Text style={[styles.actionText, secondary && { color: palette.text }]}>{title}</Text></Pressable>;
}
export function Muted({ children }: PropsWithChildren) { return <Text style={styles.muted}>{children}</Text>; }
export function SectionTitle({ children }: PropsWithChildren) { return <Text style={styles.sectionTitle}>{children}</Text>; }
const styles = StyleSheet.create({
 heading: { flexDirection: "row", alignItems: "center", gap: 12 },
 title: { color: palette.text, fontSize: 27, fontWeight: "800", letterSpacing: -.5 },
 sectionTitle: { color: palette.text, fontSize: 17, fontWeight: "700" },
 muted: { color: palette.muted, fontSize: 13, lineHeight: 19 },
 label: { color: palette.muted, fontSize: 12, fontWeight: "700" },
 card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
 input: { backgroundColor: palette.surfaceAlt, borderColor: palette.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 13, paddingVertical: 12, color: palette.text, fontSize: 15 },
 action: { backgroundColor: palette.primary, paddingHorizontal: 16, paddingVertical: 13, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
 secondary: { backgroundColor: palette.surfaceAlt, borderWidth: 1, borderColor: palette.border },
 actionText: { color: "#14221a", fontWeight: "800", fontSize: 14 }
});