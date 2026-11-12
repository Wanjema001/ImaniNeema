import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';

export default function TenantScreen() {
  const [loading, setLoading] = useState(true);
  const [tenantData, setTenantData] = useState<any>(null);

 /* useEffect(() => {
    async function fetchTenantData() {
      // 1. Get logged-in user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 2. Fetch user profile, their ledger, and the unit details
      const { data, error } = await supabase
        .from('users')
        .select(`
          full_name,
          tenant_ledgers (
            current_balance,
            units (
              unit_number,
              unit_type,
              monthly_rent,
              apartments ( building_name )
            )
          )
        `)
        .eq('id', user.id)
        .single();

      if (data) {
        // Handle the case where the ledger array might be empty
        const ledger = data.tenant_ledgers?.[0] || data.tenant_ledgers; 
        setTenantData({ ...data, ledger });
      } else {
        console.log("Error fetching data:", error);
      }
      setLoading(false);
    }

    fetchTenantData();
  }, []);*/

  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    async function fetchTenantData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch profile & ledger
      const { data, error } = await supabase
        .from('users')
        .select(`
          full_name,
          last_read_announcements_at,
          tenant_ledgers (
            current_balance,
            units (
              unit_number, unit_type, monthly_rent, apartment_id,
              apartments ( building_name )
            )
          )
        `)
        .eq('id', user.id)
        .single();

      if (data) {
        const ledger = data.tenant_ledgers?.[0] || data.tenant_ledgers; 
        setTenantData({ ...data, ledger });

        // 2. Fetch Announcements (Targeted to them OR to everyone)
        const { data: targeted } = await supabase
          .from('announcement_targets')
          .select('announcement_id')
          .eq('tenant_id', user.id);
          
        const targetedIds = targeted?.map(t => t.announcement_id) || [];
        
        let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });
        
        if (targetedIds.length > 0) {
          query = query.or(`target_type.eq.ALL,id.in.(${targetedIds.join(',')})`);
        } else {
          query = query.eq('target_type', 'ALL');
        }

        const { data: annData } = await query;
        
        if (annData) {
          setAnnouncements(annData);
          
          // 3. Calculate unread count
          const lastRead = data.last_read_announcements_at ? new Date(data.last_read_announcements_at) : new Date(0);
          const unread = annData.filter(a => new Date(a.created_at) > lastRead).length;
          setUnreadCount(unread);

          // 4. Mark as read (update their timestamp to now)
          await supabase.from('users').update({ last_read_announcements_at: new Date().toISOString() }).eq('id', user.id);
        }
      }
      setLoading(false);
    }
    fetchTenantData();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/auth/login');
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#047857" /></View>;
  }

  if (!tenantData || !tenantData.ledger) {
    return (
      <View style={styles.center}>
        <Text>No ledger data found for this tenant.</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const unit = tenantData.ledger.units;
  const buildingName = unit?.apartments?.building_name || 'Unknown Building';
  const balance = tenantData.ledger.current_balance;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {tenantData.full_name.split(' ')[0]}</Text>
        <Text style={styles.subtitle}>Welcome to your resident portal.</Text>
      </View>

      {/* Financial Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={[styles.balanceAmount, balance > 0 ? styles.textRed : styles.textGreen]}>
          KSh {balance.toLocaleString()}
        </Text>
        <Text style={styles.balanceStatus}>
          {balance > 0 ? '⚠️ Arrears: Please clear your balance.' : balance < 0 ? '✅ Credit: You have overpaid!' : '✅ You are up to date.'}
        </Text>
        <TouchableOpacity style={styles.payButton}>
          <Text style={styles.payButtonText}>Pay via M-Pesa</Text>
        </TouchableOpacity>
      </View>

      {/* Unit Details Card */}
      <View style={styles.detailsCard}>
        <Text style={styles.cardTitle}>My Residence</Text>
        <Text style={styles.detailRow}>Building: <Text style={styles.detailValue}>{buildingName}</Text></Text>
        <Text style={styles.detailRow}>Unit: <Text style={styles.detailValue}>{unit?.unit_number}</Text></Text>
        <Text style={styles.detailRow}>Type: <Text style={styles.detailValue}>{unit?.unit_type}</Text></Text>
        <Text style={styles.detailRow}>Monthly Rent: <Text style={styles.detailValue}>KSh {unit?.monthly_rent.toLocaleString()}</Text></Text>
      </View>

            {/* Action Buttons */}
      <TouchableOpacity 
        style={styles.actionButton} 
        onPress={() => router.push('/tenant/submit-request')}
      >
        <Text style={styles.actionButtonText}>🔧 Submit Maintenance Request</Text>
      </TouchableOpacity>

            {/* Move Out Notice Button */}
      <TouchableOpacity 
        style={[styles.actionButton, { backgroundColor: '#f97316' }]} 
        onPress={() => router.push('/tenant/move-out')}
      >
        <Text style={styles.actionButtonText}>🚪 Submit Move-Out Notice</Text>
      </TouchableOpacity>

            <TouchableOpacity 
        style={[styles.actionButton, { backgroundColor: '#f59e0b' }]} 
        onPress={() => router.push('/profile/change-password')}
      >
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
  balanceLabel: { fontSize: 16, color: '#64748b', marginBottom: 8 },
  balanceAmount: { fontSize: 36, fontWeight: 'bold', marginBottom: 8 },
  textRed: { color: '#ef4444' },
  textGreen: { color: '#10b981' },
  balanceStatus: { fontSize: 14, color: '#475569', marginBottom: 20, textAlign: 'center' },
  payButton: { backgroundColor: '#10b981', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8, width: '100%', alignItems: 'center' },
  payButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  detailsCard: { backgroundColor: '#fff', padding: 20, borderRadius: 16, elevation: 2, marginBottom: 30 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 },
  detailRow: { fontSize: 15, color: '#64748b', marginBottom: 8 },
  detailValue: { color: '#0f172a', fontWeight: '600' },

  logoutButton: { backgroundColor: '#ef4444', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 40 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

    actionButton: { backgroundColor: '#0ea5e9', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 16 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});