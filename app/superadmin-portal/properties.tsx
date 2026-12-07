import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert, Modal } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function PropertyAssignmentScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [landlords, setLandlords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedApt, setSelectedApt] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  async function fetchData() {
    setLoading(true);
    
    // 1. Fetch all apartments
    const { data: apts, error: aptError } = await supabase
      .from('apartments')
      .select('*')
      .order('created_at', { ascending: false });

    // 2. Fetch all landlords
    const { data: lnds, error: lndError } = await supabase
      .from('users')
      .select('id, full_name')
      .eq('role', 'LANDLORD');

    if (aptError) console.log("Error fetching apartments:", aptError);
    if (lndError) console.log("Error fetching landlords:", lndError);

    if (apts && lnds) {
      // 3. Manually map the landlord name to each apartment
      // This bypasses any Supabase relationship confusion
      const enrichedApts = apts.map(apt => {
        const landlord = lnds.find(l => l.id === apt.landlord_id);
        return { 
          ...apt, 
          landlord_name: landlord ? landlord.full_name : null 
        };
      });
      setApartments(enrichedApts);
      setLandlords(lnds);
    }
    
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  async function assignLandlord(landlordId: string) {
    if (!selectedApt) return;
    
    const { error } = await supabase
      .from('apartments')
      .update({ landlord_id: landlordId })
      .eq('id', selectedApt.id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Landlord assigned successfully.');
      setModalVisible(false);
      fetchData(); // Refresh the list instantly
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>🏢 Property Assignment</Text>
      <Text style={styles.subtitle}>Assign buildings to specific Landlords.</Text>

      <FlatList
        data={apartments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.building_name}</Text>
            <Text style={styles.cardSubtitle}>📍 {item.location}</Text>
            
            <View style={styles.landlordRow}>
              <View>
                <Text style={styles.landlordLabel}>Current Landlord</Text>
                <Text style={[styles.landlordValue, !item.landlord_name && { color: '#ef4444' }]}>
                  {item.landlord_name || 'Unassigned'}
                </Text>
              </View>
              <TouchableOpacity style={styles.assignButton} onPress={() => { setSelectedApt(item); setModalVisible(true); }}>
                <Text style={styles.assignButtonText}>Assign</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No properties found in the system.</Text>
        }
      />

      <Modal visible={modalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Landlord</Text>
            <Text style={styles.modalSubtitle}>For {selectedApt?.building_name}</Text>
            
            {landlords.length === 0 ? (
              <Text style={styles.emptyText}>No Landlords created yet. Go to Staff Management first.</Text>
            ) : (
              <FlatList
                data={landlords}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.landlordOption} onPress={() => assignLandlord(item.id)}>
                    <Text style={styles.landlordOptionText}>{item.full_name}</Text>
                  </TouchableOpacity>
                )}
              />
            )}
            
            <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 24 },
  emptyText: { color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 20 },
  
  card: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 16 },
  
  landlordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0f172a', padding: 12, borderRadius: 8 },
  landlordLabel: { fontSize: 10, color: '#64748b', textTransform: 'uppercase', marginBottom: 2 },
  landlordValue: { fontSize: 16, color: '#10b981', fontWeight: 'bold' },
  assignButton: { backgroundColor: '#3b82f6', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  assignButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1e293b', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 20 },
  landlordOption: { backgroundColor: '#0f172a', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#334155' },
  landlordOptionText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  closeButton: { backgroundColor: '#ef4444', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  closeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});