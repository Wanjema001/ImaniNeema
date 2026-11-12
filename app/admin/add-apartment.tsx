import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function AddApartmentScreen() {
  const [buildingName, setBuildingName] = useState('');
  const [location, setLocation] = useState('');
  const [rentDueDay, setRentDueDay] = useState('');
  const [waterRate, setWaterRate] = useState('');
  const [loading, setLoading] = useState(false);

  async function saveApartment() {
    if (!buildingName || !location || !rentDueDay || !waterRate) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    setLoading(true);

    // Get the currently logged-in user to set as the creator/landlord
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('apartments').insert({
      building_name: buildingName,
      location: location,
      rent_due_day: parseInt(rentDueDay),
      water_rate_per_unit: parseFloat(waterRate),
      landlord_id: user?.id, // We'll use the logged-in user's ID for now
    });

    if (error) {
      Alert.alert('Error Saving', error.message);
    } else {
      Alert.alert('Success', 'Apartment added successfully!');
      router.back(); // Go back to the dashboard
    }
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add New Apartment</Text>

      <TextInput style={styles.input} placeholder="Building Name (e.g., Riverside Apartments)" value={buildingName} onChangeText={setBuildingName} />
      <TextInput style={styles.input} placeholder="Location (e.g., Kilimani, Nairobi)" value={location} onChangeText={setLocation} />
      
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Rent Due Day (1-31)" value={rentDueDay} onChangeText={setRentDueDay} keyboardType="number-pad" />
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Water Rate (KSh)" value={waterRate} onChangeText={setWaterRate} keyboardType="numeric" />
      </View>

      <TouchableOpacity style={styles.button} onPress={saveApartment} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save Apartment</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '48%' },
  button: { backgroundColor: '#1e40af', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});