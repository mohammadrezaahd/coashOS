import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { initializeDatabase } from "@/storage/database";
import { colors } from "@/theme/tokens";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    initializeDatabase().then(() => setReady(true)).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Database initialization failed"));
  }, []);
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.dark.background, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.dark.primary} />{error ? null : null}</View>;
  return <><StatusBar style="light" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.dark.background } }}><Stack.Screen name="(tabs)" /><Stack.Screen name="course/new" options={{ presentation: "card" }} /><Stack.Screen name="course/[id]" /><Stack.Screen name="workout/[courseId]/[programId]" /></Stack></>;
}