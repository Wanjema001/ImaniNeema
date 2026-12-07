import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function RentResetScreen() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [selectedApartment, setSelectedApartment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    async function fetchApartments() {
      const { data, error } = await supabase.from('apartments').select('*');
      if (data) setApartments(data);
      if (error) console.log("Error fetching apartments:", error.message);
      setLoading(false);
    }
    fetchApartments();
  }, []);

  async function processRentReset() {
    if (!selectedApartment) {
      Alert.alert('Error', 'Please select an apartment building first.');
      return;
    }

    setProcessing(true);

    try {
      // 1. Fetch all occupied units in this apartment
      const { data: units, error: unitError } = await supabase
        .from('units')
        .select('id, monthly_rent, tenant_id')
        .eq('apartment_id', selectedApartment.id)
        .eq('occupancy_status', 'OCCUPIED');

      if (unitError) throw unitError;
      if (!units || units.length === 0) {
        Alert.alert('Info', 'No occupied units found in this building.');
        setProcessing(false);
        return;
      }

      let updatedCount = 0;

      for (const unit of units) {
        // 2. Fetch current ledger balances
        const { data: ledgerData, error: ledgerError } = await supabase
          .from('tenant_ledgers')
          .select('id, rent_balance, water_balance')
          .eq('unit_id', unit.id)
          .limit(1);

        if (ledgerError) throw ledgerError;

        const ledger = ledgerData && ledgerData.length > 0 ? ledgerData[0] : null;

        if (ledger) {
          // 3. Add strictly to rent_balance, leaving water_balance untouched
          const currentRent = Number(ledger.rent_balance);
          const currentWater = Number(ledger.water_balance);
          
          const newRentBalance = currentRent + Number(unit.monthly_rent);
          const newTotalBalance = newRentBalance + currentWater;

          await supabase
            .from('tenant_ledgers')
            .update({ 
              rent_balance: newRentBalance,
              current_balance: newTotalBalance,
              last_rent_reset_date: new Date().toISOString()
            })
            .eq('id', ledger.id);
            
          updatedCount++;
        }
      }

      Alert.alert(
        'Rent Reset Complete', 
        `Successfully added rent to ${updatedCount} tenant ledgers in ${selectedApartment.building_name}.\nWater balances were not affected.`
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
      <Text style={styles.title}>📅 Monthly Rent Reset</Text>
      <Text style={styles.subtitle}>
        This will add the monthly rent to every tenant's rent balance in the selected building.
      </Text>

      <Text style={styles.label}>Select Apartment Building</Text>
      {apartments.length === 0 ? (
        <Text style={styles.emptyText}>No apartments found.</Text>
      ) : (
        <View style={styles.apartmentContainer}>
          {apartments.map((apt) => (
            <TouchableOpacity
              key={apt.id}
              style={[styles.aptButton, selectedApartment?.id === apt.id && styles.aptButtonActive]}
              onPress={() => setSelectedApartment(apt)}
            >
              <Text style={[styles.aptText, selectedApartment?.id === apt.id && styles.aptTextActive]}>
                {apt.building_name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {selectedApartment && (
        <View style={styles.actionCard}>
          <Text style={styles.warningText}>
            ⚠️ Warning: You are about to apply rent charges to {selectedApartment.building_name}. Water balances will not be affected.
          </Text>

          <TouchableOpacity style={styles.button} onPress={processRentReset} disabled={processing}>
            {processing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Execute Rent Reset</Text>
            )}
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
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24, lineHeight: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 12 },
  emptyText: { color: '#ef4444', fontStyle: 'italic', marginBottom: 20 },
  
  apartmentContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  aptButton: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  aptButtonActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  aptText: { color: '#475569', fontWeight: '500' },
  aptTextActive: { color: '#fff' },
  
  actionCard: { backgroundColor: '#f0fdf4', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#bbf7d0' },
  warningText: { fontSize: 14, color: '#b91c1c', marginBottom: 20, fontWeight: '500', lineHeight: 20 },
  button: { backgroundColor: '#10b981', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});