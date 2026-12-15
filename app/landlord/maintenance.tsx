import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordMaintenanceScreen() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchTickets() {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get landlord's apartments
    const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user?.id);
    const aptIds = apts?.map(a => a.id) || [];

    if (aptIds.length > 0) {
      const { data } = await supabase
        .from('maintenance_tickets')
        .select('*, users(full_name), units(unit_number)')
        .in('apartment_id', aptIds)
        .order('created_at', { ascending: false });
      
      if (data) setTickets(data);
    }
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { fetchTickets(); }, []));

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🛠️ Maintenance Progress</Text>
      
      {tickets.length === 0 ? (
        <Text style={styles.emptyText}>No maintenance requests for your properties.</Text>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <View style={[styles.badge, item.status === 'OPEN' ? styles.badgeOpen : item.status === 'IN_PROGRESS' ? styles.badgeProgress : styles.badgeResolved]}>
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.cardSubtitle}>Unit {item.units?.unit_number} - {item.users?.full_name}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 10 },
  cardSubtitle: { fontSize: 13, color: '#64748b', marginBottom: 8 },
  description: { fontSize: 14, color: '#475569', backgroundColor: '#f1f5f9', padding: 10, borderRadius: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeOpen: { backgroundColor: '#fee2e2' },
  badgeProgress: { backgroundColor: '#fef08a' },
  badgeResolved: { backgroundColor: '#dcfce7' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#0f172a' },
});