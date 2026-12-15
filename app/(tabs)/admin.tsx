import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, useWindowDimensions, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function AdminScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadTickets, setUnreadTickets] = useState(0);
  const [unreadMoveOuts, setUnreadMoveOuts] = useState(0);
  const [unreadPayments, setUnreadPayments] = useState(0);
  const [adminName, setAdminName] = useState('');

  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  async function fetchAdminProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('users').select('full_name').eq('id', user.id).single();
    if (data?.full_name) {
      // Avoid double "Admin Admin Grace" if full_name already starts with Admin
      const cleanName = data.full_name.replace(/^admin\s+/i, '');
      setAdminName(`Admin ${cleanName}`);
    }
  }

  async function fetchApartments() {
    const { data, error } = await supabase
      .from('apartments')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) setApartments(data);
    setLoading(false);
  }

  async function fetchUnreadPayments() {
    const { count } = await supabase.from('payment_submissions').select('*', { count: 'exact', head: true }).eq('status', 'PENDING');
    if (count !== null) setUnreadPayments(count);
  }

  async function fetchUnreadMoveOuts() {
    const { count } = await supabase.from('move_out_notices').select('*', { count: 'exact', head: true }).eq('is_read_by_admin', false);
    if (count !== null) setUnreadMoveOuts(count);
  }

  async function fetchUnreadCount() {
    const { count } = await supabase.from('maintenance_tickets').select('*', { count: 'exact', head: true }).eq('is_read_by_admin', false);
    if (count !== null) setUnreadTickets(count);
  }

  useFocusEffect(
    useCallback(() => {
      fetchAdminProfile();
      fetchApartments();
      fetchUnreadCount(); 
      fetchUnreadMoveOuts(); 
      fetchUnreadPayments(); 
    }, [])
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  const cardStyle = [
    styles.actionCard,
    isDesktop ? { flexBasis: '22%', minWidth: 200, maxWidth: 280 } : { flex: 1 }
  ];

  return (
    <ScrollView 
      style={styles.outerContainer} 
      contentContainerStyle={[styles.scrollContent, isDesktop && styles.desktopContent]}
      showsVerticalScrollIndicator={false}
    >
      
      {/* Top Header */}
      <View style={styles.topRow}>
        <View>
          <Text style={styles.headerGreeting}>Welcome back,</Text>
          <Text style={[styles.title, isDesktop && { fontSize: 32 }]}>{adminName || 'Office Admin'}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* FINANCE SECTION */}
      <Text style={styles.sectionTitle}>Financial Operations</Text>
      <View style={styles.gridRow}>
        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/water-billing')}>
          <View style={[styles.iconCircle, { backgroundColor: '#e0f2fe' }]}>
            <Text style={styles.gridIcon}>💧</Text>
          </View>
          <Text style={styles.gridText}>Water Billing</Text>
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/record-payment')}>
          <View style={[styles.iconCircle, { backgroundColor: '#dcfce7' }]}>
            <Text style={styles.gridIcon}>💵</Text>
          </View>
          <Text style={styles.gridText}>Record Payment</Text>
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/rent-reset')}>
          <View style={[styles.iconCircle, { backgroundColor: '#fef3c7' }]}>
            <Text style={styles.gridIcon}>📅</Text>
          </View>
          <Text style={styles.gridText}>Rent Reset</Text>
        </TouchableOpacity>
      </View>

      {/* OPERATIONS SECTION */}
      <Text style={styles.sectionTitle}>Daily Operations</Text>
      <View style={styles.gridRow}>
        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/verify-payments')}>
          <View style={[styles.iconCircle, { backgroundColor: '#f3e8ff' }]}>
            <Text style={styles.gridIcon}>✅</Text>
          </View>
          <Text style={styles.gridText}>Verify Payments</Text>
          {unreadPayments > 0 && (
            <View style={styles.badge}><Text style={styles.badgeText}>{unreadPayments}</Text></View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/maintenance')}>
          <View style={[styles.iconCircle, { backgroundColor: '#fee2e2' }]}>
            <Text style={styles.gridIcon}>🛠️</Text>
          </View>
          <Text style={styles.gridText}>Maintenance</Text>
          {unreadTickets > 0 && (
            <View style={styles.badge}><Text style={styles.badgeText}>{unreadTickets}</Text></View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/move-outs')}>
          <View style={[styles.iconCircle, { backgroundColor: '#ffedd5' }]}>
            <Text style={styles.gridIcon}>🚪</Text>
          </View>
          <Text style={styles.gridText}>Move-Outs</Text>
          {unreadMoveOuts > 0 && (
            <View style={styles.badge}><Text style={styles.badgeText}>{unreadMoveOuts}</Text></View>
          )}
        </TouchableOpacity>
      </View>

      {/* PROPERTY MANAGEMENT SECTION */}
      <Text style={styles.sectionTitle}>Property Management</Text>
      <View style={styles.gridRow}>
        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/add-apartment')}>
          <View style={[styles.iconCircle, { backgroundColor: '#e2e8f0' }]}>
            <Text style={styles.gridIcon}>🏢</Text>
          </View>
          <Text style={styles.gridText}>Add Property</Text>
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/tenants')}>
          <View style={[styles.iconCircle, { backgroundColor: '#e2e8f0' }]}>
            <Text style={styles.gridIcon}>👥</Text>
          </View>
          <Text style={styles.gridText}>Manage Tenants</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/moved-out')}>
          <View style={[styles.iconCircle, { backgroundColor: '#e2e8f0' }]}>
            <Text style={styles.gridIcon}>📁</Text>
          </View>
          <Text style={styles.gridText}>Archive</Text>
        </TouchableOpacity>

        <TouchableOpacity style={cardStyle} onPress={() => router.push('/admin/reports')}>
          <View style={[styles.iconCircle, { backgroundColor: '#e2e8f0' }]}>
            <Text style={styles.gridIcon}>📊</Text>
          </View>
          <Text style={styles.gridText}>Reports</Text>
        </TouchableOpacity>
      </View>

      {/* Execute Move-Outs Alert Button */}
      <TouchableOpacity style={styles.executeButton} onPress={() => router.push('/admin/move-outs')}>
        <Text style={styles.executeButtonText}>🔓 Execute Scheduled Move-Outs</Text>
      </TouchableOpacity>

      {/* Properties List */}
      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>My Properties</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 20 }} />
      ) : apartments.length === 0 ? (
        <Text style={styles.emptyText}>No apartments added yet.</Text>
      ) : (
        <View style={isDesktop ? styles.propertiesGridDesktop : undefined}>
          {apartments.map((item) => (
            <TouchableOpacity 
              key={item.id}
              style={[styles.propertyCard, isDesktop && { width: '48%' }]}
              onPress={() => {
                router.push({ 
                  pathname: '/admin/apartment-details', 
                  params: { id: item.id, name: item.building_name } 
                });
              }}
            >
              <View style={styles.propertyHeader}>
                <Text style={styles.propertyTitle}>{item.building_name}</Text>
                <Text style={styles.propertyArrow}>➔</Text>
              </View>
              <Text style={styles.propertySubtitle}>📍 {item.location}</Text>
              <View style={styles.propertyDivider} />
              <View style={styles.propertyRow}>
                <View>
                  <Text style={styles.propertyDetailLabel}>Rent Due</Text>
                  <Text style={styles.propertyDetailValue}>Day {item.rent_due_day}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.propertyDetailLabel}>Water Rate</Text>
                  <Text style={styles.propertyDetailValue}>KSh {item.water_rate_per_unit}/unit</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
      
      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { padding: 16, paddingTop: Platform.OS === 'web' ? 20 : 60 },
  desktopContent: { maxWidth: 1200, alignSelf: 'center', width: '100%', paddingHorizontal: 32, paddingTop: 32 },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerGreeting: { fontSize: 14, color: '#64748b', marginBottom: 4, fontWeight: '500' },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  logoutButton: { backgroundColor: '#fee2e2', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  logoutText: { color: '#dc2626', fontWeight: 'bold', fontSize: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#64748b', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },

  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 24 },
  actionCard: { 
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 20, 
    alignItems: 'center', 
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3, 
    position: 'relative' 
  },
  iconCircle: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  gridIcon: { fontSize: 24 },
  gridText: { fontSize: 13, fontWeight: '700', color: '#1e293b', textAlign: 'center' },
  executeButton: { backgroundColor: '#0f172a', marginTop: 8, paddingVertical: 16, borderRadius: 16, alignItems: 'center', elevation: 4 },
  executeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15, letterSpacing: 0.5 },
  badge: { position: 'absolute', top: 12, right: 12, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6, borderWidth: 2, borderColor: '#fff' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  
  propertiesGridDesktop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 20, fontSize: 15 },
  propertyCard: { backgroundColor: '#fff', padding: 20, borderRadius: 20, marginBottom: 16, elevation: 2, width: '100%' },
  propertyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  propertyTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  propertyArrow: { fontSize: 18, color: '#94a3b8', fontWeight: 'bold' },
  propertySubtitle: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  propertyDivider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 16 },
  propertyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  propertyDetailLabel: { fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', fontWeight: '600', marginBottom: 4 },
  propertyDetailValue: { fontSize: 15, color: '#1e293b', fontWeight: '700' },
});