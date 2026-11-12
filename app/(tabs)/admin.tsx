import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function AdminScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadTickets, setUnreadTickets] = useState(0);
  const [unreadMoveOuts, setUnreadMoveOuts] = useState(0);
  
  async function fetchApartments() {
    const { data, error } = await supabase
      .from('apartments')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) setApartments(data);
    setLoading(false);
  }

  async function checkAndProcessMoveOuts() {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // 1. Find notices that are APPROVED and whose date is today or in the past
    const { data: notices, error: fetchError } = await supabase
      .from('move_out_notices')
      .select('id, unit_id')
      .eq('status', 'APPROVED')
      .lte('move_out_date', today);

    if (fetchError) {
      Alert.alert('Error', fetchError.message);
      return;
    }

    if (notices && notices.length > 0) {
      let processedCount = 0;

      for (const notice of notices) {
        // 2. Get the tenant ID BEFORE we free the unit
        const { data: unitData } = await supabase
          .from('units')
          .select('tenant_id')
          .eq('id', notice.unit_id)
          .single();

        // 3. Free the unit (make it VACANT and remove tenant link)
        await supabase
          .from('units')
          .update({ occupancy_status: 'VACANT', tenant_id: null })
          .eq('id', notice.unit_id);

        // 4. Deactivate the tenant account (Archive them)
        if (unitData && unitData.tenant_id) {
          await supabase
            .from('users')
            .update({ is_active: false })
            .eq('id', unitData.tenant_id);
        }

        // 5. Mark notice as PROCESSED
        await supabase
          .from('move_out_notices')
          .update({ status: 'PROCESSED' })
          .eq('id', notice.id);
          
        processedCount++;
      }

      Alert.alert('Move-Outs Processed', `${processedCount} tenant(s) have been officially checked out and archived today.`);
      fetchApartments(); // Refresh dashboard
    } else {
      Alert.alert('No Move-Outs Today', 'There are no approved move-outs scheduled for today.');
    }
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
      fetchApartments();
      fetchUnreadCount(); 
      fetchUnreadMoveOuts(); 
    }, [])
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* Top Header */}
      <View style={styles.topRow}>
        <Text style={styles.title}>Admin Dashboard</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Grid */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.gridContainer}>
        
        <View style={styles.gridRow}>
          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/add-apartment')}>
            <Text style={styles.gridIcon}>🏢</Text>
            <Text style={styles.gridText}>Add Apartment</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/tenants')}>
            <Text style={styles.gridIcon}>👥</Text>
            <Text style={styles.gridText}>Manage Tenants</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.gridRow}>
          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/water-billing')}>
            <Text style={styles.gridIcon}>💧</Text>
            <Text style={styles.gridText}>Water Billing</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/record-payment')}>
            <Text style={styles.gridIcon}>💵</Text>
            <Text style={styles.gridText}>Record Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/rent-reset')}>
            <Text style={styles.gridIcon}>📅</Text>
            <Text style={styles.gridText}>Rent Reset</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.gridRow}>
          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/maintenance')}>
            <Text style={styles.gridIcon}>🛠️</Text>
            <Text style={styles.gridText}>Maintenance</Text>
            {unreadTickets > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{unreadTickets}</Text></View>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/admin/move-outs')}>
            <Text style={styles.gridIcon}>🚪</Text>
            <Text style={styles.gridText}>Move-Outs</Text>
            {unreadMoveOuts > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{unreadMoveOuts}</Text></View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Archive Button */}
      <TouchableOpacity style={styles.archiveButton} onPress={() => router.push('/admin/moved-out')}>
        <Text style={styles.archiveButtonText}>📁 View Moved-Out Tenants Archive</Text>
      </TouchableOpacity>

      {/* Execute Move-Outs Alert Button */}
      <TouchableOpacity style={styles.executeButton} onPress={checkAndProcessMoveOuts}>
        <Text style={styles.executeButtonText}>🔓 Execute Scheduled Move-Outs</Text>
      </TouchableOpacity>


      {/* Apartments List */}
      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>My Apartments</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 20 }} />
      ) : apartments.length === 0 ? (
        <Text style={styles.emptyText}>No apartments added yet.</Text>
      ) : (
        apartments.map((item) => (
          <TouchableOpacity 
            key={item.id}
            style={styles.card}
            onPress={() => {
              router.push({ 
                pathname: '/admin/apartment-details', 
                params: { id: item.id, name: item.building_name } 
              });
            }}
          >
            <Text style={styles.cardTitle}>{item.building_name}</Text>
            <Text style={styles.cardSubtitle}>📍 {item.location}</Text>
            <View style={styles.cardRow}>
              <Text style={styles.cardDetail}>Rent Due: Day {item.rent_due_day}</Text>
              <Text style={styles.cardDetail}>Water: KSh {item.water_rate_per_unit}/unit</Text>
            </View>
          </TouchableOpacity>
        ))
      )}
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1e40af' },
  logoutButton: { padding: 8 },
  logoutText: { color: '#ef4444', fontWeight: 'bold', fontSize: 14 },
  
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#475569', marginBottom: 12 },
  
  // Grid Styles
  gridContainer: { gap: 12 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  gridCard: { 
    flex: 1, 
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 16, 
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    position: 'relative'
  },
  gridIcon: { fontSize: 28, marginBottom: 8 },
  gridText: { fontSize: 14, fontWeight: '600', color: '#0f172a', textAlign: 'center' },

  // Archive Button
  archiveButton: { 
    backgroundColor: '#64748b', 
    marginTop: 16, 
    paddingVertical: 12, 
    borderRadius: 12, 
    alignItems: 'center' 
  },
  archiveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Execute Button
  executeButton: { 
    backgroundColor: '#dc2626', 
    marginTop: 12, 
    paddingVertical: 14, 
    borderRadius: 12, 
    alignItems: 'center' 
  },
  executeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Apartment Cards
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 20, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 },
  cardDetail: { fontSize: 12, color: '#475569', fontWeight: '500' },

  // Badge
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
});