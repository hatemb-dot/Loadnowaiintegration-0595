import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authClient } from "../lib/auth";
import { View, ActivityIndicator, StatusBar } from "react-native";
import { NewLoadAlert } from "../components/new-load-alert";
import { registerNotifications } from "../hooks/use-new-load-alert";
import * as Notifications from "expo-notifications";


const queryClient = new QueryClient();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inTabsGroup = segments[0] === "(tabs)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    } else if (session && (inAuthGroup || segments[0] === undefined)) {
      router.replace("/(tabs)/");
    }
  }, [session, isPending, segments]);

  if (isPending) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0f172a" }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    // Request notification permissions on startup
    registerNotifications();

    // Handle notification tap → navigate to loads screen
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      router.navigate("/(tabs)/loads");
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
        <AuthGuard>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="pricing"
              options={{
                presentation: "modal",
                animation: "slide_from_bottom",
              }}
            />
          </Stack>
        </AuthGuard>
        <NewLoadAlert />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
