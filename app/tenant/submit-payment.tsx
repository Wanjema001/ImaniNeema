import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../supabase';
import * as ImagePicker from 'expo-image-picker';

export default function SubmitPaymentScreen() {
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  async function submitPayment() {
    if (!amount) {
      Alert.alert('Error', 'Please enter the amount paid.');
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: unitData } = await supabase
        .from('units')
        .select('id')
        .eq('tenant_id', user?.id)
        .single();

      if (!unitData) throw new Error("Could not find your unit.");

      let receiptUrl = null;

      if (image) {
        const fileName = `receipt_${Date.now()}.jpg`;
        const response = await fetch(image);
        const blob = await response.blob();
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('receipts')
          .upload(fileName, blob, { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(fileName);
        receiptUrl = urlData.publicUrl;
      }

      const { error: insertError } = await supabase.from('payment_submissions').insert({
        tenant_id: user?.id,
        unit_id: unitData.id,
        amount: parseFloat(amount),
        reference_code: reference, // Now handles long text
        receipt_url: receiptUrl,
        status: 'PENDING'
      });

      if (insertError) throw insertError;

      Alert.alert('Success', 'Payment submitted! The Admin will verify it shortly.');
      router.back();

    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>💵 Submit Payment Proof</Text>
      <Text style={styles.subtitle}>Upload your bank slip or paste your M-Pesa message.</Text>

      <Text style={styles.label}>Amount Paid (KSh)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., 10000"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      <Text style={styles.label}>M-Pesa Message / Transaction Code</Text>
      <TextInput
        style={[styles.input, { height: 120, textAlignVertical: 'top' }]}
        placeholder="Paste your full M-Pesa SMS here..."
        value={reference}
        onChangeText={setReference}
        multiline={true}
        numberOfLines={5}
        maxLength={1000} 
      />

      <Text style={styles.label}>Upload Receipt / Slip (Optional)</Text>
      
      {image && (
        <Image source={{ uri: image }} style={styles.previewImage} />
      )}

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
          <Text style={styles.imageButtonText}>📷 Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
          <Text style={styles.imageButtonText}>🖼️ Gallery</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.button} onPress={submitPayment} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Submit for Verification</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#10b981', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 12, fontSize: 16 },
  
  previewImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 12, resizeMode: 'cover' },
  
  buttonRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  imageButton: { flex: 1, backgroundColor: '#e2e8f0', padding: 16, borderRadius: 12, alignItems: 'center' },
  imageButtonText: { color: '#475569', fontWeight: 'bold' },
  
  button: { backgroundColor: '#10b981', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});