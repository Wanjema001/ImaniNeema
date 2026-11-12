import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function SubmitRequestScreen() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [tenantData, setTenantData] = useState<any>(null);

  // Fetch tenant's unit info on load
  useEffect(() => {
    async function fetchTenantInfo() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get their unit and apartment
      const { data } = await supabase
        .from('units')
        .select('id, apartment_id')
        .eq('tenant_id', user.id)
        .single();
      
      if (data) setTenantData({ userId: user.id, ...data });
    }
    fetchTenantInfo();
  }, []);

  async function submitTicket() {
    if (!title || !description) {
      Alert.alert('Error', 'Please provide a title and description.');
      return;
    }
    if (!tenantData) {
      Alert.alert('Error', 'Could not find your unit information.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('maintenance_tickets').insert({
      tenant_id: tenantData.userId,
      unit_id: tenantData.id,
      apartment_id: tenantData.apartment_id,
      title: title,
      description: description,
      status: 'OPEN'
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Maintenance request submitted successfully!');
      router.back();
    }
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🔧 Report an Issue</Text>
      <Text style={styles.subtitle}>Our team will be notified immediately.</Text>

      <TextInput 
        style={styles.input} 
        placeholder="Issue Title (e.g., Leaking Sink)" 
        value={title} 
        onChangeText={setTitle} 
      />
      
      <TextInput 
        style={[styles.input, styles.textArea]} 
        placeholder="Describe the issue in detail..." 
        value={description} 
        onChangeText={setDescription} 
        multiline={true}
        numberOfLines={4}
      />

      <TouchableOpacity style={styles.button} onPress={submitTicket} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Submit Request</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#047857', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  textArea: { height: 120, textAlignVertical: 'top' },
  button: { backgroundColor: '#047857', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});