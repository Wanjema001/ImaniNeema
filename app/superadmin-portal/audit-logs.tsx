import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function AuditLogsScreen() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchLogs() {
    setLoading(true);
    
    // 1. Fetch the raw logs
    const { data: logsData, error: logsError } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (logsError) {
      console.log("ERROR FETCHING LOGS:", logsError.message);
    }

    // 2. Fetch all users to manually map the names
    const { data: usersData } = await supabase
      .from('users')
      .select('id, full_name, role');

    if (logsData) {
      // 3. Match the actor_id to the user's name
      const enrichedLogs = logsData.map(log => {
        const user = usersData?.find(u => u.id === log.actor_id);
        return {
          ...log,
          actor_name: user?.full_name || 'System / Unknown',
          actor_role: user?.role || 'SYSTEM'
        };
      });
      setLogs(enrichedLogs);
    }
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { fetchLogs(); }, []));

  const getActionColor = (type: string) => {
    if (type.includes('RESET') || type.includes('DEACTIVATE') || type.includes('STATUS_CHANGE')) return '#ef4444'; // Red
    if (type.includes('PAYMENT') || type.includes('APPROVED')) return '#10b981'; // Green
    if (type.includes('MOVE_OUT')) return '#f59e0b'; // Yellow
    return '#3b82f6'; // Blue
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>📜 System Audit Logs</Text>
      <Text style={styles.subtitle}>Immutable history of critical system actions.</Text>

      {logs.length === 0 ? (
        <Text style={styles.emptyText}>No audit logs recorded yet. Try resetting a password or approving a payment.</Text>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.logCard}>
              <View style={styles.logHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={[styles.dot, { backgroundColor: getActionColor(item.action_type) }]} />
                  <Text style={styles.actorName}>{item.actor_name}</Text>
                  <Text style={styles.actorRole}>({item.actor_role})</Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(item.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              
              <View style={[styles.actionBadge, { backgroundColor: getActionColor(item.action_type) + '20', borderColor: getActionColor(item.action_type) }]}>
                <Text style={[styles.actionType, { color: getActionColor(item.action_type) }]}>{item.action_type}</Text>
              </View>

              <Text style={styles.description}>{item.description}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 24 },
  emptyText: { color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 40 },
  
  logCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  actorName: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  actorRole: { fontSize: 10, color: '#64748b', marginLeft: 4 },
  timestamp: { fontSize: 11, color: '#64748b' },
  
  actionBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, marginBottom: 8 },
  actionType: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  description: { fontSize: 13, color: '#cbd5e1', lineHeight: 20 },
});