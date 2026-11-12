import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function AddTenantScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nokName, setNokName] = useState('');
  const [nokPhone, setNokPhone] = useState('');
  
  const [vacantUnits, setVacantUnits] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Fetch vacant units when screen loads
  useEffect(() => {
    async function fetchVacantUnits() {
      const { data, error } = await supabase
        .from('units')
        .select('*, apartments(building_name)')
        .eq('occupancy_status', 'VACANT');
        
      if (data) setVacantUnits(data);
      if (error) console.log("Error fetching units:", error.message);
    }
    fetchVacantUnits();
  }, []);

  async function onboardTenant() {
    if (!fullName || !email || !phone || !selectedUnit) {
      Alert.alert('Error', 'Please fill all required fields and select a unit.');
      return;
    }

    setLoading(true);

    // Generate Password: First name + 123 (e.g., John123)
    const firstName = fullName.trim().split(' ')[0];
    const tempPassword = `${firstName}123`;

    // Call the Supabase Edge Function to create the user securely in the background
    const { data, error } = await supabase.functions.invoke('onboard-tenant', {
      body: {
        email: email,
        password: tempPassword,
        full_name: fullName,
        phone_number: phone,
        next_of_kin_name: nokName,
        next_of_kin_phone: nokPhone,
        unit_id: selectedUnit.id
      }
    });

    if (error) {
      // Try to extract the exact error message from the server response
      let detailedError = error.message;
      
      // The actual error body is often attached to the error context
      if (error.context) {
        try {
          const body = await error.context.json();
          if (body && body.error) detailedError = body.error;
        } catch (e) {
          // Ignore if JSON parsing fails
        }
      }

      console.log("--- REAL ONBOARDING ERROR ---", detailedError);
      Alert.alert('Onboarding Failed', detailedError);

    } else if (data && data.error) {
      console.log("--- SERVER LOGIC ERROR ---", data.error);
      Alert.alert('Server Error', data.error);
      
    } else {
      Alert.alert('Success', `Tenant onboarded!\nTemp Password: ${tempPassword}`);
      router.back();
    }
    
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Onboard New Tenant</Text>

      <Text style={styles.label}>Tenant Details</Text>
      <TextInput style={styles.input} placeholder="Full Name" value={fullName} onChangeText={setFullName} />
      <TextInput style={styles.input} placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <Text style={styles.label}>Next of Kin (Emergency Contact)</Text>
      <TextInput style={styles.input} placeholder="NOK Full Name" value={nokName} onChangeText={setNokName} />
      <TextInput style={styles.input} placeholder="NOK Phone Number" value={nokPhone} onChangeText={setNokPhone} keyboardType="phone-pad" />

      <Text style={styles.label}>Assign Vacant Unit</Text>
      {vacantUnits.length === 0 ? (
        <Text style={styles.emptyText}>No vacant units available. Please add a unit first.</Text>
      ) : (
        <View style={styles.unitContainer}>
          {vacantUnits.map((unit) => (
            <TouchableOpacity
              key={unit.id}
              style={[styles.unitButton, selectedUnit?.id === unit.id && styles.unitButtonActive]}
              onPress={() => setSelectedUnit(unit)}
            >
              <Text style={[styles.unitText, selectedUnit?.id === unit.id && styles.unitTextActive]}>
                {unit.apartments?.building_name} - {unit.unit_number} ({unit.unit_type})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.button} onPress={onboardTenant} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Onboard Tenant</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginTop: 10, marginBottom: 10 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 12, fontSize: 16 },
  emptyText: { color: '#ef4444', fontStyle: 'italic', marginBottom: 20 },
  unitContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  unitButton: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  unitButtonActive: { backgroundColor: '#1e40af', borderColor: '#1e40af' },
  unitText: { color: '#475569', fontWeight: '500' },
  unitTextActive: { color: '#fff' },
  button: { backgroundColor: '#1e40af', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});