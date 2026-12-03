import { useFonts } from "expo-font";
import {
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import analytics from "@react-native-firebase/analytics";
import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";
import { BackHandler, ActivityIndicator, View } from "react-native";
import "react-native-reanimated";
import AppLockProvider from "../src/components/AppDataProvider/AppLockProvider";
import AppDataProvider from "../src/components/AppDataProvider/index";
import Header from "../src/components/header";
import ThemeProvider from "../src/components/ThemeProvider";
import ReduxProvider from "../src/store/ReduxProvider";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const router = useRouter();

 

  // Handle Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    analytics().setAnalyticsCollectionEnabled(!__DEV__);
  }, []);

  const [fontsLoaded] = useFonts({
        Poppins_400Regular,
        Poppins_500Medium,
        Poppins_600SemiBold,
        Poppins_700Bold,
    });

    if (!fontsLoaded) {
        return (
            <View style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
            }}>
                <ActivityIndicator />
            </View>
        );
    }

  return (
    <ReduxProvider>
      <ThemeProvider>
        <AppDataProvider>
            <AppLockProvider>
              <Stack>
                <Stack.Screen
                  name="(tabs)"
                  options={{
                    header: () => <Header />,
                  }}
                />

                <Stack.Screen
                  name="modal"
                  options={{
                    presentation: "modal",
                    title: "Modal",
                    header: () => <Header />,
                  }}
                />
              </Stack>
            </AppLockProvider>
        </AppDataProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}
