import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
// FIX: Imported the legacy file system
import * as FileSystem from 'expo-file-system/legacy'; 
import { supabase } from '../../supabase';

export default function ReportsScreen() {
  const [loading, setLoading] = useState<string | null>(null);

  const generatePdf = async (htmlContent: string) => {
    try {
      // 1. Generate the PDF and request the Base64 string
      const { base64 } = await Print.printToFileAsync({ 
        html: htmlContent,
        base64: true 
      });

      if (!base64) throw new Error("Failed to generate Base64 PDF data.");

      // 2. Define a new, accessible file path
      const docDir = FileSystem.documentDirectory;
      if (!docDir) throw new Error("Storage directory is not available on this device.");
      
      const fileName = `Report_${Date.now()}.pdf`;
      // Safe string concatenation
      const newUri = docDir.endsWith('/') ? `${docDir}${fileName}` : `${docDir}/${fileName}`;

      // 3. Write the Base64 string to the new file
      await FileSystem.writeAsStringAsync(newUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 4. Share the newly created file
      await Sharing.shareAsync(newUri, { 
        UTI: '.pdf', 
        mimeType: 'application/pdf' 
      });
    } catch (error: any) {
      Alert.alert('Error generating PDF', error.message);
    } finally {
      setLoading(null);
    }
  };

  const generateFinancialReport = async () => {
    setLoading('financial');
    try {
      const { data: ledgers } = await supabase.from('tenant_ledgers').select('current_balance, rent_balance, water_balance');
      const { data: payments } = await supabase.from('payment_submissions').select('amount, status');

      let totalArrears = 0;
      let totalRent = 0;
      let totalWater = 0;
      ledgers?.forEach(l => {
        totalArrears += Number(l.current_balance);
        totalRent += Number(l.rent_balance);
        totalWater += Number(l.water_balance);
      });

      let totalCollected = 0;
      payments?.forEach(p => { if (p.status === 'APPROVED') totalCollected += Number(p.amount); });

      const html = `
        <html><body style="font-family: Helvetica; padding: 40px;">
          <h1 style="color: #1e40af;">Imani-Neema Financial Report</h1>
          <p>Generated on: ${new Date().toLocaleString()}</p>
          <hr/>
          <h2>Summary</h2>
          <p><strong>Total Collected (Approved):</strong> KSh ${totalCollected.toLocaleString()}</p>
          <p><strong>Total Outstanding Arrears:</strong> KSh ${totalArrears.toLocaleString()}</p>
          <ul>
            <li>Rent Arrears: KSh ${totalRent.toLocaleString()}</li>
            <li>Water Arrears: KSh ${totalWater.toLocaleString()}</li>
          </ul>
        </body></html>
      `;
      await generatePdf(html);
    } catch (e) { 
      Alert.alert('Error', 'Failed to generate report.');
      setLoading(null);
    }
  };

  const generateMaintenanceReport = async () => {
    setLoading('maintenance');
    try {
      const { data: tickets } = await supabase.from('maintenance_tickets').select('title, status, created_at, units(unit_number)');
      const open = tickets?.filter(t => t.status === 'OPEN').length || 0;
      const resolved = tickets?.filter(t => t.status === 'RESOLVED').length || 0;

      let tableRows = '';
      tickets?.forEach((t: any) => {
        const unitNum = Array.isArray(t.units) ? t.units[0]?.unit_number : t.units?.unit_number;
        
        tableRows += `<tr>
          <td style="border: 1px solid #ccc; padding: 8px;">${t.created_at.split('T')[0]}</td>
          <td style="border: 1px solid #ccc; padding: 8px;">${unitNum || 'N/A'}</td>
          <td style="border: 1px solid #ccc; padding: 8px;">${t.title}</td>
          <td style="border: 1px solid #ccc; padding: 8px;">${t.status}</td>
        </tr>`;
      });

      const html = `
        <html><body style="font-family: Helvetica; padding: 40px;">
          <h1 style="color: #f59e0b;">Maintenance Report</h1>
          <p>Generated on: ${new Date().toLocaleString()}</p>
          <p><strong>Open Tickets:</strong> ${open} | <strong>Resolved Tickets:</strong> ${resolved}</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <tr style="background: #f1f5f9;">
              <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">Date</th>
              <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">Unit</th>
              <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">Issue</th>
              <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">Status</th>
            </tr>
            ${tableRows}
          </table>
        </body></html>
      `;
      await generatePdf(html);
    } catch (e) { 
      Alert.alert('Error', 'Failed to generate report.'); 
      setLoading(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={{ color: '#3b82f6', fontSize: 16 }}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>📊 Reports Center</Text>
      <Text style={styles.subtitle}>Generate PDF reports for your records.</Text>

      <TouchableOpacity style={styles.card} onPress={generateFinancialReport} disabled={!!loading}>
        <Text style={styles.icon}>💰</Text>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Financial Report</Text>
          <Text style={styles.cardDesc}>Total collected, arrears, and rent/water breakdown.</Text>
        </View>
        {loading === 'financial' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>

      <TouchableOpacity style={styles.card} onPress={generateMaintenanceReport} disabled={!!loading}>
        <Text style={styles.icon}>🛠️</Text>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Maintenance Report</Text>
          <Text style={styles.cardDesc}>List of all open and resolved tickets.</Text>
        </View>
        {loading === 'maintenance' && <ActivityIndicator color="#1e40af" />}
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          ℹ️ Reports are generated as PDFs. You can save them to your phone or share them via WhatsApp/Email.
        </Text>
      </View>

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

  infoBox: { backgroundColor: '#eff6ff', padding: 16, borderRadius: 12, marginTop: 20 },
  infoText: { fontSize: 12, color: '#1e40af', lineHeight: 18 }
});