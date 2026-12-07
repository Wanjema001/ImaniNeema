import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function WaterBillingScreen() {
  const [occupiedUnits, setOccupiedUnits] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any>(null);
  const [currentReading, setCurrentReading] = useState('');
  const [previousReadingInput, setPreviousReadingInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    async function fetchOccupiedUnits() {
      const { data, error } = await supabase
        .from('units')
        .select('*, apartments(building_name, water_rate_per_unit), users(full_name)')
        .eq('occupancy_status', 'OCCUPIED');
        
      if (data) setOccupiedUnits(data);
      if (error) console.log("Error fetching units:", error.message);
      setLoading(false);
    }
    fetchOccupiedUnits();
  }, []);

  useEffect(() => {
    async function fetchLastReading() {
      if (!selectedUnit) return;
      
      const { data } = await supabase
        .from('water_readings')
        .select('current_reading')
        .eq('unit_id', selectedUnit.id)
        .order('recorded_at', { ascending: false })
        .limit(1);

      if (data && data.length > 0) {
        setPreviousReadingInput(data[0].current_reading.toString());
      } else {
        setPreviousReadingInput('0');
      }
    }
    fetchLastReading();
  }, [selectedUnit]);

  async function processBilling() {
    if (!selectedUnit || !currentReading || !previousReadingInput) {
      Alert.alert('Error', 'Please select a unit and enter both previous and current readings.');
      return;
    }

    setProcessing(true);

    try {
      const previous = parseFloat(previousReadingInput);
      const current = parseFloat(currentReading);
      
      if (current < previous) {
        Alert.alert('Error', 'Current reading cannot be less than previous reading.');
        setProcessing(false);
        return;
      }

      const consumption = current - previous;
      const rate = selectedUnit.apartments.water_rate_per_unit;
      const totalCharge = consumption * rate;

      // 1. Save the Water Reading to the database
      const { error: readingError } = await supabase.from('water_readings').insert({
        unit_id: selectedUnit.id,
        previous_reading: previous,
        current_reading: current,
        total_charge: totalCharge,
      });

      if (readingError) throw readingError;

      // 2. Fetch the current ledger state (Using limit(1) to avoid crashes)
      const { data: ledgerData, error: ledgerError } = await supabase
        .from('tenant_ledgers')
        .select('id, rent_balance, water_balance')
        .eq('unit_id', selectedUnit.id)
        .limit(1);

      if (ledgerError) throw ledgerError;

      const ledger = ledgerData && ledgerData.length > 0 ? ledgerData[0] : null;

      if (ledger) {
        // 3. Add strictly to water_balance, and recalculate the total
        const currentWaterBalance = Number(ledger.water_balance);
        const currentRentBalance = Number(ledger.rent_balance);
        
        const newWaterBalance = currentWaterBalance + totalCharge;
        const newTotalBalance = currentRentBalance + newWaterBalance;

        await supabase
          .from('tenant_ledgers')
          .update({ 
            water_balance: newWaterBalance,
            current_balance: newTotalBalance,
            updated_at: new Date().toISOString() 
          })
          .eq('id', ledger.id);
      }

      Alert.alert(
        'Billing Processed', 
        `Previous: ${previous}\nCurrent: ${current}\nUnits Used: ${consumption}\nRate: KSh ${rate}\nTotal Charge: KSh ${totalCharge}\n\nAdded strictly to water balance.`
      );
      router.back();

    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setProcessing(false);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0ea5e9" /></View>;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>💧 Water Meter Billing</Text>

      <Text style={styles.label}>1. Select Occupied Unit</Text>
      {occupiedUnits.length === 0 ? (
        <Text style={styles.emptyText}>No occupied units found.</Text>
      ) : (
        <View style={styles.unitContainer}>
          {occupiedUnits.map((unit) => (
            <TouchableOpacity
              key={unit.id}
              style={[styles.unitButton, selectedUnit?.id === unit.id && styles.unitButtonActive]}
              onPress={() => setSelectedUnit(unit)}
            >
              <Text style={[styles.unitText, selectedUnit?.id === unit.id && styles.unitTextActive]}>
                {unit.apartments?.building_name || 'Unknown Building'} - {unit.unit_number} ({unit.users?.full_name || 'Unknown Tenant'})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {selectedUnit && (
        <View style={styles.billingCard}>
          <Text style={styles.label}>2. Enter Meter Readings</Text>
          <Text style={styles.subtext}>Water Rate: KSh {selectedUnit.apartments.water_rate_per_unit} / unit</Text>
          
          <Text style={styles.inputLabel}>Previous Reading (PR)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 100"
            value={previousReadingInput}
            onChangeText={setPreviousReadingInput}
            keyboardType="numeric"
          />

          <Text style={styles.inputLabel}>Current Reading (CR)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 150"
            value={currentReading}
            onChangeText={setCurrentReading}
            keyboardType="numeric"
          />

          <TouchableOpacity style={styles.button} onPress={processBilling} disabled={processing}>
            {processing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Calculate & Add to Ledger</Text>}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0ea5e9', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 10 },
  inputLabel: { fontSize: 13, fontWeight: '500', color: '#64748b', marginBottom: 6, marginTop: 4 },
  subtext: { fontSize: 14, color: '#64748b', marginBottom: 16 },
  emptyText: { color: '#ef4444', fontStyle: 'italic', marginBottom: 20 },
  
  unitContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  unitButton: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  unitButtonActive: { backgroundColor: '#0ea5e9', borderColor: '#0ea5e9' },
  unitText: { color: '#475569', fontWeight: '500' },
  unitTextActive: { color: '#fff' },
  
  billingCard: { backgroundColor: '#f0f9ff', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#bae6fd' },
  input: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#cbd5e1' },
  button: { backgroundColor: '#0ea5e9', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});