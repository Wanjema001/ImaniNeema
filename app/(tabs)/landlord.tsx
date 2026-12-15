import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Dimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { supabase } from '../../supabase';

const screenWidth = Dimensions.get('window').width;

export default function LandlordScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [landlordName, setLandlordName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Financials
  const [totalArrears, setTotalArrears] = useState(0);
  const [totalCredits, setTotalCredits] = useState(0);
  const [totalUnits, setTotalUnits] = useState(0);
  const [occupiedUnits, setOccupiedUnits] = useState(0);
  const [unreadMoveOuts, setUnreadMoveOuts] = useState(0);

  async function fetchLandlordData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase.from('users').select('full_name').eq('id', user.id).single();
    if (profile) setLandlordName(profile.full_name);

    const { data: apts } = await supabase.from('apartments').select('*').eq('landlord_id', user.id);
    if (apts) {
      setApartments(apts);
      await calculateFinancials(apts);
    }
    
    // Unread Move-Outs
    const aptIds = apts?.map(a => a.id) || [];
    if (aptIds.length > 0) {
      const { count } = await supabase.from('move_out_notices').select('*, units!inner(apartment_id)', { count: 'exact', head: true }).in('units.apartment_id', aptIds).eq('is_read_by_landlord', false);
      if (count !== null) setUnreadMoveOuts(count);
    }
    
    setLoading(false);
    setRefreshing(false);
  }

  async function calculateFinancials(apts: any[]) {
    if (apts.length === 0) return;
    const apartmentIds = apts.map(apt => apt.id);
    const { data: units } = await supabase.from('units').select('id, occupancy_status').in('apartment_id', apartmentIds);

    if (units) {
      setTotalUnits(units.length);
      setOccupiedUnits(units.filter(u => u.occupancy_status === 'OCCUPIED' || u.occupancy_status === 'NOTICE_GIVEN').length);
    }

    const unitIds = units?.map(u => u.id) || [];
    if (unitIds.length > 0) {
      const { data: ledgers } = await supabase.from('tenant_ledgers').select('current_balance').in('unit_id', unitIds);
      if (ledgers) {
        let arrears = 0, credits = 0;
        ledgers.forEach(ledger => {
          const balance = Number(ledger.current_balance);
          if (balance > 0) arrears += balance;
          if (balance < 0) credits += Math.abs(balance);
        });
        setTotalArrears(arrears);
        setTotalCredits(credits);
      }
    }
  }

  useFocusEffect(useCallback(() => { fetchLandlordData(); }, []));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchLandlordData();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;

  const vacantUnits = totalUnits - occupiedUnits;

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e40af']} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.title}>{landlordName || 'Landlord'}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* CHARTS SECTION */}
      {totalUnits > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.sectionTitle}>Occupancy Overview</Text>
          <View style={{ alignItems: 'center' }}>
            <PieChart
              data={[
                { name: 'Occupied', population: occupiedUnits, color: '#1e40af', legendFontColor: '#475569', legendFontSize: 12 },
                { name: 'Vacant', population: vacantUnits, color: '#cbd5e1', legendFontColor: '#475569', legendFontSize: 12 }
              ]}
              width={screenWidth - 40}
              height={200}
              chartConfig={{ color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})` }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Financials (KSh)</Text>
          <BarChart
            data={{
              labels: ['Arrears', 'Credits'],
              datasets: [{ data: [totalArrears, totalCredits] }]
            }}
            width={screenWidth - 40}
            height={220}
            yAxisLabel=""
            yAxisSuffix="" // <-- FIXED: Added this missing required prop
            chartConfig={{
              backgroundColor: '#fff',
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(30, 64, 175, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(71, 85, 105, ${opacity})`,
              barPercentage: 0.6,
            }}
            style={{ marginVertical: 8, borderRadius: 16 }}
            fromZero
          />
        </View>
      )}

      <Text style={styles.sectionTitle}>Management Actions</Text>
      <View style={styles.gridRow}>
        {/* FIXED: Added 'as any' to bypass TypeScript strict route checks until Expo refreshes */}
        <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/landlord/move-outs' as any)}>
          <Text style={styles.icon}>🚪</Text>
          <Text style={styles.gridText}>Move-Outs</Text>
          {unreadMoveOuts > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{unreadMoveOuts}</Text></View>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/landlord/maintenance' as any)}>
          <Text style={styles.icon}>🛠️</Text>
          <Text style={styles.gridText}>Maintenance</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/landlord/reports' as any)}>
          <Text style={styles.icon}>📊</Text>
          <Text style={styles.gridText}>Reports</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>My Properties</Text>
      {apartments.length === 0 ? <Text style={styles.emptyText}>No properties assigned.</Text> : (
        apartments.map((item) => (
          <TouchableOpacity key={item.id} style={styles.card} onPress={() => router.push({ pathname: '/landlord/apartment-details' as any, params: { id: item.id, name: item.building_name } })}>
            <Text style={styles.cardTitle}>{item.building_name}</Text>
            <Text style={styles.cardSubtitle}>📍 {item.location}</Text>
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
  logoutButton: { backgroundColor: '#fee2e2', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  logoutText: { color: '#dc2626', fontWeight: 'bold', fontSize: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#475569', marginBottom: 12 },
  
  chartContainer: { backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 24, elevation: 2 },
  
  gridRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  actionCard: { flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 16, alignItems: 'center', elevation: 2, position: 'relative' },
  icon: { fontSize: 28, marginBottom: 8 },
  gridText: { fontSize: 13, fontWeight: '700', color: '#1e293b', textAlign: 'center' },
  badge: { position: 'absolute', top: 8, right: 8, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#fff' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },

  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 20, fontSize: 15 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b' },
});