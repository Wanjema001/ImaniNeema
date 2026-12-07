import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function ArchivedTenantsScreen() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

    async function fetchArchivedTenants() {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'TENANT')
      .eq('is_active', false) // <-- Only show inactive tenants
      .order('full_name', { ascending: true });

    if (data) setTenants(data);
    setLoading(false);
  }
  
  useFocusEffect(useCallback(() => { fetchArchivedTenants(); }, []));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📁 Moved-Out Tenants Archive</Text>
      {loading ? <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} /> : 
       tenants.length === 0 ? <Text style={styles.emptyText}>No archived tenants found.</Text> : (
        <FlatList
          data={tenants}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.full_name}</Text>
              <Text style={styles.cardSubtitle}>📞 {item.phone_number} | ✉️ {item.email}</Text>
              <Text style={styles.cardDetail}>NOK: {item.next_of_kin_name} ({item.next_of_kin_phone})</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  cardDetail: { fontSize: 13, color: '#475569', fontStyle: 'italic', backgroundColor: '#f1f5f9', padding: 8, borderRadius: 6 },
});