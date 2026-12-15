import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordApartmentDetailsScreen() {
  const { id, name } = useLocalSearchParams();
  const [units, setUnits] = useState<any[]>([]);
  const [filteredUnits, setFilteredUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');

  const unitTypes = ['ALL', 'Bedsitter', '1 Bedroom', '2 Bedroom', '3 Bedroom'];

  async function fetchUnitsAndTenants() {
    const { data } = await supabase
      .from('units')
      .select(`
        id, unit_number, unit_type, monthly_rent, occupancy_status,
        users ( full_name, phone_number ),
        tenant_ledgers ( current_balance )
      `)
      .eq('apartment_id', id)
      .order('unit_number', { ascending: true });

    if (data) {
      setUnits(data);
      applyFilter(data, activeFilter);
    }
    setLoading(false);
  }

  function applyFilter(data: any[], filter: string) {
    setActiveFilter(filter);
    if (filter === 'ALL') setFilteredUnits(data);
    else setFilteredUnits(data.filter(u => u.unit_type === filter));
  }

  const makeCall = (phone: string) => {
    // This opens the native phone dialer
    Linking.openURL(`tel:${phone}`);
  };

  useFocusEffect(useCallback(() => { fetchUnitsAndTenants(); }, [id]));

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{name}</Text>
      
      {/* Unit Filter Horizontal Scroll */}
      <View style={{ marginBottom: 20 }}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={unitTypes}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.filterBtn, activeFilter === item && styles.filterBtnActive]}
              onPress={() => applyFilter(units, item)}
            >
              <Text style={[styles.filterText, activeFilter === item && styles.filterTextActive]}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <FlatList
        data={filteredUnits}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const ledger = item.tenant_ledgers?.[0] || item.tenant_ledgers;
          const balance = ledger ? Number(ledger.current_balance) : 0;

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Unit {item.unit_number} ({item.unit_type})</Text>
                <View style={[styles.badge, item.occupancy_status === 'VACANT' ? styles.badgeVacant : styles.badgeOccupied]}>
                  <Text style={styles.badgeText}>{item.occupancy_status}</Text>
                </View>
              </View>
              
              <Text style={styles.rentText}>Rent: KSh {item.monthly_rent}</Text>

              {item.occupancy_status === 'OCCUPIED' && item.users ? (
                <View style={styles.tenantBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tenantName}>{item.users.full_name}</Text>
                    
                    {/* Clickable Phone Number */}
                    <TouchableOpacity onPress={() => makeCall(item.users.phone_number)}>
                      <Text style={styles.phoneText}>📞 {item.users.phone_number} (Tap to Call)</Text>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.balanceText, balance > 0 ? styles.textRed : styles.textGreen]}>
                      KSh {balance.toLocaleString()}
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.vacantText}>This unit is currently vacant.</Text>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#0f172a', marginBottom: 16 },
  
  filterBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', marginRight: 10 },
  filterBtnActive: { backgroundColor: '#1e40af', borderColor: '#1e40af' },
  filterText: { color: '#475569', fontWeight: '600', fontSize: 13 },
  filterTextActive: { color: '#fff' },

  card: { backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 10 },
  rentText: { fontSize: 14, color: '#475569', marginBottom: 12, fontWeight: '500' },
  
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeOccupied: { backgroundColor: '#fee2e2' },
  badgeVacant: { backgroundColor: '#dcfce7' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#0f172a' },

  tenantBox: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#1e40af', alignItems: 'center' },
  tenantName: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  phoneText: { fontSize: 14, color: '#3b82f6', marginTop: 4, textDecorationLine: 'underline' },
  balanceText: { fontSize: 16, fontWeight: 'bold' },
  textRed: { color: '#ef4444' },
  textGreen: { color: '#10b981' },
  vacantText: { fontSize: 14, color: '#94a3b8', fontStyle: 'italic' },
});