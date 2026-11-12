import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function TenantsScreen() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchTenants() {
    // Fetch users who have the role of TENANT
        const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'TENANT')
      .eq('is_active', true) // <-- ADD THIS
      .order('full_name', { ascending: true });
      
    if (!error && data) {
      setTenants(data);
    }
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchTenants();
    }, [])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Tenant Management</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('../admin/add-tenant')}>
          <Text style={styles.addButtonText}>+ Onboard</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : tenants.length === 0 ? (
        <Text style={styles.emptyText}>No tenants onboarded yet.</Text>
      ) : (
        <FlatList
          data={tenants}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.full_name}</Text>
              <Text style={styles.cardSubtitle}>📞 {item.phone_number} | ✉️ {item.email}</Text>
              <Text style={styles.cardDetail}>NOK: {item.next_of_kin_name || 'Not provided'} ({item.next_of_kin_phone || 'N/A'})</Text>
            </View>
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
  addButton: { backgroundColor: '#1e40af', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  cardDetail: { fontSize: 13, color: '#475569', fontStyle: 'italic', backgroundColor: '#f1f5f9', padding: 8, borderRadius: 6 },
});