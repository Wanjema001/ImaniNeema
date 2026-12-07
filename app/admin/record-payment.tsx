import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function RecordPaymentScreen() {
  const [occupiedUnits, setOccupiedUnits] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    async function fetchOccupiedUnits() {
      const { data, error } = await supabase
        .from('units')
        .select('*, apartments(building_name), users(full_name)')
        .eq('occupancy_status', 'OCCUPIED');
        
      if (data) setOccupiedUnits(data);
      if (error) console.log("Error fetching units:", error.message);
      setLoading(false);
    }
    fetchOccupiedUnits();
  }, []);

  async function recordPayment() {
    if (!selectedUnit || !amount) {
      Alert.alert('Error', 'Please select a unit and enter the amount paid.');
      return;
    }

    setProcessing(true);

    try {
      const paidAmount = parseFloat(amount);

      // 1. Fetch the tenant's current ledger
      const { data: ledgerData, error: ledgerError } = await supabase
        .from('tenant_ledgers')
        .select('id, current_balance')
        .eq('unit_id', selectedUnit.id)
        .single();

      if (ledgerError || !ledgerData) throw new Error("Could not find ledger for this tenant.");

      // 2. Calculate the new balance (Current Balance - Amount Paid)
      const newBalance = ledgerData.current_balance - paidAmount;

      // 3. Update the ledger
      const { error: updateError } = await supabase
        .from('tenant_ledgers')
        .update({ 
          current_balance: newBalance, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', ledgerData.id);

      if (updateError) throw updateError;

      // 4. (Optional) Log this payment in an audit table if you have one
      // For now, we will just show a success message.

      Alert.alert(
        'Payment Recorded', 
        `KSh ${paidAmount.toLocaleString()} recorded for ${selectedUnit.users.full_name}.\n\nNew Balance: KSh ${newBalance.toLocaleString()}`
      );
      router.back();

    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setProcessing(false);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#10b981" /></View>;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>💵 Record Manual Payment</Text>
      <Text style={styles.subtitle}>Use this when a tenant pays via Bank Paybill.</Text>

      <Text style={styles.label}>1. Select Tenant Unit</Text>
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
        <View style={styles.paymentCard}>
          <Text style={styles.label}>2. Payment Details</Text>
          
          <Text style={styles.inputLabel}>Amount Paid (KSh)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 5000"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          <Text style={styles.inputLabel}>Bank Ref / Transaction Code (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., QWE12345XYZ"
            value={reference}
            onChangeText={setReference}
            autoCapitalize="characters"
          />

          <TouchableOpacity style={styles.button} onPress={recordPayment} disabled={processing}>
            {processing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Deduct from Ledger</Text>}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#10b981', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 10 },
  inputLabel: { fontSize: 13, fontWeight: '500', color: '#64748b', marginBottom: 6, marginTop: 4 },
  emptyText: { color: '#ef4444', fontStyle: 'italic', marginBottom: 20 },
  
  unitContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  unitButton: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  unitButtonActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  unitText: { color: '#475569', fontWeight: '500' },
  unitTextActive: { color: '#fff' },
  
  paymentCard: { backgroundColor: '#f0fdf4', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#bbf7d0' },
  input: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#cbd5e1' },
  button: { backgroundColor: '#10b981', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});