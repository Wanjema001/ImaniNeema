import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../../supabase';

export default function TenantProfileScreen() {
  const { id } = useLocalSearchParams();
  const [tenant, setTenant] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfileAndPayments() {
      // 1. Fetch Profile, Unit Details, and Ledger
      const { data, error } = await supabase
        .from('users')
        .select(`
          *,
          units ( unit_number, unit_type, monthly_rent, apartments ( building_name ) ),
          tenant_ledgers ( current_balance )
        `)
        .eq('id', id)
        .single();

      if (data) setTenant(data);

      // 2. Fetch Payment History
      const { data: payData } = await supabase
        .from('payment_submissions')
        .select('*')
        .eq('tenant_id', id)
        .order('created_at', { ascending: false });
      
      if (payData) setPayments(payData);
      
      setLoading(false);
    }
    fetchProfileAndPayments();
  }, [id]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1e40af" /></View>;
  if (!tenant) return <View style={styles.center}><Text>Tenant not found.</Text></View>;

  const unit = tenant.units?.[0] || tenant.units;
  const ledger = tenant.tenant_ledgers?.[0] || tenant.tenant_ledgers;
  const balance = ledger ? ledger.current_balance : 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>Tenant Profile</Text>

      {/* Personal Details */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>👤 Personal Details</Text>
        <Text style={styles.dataLabel}>Full Name</Text>
        <Text style={styles.dataValue}>{tenant.full_name}</Text>
        
        <Text style={styles.dataLabel}>Email</Text>
        <Text style={styles.dataValue}>{tenant.email}</Text>

        <Text style={styles.dataLabel}>Phone</Text>
        <Text style={styles.dataValue}>{tenant.phone_number}</Text>
      </View>

      {/* Next of Kin */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>🚨 Next of Kin</Text>
        <Text style={styles.dataLabel}>Name</Text>
        <Text style={styles.dataValue}>{tenant.next_of_kin_name || 'Not provided'}</Text>

        <Text style={styles.dataLabel}>Phone</Text>
        <Text style={styles.dataValue}>{tenant.next_of_kin_phone || 'Not provided'}</Text>
      </View>

      {/* Residence & Financials */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>🏠 Residence & Financials</Text>
        <Text style={styles.dataLabel}>Building</Text>
        <Text style={styles.dataValue}>{unit?.apartments?.building_name || 'N/A'}</Text>

        <Text style={styles.dataLabel}>Unit</Text>
        <Text style={styles.dataValue}>{unit?.unit_number} ({unit?.unit_type})</Text>

        <Text style={styles.dataLabel}>Monthly Rent</Text>
        <Text style={styles.dataValue}>KSh {unit?.monthly_rent}</Text>

        <Text style={[styles.dataLabel, { marginTop: 16 }]}>Current Balance</Text>
        <Text style={[styles.balanceText, balance > 0 ? styles.textRed : styles.textGreen]}>
          KSh {balance.toLocaleString()}
        </Text>
      </View>

      {/* Payment History */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>💵 Payment History</Text>
        {payments.length === 0 ? (
          <Text style={styles.emptyText}>No payments recorded yet.</Text>
        ) : (
          payments.map((pay) => (
            <View key={pay.id} style={styles.paymentRow}>
              <View>
                <Text style={styles.payAmount}>KSh {pay.amount.toLocaleString()}</Text>
                <Text style={styles.payRef}>Ref: {pay.reference_code || 'N/A'}</Text>
                <Text style={styles.payDate}>{new Date(pay.created_at).toLocaleDateString()}</Text>
              </View>
              <View style={[
                styles.statusBadge, 
                pay.status === 'APPROVED' ? styles.badgeGreen : 
                pay.status === 'PENDING' ? styles.badgeYellow : 
                styles.badgeRed
              ]}>
                <Text style={styles.statusText}>{pay.status}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flexGrow: 1, padding: 20, backgroundColor: '#f8fafc' },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#1e40af', marginBottom: 20 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 16, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 },
  dataLabel: { fontSize: 12, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 },
  dataValue: { fontSize: 16, color: '#0f172a', fontWeight: '500', marginBottom: 12 },
  balanceText: { fontSize: 24, fontWeight: 'bold' },
  textRed: { color: '#ef4444' },
  textGreen: { color: '#10b981' },
  
  // Payment History Styles
  emptyText: { color: '#94a3b8', fontStyle: 'italic' },
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 12 },
  payAmount: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  payRef: { fontSize: 12, color: '#64748b', marginTop: 2 },
  payDate: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeGreen: { backgroundColor: '#dcfce7' },
  badgeYellow: { backgroundColor: '#fef08a' },
  badgeRed: { backgroundColor: '#fee2e2' },
  statusText: { fontSize: 10, fontWeight: 'bold', color: '#0f172a' },
});