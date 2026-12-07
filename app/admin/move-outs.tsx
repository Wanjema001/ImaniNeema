import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function AdminMoveOutsScreen() {
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

   async function fetchNotices() {
    const { data, error } = await supabase
      .from('move_out_notices')
      .select(`
        *,
        users ( full_name ),
        units ( unit_number, apartment_id, apartments ( building_name ) )
      `)
      .neq('status', 'PROCESSED') // <-- ADD THIS: Don't show processed notices
      .order('created_at', { ascending: false });

    if (data) {
      setNotices(data);
      

      // Mark unread notices as read by Admin
      const unreadIds = data.filter(n => !n.is_read_by_admin).map(n => n.id);
      if (unreadIds.length > 0) {
        await supabase
          .from('move_out_notices')
          .update({ is_read_by_admin: true })
          .in('id', unreadIds);
      }
    }
    setLoading(false);
  }

     async function processMoveOut(notice: any) {
    Alert.alert(
      'Confirm Move-Out Notice',
      'This will approve the notice and move the tenant to the archive. The unit will remain NOTICE_GIVEN until the execution date.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Acknowledge & Archive', 
          onPress: async () => {
            try {
              // 1. Update notice status to APPROVED
              await supabase.from('move_out_notices').update({ status: 'APPROVED' }).eq('id', notice.id);
              
              // 2. Mark unit as NOTICE_GIVEN
              await supabase.from('units').update({ occupancy_status: 'NOTICE_GIVEN' }).eq('id', notice.unit_id);

              // 3. Archive the Tenant (Set is_active to false)
              // We fetch the unit to get the tenant_id first
              const { data: unitData } = await supabase
                .from('units')
                .select('tenant_id')
                .eq('id', notice.unit_id)
                .single();

              if (unitData && unitData.tenant_id) {
                await supabase
                  .from('users')
                  .update({ is_active: false })
                  .eq('id', unitData.tenant_id);
              }
              
              Alert.alert('Success', 'Notice approved and tenant archived.');
              fetchNotices(); // Refresh list
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🚪 Move-Out Notices</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : notices.length === 0 ? (
        <Text style={styles.emptyText}>No move-out notices submitted.</Text>
      ) : (
        <FlatList
          data={notices}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            // Determine badge styles based on status
            let badgeStyle = styles.badgePending;
            let textStyle = styles.textRed;

            if (item.status === 'APPROVED') {
              badgeStyle = styles.badgeApproved;
              textStyle = styles.textYellow;
            } else if (item.status === 'PROCESSED') {
              badgeStyle = styles.badgeProcessed;
              textStyle = styles.textGreen;
            }

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{item.users?.full_name}</Text>
                  <View style={[styles.statusBadge, badgeStyle]}>
                    <Text style={[styles.badgeText, textStyle]}>
                      {item.status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSubtitle}>{item.units?.apartments?.building_name} - Unit {item.units?.unit_number}</Text>
                <Text style={styles.dateText}>Intended Move-Out: <Text style={{fontWeight: 'bold'}}>{item.move_out_date}</Text></Text>
                {item.reason ? <Text style={styles.reasonText}>Reason: {item.reason}</Text> : null}

                {/* Show Process button ONLY if PENDING */}
                {item.status === 'PENDING' && (
                  <TouchableOpacity style={styles.processButton} onPress={() => processMoveOut(item)}>
                    <Text style={styles.processButtonText}>Acknowledge Notice</Text>
                  </TouchableOpacity>
                )}

                {/* Show status note if APPROVED */}
                {item.status === 'APPROVED' && (
                  <View style={styles.approvedNote}>
                    <Text style={styles.approvedNoteText}>
                      ✅ Notice approved. Use the "Execute Scheduled Move-Outs" button on the dashboard on the move-out date to officially vacate the unit.
                    </Text>
                  </View>
                )}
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
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  dateText: { fontSize: 14, color: '#1e293b', marginBottom: 4 },
  reasonText: { fontSize: 13, color: '#475569', fontStyle: 'italic', marginBottom: 12 },
  
  // Badge Styles
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgePending: { backgroundColor: '#fee2e2' }, // Light Red
  badgeApproved: { backgroundColor: '#fef08a' }, // Light Yellow
  badgeProcessed: { backgroundColor: '#dcfce7' }, // Light Green
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  textRed: { color: '#b91c1c' },
  textYellow: { color: '#854d0e' },
  textGreen: { color: '#166534' },

  // Button & Notes
  processButton: { backgroundColor: '#475569', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  processButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  approvedNote: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, marginTop: 10, borderLeftWidth: 3, borderLeftColor: '#ca8a04' },
  approvedNoteText: { fontSize: 12, color: '#475569', lineHeight: 18 },
});