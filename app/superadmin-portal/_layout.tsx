import { Stack } from 'expo-router';

export default function SuperAdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="staff" />
      <Stack.Screen name="properties" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="audit-logs" />
    </Stack>
  );
}