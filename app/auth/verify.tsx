import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../supabase';

export default function VerifyScreen() {
  const { email } = useLocalSearchParams(); // Get the email passed from the register screen
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  async function verifyOtp() {
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email as string,
      token: otp,
      type: 'signup',
    });

    if (error) {
      Alert.alert('Verification Failed', error.message);
    } else {
      Alert.alert('Success', 'Email verified successfully!');
      router.replace('/(tabs)/admin');
    }
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Your Email</Text>
      <Text style={styles.subtitle}>
        We sent a 6-digit code to {email}. Please enter it below.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter 6-digit code"
        value={otp}
        onChangeText={setOtp}
        keyboardType="number-pad"
        maxLength={6}
      />

      <TouchableOpacity style={styles.button} onPress={verifyOtp} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify & Continue</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1e40af', marginBottom: 12 },
  subtitle: { fontSize: 16, color: '#64748b', marginBottom: 24, lineHeight: 24 },
  input: { backgroundColor: '#f1f5f9', padding: 20, borderRadius: 12, marginBottom: 20, fontSize: 24, textAlign: 'center', letterSpacing: 8 },
  button: { backgroundColor: '#1e40af', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});