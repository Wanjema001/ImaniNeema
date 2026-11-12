import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function AdminMaintenanceScreen() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchTickets() {
    // 1. Fetch the tickets with tenant and unit details
    const { data, error } = await supabase
      .from('maintenance_tickets')
      .select(`
        *,
        users ( full_name ),
        units ( unit_number )
      `)
      .order('created_at', { ascending: false });

    if (data) {
      setTickets(data);
      
      // 2. Mark all currently unread tickets as read by Admin
      const unreadIds = data.filter(t => !t.is_read_by_admin).map(t => t.id);
      if (unreadIds.length > 0) {
        await supabase
          .from('maintenance_tickets')
          .update({ is_read_by_admin: true })
          .in('id', unreadIds);
      }
    }
    setLoading(false);
  }

  async function updateTicketStatus(ticketId: string, newStatus: string) {
    const { error } = await supabase
      .from('maintenance_tickets')
      .update({ status: newStatus })
      .eq('id', ticketId);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      fetchTickets(); // Refresh the list to show the new status
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🛠️ Maintenance Requests</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : tickets.length === 0 ? (
        <Text style={styles.emptyText}>No maintenance requests yet.</Text>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            // Helper to determine badge colors based on status
            let badgeStyle = styles.badgeOpen;
            let textStyle = styles.textRed;
            let statusLabel = 'To Do';

            if (item.status === 'IN_PROGRESS') {
              badgeStyle = styles.badgeProgress;
              textStyle = styles.textYellow;
              statusLabel = 'In Progress';
            } else if (item.status === 'RESOLVED') {
              badgeStyle = styles.badgeResolved;
              textStyle = styles.textGreen;
              statusLabel = 'Complete';
            }

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <View style={[styles.statusBadge, badgeStyle]}>
                    <Text style={[styles.badgeText, textStyle]}>
                      {statusLabel}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSubtitle}>Unit {item.units?.unit_number} - {item.users?.full_name}</Text>
                
                <View style={styles.cardDescriptionBox}>
                  <Text style={styles.cardDescription}>{item.description}</Text>
                </View>

                {/* Status Change Buttons */}
                <View style={styles.statusButtonsRow}>
                  <TouchableOpacity 
                    style={[styles.statusBtn, { backgroundColor: '#fee2e2' }]}
                    onPress={() => updateTicketStatus(item.id, 'OPEN')}
                  >
                    <Text style={[styles.statusBtnText, { color: '#b91c1c' }]}>To Do</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.statusBtn, { backgroundColor: '#fef08a' }]}
                    onPress={() => updateTicketStatus(item.id, 'IN_PROGRESS')}
                  >
                    <Text style={[styles.statusBtnText, { color: '#854d0e' }]}>In Progress</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.statusBtn, { backgroundColor: '#dcfce7' }]}
                    onPress={() => updateTicketStatus(item.id, 'RESOLVED')}
                  >
                    <Text style={[styles.statusBtnText, { color: '#166534' }]}>Complete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 10 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  
  cardDescriptionBox: { backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8, marginBottom: 12 },
  cardDescription: { fontSize: 14, color: '#475569', lineHeight: 20 },
  
  // Badge Styles
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeOpen: { backgroundColor: '#fee2e2' },
  badgeProgress: { backgroundColor: '#fef08a' },
  badgeResolved: { backgroundColor: '#dcfce7' },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  textRed: { color: '#b91c1c' },
  textYellow: { color: '#854d0e' },
  textGreen: { color: '#166534' },

  // Status Action Buttons
  statusButtonsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  statusBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  statusBtnText: { fontSize: 12, fontWeight: 'bold' },
});