import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../supabase';
import { Session } from '@supabase/supabase-js';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  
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
        fetchUserRole(session.user.id);
      } else {
        setRole(null);
        setIsLoading(false);
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

    async function fetchUserRole(userId: string) {
    const { data, error } = await supabase
      .from('users')
      .select('role, is_active') // <-- Fetch is_active
      .eq('id', userId)
      .single();

    if (data) {
      if (data.is_active === false) {
        // If the user is archived, force logout
        await supabase.auth.signOut();
        setSession(null);
        setRole(null);
        setIsLoading(false);
        return;
      }
      setRole(data.role);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';

    // 1. Handle the very first app load
    if (initialLoad) {
      if (!session) {
        router.replace('/auth/login');
      } else {
        routeBasedOnRole();
      }
      setInitialLoad(false);
      return;
    }

    // 2. If the user logs OUT while inside the app, kick them to login
    if (!session && !inAuthGroup) {
      router.replace('/auth/login');
    } 
    
    // 3. If the user logs IN, send them to their correct portal
    if (session && inAuthGroup) {
      routeBasedOnRole();
    }

    // CRITICAL FIX: If session exists and they are NOT in the auth group, 
    // we do ABSOLUTELY NOTHING. We let them navigate freely inside the app.
  }, [session, role, segments, isLoading, initialLoad]);

  function routeBasedOnRole() {
    switch (role) {
      case 'TENANT':
        router.replace('/(tabs)/tenant');
        break;
      case 'LANDLORD':
        router.replace('/(tabs)/landlord');
        break;
      case 'SUPER_ADMIN':
        router.replace('/(tabs)/super-admin');
        break;
      case 'ADMIN':
      default:
        router.replace('/(tabs)/admin');
        break;
    }
  }

  if (isLoading) return null;

  return (
    <>
      <Slot />
      <StatusBar style="auto" />
    </>
  );
}