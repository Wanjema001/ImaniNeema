import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../supabase';

const UNIT_TYPES = ['Bedsitter', 'Single Room', '1 Bedroom', '2 Bedroom', '3 Bedroom'];

export default function AddUnitScreen() {
  // Get the apartment ID passed from the previous screen
  const { apartmentId, apartmentName } = useLocalSearchParams();
  
  const [unitNumber, setUnitNumber] = useState('');
  const [unitType, setUnitType] = useState('Bedsitter');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [loading, setLoading] = useState(false);

  async function saveUnit() {
    if (!unitNumber || !monthlyRent) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('units').insert({
      apartment_id: apartmentId,
      unit_number: unitNumber,
      unit_type: unitType,
      monthly_rent: parseFloat(monthlyRent),
      occupancy_status: 'VACANT', // New units are vacant by default
    });

    if (error) {
      Alert.alert('Error Saving', error.message);
    } else {
      Alert.alert('Success', 'Unit added successfully!');
      router.back();
    }
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add Unit to {apartmentName}</Text>

      <TextInput style={styles.input} placeholder="Unit Number (e.g., A101)" value={unitNumber} onChangeText={setUnitNumber} />
      
      <Text style={styles.label}>Select Unit Type:</Text>
      <View style={styles.typeContainer}>
        {UNIT_TYPES.map((type) => (
          <TouchableOpacity 
            key={type} 
            style={[styles.typeButton, unitType === type && styles.typeButtonActive]}
            onPress={() => setUnitType(type)}
          >
            <Text style={[styles.typeText, unitType === type && styles.typeTextActive]}>{type}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput style={styles.input} placeholder="Monthly Rent (KSh)" value={monthlyRent} onChangeText={setMonthlyRent} keyboardType="numeric" />

      <TouchableOpacity style={styles.button} onPress={saveUnit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save Unit</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 10 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  typeContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  typeButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  typeButtonActive: { backgroundColor: '#1e40af', borderColor: '#1e40af' },
  typeText: { color: '#475569', fontWeight: '500' },
  typeTextActive: { color: '#fff' },
  button: { backgroundColor: '#1e40af', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});