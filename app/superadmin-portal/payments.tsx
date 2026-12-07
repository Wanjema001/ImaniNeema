import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Image, Modal, Dimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';

export default function GlobalPaymentsScreen() {
  const [payments, setPayments] = useState<any[]>([]);
  const [filteredPayments, setFilteredPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'PENDING' | 'APPROVED'>('ALL');
  const [totalCollected, setTotalCollected] = useState(0);
  
  // Image modal state
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  async function fetchPayments() {
    // Fetch all payments with tenant, unit, and landlord details
    const { data, error } = await supabase
      .from('payment_submissions')
      .select(`
        *,
        users ( full_name ),
        units ( unit_number, apartments ( building_name, users(full_name) ) )
      `)
      .order('created_at', { ascending: false });

    if (data) {
      setPayments(data);
      applyFilter(data, activeFilter);
      
      // Calculate total approved revenue
      const approvedTotal = data
        .filter(p => p.status === 'APPROVED')
        .reduce((sum, p) => sum + Number(p.amount), 0);
      setTotalCollected(approvedTotal);
    }
    setLoading(false);
  }

  function applyFilter(data: any[], filter: string) {
    setActiveFilter(filter as any);
    if (filter === 'ALL') {
      setFilteredPayments(data);
    } else {
      setFilteredPayments(data.filter(p => p.status === filter));
    }
  }

  useFocusEffect(useCallback(() => { fetchPayments(); }, []));

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>💵 Global Payments</Text>
      <Text style={styles.subtitle}>All transactions across all landlords.</Text>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>TOTAL COLLECTED (APPROVED)</Text>
        <Text style={styles.summaryValue}>KSh {totalCollected.toLocaleString()}</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {['ALL', 'PENDING', 'APPROVED'].map((filter) => (
          <TouchableOpacity 
            key={filter}
            style={[styles.filterTab, activeFilter === filter && styles.filterTabActive]}
            onPress={() => applyFilter(payments, filter)}
          >
            <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Payments List */}
      {filteredPayments.length === 0 ? (
        <Text style={styles.emptyText}>No payments found for this filter.</Text>
      ) : (
        <FlatList
          data={filteredPayments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const landlordName = item.units?.apartments?.users?.full_name || 'Unknown Landlord';
            const isPending = item.status === 'PENDING';
            const isApproved = item.status === 'APPROVED';

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.tenantName}>{item.users?.full_name}</Text>
                  <Text style={[styles.amount, isApproved ? styles.textGreen : isPending ? styles.textYellow : styles.textRed]}>
                    KSh {item.amount.toLocaleString()}
                  </Text>
                </View>
                
                <Text style={styles.location}>
                  {item.units?.apartments?.building_name} (Unit {item.units?.unit_number})
                </Text>
                
                <View style={styles.footer}>
                  <Text style={styles.landlord}>Landlord: {landlordName}</Text>
                  <View style={[styles.badge, isApproved ? styles.badgeGreen : isPending ? styles.badgeYellow : styles.badgeRed]}>
                    <Text style={styles.badgeText}>{item.status}</Text>
                  </View>
                </View>

                {item.receipt_url && (
                  <TouchableOpacity onPress={() => setSelectedImage(item.receipt_url)} style={styles.receiptBtn}>
                    <Text style={styles.receiptBtnText}>📎 View Receipt</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Full Screen Image Viewer Modal */}
      <Modal visible={!!selectedImage} transparent={true} animationType="fade">
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)}>
            <Text style={styles.closeButtonText}>✕ Close</Text>
          </TouchableOpacity>
          {selectedImage && (
            <Image source={{ uri: selectedImage }} style={styles.fullScreenImage} resizeMode="contain" />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 20 },
  emptyText: { color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 40 },

  // Summary Card
  summaryCard: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#334155' },
  summaryLabel: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 1, marginBottom: 8 },
  summaryValue: { fontSize: 32, fontWeight: 'bold', color: '#10b981' },

  // Filter Tabs
  filterContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  filterTab: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#1e293b', alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  filterTabActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  filterText: { color: '#94a3b8', fontWeight: 'bold', fontSize: 12 },
  filterTextActive: { color: '#fff' },

  // Payment Cards
  card: { backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tenantName: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  amount: { fontSize: 18, fontWeight: 'bold' },
  textGreen: { color: '#10b981' },
  textYellow: { color: '#f59e0b' },
  textRed: { color: '#ef4444' },
  location: { fontSize: 14, color: '#94a3b8', marginBottom: 12 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 12 },
  landlord: { fontSize: 12, color: '#64748b', flex: 1, marginRight: 10 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeGreen: { backgroundColor: '#064e3b' },
  badgeYellow: { backgroundColor: '#78350f' },
  badgeRed: { backgroundColor: '#7f1d1d' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#fff' },

  // Receipt Button
  receiptBtn: { marginTop: 12, backgroundColor: '#0f172a', padding: 10, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  receiptBtnText: { color: '#3b82f6', fontSize: 12, fontWeight: 'bold' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  fullScreenImage: { width: Dimensions.get('window').width, height: Dimensions.get('window').height * 0.8 },
  closeButton: { position: 'absolute', top: 50, right: 20, backgroundColor: '#ef4444', padding: 10, borderRadius: 8, zIndex: 10 },
  closeButtonText: { color: '#fff', fontWeight: 'bold' },
});