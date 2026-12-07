import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({ landlords: 0, admins: 0, properties: 0, arrears: 0 });
  const [loading, setLoading] = useState(true);

  async function fetchStats() {
    // Fetch counts in parallel
    const [landlords, admins, properties, ledgers] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'LANDLORD'),
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'ADMIN'),
      supabase.from('apartments').select('*', { count: 'exact', head: true }),
      supabase.from('tenant_ledgers').select('current_balance')
    ]);

    const totalArrears = ledgers.data?.reduce((sum, ledger) => sum + Number(ledger.current_balance), 0) || 0;

    setStats({
      landlords: landlords.count || 0,
      admins: admins.count || 0,
      properties: properties.count || 0,
      arrears: totalArrears
    });
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { fetchStats(); }, []));

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.sysText}>SYSTEM COMMAND CENTER</Text>
          <Text style={styles.title}>Super Admin</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics Grid */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>LANDLORDS</Text>
          <Text style={styles.metricValue}>{stats.landlords}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>OFFICE ADMINS</Text>
          <Text style={styles.metricValue}>{stats.admins}</Text>
        </View>
      </View>

      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>PROPERTIES</Text>
          <Text style={styles.metricValue}>{stats.properties}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>TOTAL ARREARS</Text>
          <Text style={[styles.metricValue, { color: '#ef4444' }]}>KSh {stats.arrears.toLocaleString()}</Text>
        </View>
      </View>

      {/* Modules */}
      <Text style={styles.sectionTitle}>Management Modules</Text>

      <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/superadmin-portal/staff')}>
        <Text style={styles.icon}>👥</Text>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>Staff Management</Text>
          <Text style={styles.actionDesc}>Create and manage Landlords & Admins</Text>
        </View>
      </TouchableOpacity>

            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/superadmin-portal/users')}>
        <Text style={styles.icon}>👥</Text>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>User Directory</Text>
          <Text style={styles.actionDesc}>View all users, reset passwords & deactivate</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/superadmin-portal/properties')}>
        <Text style={styles.icon}>🏢</Text>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>Property Assignment</Text>
          <Text style={styles.actionDesc}>Assign buildings to specific Landlords</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/superadmin-portal/payments')}>
        <Text style={styles.icon}>💵</Text>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>Global Payments</Text>
          <Text style={styles.actionDesc}>View all financial transactions</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/superadmin-portal/audit-logs')}>
        <Text style={styles.icon}>📜</Text>
        <View style={styles.actionTextContainer}>
          <Text style={styles.actionTitle}>System Audit Logs</Text>
          <Text style={styles.actionDesc}>Immutable history of every action</Text>
        </View>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, paddingTop: 60 },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30, borderBottomWidth: 1, borderBottomColor: '#1e293b', paddingBottom: 20 },
  sysText: { fontSize: 12, color: '#3b82f6', fontWeight: 'bold', letterSpacing: 2, marginBottom: 4 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  logoutButton: { backgroundColor: '#ef4444', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },

  metricsGrid: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  metricCard: { flex: 1, backgroundColor: '#1e293b', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#334155' },
  metricLabel: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 1, marginBottom: 8 },
  metricValue: { fontSize: 24, fontWeight: 'bold', color: '#fff' },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#e2e8f0', marginTop: 20, marginBottom: 16 },
  
  actionCard: { flexDirection: 'row', backgroundColor: '#1e293b', padding: 20, borderRadius: 16, marginBottom: 12, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  icon: { fontSize: 32, marginRight: 16 },
  actionTextContainer: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  actionDesc: { fontSize: 12, color: '#94a3b8' },
});