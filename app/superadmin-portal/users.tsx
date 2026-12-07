import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert, Modal, TextInput, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';
import { logAction } from '../../audit'; // <-- Imported Audit Logger

export default function UserDirectoryScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [processing, setProcessing] = useState(false);

  async function fetchUsers() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('role', { ascending: true })
      .order('full_name', { ascending: true });

    if (data) setUsers(data);
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { fetchUsers(); }, []));

  async function handleToggleStatus() {
    if (!selectedUser) return;
    setProcessing(true);
    
    const newStatus = !selectedUser.is_active;
    const statusText = newStatus ? 'activated' : 'deactivated';

    try {
      const { data, error } = await supabase.functions.invoke('manage-user', {
        body: { action: 'TOGGLE_STATUS', userId: selectedUser.id, is_active: newStatus }
      });
      if (error) throw new Error(error.message);
      if (data.error) throw new Error(data.error);
      
      // Log the action
      await logAction('STATUS_CHANGE', `${statusText.toUpperCase()} account for ${selectedUser.full_name} (${selectedUser.email})`);

      Alert.alert('Success', `User ${statusText} successfully.`);
      setModalVisible(false);
      fetchUsers();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setProcessing(false);
  }

  async function handleResetPassword() {
    if (!selectedUser || !newPassword) return;
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-user', {
        body: { action: 'RESET_PASSWORD', userId: selectedUser.id, newPassword }
      });
      if (error) throw new Error(error.message);
      if (data.error) throw new Error(data.error);

      // Log the action
      await logAction('PASSWORD_RESET', `Reset password for ${selectedUser.full_name} (${selectedUser.email})`);

      Alert.alert('Success', 'Password reset successfully.');
      setNewPassword('');
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setProcessing(false);
  }

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'SUPER_ADMIN': return '#8b5cf6';
      case 'ADMIN': return '#3b82f6';
      case 'LANDLORD': return '#10b981';
      case 'TENANT': return '#f59e0b';
      default: return '#64748b';
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>👥 User Directory</Text>
      <Text style={styles.subtitle}>Manage every user in the system.</Text>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={[styles.userCard, !item.is_active && styles.userCardInactive]}
            onPress={() => { setSelectedUser(item); setModalVisible(true); }}
          >
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{item.full_name}</Text>
              <Text style={styles.userEmail}>{item.email}</Text>
              <Text style={styles.userPhone}>📞 {item.phone_number}</Text>
            </View>
            <View style={styles.badgeContainer}>
              <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) }]}>
                <Text style={styles.roleText}>{item.role}</Text>
              </View>
              <Text style={[styles.statusText, { color: item.is_active ? '#10b981' : '#ef4444' }]}>
                {item.is_active ? 'ACTIVE' : 'INACTIVE'}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />

      <Modal visible={modalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manage User</Text>
            <Text style={styles.modalSubtitle}>{selectedUser?.full_name} ({selectedUser?.role})</Text>

            <ScrollView>
              <Text style={styles.inputLabel}>Reset Password</Text>
              <TextInput 
                style={styles.input}
                placeholder="Enter new password"
                placeholderTextColor="#64748b"
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <TouchableOpacity 
                style={styles.actionButton} 
                onPress={handleResetPassword}
                disabled={processing || !newPassword}
              >
                {processing ? <ActivityIndicator color="#fff" /> : <Text style={styles.actionButtonText}>Update Password</Text>}
              </TouchableOpacity>

              <View style={styles.divider} />

              <Text style={styles.inputLabel}>Account Status</Text>
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: selectedUser?.is_active ? '#ef4444' : '#10b981' }]} 
                onPress={handleToggleStatus}
                disabled={processing}
              >
                {processing ? <ActivityIndicator color="#fff" /> : (
                  <Text style={styles.actionButtonText}>
                    {selectedUser?.is_active ? 'Deactivate Account' : 'Reactivate Account'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity style={styles.closeButton} onPress={() => { setModalVisible(false); setNewPassword(''); }}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 24 },
  
  userCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: '#334155' },
  userCardInactive: { opacity: 0.5 },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 2 },
  userEmail: { fontSize: 12, color: '#94a3b8', marginBottom: 2 },
  userPhone: { fontSize: 12, color: '#64748b' },
  badgeContainer: { alignItems: 'flex-end', justifyContent: 'space-between' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
  roleText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  statusText: { fontSize: 10, fontWeight: 'bold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1e293b', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 20 },
  inputLabel: { fontSize: 12, color: '#cbd5e1', marginBottom: 8, textTransform: 'uppercase' },
  input: { backgroundColor: '#0f172a', color: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, fontSize: 16, borderWidth: 1, borderColor: '#334155' },
  actionButton: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 12, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 20 },
  closeButton: { backgroundColor: '#334155', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  closeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});