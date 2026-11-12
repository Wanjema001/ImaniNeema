import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function MoveOutScreen() {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [tenantData, setTenantData] = useState<any>(null);

  // Calendar states
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [displayDate, setDisplayDate] = useState('');

  useEffect(() => {
    async function fetchTenantInfo() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('units')
        .select('id, tenant_ledgers(current_balance)')
        .eq('tenant_id', user.id)
        .single();
      
      if (data) {
        setTenantData({ 
          userId: user.id, 
          unitId: data.id,
          balance: data.tenant_ledgers[0]?.current_balance || 0
        });
      }
    }
    fetchTenantInfo();
  }, []);

  // Handle date selection from the calendar
  const onChangeDate = (event: any, selectedDate?: Date) => {
    setShowPicker(Platform.OS === 'ios'); // Keep open on iOS, close on Android
    if (selectedDate) {
      setDate(selectedDate);
      
      // Format for display: e.g., "27 Nov 2026"
      const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
      setDisplayDate(selectedDate.toLocaleDateString('en-GB', options));
    }
  };

  async function submitMoveOut() {
    if (tenantData && tenantData.balance > 0) {
      Alert.alert(
        'Cannot Move Out', 
        `You have an outstanding balance of KSh ${tenantData.balance.toLocaleString()}. Please clear your arrears before submitting a move-out notice.`
      );
      return;
    }

    if (!displayDate) {
      Alert.alert('Missing Date', 'Please select your intended move-out date from the calendar.');
      return;
    }
    if (!tenantData) {
      Alert.alert('Error', 'Could not find your unit information.');
      return;
    }

    setLoading(true);

    // Format date for the database (YYYY-MM-DD)
    const dbDate = date.toISOString().split('T')[0];

    // 1. Insert the move-out notice
    const { error: noticeError } = await supabase.from('move_out_notices').insert({
      tenant_id: tenantData.userId,
      unit_id: tenantData.unitId,
      move_out_date: dbDate,
      reason: reason,
      status: 'PENDING'
    });

    if (noticeError) {
      Alert.alert('Error', noticeError.message);
      setLoading(false);
      return;
    }

    // 2. Change the unit status to NOTICE_GIVEN
    const { error: unitError } = await supabase
      .from('units')
      .update({ occupancy_status: 'NOTICE_GIVEN' })
      .eq('id', tenantData.unitId);

    if (unitError) {
      Alert.alert('Error Updating Unit', unitError.message);
    } else {
      Alert.alert('Success', 'Move-out notice submitted. The unit status is now NOTICE_GIVEN.');
      router.back();
    }
    
    setLoading(false);
  } // <--- THIS WAS THE MISSING CURLY BRACE!

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🚪 Move-Out Notice</Text>
      <Text style={styles.subtitle}>
        Please provide at least 30 days notice before your intended move-out date.
      </Text>

      <Text style={styles.label}>Intended Move-Out Date</Text>
      
      {/* Calendar Trigger Button */}
      <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowPicker(true)}>
        <Text style={displayDate ? styles.dateTextSelected : styles.dateTextPlaceholder}>
          {displayDate || "📅 Tap to select a date"}
        </Text>
      </TouchableOpacity>

      {/* The Native Calendar Component */}
      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          minimumDate={new Date()} // Prevent selecting past dates
          onChange={onChangeDate}
        />
      )}
      
      <Text style={styles.label}>Reason (Optional)</Text>
      <TextInput 
        style={[styles.input, styles.textArea]} 
        placeholder="Why are you moving out?" 
        value={reason} 
        onChangeText={setReason} 
        multiline={true}
        numberOfLines={4}
      />

      <TouchableOpacity style={styles.button} onPress={submitMoveOut} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Submit Notice</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#475569', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24, lineHeight: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 8 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  
  datePickerButton: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  dateTextPlaceholder: { fontSize: 16, color: '#94a3b8' },
  dateTextSelected: { fontSize: 16, color: '#0f172a', fontWeight: '500' },

  button: { backgroundColor: '#475569', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});