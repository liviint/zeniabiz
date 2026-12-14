import { Stack } from 'expo-router';

export default function CustomersStackLayout() {
    return (
        <Stack screenOptions={{
            headerShown: false, 
        }}>
            <Stack.Screen 
                name="index" 
                options={{ title: 'Business Overview' }} 
            />
            <Stack.Screen 
                name="branches/index" 
                options={{ title: 'Branches' }} 
            />

        </Stack>
    );
}