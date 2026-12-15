import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView, Modal } from 'react-native';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../../supabase';

export default function LandlordReportsScreen() {
  const [loading, setLoading] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentHtml, setCurrentHtml] = useState('');
  const [reportTitle, setReportTitle] = useState('');

  const getMyUnitIds = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user.id);
    if (!apts || apts.length === 0) return [];
    const aptIds = apts.map(a => a.id);
    const { data: units } = await supabase.from('units').select('id').in('apartment_id', aptIds);
    return units?.map(u => u.id) || [];
  };

  const fetchFinancialData = async () => {
    setLoading('financial');
    try {
      const unitIds = await getMyUnitIds();
      if (unitIds.length === 0) throw new Error("No properties assigned.");

      const { data: payments } = await supabase
        .from('payment_submissions')
        .select('amount, created_at, reference_code, users(full_name), units(unit_number, apartments(building_name))')
        .in('unit_id', unitIds)
        .eq('status', 'APPROVED')
        .order('created_at', { ascending: false });

      const { data: ledgers } = await supabase
        .from('tenant_ledgers')
        .select('current_balance, rent_balance, water_balance, users(full_name), units(unit_number, apartments(building_name))')
        .in('unit_id', unitIds)
        .gt('current_balance', 0)
        .order('current_balance', { ascending: false });

      let totalCollected = 0, totalArrears = 0, totalRent = 0, totalWater = 0;
      payments?.forEach(p => totalCollected += Number(p.amount));
      ledgers?.forEach(l => {
        totalArrears += Number(l.current_balance);
        totalRent += Number(l.rent_balance);
        totalWater += Number(l.water_balance);
      });

      let paymentRows = '';
      payments?.forEach((p: any) => {
        const unit = Array.isArray(p.units) ? p.units[0] : p.units;
        const building = unit?.apartments?.building_name || 'N/A';
        paymentRows += `<tr>
          <td>${new Date(p.created_at).toLocaleString()}</td>
          <td>${p.users?.full_name || 'Unknown'}</td>
          <td>${building} - ${unit?.unit_number || 'N/A'}</td>
          <td>KSh ${Number(p.amount).toLocaleString()}</td>
          <td>${p.reference_code ? p.reference_code.substring(0, 15) + '...' : 'N/A'}</td>
        </tr>`;
      });

      let arrearsRows = '';
      ledgers?.forEach((l: any) => {
        const unit = Array.isArray(l.units) ? l.units[0] : l.units;
        const building = unit?.apartments?.building_name || 'N/A';
        arrearsRows += `<tr>
          <td>${l.users?.full_name || 'Unknown'}</td>
          <td>${building} - ${unit?.unit_number || 'N/A'}</td>
          <td>KSh ${Number(l.rent_balance).toLocaleString()}</td>
          <td>KSh ${Number(l.water_balance).toLocaleString()}</td>
          <td style="font-weight: bold; color: #b91c1c;">KSh ${Number(l.current_balance).toLocaleString()}</td>
        </tr>`;
      });

      const pieChartUrl = `https://quickchart.io/chart?c={type:'pie',data:{labels:['Rent','Water'],datasets:[{data:[${totalRent},${totalWater}],backgroundColor:['%231e40af','%233b82f6']}]}}`;

      const html = `
        <html>
        <head>
          <style>
            body { font-family: Helvetica, sans-serif; padding: 30px; color: #334155; }
            h1 { color: #1e40af; text-align: center; margin-bottom: 5px; }
            .header-date { text-align: center; color: #64748b; margin-bottom: 30px; }
            .summary-box { display: flex; justify-content: space-between; margin-bottom: 30px; }
            .card { background: #f8fafc; padding: 15px; border-radius: 10px; width: 45%; text-align: center; border: 1px solid #e2e8f0; }
            .card h3 { margin: 0 0 10px 0; font-size: 14px; color: #475569; }
            .card p { margin: 0; font-size: 24px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
            th { background: #1e40af; color: white; padding: 10px; text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #f8fafc; }
            h2 { color: #0f172a; font-size: 18px; margin-top: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; }
          </style>
        </head>
        <body>
          <h1>My Portfolio Financial Report</h1>
          <p class="header-date">Generated on: ${new Date().toLocaleString()}</p>
          
          <div class="summary-box">
            <div class="card" style="color: #166534;"><h3>TOTAL COLLECTED</h3><p>KSh ${totalCollected.toLocaleString()}</p></div>
            <div class="card" style="color: #b91c1c;"><h3>TOTAL ARREARS</h3><p>KSh ${totalArrears.toLocaleString()}</p></div>
          </div>

          <h2>Arrears Breakdown</h2>
          <img src="${pieChartUrl}" style="width: 250px; height: 200px; display: block; margin: 0 auto;" />

          <h2>Outstanding Balances (Who Owes)</h2>
          <table>
            <tr><th>Tenant Name</th><th>Location</th><th>Rent Arrears</th><th>Water Arrears</th><th>Total Balance</th></tr>
            ${arrearsRows || '<tr><td colspan="5">No outstanding balances.</td></tr>'}
          </table>

          <h2>Recent Approved Payments (Who Paid)</h2>
          <table>
            <tr><th>Date & Time</th><th>Tenant Name</th><th>Location</th><th>Amount</th><th>Reference</th></tr>
            ${paymentRows || '<tr><td colspan="5">No payments recorded.</td></tr>'}
          </table>
        </body>
        </html>
      `;

      setCurrentHtml(html);
      setReportTitle('Comprehensive Financial Report');
      setModalVisible(true);
    } catch (e: any) { Alert.alert('Error', e.message); }
    setLoading(null);
  };

  const fetchMaintenanceData = async () => {
    setLoading('maintenance');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user?.id);
      const aptIds = apts?.map(a => a.id) || [];

      const { data: tickets } = await supabase
        .from('maintenance_tickets')
        .select('title, description, status, created_at, users(full_name), units(unit_number, apartments(building_name))')
        .in('apartment_id', aptIds)
        .order('created_at', { ascending: false });

      const open = tickets?.filter(t => t.status === 'OPEN').length || 0;
      const inProgress = tickets?.filter(t => t.status === 'IN_PROGRESS').length || 0;
      const resolved = tickets?.filter(t => t.status === 'RESOLVED').length || 0;

      let tableRows = '';
      tickets?.forEach((t: any) => {
        const unit = Array.isArray(t.units) ? t.units[0] : t.units;
        const building = unit?.apartments?.building_name || 'N/A';
        let statusColor = t.status === 'OPEN' ? '#b91c1c' : t.status === 'IN_PROGRESS' ? '#d97706' : '#166534';
        
        tableRows += `<tr>
          <td>${new Date(t.created_at).toLocaleString()}</td>
          <td>${t.users?.full_name || 'Unknown'}</td>
          <td>${building} - ${unit?.unit_number || 'N/A'}</td>
          <td><strong>${t.title}</strong><br/><span style="color: #64748b; font-size: 10px;">${t.description}</span></td>
          <td style="color: ${statusColor}; font-weight: bold;">${t.status}</td>
        </tr>`;
      });

      const doughnutChartUrl = `https://quickchart.io/chart?c={type:'doughnut',data:{labels:['Open','In Progress','Resolved'],datasets:[{data:[${open},${inProgress},${resolved}],backgroundColor:['%23ef4444','%23f59e0b','%2310b981']}]}}`;

      const html = `
        <html>
        <head>
          <style>
            body { font-family: Helvetica, sans-serif; padding: 30px; color: #334155; }
            h1 { color: #f59e0b; text-align: center; margin-bottom: 5px; }
            .header-date { text-align: center; color: #64748b; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
            th { background: #f59e0b; color: white; padding: 10px; text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
            tr:nth-child(even) { background: #f8fafc; }
            h2 { color: #0f172a; font-size: 18px; margin-top: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; }
          </style>
        </head>
        <body>
          <h1>My Portfolio Maintenance Report</h1>
          <p class="header-date">Generated on: ${new Date().toLocaleString()}</p>
          
          <h2>Ticket Status Overview</h2>
          <img src="${doughnutChartUrl}" style="width: 250px; height: 200px; display: block; margin: 0 auto;" />

          <h2>Maintenance Ticket Log</h2>
          <table>
            <tr><th>Date Reported</th><th>Tenant Name</th><th>Location</th><th>Issue Details</th><th>Status</th></tr>
            ${tableRows || '<tr><td colspan="5">No maintenance tickets recorded.</td></tr>'}
          </table>
        </body>
        </html>
      `;

      setCurrentHtml(html);
      setReportTitle('Comprehensive Maintenance Report');
      setModalVisible(true);
    } catch (e: any) { Alert.alert('Error', e.message); }
    setLoading(null);
  };

  const handleView = async () => {
    setModalVisible(false);
    try { await Print.printAsync({ html: currentHtml }); } catch (error) { Alert.alert('Error', 'Could not open preview.'); }
  };

  const handlePrint = async () => {
    setModalVisible(false);
    try { await Print.printAsync({ html: currentHtml }); } catch (error) { Alert.alert('Error', 'Could not open print dialog.'); }
  };

  const handleDownload = async () => {
    setModalVisible(false);
    try {
      const { base64 } = await Print.printToFileAsync({ html: currentHtml, base64: true });
      if (!base64) throw new Error("Failed to generate data.");
      const docDir = FileSystem.documentDirectory;
      if (!docDir) throw new Error("Storage not available.");
      
      const newUri = `${docDir}Report_${Date.now()}.pdf`;
      await FileSystem.writeAsStringAsync(newUri, base64, { encoding: FileSystem.EncodingType.Base64 });
      await Sharing.shareAsync(newUri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error: any) { Alert.alert('Error', error.message); }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>📊 My Reports</Text>
      <Text style={styles.subtitle}>Generate, view, print, or download comprehensive PDF reports.</Text>

      <TouchableOpacity style={styles.card} onPress={fetchFinancialData} disabled={!!loading}>
        <Text style={styles.icon}>💰</Text>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Comprehensive Financial Report</Text>
          <Text style={styles.cardDesc}>Payment logs, arrears, timestamps, and charts.</Text>
        </View>
        {loading === 'financial' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>

      <TouchableOpacity style={styles.card} onPress={fetchMaintenanceData} disabled={!!loading}>
        <Text style={styles.icon}>🛠️</Text>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Comprehensive Maintenance Report</Text>
          <Text style={styles.cardDesc}>Full ticket logs with timestamps and tenant details.</Text>
        </View>
        {loading === 'maintenance' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{reportTitle}</Text>
            <Text style={styles.modalSubtitle}>What would you like to do?</Text>

            <View style={styles.actionGrid}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3b82f6' }]} onPress={handleView}>
                <Text style={styles.actionIcon}>👁️</Text>
                <Text style={styles.actionText}>View</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#10b981' }]} onPress={handleDownload}>
                <Text style={styles.actionIcon}>📥</Text>
                <Text style={styles.actionText}>Download</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]} onPress={handlePrint}>
                <Text style={styles.actionIcon}>🖨️</Text>
                <Text style={styles.actionText}>Print</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#f8fafc' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 16, elevation: 2 },
  icon: { fontSize: 32, marginRight: 16 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardDesc: { fontSize: 12, color: '#64748b' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  actionGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 20 },
  actionBtn: { flex: 1, paddingVertical: 20, borderRadius: 16, alignItems: 'center' },
  actionIcon: { fontSize: 28, marginBottom: 8 },
  actionText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  cancelBtn: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, alignItems: 'center' },
  cancelText: { color: '#475569', fontWeight: 'bold', fontSize: 16 },
});