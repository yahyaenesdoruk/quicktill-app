import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../src/services/AuthService';
import { useAuth } from '../src/context/AuthContext';
import { Colors } from '../src/constants/Colors';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    if (!email.trim()) {
      Alert.alert('Hata', 'E-posta adresi girin');
      return;
    }
    setLoading(true);
    try {
      await AuthService.sendOtp(email.trim().toLowerCase());
      setStep('code');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!code.trim()) {
      Alert.alert('Hata', 'Kodu girin');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await AuthService.verifyOtp(
        email.trim().toLowerCase(),
        code.trim()
      );
      await login(token, user);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <View style={styles.logoContainer}>
          <Ionicons name="cart" size={72} color={Colors.primary} />
          <Text style={styles.appName}>QuickTill</Text>
          <Text style={styles.subtitle}>Akıllı Satış Noktası</Text>
        </View>

        {step === 'email' ? (
          <>
            <Text style={styles.label}>E-posta adresiniz</Text>
            <TextInput
              style={styles.input}
              placeholder="ornek@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSendOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.buttonText}>Kod Gönder</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.backRow} onPress={() => setStep('email')}>
              <Ionicons name="arrow-back" size={18} color={Colors.primary} />
              <Text style={styles.sentText}>
                <Text style={styles.sentEmail}>{email}</Text> adresine kod gönderildi
              </Text>
            </TouchableOpacity>

            <Text style={styles.label}>6 haneli doğrulama kodu</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="000000"
              value={code}
              onChangeText={setCode}
              keyboardType="numeric"
              maxLength={6}
              autoFocus
            />
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.buttonText}>Giriş Yap</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resendButton}
              onPress={handleSendOtp}
              disabled={loading}
            >
              <Text style={styles.resendText}>Kodu tekrar gönder</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  inner: { flex: 1, padding: 32, justifyContent: 'center' },
  logoContainer: { alignItems: 'center', marginBottom: 48 },
  appName: {
    fontSize: 36,
    fontWeight: '800',
    color: Colors.primary,
    marginTop: 16,
  },
  subtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: Colors.white,
    marginBottom: 16,
  },
  codeInput: {
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 12,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: '700', color: Colors.white },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  sentText: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  sentEmail: { fontWeight: '600', color: Colors.text },
  resendButton: { alignItems: 'center', padding: 12 },
  resendText: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
});
