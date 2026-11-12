import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { supabase } from '../../supabase';

export default function TabsLayout() {
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    async function getRole() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('users').select('role').eq('id', user.id).single();
        if (data) setRole(data.role);
      }
    }
    getRole();
  }, []);

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#1e40af' }}>
      
      {/* Only show Admin tab if the user is ADMIN or SUPER_ADMIN */}
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          href: (role === 'ADMIN' || role === 'SUPER_ADMIN') ? '/admin' : null, // null hides the tab
          tabBarIcon: ({ color }) => <Text style={{ color }}>🏢</Text>,
        }}
      />

      {/* Only show Landlord tab if the user is LANDLORD */}
      <Tabs.Screen
        name="landlord"
        options={{
          title: 'Landlord',
          href: role === 'LANDLORD' ? '/landlord' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>🏠</Text>,
        }}
      />

      {/* Only show Tenant tab if the user is TENANT */}
      <Tabs.Screen
        name="tenant"
        options={{
          title: 'Tenant',
          href: role === 'TENANT' ? '/tenant' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>📱</Text>,
        }}
      />

      {/* Only show Super tab if the user is SUPER_ADMIN */}
      <Tabs.Screen
        name="super-admin"
        options={{
          title: 'Super',
          href: role === 'SUPER_ADMIN' ? '/super-admin' : null,
          tabBarIcon: ({ color }) => <Text style={{ color }}>👑</Text>,
        }}
      />

    </Tabs>
  );
}