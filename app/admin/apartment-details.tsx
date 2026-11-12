import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function ApartmentDetailsScreen() {
  const { id, name } = useLocalSearchParams();
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchUnits() {
    // Added 'users(full_name)' to the query so we can display the tenant's name
    const { data, error } = await supabase
      .from('units')
      .select('*, users(full_name)')
      .eq('apartment_id', id)
      .order('unit_number', { ascending: true });

    if (!error && data) {
      setUnits(data);
    }
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchUnits();
    }, [id])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{name}</Text>
          <Text style={styles.subtitle}>Units List</Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => router.push({ pathname: '/admin/add-unit', params: { apartmentId: id, apartmentName: name } })}
        >
          <Text style={styles.addButtonText}>+ Add Unit</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : units.length === 0 ? (
        <Text style={styles.emptyText}>No units added yet. Tap "+ Add Unit" to start.</Text>
      ) : (
        <FlatList
          data={units}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.card}
              // Only allow clicking if the unit is occupied and has a tenant
              onPress={() => {
                if (item.occupancy_status === 'OCCUPIED' && item.tenant_id) {
                  router.push({ pathname: '/admin/tenant-profile', params: { id: item.tenant_id } });
                }
              }}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Unit {item.unit_number}</Text>
                <View style={[styles.badge, item.occupancy_status === 'VACANT' ? styles.badgeVacant : styles.badgeOccupied]}>
                  <Text style={[styles.badgeText, item.occupancy_status === 'VACANT' ? {color: '#166534'} : {color: '#b91c1c'}]}>
                    {item.occupancy_status}
                  </Text>
                </View>
              </View>
              
              <Text style={styles.cardDetail}>{item.unit_type} • KSh {item.monthly_rent}/month</Text>
              
              {/* Show Tenant Name directly on the card if occupied */}
              {item.occupancy_status === 'OCCUPIED' && item.users && (
                 <Text style={styles.tenantLink}>
                   👤 Tenant: {item.users.full_name} (Tap for details)
                 </Text>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e40af' },
  subtitle: { fontSize: 14, color: '#64748b' },
  addButton: { backgroundColor: '#1e40af', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
  cardDetail: { fontSize: 14, color: '#475569' },
  tenantLink: { fontSize: 13, color: '#1e40af', marginTop: 12, fontWeight: 'bold', backgroundColor: '#eff6ff', padding: 8, borderRadius: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeVacant: { backgroundColor: '#dcfce7' },
  badgeOccupied: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
});