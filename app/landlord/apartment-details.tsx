import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function LandlordApartmentDetailsScreen() {
  const { id, name } = useLocalSearchParams();
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchUnitsAndTenants() {
    // Fetch units, tenant details, AND their ledger balance
    const { data, error } = await supabase
      .from('units')
      .select(`
        id, unit_number, unit_type, monthly_rent, occupancy_status,
        users ( full_name, phone_number ),
        tenant_ledgers ( current_balance )
      `)
      .eq('apartment_id', id)
      .order('unit_number', { ascending: true });

    if (data) setUnits(data);
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchUnitsAndTenants();
    }, [id])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{name}</Text>
      <Text style={styles.subtitle}>Tenant & Financial Overview</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#1e40af" style={{ marginTop: 50 }} />
      ) : units.length === 0 ? (
        <Text style={styles.emptyText}>No units added to this building yet.</Text>
      ) : (
        <FlatList
          data={units}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            // Extract balance safely
            const ledger = item.tenant_ledgers?.[0] || item.tenant_ledgers;
            const balance = ledger ? ledger.current_balance : 0;

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Unit {item.unit_number} ({item.unit_type})</Text>
                  <View style={[styles.statusBadge, item.occupancy_status === 'OCCUPIED' ? styles.badgeOccupied : styles.badgeVacant]}>
                    <Text style={[styles.badgeText, item.occupancy_status === 'OCCUPIED' ? styles.textRed : styles.textGreen]}>
                      {item.occupancy_status}
                    </Text>
                  </View>
                </View>
                
                <Text style={styles.rentText}>Monthly Rent: KSh {item.monthly_rent}</Text>

                {item.occupancy_status === 'OCCUPIED' && item.users ? (
                  <View style={styles.tenantBox}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tenantLabel}>Tenant Details:</Text>
                      <Text style={styles.tenantName}>{item.users.full_name}</Text>
                      <Text style={styles.tenantPhone}>📞 {item.users.phone_number}</Text>
                    </View>
                    
                    {/* FINANCIAL REPORT */}
                    <View style={styles.financialBox}>
                      <Text style={styles.financialLabel}>Current Balance</Text>
                      <Text style={[styles.financialAmount, balance > 0 ? styles.textRed : styles.textGreen]}>
                        KSh {balance.toLocaleString()}
                      </Text>
                      <Text style={styles.financialStatus}>
                        {balance > 0 ? 'In Arrears' : balance < 0 ? 'Credit' : 'Up to date'}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.vacantText}>This unit is currently vacant.</Text>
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
  title: { fontSize: 26, fontWeight: 'bold', color: '#0f172a' },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 10 },
  rentText: { fontSize: 14, color: '#475569', marginBottom: 12, fontWeight: '500' },
  
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeOccupied: { backgroundColor: '#fee2e2' },
  badgeVacant: { backgroundColor: '#dcfce7' },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  textRed: { color: '#b91c1c' },
  textGreen: { color: '#166534' },

  tenantBox: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#1e40af', alignItems: 'center' },
  tenantLabel: { fontSize: 12, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' },
  tenantName: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  tenantPhone: { fontSize: 14, color: '#475569', marginTop: 2 },
  
  financialBox: { alignItems: 'flex-end', borderLeftWidth: 1, borderLeftColor: '#cbd5e1', paddingLeft: 12, marginLeft: 12 },
  financialLabel: { fontSize: 10, color: '#64748b', textTransform: 'uppercase', marginBottom: 2 },
  financialAmount: { fontSize: 16, fontWeight: 'bold' },
  financialStatus: { fontSize: 10, color: '#64748b', marginTop: 2 },

  vacantText: { fontSize: 14, color: '#94a3b8', fontStyle: 'italic' },
});