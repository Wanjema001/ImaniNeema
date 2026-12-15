import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { Text, View, ActivityIndicator, useWindowDimensions } from 'react-native';
import { supabase } from '../../supabase';

export default function TabsLayout() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  useEffect(() => {
    async function getRole() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('users').select('role').eq('id', user.id).single();
        if (data) setRole(data.role);
      }
      setLoading(false);
    }
    getRole();
  }, []);

  return (
    <>
      <Tabs 
        screenOptions={{ 
          headerShown: false, 
          tabBarActiveTintColor: '#1e40af',
          tabBarStyle: isDesktop ? {
            maxWidth: 600,
            width: '100%',
            alignSelf: 'center',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            height: 65,
            paddingBottom: 10,
            paddingTop: 8,
            borderTopWidth: 1,
            borderColor: '#e2e8f0',
            backgroundColor: '#ffffff',
            elevation: 8,
          } : undefined
        }}
      >
        <Tabs.Screen
          name="admin"
          options={{
            title: 'Admin',
            href: role === 'ADMIN' ? '/admin' : null,
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🏢</Text>,
          }}
        />

        <Tabs.Screen
          name="landlord"
          options={{
            title: 'Landlord',
            href: role === 'LANDLORD' ? '/landlord' : null,
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🏠</Text>,
          }}
        />

        <Tabs.Screen
          name="tenant"
          options={{
            title: 'Tenant',
            href: role === 'TENANT' ? '/tenant' : null,
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📱</Text>,
          }}
        />
      </Tabs>

      {loading && (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', zIndex: 999 }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      )}
    </>
  );
}