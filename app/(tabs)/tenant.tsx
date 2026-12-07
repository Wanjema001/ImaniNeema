import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function TenantScreen() {
  const [loading, setLoading] = useState(true);
  const [tenantData, setTenantData] = useState<any>(null);

  // useFocusEffect ensures this runs every time the tenant clicks the tab
  useFocusEffect(
    useCallback(() => {
      async function fetchTenantData() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from('users')
          .select(`
            full_name,
            tenant_ledgers (
              current_balance,
              rent_balance,
              water_balance,
              units (
                unit_number, unit_type, monthly_rent,
                apartments ( building_name )
              )
            )
          `)
          .eq('id', user.id)
          .single();

        if (data) {
          const ledger = data.tenant_ledgers?.[0] || data.tenant_ledgers; 
          setTenantData({ ...data, ledger });
        }
        setLoading(false);
      }
      fetchTenantData();
    }, [])
  );

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#047857" /></View>;

  if (!tenantData || !tenantData.ledger) {
    return (
      <View style={styles.center}>
        <Text>No ledger data found.</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}><Text style={styles.logoutText}>Log Out</Text></TouchableOpacity>
      </View>
    );
  }

  const ledger = tenantData.ledger;
  const unit = ledger.units;
  const buildingName = unit?.apartments?.building_name || 'Unknown Building';
  
  const totalBalance = Number(ledger.current_balance);
  const rentBalance = Number(ledger.rent_balance);
  const waterBalance = Number(ledger.water_balance);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {tenantData.full_name.split(' ')[0]}</Text>
        <Text style={styles.subtitle}>Welcome to your resident portal.</Text>
      </View>

      {/* Financial Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Outstanding Balance</Text>
        <Text style={[styles.balanceAmount, totalBalance > 0 ? styles.textRed : styles.textGreen]}>
          KSh {totalBalance.toLocaleString()}
        </Text>
        
        <View style={styles.breakdownRow}>
          <View style={styles.breakdownItem}>
            <Text style={styles.breakdownLabel}>Rent Arrears</Text>
            <Text style={styles.breakdownValue}>KSh {rentBalance.toLocaleString()}</Text>
          </View>
          <View style={styles.breakdownDivider} />
          <View style={styles.breakdownItem}>
            <Text style={styles.breakdownLabel}>Water Arrears</Text>
            <Text style={styles.breakdownValue}>KSh {waterBalance.toLocaleString()}</Text>
          </View>
        </View>

        <Text style={styles.balanceStatus}>
          {totalBalance > 0 ? '⚠️ Please clear your balance.' : '✅ You are up to date.'}
        </Text>
      </View>

      {/* Unit Details Card */}
      <View style={styles.detailsCard}>
        <Text style={styles.cardTitle}>My Residence</Text>
        <Text style={styles.detailRow}>Building: <Text style={styles.detailValue}>{buildingName}</Text></Text>
        <Text style={styles.detailRow}>Unit: <Text style={styles.detailValue}>{unit?.unit_number}</Text></Text>
        <Text style={styles.detailRow}>Type: <Text style={styles.detailValue}>{unit?.unit_type}</Text></Text>
        <Text style={styles.detailRow}>Monthly Rent: <Text style={styles.detailValue}>KSh {unit?.monthly_rent.toLocaleString()}</Text></Text>
      </View>

      <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#8b5cf6' }]} onPress={() => router.push('/tenant/submit-payment')}>
        <Text style={styles.actionButtonText}>💵 Submit Payment Proof</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#0ea5e9' }]} onPress={() => router.push('/tenant/submit-request')}>
        <Text style={styles.actionButtonText}>🔧 Submit Maintenance Request</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#f97316' }]} onPress={() => router.push('/tenant/move-out')}>
        <Text style={styles.actionButtonText}>🚪 Submit Move-Out Notice</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#f59e0b' }]} onPress={() => router.push('/profile/change-password')}>
        <Text style={styles.actionButtonText}>🔒 Change Password</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flexGrow: 1, backgroundColor: '#f0fdf4', padding: 20, paddingTop: 60 },
  header: { marginBottom: 20 },
  greeting: { fontSize: 28, fontWeight: 'bold', color: '#065f46' },
  subtitle: { fontSize: 16, color: '#047857' },
  
  balanceCard: { backgroundColor: '#fff', padding: 24, borderRadius: 16, elevation: 3, marginBottom: 20, alignItems: 'center' },
  balanceLabel: { fontSize: 14, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', fontWeight: '600' },
  balanceAmount: { fontSize: 36, fontWeight: 'bold', marginBottom: 16 },
  textRed: { color: '#ef4444' },
  textGreen: { color: '#10b981' },
  balanceStatus: { fontSize: 14, color: '#475569', marginBottom: 20, textAlign: 'center' },

  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', backgroundColor: '#f8fafc', padding: 16, borderRadius: 12, marginBottom: 16 },
  breakdownItem: { flex: 1, alignItems: 'center' },
  breakdownLabel: { fontSize: 11, color: '#64748b', textTransform: 'uppercase', marginBottom: 4, fontWeight: 'bold' },
  breakdownValue: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
  breakdownDivider: { width: 1, backgroundColor: '#cbd5e1', height: '100%' },

  detailsCard: { backgroundColor: '#fff', padding: 20, borderRadius: 16, elevation: 2, marginBottom: 20 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 },
  detailRow: { fontSize: 15, color: '#64748b', marginBottom: 8 },
  detailValue: { color: '#0f172a', fontWeight: '600' },

  actionButton: { padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  logoutButton: { backgroundColor: '#ef4444', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10, marginBottom: 40 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});