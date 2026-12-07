import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { Text, View, ActivityIndicator } from 'react-native';
import { supabase } from '../../supabase';

export default function TabsLayout() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getRole() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data } = await supabase.from('users').select('role').eq('id', user.id).single();
          if (data) setRole(data.role);
        }
      } catch (error) {
        console.log("Error fetching role:", error);
      } finally {
        setLoading(false);
      }
    }
    getRole();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#1e40af" />
      </View>
    );
  }

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#1e40af' }}>
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          href: (role === 'ADMIN' || role === 'SUPER_ADMIN') ? '/superadmin-portal/dashboard' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>🏢</Text>,
        }}
      />
      <Tabs.Screen
        name="landlord"
        options={{
          title: 'Landlord',
          href: role === 'LANDLORD' ? '/landlord' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="tenant"
        options={{
          title: 'Tenant',
          href: role === 'TENANT' ? '/tenant' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>📱</Text>,
        }}
      />
    </Tabs>
  );
}