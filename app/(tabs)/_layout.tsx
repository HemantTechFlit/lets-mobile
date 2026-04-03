import { AppColors } from "@/constants/colors";
import { Tabs } from "expo-router";
import { Bot, Calendar, Clock, FileText, Video } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";

export default function TabLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AppColors.primary,
        tabBarInactiveTintColor: "#6A7183",
        tabBarLabelStyle: {
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="schedule/index"
        options={{
          title: t("tabs.schedule"),
          tabBarIcon: ({ color, size }) => <FileText size={20} color={color} />,
        }}
      />

      <Tabs.Screen
        name="bot/index"
        options={{
          title: t("tabs.bot"),
          tabBarIcon: ({ color, size }) => <Bot size={20} color={color} />,
        }}
      />

      <Tabs.Screen
        name="attendance/index"
        options={{
          title: t("tabs.attendance"),
          tabBarIcon: ({ color, size }) => <Clock size={20} color={color} />,
        }}
      />

      <Tabs.Screen
        name="videos/index"
        options={{
          title: t("tabs.videos"),
          tabBarIcon: ({ color, size }) => <Video size={20} color={color} />,
        }}
      />

      <Tabs.Screen
        name="leave/index"
        options={{
          title: t("tabs.leave"),
          tabBarIcon: ({ color, size }) => <Calendar size={20} color={color} />,
        }}
      />
    </Tabs>
  );
}
