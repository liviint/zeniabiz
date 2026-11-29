import { Stack } from "expo-router";

export default function MpesaStackLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
            }}
        >
            {/* Integration overview */}
            <Stack.Screen
                name="index"
                options={{ title: "M-Pesa Integration" }}
            />

            {/* STK Push */}
            <Stack.Screen
                name="stk-push/index"
                options={{ title: "STK Push" }}
            />

            {/* Transactions */}
            <Stack.Screen
                name="transactions/index"
                options={{ title: "M-Pesa Transactions" }}
            />
            <Stack.Screen
                name="transactions/[id]"
                options={{ title: "Transaction Details" }}
            />

            {/* Integration settings */}
            <Stack.Screen
                name="settings/index"
                options={{ title: "M-Pesa Settings" }}
            />

            {/* Daraja credentials */}
            <Stack.Screen
                name="settings/credentials/add"
                options={{ title: "Add Credentials" }}
            />
            <Stack.Screen
                name="settings/credentials/[id]"
                options={{ title: "Edit Credentials" }}
            />

            {/* M-Pesa receiving accounts */}
            <Stack.Screen
                name="settings/accounts/add"
                options={{ title: "Add Receiving Account" }}
            />
            <Stack.Screen
                name="settings/accounts/[id]"
                options={{ title: "Edit Receiving Account" }}
            />
        </Stack>
    );
}