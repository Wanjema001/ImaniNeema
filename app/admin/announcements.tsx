import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function AdminAnnouncementsScreen() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenants, setSelectedTenants] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function fetchTenants() {
      // Fetch all tenants and their building names
      const { data } = await supabase
        .from('users')
        .select(`
          id, full_name, 
          units ( unit_number, apartments ( building_name ) )
        `)
        .eq('role', 'TENANT');
      
      if (data) setTenants(data);
      setLoading(false);
    }
    fetchTenants();
  }, []);

  const toggleTenant = (id: string) => {
    if (selectedTenants.includes(id)) {
      setSelectedTenants(selectedTenants.filter(t => t !== id));
    } else {
      setSelectedTenants([...selectedTenants, id]);
    }
  };

  const selectAll = () => {
    if (selectedTenants.length === tenants.length) {
      setSelectedTenants([]); // Deselect all
    } else {
      setSelectedTenants(tenants.map(t => t.id)); // Select all
    }
  };

  async function postAnnouncement() {
    if (!title || !message || selectedTenants.length === 0) {
      Alert.alert('Error', 'Please select at least one tenant and fill in both fields.');
      return;
    }

    setSending(true);
    const { data: { user } } = await supabase.auth.getUser();

    // 1. Insert the announcement
    const { data: annData, error: annError } = await supabase.from('announcements').insert({
      author_id: user?.id,
      title: title,
      message: message,
      target_type: 'SPECIFIC',
    }).select().single();

    if (annError || !annData) {
      Alert.alert('Error', annError?.message || 'Failed to create announcement');
      setSending(false);
      return;
    }

    // 2. Insert the targets into the junction table
    const targetsToInsert = selectedTenants.map(tenantId => ({
      announcement_id: annData.id,
      tenant_id: tenantId
    }));

    const { error: targetError } = await supabase.from('announcement_targets').insert(targetsToInsert);

    if (targetError) {
      Alert.alert('Targeting Error', targetError.message);
    } else {
      Alert.alert('Success', `Announcement sent to ${selectedTenants.length} tenant(s)!`);
      setTitle('');
      setMessage('');
      setSelectedTenants([]);
    }
    setSending(false);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>📢 Post Targeted Announcement</Text>

      <View style={styles.headerRow}>
        <Text style={styles.label}>Select Tenants</Text>
        <TouchableOpacity onPress={selectAll} style={styles.selectAllButton}>
          <Text style={styles.selectAllText}>
            {selectedTenants.length === tenants.length && tenants.length > 0 ? 'Deselect All' : 'Select All'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tenantList}>
        {tenants.map((tenant) => {
          const unit = tenant.units?.[0];
          const building = unit?.apartments?.building_name || 'No Building';
          const unitNum = unit?.unit_number || 'No Unit';
          const isSelected = selectedTenants.includes(tenant.id);

          return (
            <TouchableOpacity 
              key={tenant.id} 
              style={[styles.tenantItem, isSelected && styles.tenantItemSelected]}
              onPress={() => toggleTenant(tenant.id)}
            >
              <View style={styles.checkbox}>
                {isSelected && <View style={styles.checkboxInner} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tenantName}>{tenant.full_name}</Text>
                <Text style={styles.tenantDetails}>{building} - {unitNum}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Announcement Title</Text>
      <TextInput style={styles.input} placeholder="e.g., Water Maintenance" value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Message</Text>
      <TextInput style={[styles.input, styles.textArea]} placeholder="Write your message..." value={message} onChangeText={setMessage} multiline={true} numberOfLines={4} />

      <TouchableOpacity style={styles.button} onPress={postAnnouncement} disabled={sending}>
        {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Announcement</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#8b5cf6', marginBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569' },
  selectAllButton: { backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  selectAllText: { color: '#1e40af', fontWeight: 'bold', fontSize: 12 },
  
  tenantList: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, marginBottom: 20, overflow: 'hidden' },
  tenantItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#fff' },
  tenantItemSelected: { backgroundColor: '#f3e8ff' },
  checkbox: { width: 24, height: 24, borderWidth: 2, borderColor: '#8b5cf6', borderRadius: 6, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  checkboxInner: { width: 12, height: 12, backgroundColor: '#8b5cf6', borderRadius: 2 },
  tenantName: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  tenantDetails: { fontSize: 12, color: '#64748b' },

  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  button: { backgroundColor: '#8b5cf6', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});