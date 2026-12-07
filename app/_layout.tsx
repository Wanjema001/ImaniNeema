import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text } from 'react-native';
import { supabase } from '../supabase';
import { Session } from '@supabase/supabase-js';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchUserRole(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        setIsLoading(true);
        fetchUserRole(session.user.id);
      } else {
        setRole(null);
        setIsFirstLogin(false);
        setIsLoading(false);
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  async function fetchUserRole(userId: string) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role, is_first_login')
        .eq('id', userId)
        .single();

      if (data) {
        setRole(data.role);
        setIsFirstLogin(data.is_first_login || false);
      }
    } catch (e) {
      console.log("Error:", e);
    } finally {
      setIsLoading(false);
    }
  }

  // 1. Loading Screen
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={{ color: '#fff', marginTop: 10 }}>Verifying Access...</Text>
      </View>
    );
  }

  const inAuthGroup = segments[0] === 'auth';
  const isForcePasswordRoute = segments[0] === 'auth' && segments[1] === 'force-password';
  const inSuperAdminGroup = segments[0] === 'superadmin-portal';

  // 2. If not logged in, force login
  if (!session && !inAuthGroup) {
    return <Redirect href="/auth/login" />;
  }

  // 3. If logged in AND it's their first time, force password change
  if (session && isFirstLogin && !isForcePasswordRoute) {
    return <Redirect href="/auth/force-password" />;
  }

  // 4. If they are already on the force-password screen, let them stay there
  if (session && isFirstLogin && isForcePasswordRoute) {
    return (
      <>
        <Slot />
        <StatusBar style="auto" />
      </>
    );
  }

  // 5. If logged in, NOT first login, and on the login screen, route based on role
  if (session && !isFirstLogin && inAuthGroup) {
    if (role === 'SUPER_ADMIN') {
      return <Redirect href="/superadmin-portal/dashboard" />;
    } else if (role === 'TENANT') {
      return <Redirect href="/(tabs)/tenant" />;
    } else if (role === 'LANDLORD') {
      return <Redirect href="/(tabs)/landlord" />;
    } else {
      return <Redirect href="/(tabs)/admin" />;
    }
  }

  // 6. THE FIX: If already in Super Admin group, do NOT redirect again. Just render.
  if (session && role === 'SUPER_ADMIN' && inSuperAdminGroup) {
    return (
      <>
        <Slot />
        <StatusBar style="light" />
      </>
    );
  }

  // 7. If Super Admin but NOT in the group yet, redirect once
  if (session && role === 'SUPER_ADMIN' && !inSuperAdminGroup && !isFirstLogin) {
    return <Redirect href="/superadmin-portal/dashboard" />;
  }

  // 8. Render normally
  return (
    <>
      <Slot />
      <StatusBar style="auto" />
    </>
  );
}