import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../supabase';

export default function LoginScreen() {
  const [loginMethod, setLoginMethod] = useState<'EMAIL' | 'PHONE'>('EMAIL');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!password) {
      Alert.alert('Error', 'Please enter your password.');
      return;
    }

    setLoading(true);
    
    // FIX: Added ': any' to bypass strict TypeScript checks
    let credentials: any = {};

    if (loginMethod === 'EMAIL') {
      if (!email) {
        Alert.alert('Error', 'Please enter your email.');
        setLoading(false);
        return;
      }
      credentials = { email: email.trim(), password };
    } else {
      if (!phone) {
        Alert.alert('Error', 'Please enter your phone number.');
        setLoading(false);
        return;
      }
      // Format phone to +254...
      let formattedPhone = phone.replace(/\D/g, ''); 
      if (formattedPhone.startsWith('0')) formattedPhone = '254' + formattedPhone.slice(1);
      if (!formattedPhone.startsWith('+')) formattedPhone = '+' + formattedPhone;

      credentials = { phone: formattedPhone, password };
    }

    const { error } = await supabase.auth.signInWithPassword(credentials);

    if (error) {
      Alert.alert('Login Failed', error.message);
    } else {
      router.replace('/'); 
    }
    setLoading(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          
          <View style={styles.header}>
            <Text style={styles.logo}>Imani-Neema</Text>
            <Text style={styles.motto}>Property Solutions</Text>
            <Text style={styles.tagline}>"Founded on Trust"</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.welcome}>Welcome Back</Text>
            
            {/* Toggle Switch */}
            <View style={styles.toggleContainer}>
              <TouchableOpacity 
                style={[styles.toggleBtn, loginMethod === 'EMAIL' && styles.toggleBtnActive]}
                onPress={() => setLoginMethod('EMAIL')}
              >
                <Text style={[styles.toggleText, loginMethod === 'EMAIL' && styles.toggleTextActive]}>Email</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.toggleBtn, loginMethod === 'PHONE' && styles.toggleBtnActive]}
                onPress={() => setLoginMethod('PHONE')}
              >
                <Text style={[styles.toggleText, loginMethod === 'PHONE' && styles.toggleTextActive]}>Phone</Text>
              </TouchableOpacity>
            </View>

            {/* Input Fields */}
            {loginMethod === 'EMAIL' ? (
              <TextInput
                style={styles.input}
                placeholder="Email address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            ) : (
              <TextInput
                style={styles.input}
                placeholder="Phone Number (e.g., 0712345678)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            )}
            
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.button} onPress={signIn} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Log In</Text>}
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#1e40af' },
  container: { flex: 1, backgroundColor: '#1e40af' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center' },
  header: { alignItems: 'center', paddingTop: 40, paddingBottom: 30 },
  logo: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  motto: { fontSize: 18, color: '#e0e7ff', fontWeight: '600' },
  tagline: { fontSize: 14, color: '#93c5fd', fontStyle: 'italic', marginTop: 4 },
  
  form: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, flex: 1, justifyContent: 'center' },
  welcome: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 16 },
  
  toggleContainer: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 20 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  toggleText: { color: '#64748b', fontWeight: '600' },
  toggleTextActive: { color: '#1e40af' },

  input: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 12, marginBottom: 16 },
  passwordInput: { flex: 1, padding: 16, fontSize: 16 },
  eyeIcon: { padding: 16 },

  button: { backgroundColor: '#1e40af', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});