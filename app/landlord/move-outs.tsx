import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordMoveOutsScreen() {
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchNotices() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 1. Get the landlord's apartments
    const { data: apts } = await supabase
      .from('apartments')
      .select('id')
      .eq('landlord_id', user.id);

    const aptIds = apts?.map(a => a.id) || [];

    if (aptIds.length === 0) {
      setLoading(false);
      return;
    }

    // 2. Fetch move-out notices for those apartments
    const { data, error } = await supabase
      .from('move_out_notices')
      .select(`
        *,
        users ( full_name ),
        units ( unit_number, apartment_id, apartments ( building_name ) )
      `)
      .in('units.apartment_id', aptIds) // Filter by landlord's buildings
      .neq('status', 'PROCESSED') // Hide processed ones
      .order('created_at', { ascending: false });

    if (data) {
      setNotices(data);
      
      // Mark as read by landlord
      const unreadIds = data.filter(n => !n.is_read_by_landlord).map(n => n.id);
      if (unreadIds.length > 0) {
        await supabase
          .from('move_out_notices')
          .update({ is_read_by_landlord: true })
          .in('id', unreadIds);
      }
    }
    setLoading(false);
  }

  async function approveNotice(noticeId: string) {
    Alert.alert(
      'Approve Move-Out',
      'Are you sure you want to approve this move-out? The Admin will execute it on the requested date.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Approve', 
          onPress: async () => {
            await supabase
              .from('move_out_notices')
              .update({ status: 'APPROVED' })
              .eq('id', noticeId);
              
            Alert.alert('Approved', 'The Admin has been notified.');
            fetchNotices(); // Refresh
          }
        }
      ]
    );
  }

  useFocusEffect(
    useCallback(() => {
      fetchNotices();
    }, [])
  );

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🚪 Move-Out Approvals</Text>
      
      {notices.length === 0 ? (
        <Text style={styles.emptyText}>No move-out notices to review.</Text>
      ) : (
        <FlatList
          data={notices}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.users?.full_name}</Text>
                <View style={[styles.statusBadge, item.status === 'PENDING' ? styles.badgePending : styles.badgeApproved]}>
                  <Text style={[styles.badgeText, item.status === 'PENDING' ? styles.textRed : styles.textYellow]}>
                    {item.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardSubtitle}>
                {item.units?.apartments?.building_name} - Unit {item.units?.unit_number}
              </Text>
              <Text style={styles.dateText}>Move-Out Date: <Text style={{fontWeight: 'bold'}}>{item.move_out_date}</Text></Text>
              {item.reason ? <Text style={styles.reasonText}>Reason: {item.reason}</Text> : null}

              {item.status === 'PENDING' && (
                <TouchableOpacity style={styles.approveButton} onPress={() => approveNotice(item.id)}>
                  <Text style={styles.approveButtonText}>Approve Notice</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 10 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  dateText: { fontSize: 14, color: '#1e293b', marginBottom: 4 },
  reasonText: { fontSize: 13, color: '#475569', fontStyle: 'italic', marginBottom: 12 },
  
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgePending: { backgroundColor: '#fee2e2' },
  badgeApproved: { backgroundColor: '#fef08a' },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  textRed: { color: '#b91c1c' },
  textYellow: { color: '#854d0e' },
  
  approveButton: { backgroundColor: '#1e40af', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  approveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});