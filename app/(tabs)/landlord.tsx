import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [landlordName, setLandlordName] = useState('');
  const [loading, setLoading] = useState(true);

  // Financial States
  const [totalArrears, setTotalArrears] = useState(0);
  const [totalCredits, setTotalCredits] = useState(0);
  const [totalUnits, setTotalUnits] = useState(0);
  const [occupiedUnits, setOccupiedUnits] = useState(0);
  
  // Notification State
  const [unreadMoveOuts, setUnreadMoveOuts] = useState(0);

  async function fetchLandlordData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 1. Fetch the landlord's name
    const { data: profile } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', user.id)
      .single();

    if (profile) setLandlordName(profile.full_name);

    // 2. Fetch apartments owned by this landlord
    const { data: apts, error } = await supabase
      .from('apartments')
      .select('*')
      .eq('landlord_id', user.id);

    if (apts) {
      setApartments(apts);
      await calculateFinancials(apts);
    }
    setLoading(false);
  }

  async function calculateFinancials(apts: any[]) {
    if (apts.length === 0) return;

    const apartmentIds = apts.map(apt => apt.id);

    // Fetch ALL units in these apartments to calculate occupancy
    const { data: units } = await supabase
      .from('units')
      .select('id, occupancy_status')
      .in('apartment_id', apartmentIds);

    if (units) {
      setTotalUnits(units.length);
      setOccupiedUnits(units.filter(u => u.occupancy_status === 'OCCUPIED' || u.occupancy_status === 'NOTICE_GIVEN').length);
    }

    // Fetch ALL ledgers for these units to calculate arrears/credits
    const unitIds = units?.map(u => u.id) || [];
    if (unitIds.length > 0) {
      const { data: ledgers } = await supabase
        .from('tenant_ledgers')
        .select('current_balance')
        .in('unit_id', unitIds);

      if (ledgers) {
        let arrears = 0;
        let credits = 0;

        ledgers.forEach(ledger => {
          const balance = Number(ledger.current_balance);
          if (balance > 0) arrears += balance;
          if (balance < 0) credits += Math.abs(balance); // Store as positive number
        });

        setTotalArrears(arrears);
        setTotalCredits(credits);
      }
    }
  }

  async function fetchUnreadMoveOuts() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch apartments owned by this landlord
    const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user.id);
    const aptIds = apts?.map(a => a.id) || [];

    if (aptIds.length > 0) {
      // Get unread notices for those apartments
      const { count } = await supabase
        .from('move_out_notices')
        .select('*, units!inner(apartment_id)', { count: 'exact', head: true })
        .in('units.apartment_id', aptIds)
        .eq('is_read_by_landlord', false);

      if (count !== null) setUnreadMoveOuts(count);
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchLandlordData();
      fetchUnreadMoveOuts(); 
    }, [])
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;
  }

  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.title}>{landlordName || 'Landlord'}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Financial Summary Cards */}
      <Text style={styles.sectionTitle}>Portfolio Overview</Text>
      
      <View style={styles.summaryGrid}>
        <View style={[styles.summaryCard, { backgroundColor: '#fef2f2' }]}>
          <Text style={styles.summaryLabel}>Total Arrears</Text>
          <Text style={[styles.summaryValue, { color: '#dc2626' }]}>
            KSh {totalArrears.toLocaleString()}
          </Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: '#f0fdf4' }]}>
          <Text style={styles.summaryLabel}>Total Credits</Text>
          <Text style={[styles.summaryValue, { color: '#16a34a' }]}>
            KSh {totalCredits.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: '#eff6ff', marginBottom: 24 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.summaryLabel}>Occupancy Rate</Text>
            <Text style={[styles.summaryValue, { color: '#1d4ed8' }]}>{occupancyRate}%</Text>
          </View>
          <Text style={{ fontSize: 24, color: '#1d4ed8', fontWeight: 'bold' }}>
            {occupiedUnits} / {totalUnits} Units
          </Text>
        </View>
      </View>

      {/* Move-Out Approvals Button */}
      <TouchableOpacity 
        style={styles.menuButton} 
        onPress={() => router.push('/landlord/move-outs')}
      >
        <Text style={styles.menuButtonText}>🚪 Review Move-Out Approvals</Text>
        {unreadMoveOuts > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadMoveOuts}</Text>
          </View>
        )}
      </TouchableOpacity>

            <TouchableOpacity 
        style={styles.menuButton} 
        onPress={() => router.push('/landlord/reports')}
      >
        <Text style={styles.menuButtonText}>📊 View My Reports</Text>
      </TouchableOpacity>

      {/* Properties List */}
      <Text style={styles.sectionTitle}>My Properties</Text>
      
      {apartments.length === 0 ? (
        <Text style={styles.emptyText}>No properties assigned to you yet.</Text>
      ) : (
        apartments.map((item) => (
          <TouchableOpacity 
            key={item.id}
            style={styles.card}
            onPress={() => router.push({ 
              pathname: '/landlord/apartment-details', 
              params: { id: item.id, name: item.building_name } 
            })}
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greeting: { fontSize: 16, color: '#64748b' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#0f172a' },
  logoutButton: { padding: 8 },
  logoutText: { color: '#ef4444', fontWeight: 'bold', fontSize: 14 },
  
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#475569', marginBottom: 12 },
  
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  summaryCard: { flex: 1, padding: 16, borderRadius: 16, elevation: 1 },
  summaryLabel: { fontSize: 12, color: '#64748b', textTransform: 'uppercase', marginBottom: 8, fontWeight: '600' },
  summaryValue: { fontSize: 22, fontWeight: 'bold' },

  // Move-Out Approvals Button
  menuButton: { 
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 24, 
    elevation: 2,
    alignItems: 'center'
  },
  menuButtonText: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 20, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 },
  cardDetail: { fontSize: 12, color: '#475569', fontWeight: '500' },
});