import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, FlatList } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function StaffManagementScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('LANDLORD'); 
  const [loading, setLoading] = useState(false);
  const [staffList, setStaffList] = useState<any[]>([]);

  async function fetchStaff() {
    const { data } = await supabase.from('users').select('*').in('role', ['ADMIN', 'LANDLORD', 'MANAGER']).order('created_at', { ascending: false });
    if (data) setStaffList(data);
  }

  useEffect(() => { fetchStaff(); }, []);

  async function createUser() {
    if (!fullName || !email || !phone || !password) {
      Alert.alert('Error', 'Please fill all fields.');
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.functions.invoke('create-staff', {
      body: { email, password, full_name: fullName, phone_number: phone, role }
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else if (data.error) {
      Alert.alert('Server Error', data.error);
    } else {
      Alert.alert('Success', `${role} account created successfully!`);
      setFullName(''); setEmail(''); setPhone(''); setPassword('');
      fetchStaff(); 
    }
    setLoading(false);
  }

  const roles = ['LANDLORD', 'ADMIN', 'MANAGER'];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>👥 Staff Management</Text>
      
      <View style={styles.formCard}>
        <Text style={styles.label}>Assign Role</Text>
        <View style={styles.roleContainer}>
          {roles.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.roleButton, role === r && styles.roleButtonActive]}
              onPress={() => setRole(r)}
            >
              <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput style={styles.input} placeholder="Full Name" placeholderTextColor="#64748b" value={fullName} onChangeText={setFullName} />
        <TextInput style={styles.input} placeholder="Email Address" placeholderTextColor="#64748b" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} placeholder="Phone Number" placeholderTextColor="#64748b" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextInput style={styles.input} placeholder="Temporary Password" placeholderTextColor="#64748b" value={password} onChangeText={setPassword} />

        <TouchableOpacity style={styles.button} onPress={createUser} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create {role}</Text>}
        </TouchableOpacity>
      </View>

      <Text style={[styles.title, { fontSize: 20, marginTop: 30 }]}>Current Staff</Text>
      {staffList.map((user) => (
        <View key={user.id} style={styles.staffCard}>
          <View>
            <Text style={styles.staffName}>{user.full_name}</Text>
            <Text style={styles.staffEmail}>{user.email}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{user.role}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#0f172a' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 20 },
  
  formCard: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#334155' },
  label: { fontSize: 14, fontWeight: 'bold', color: '#cbd5e1', marginBottom: 12, textTransform: 'uppercase' },
  
  roleContainer: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  roleButton: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: '#334155', alignItems: 'center' },
  roleButtonActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  roleText: { color: '#94a3b8', fontWeight: 'bold', fontSize: 12 },
  roleTextActive: { color: '#fff' },

  input: { backgroundColor: '#0f172a', color: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, fontSize: 16, borderWidth: 1, borderColor: '#334155' },
  button: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  staffCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 12 },
  staffName: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  staffEmail: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  badge: { backgroundColor: '#3b82f6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
});