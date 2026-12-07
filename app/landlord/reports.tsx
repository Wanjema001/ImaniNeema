import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../../supabase';

export default function LandlordReportsScreen() {
  const [loading, setLoading] = useState<string | null>(null);

  const generatePdf = async (htmlContent: string) => {
    try {
      const { base64 } = await Print.printToFileAsync({ html: htmlContent, base64: true });
      if (!base64) throw new Error("Failed to generate Base64 PDF data.");
      const docDir = FileSystem.documentDirectory;
      if (!docDir) throw new Error("Storage directory is not available.");
      const newUri = `${docDir}Report_${Date.now()}.pdf`;
      await FileSystem.writeAsStringAsync(newUri, base64, { encoding: FileSystem.EncodingType.Base64 });
      await Sharing.shareAsync(newUri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error: any) {
      Alert.alert('Error generating PDF', error.message);
    } finally {
      setLoading(null);
    }
  };

  const getMyUnitIds = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user.id);
    if (!apts || apts.length === 0) return [];
    const aptIds = apts.map(a => a.id);
    const { data: units } = await supabase.from('units').select('id').in('apartment_id', aptIds);
    return units?.map(u => u.id) || [];
  };

  const generateFinancialReport = async () => {
    setLoading('financial');
    try {
      const unitIds = await getMyUnitIds();
      if (unitIds.length === 0) throw new Error("No properties assigned to you.");

      const { data: ledgers } = await supabase.from('tenant_ledgers').select('current_balance, rent_balance, water_balance').in('unit_id', unitIds);
      const { data: payments } = await supabase.from('payment_submissions').select('amount, status').in('unit_id', unitIds);

      let totalArrears = 0, totalRent = 0, totalWater = 0;
      ledgers?.forEach(l => {
        totalArrears += Number(l.current_balance);
        totalRent += Number(l.rent_balance);
        totalWater += Number(l.water_balance);
      });
      let totalCollected = 0;
      payments?.forEach(p => { if (p.status === 'APPROVED') totalCollected += Number(p.amount); });

      const html = `
        <html><body style="font-family: Helvetica; padding: 40px;">
          <h1 style="color: #1e40af;">My Portfolio Financial Report</h1>
          <p>Generated on: ${new Date().toLocaleString()}</p>
          <hr/><h2>Summary</h2>
          <p><strong>Total Collected:</strong> KSh ${totalCollected.toLocaleString()}</p>
          <p><strong>Total Outstanding Arrears:</strong> KSh ${totalArrears.toLocaleString()}</p>
          <ul>
            <li>Rent Arrears: KSh ${totalRent.toLocaleString()}</li>
            <li>Water Arrears: KSh ${totalWater.toLocaleString()}</li>
          </ul>
        </body></html>
      `;
      await generatePdf(html);
    } catch (e: any) { Alert.alert('Error', e.message); setLoading(null); }
  };

  const generateMaintenanceReport = async () => {
    setLoading('maintenance');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: apts } = await supabase.from('apartments').select('id').eq('landlord_id', user?.id);
      const aptIds = apts?.map(a => a.id) || [];

      const { data: tickets } = await supabase.from('maintenance_tickets').select('title, status, created_at, units(unit_number)').in('apartment_id', aptIds);
      const open = tickets?.filter(t => t.status === 'OPEN').length || 0;
      const resolved = tickets?.filter(t => t.status === 'RESOLVED').length || 0;

      let tableRows = '';
      tickets?.forEach((t: any) => {
        const unitNum = Array.isArray(t.units) ? t.units[0]?.unit_number : t.units?.unit_number;
        tableRows += `<tr><td style="border: 1px solid #ccc; padding: 8px;">${t.created_at.split('T')[0]}</td><td style="border: 1px solid #ccc; padding: 8px;">${unitNum || 'N/A'}</td><td style="border: 1px solid #ccc; padding: 8px;">${t.title}</td><td style="border: 1px solid #ccc; padding: 8px;">${t.status}</td></tr>`;
      });

      const html = `
        <html><body style="font-family: Helvetica; padding: 40px;">
          <h1 style="color: #f59e0b;">My Portfolio Maintenance Report</h1>
          <p>Generated on: ${new Date().toLocaleString()}</p>
          <p><strong>Open:</strong> ${open} | <strong>Resolved:</strong> ${resolved}</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <tr style="background: #f1f5f9;"><th style="border: 1px solid #ccc; padding: 8px;">Date</th><th style="border: 1px solid #ccc; padding: 8px;">Unit</th><th style="border: 1px solid #ccc; padding: 8px;">Issue</th><th style="border: 1px solid #ccc; padding: 8px;">Status</th></tr>
            ${tableRows}
          </table>
        </body></html>
      `;
      await generatePdf(html);
    } catch (e: any) { Alert.alert('Error', e.message); setLoading(null); }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>📊 My Reports</Text>
      <Text style={styles.subtitle}>Generate PDF reports for your properties.</Text>

      <TouchableOpacity style={styles.card} onPress={generateFinancialReport} disabled={!!loading}>
        <Text style={styles.icon}>💰</Text>
        <View style={styles.cardText}><Text style={styles.cardTitle}>Financial Report</Text></View>
        {loading === 'financial' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>

      <TouchableOpacity style={styles.card} onPress={generateMaintenanceReport} disabled={!!loading}>
        <Text style={styles.icon}>🛠️</Text>
        <View style={styles.cardText}><Text style={styles.cardTitle}>Maintenance Report</Text></View>
        {loading === 'maintenance' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>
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
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
});
