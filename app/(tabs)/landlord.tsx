import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [landlordName, setLandlordName] = useState('');
  const [loading, setLoading] = useState(true);

  async function fetchLandlordData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 1. Fetch the landlord's name directly
    const { data: profile } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', user.id)
      .single();

    if (profile) {
      setLandlordName(profile.full_name);
    } else {
      setLandlordName('Landlord'); // Fallback if DB fails
    }

    // 2. Fetch only apartments owned by this landlord
    const { data, error } = await supabase
      .from('apartments')
      .select('*')
      .eq('landlord_id', user.id);

    if (data) setApartments(data);
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchLandlordData();
    }, [])
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello,</Text>
          <Text style={styles.title}>{landlordName}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>My Properties</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : apartments.length === 0 ? (
        <Text style={styles.emptyText}>No properties assigned to you yet.</Text>
      ) : (
        <FlatList
          data={apartments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.card}
              onPress={() => {
                console.log("Navigating to details for:", item.id);
                router.push({ 
                  pathname: '/landlord/apartment-details', 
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
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greeting: { fontSize: 16, color: '#64748b' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#0f172a' },
  logoutText: { color: '#ef4444', fontWeight: 'bold', fontSize: 14 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#475569', marginBottom: 12 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 },
  cardDetail: { fontSize: 12, color: '#475569', fontWeight: '500' },
  logoutButton: { padding: 8, backgroundColor: '#ef4444', borderRadius: 8 },
  logoutButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});