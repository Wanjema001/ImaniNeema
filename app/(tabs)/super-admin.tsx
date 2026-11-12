import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function SuperAdminScreen() {
  async function handleLogout() {
    await supabase.auth.signOut();
    // The layout will automatically kick you back to the login screen
    router.replace('/auth/login');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>👑 Super Admin Portal</Text>
      <Text style={styles.subtitle}>User management, audit logs, M-Pesa/SMS configuration</Text>
      
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fdf4ff', padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#475569', textAlign: 'center', marginBottom: 30 },
  logoutButton: { backgroundColor: '#ef4444', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});