import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../../supabase';

export default function TenantProfileScreen() {
  const { id } = useLocalSearchParams();
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      const { data } = await supabase
        .from('users')
        .select(`
          *,
          units ( unit_number, unit_type, monthly_rent, apartments ( building_name ) ),
          tenant_ledgers ( current_balance )
        `)
        .eq('id', id)
        .single();

      if (data) setoTenant(data);
      setLoading(false);
    }
    fetchProfile();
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
});