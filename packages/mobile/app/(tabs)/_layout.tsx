import { Tabs } from "expo-router";
import { View, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

function TabIcon({
  focused,
  icon,
  iconFocused,
}: {
  focused: boolean;
  icon: IoniconsName;
  iconFocused: IoniconsName;
}) {
  return (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
      <Ionicons
        name={focused ? iconFocused : icon}
        size={21}
        color={focused ? "#fff" : "#4B5E7A"}
      />
    </View>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: "#2D7FF9",
    shadowColor: "#2D7FF9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0D1829",
          borderTopColor: "#1A2840",
          borderTopWidth: 1,
          height: Platform.OS === "ios" ? 80 : 64,
          paddingBottom: Platform.OS === "ios" ? 20 : 8,
          paddingTop: 8,
          elevation: 20,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.5,
          shadowRadius: 20,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="home-outline" iconFocused="home" />
          ),
        }}
      />
      <Tabs.Screen
        name="loads"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="pulse-outline" iconFocused="pulse" />
          ),
        }}
      />
      <Tabs.Screen
        name="my-loads"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="list-outline" iconFocused="list" />
          ),
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="car-outline" iconFocused="car" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="person-outline" iconFocused="person" />
          ),
        }}
      />
    </Tabs>
  );
}
