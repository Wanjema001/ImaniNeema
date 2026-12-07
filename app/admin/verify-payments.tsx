import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert, Image, Modal, Dimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../supabase';
import { logAction } from '../../audit';

export default function VerifyPaymentsScreen() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  async function fetchPayments() {
    const { data, error } = await supabase
      .from('payment_submissions')
      .select(`
        *,
        users ( full_name ),
        units ( unit_number, apartments ( building_name ) )
      `)
      .eq('status', 'PENDING')
      .order('created_at', { ascending: false });

    if (data) setPayments(data);
    setLoading(false);
  }

  async function approvePayment(payment: any) {
    Alert.alert(
      'Confirm Payment',
      `Approve KSh ${payment.amount} from ${payment.users?.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Approve', 
          onPress: async () => {
            try {
              const { data: ledgerData, error: ledgerError } = await supabase
                .from('tenant_ledgers')
                .select('id, rent_balance, water_balance')
                .eq('unit_id', payment.unit_id)
                .limit(1);

              if (ledgerError) throw ledgerError;
              const ledger = ledgerData && ledgerData.length > 0 ? ledgerData[0] : null;

              if (ledger) {
                let remainingPayment = Number(payment.amount);
                let newRent = Number(ledger.rent_balance);
                let newWater = Number(ledger.water_balance);

                if (remainingPayment >= newRent) {
                  remainingPayment -= newRent;
                  newRent = 0;
                  newWater -= remainingPayment;
                } else {
                  newRent -= remainingPayment;
                }

                const newTotalBalance = newRent + newWater;

                await supabase
                  .from('tenant_ledgers')
                  .update({ 
                    rent_balance: newRent,
                    water_balance: newWater,
                    current_balance: newTotalBalance
                  })
                  .eq('id', ledger.id);
              }

              await supabase.from('payment_submissions').update({ status: 'APPROVED' }).eq('id', payment.id);
              await logAction('PAYMENT_APPROVED', `Approved KSh ${payment.amount} from ${payment.users?.full_name}`);

              Alert.alert('Success', 'Payment approved and ledger updated.');
              fetchPayments();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          }
        }
      ]
    );
  }

  useFocusEffect(useCallback(() => { fetchPayments(); }, []));

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#10b981" /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>✅ Verify Payments</Text>
      
      {payments.length === 0 ? (
        <Text style={styles.emptyText}>No pending payments to verify.</Text>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.users?.full_name}</Text>
              <Text style={styles.cardSubtitle}>{item.units?.apartments?.building_name} - Unit {item.units?.unit_number}</Text>
              
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Amount Paid:</Text>
                <Text style={styles.amountValue}>KSh {item.amount.toLocaleString()}</Text>
              </View>

              {/* Styled box for the M-Pesa message */}
              {item.reference_code ? (
                <View style={styles.refBox}>
                  <Text style={styles.refLabel}>M-Pesa Message / Reference:</Text>
                  <Text style={styles.refText}>{item.reference_code}</Text>
                </View>
              ) : null}

              {/* Image Viewer */}
              {item.receipt_url ? (
                <TouchableOpacity onPress={() => setSelectedImage(item.receipt_url)}>
                  <Image 
                    source={{ uri: item.receipt_url }} 
                    style={styles.receiptImage} 
                    resizeMode="cover"
                  />
                  <Text style={styles.viewReceiptText}>Tap image to view full screen</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.noImageText}>No image attached</Text>
              )}

              <TouchableOpacity style={styles.approveButton} onPress={() => approvePayment(item)}>
                <Text style={styles.approveButtonText}>Approve & Update Ledger</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Full Screen Image Modal */}
      <Modal visible={!!selectedImage} transparent={true} animationType="fade">
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)}>
            <Text style={styles.closeButtonText}>✕ Close</Text>
          </TouchableOpacity>
          {selectedImage && <Image source={{ uri: selectedImage }} style={styles.fullScreenImage} resizeMode="contain" />}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#10b981', marginBottom: 20 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f0fdf4', padding: 12, borderRadius: 8, marginBottom: 12 },
  amountLabel: { fontSize: 14, color: '#166534', fontWeight: '600' },
  amountValue: { fontSize: 16, color: '#166534', fontWeight: 'bold' },
  
  // New styles for the long message box
  refBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  refLabel: { fontSize: 12, fontWeight: 'bold', color: '#64748b', marginBottom: 4 },
  refText: { fontSize: 13, color: '#334155', lineHeight: 18 },
  
  receiptImage: { width: '100%', height: 250, borderRadius: 8, marginBottom: 8, backgroundColor: '#f1f5f9' },
  viewReceiptText: { fontSize: 12, color: '#3b82f6', textAlign: 'center', marginBottom: 12 },
  noImageText: { fontSize: 14, color: '#94a3b8', marginBottom: 12, fontStyle: 'italic' },
  
  approveButton: { backgroundColor: '#10b981', padding: 14, borderRadius: 8, alignItems: 'center' },
  approveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  fullScreenImage: { width: Dimensions.get('window').width, height: Dimensions.get('window').height * 0.8 },
  closeButton: { position: 'absolute', top: 50, right: 20, backgroundColor: '#ef4444', padding: 10, borderRadius: 8, zIndex: 10 },
  closeButtonText: { color: '#fff', fontWeight: 'bold' },
});