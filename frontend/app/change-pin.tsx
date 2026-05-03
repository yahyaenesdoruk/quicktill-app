import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/Colors';
import { AdminService } from '../src/services/AdminService';

export default function ChangePinScreen() {
  const router = useRouter();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleChangePin = async () => {
    if (!currentPin || !newPin || !confirmPin) {
      Alert.alert('Hata', 'Tüm alanları doldurun!');
      return;
    }
    if (newPin.length < 4) {
      Alert.alert('Hata', 'Yeni şifre en az 4 haneli olmalıdır!');
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert('Hata', 'Yeni şifreler eşleşmiyor!');
      return;
    }
    const ok = await AdminService.verifyPin(currentPin);
    if (!ok) {
      Alert.alert('Hata', 'Mevcut şifre yanlış!');
      return;
    }
    await AdminService.setPin(newPin);
    Alert.alert('Başarılı', 'Şifre güncellendi!', [
      { text: 'Tamam', onPress: () => router.back() },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Şifreyi Değiştir</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <Ionicons name="key" size={64} color={Colors.primary} style={styles.icon} />

        <TextInput
          style={styles.input}
          placeholder="Mevcut Şifre"
          secureTextEntry
          value={currentPin}
          onChangeText={setCurrentPin}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder="Yeni Şifre (en az 4 hane)"
          secureTextEntry
          value={newPin}
          onChangeText={setNewPin}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder="Yeni Şifre (Tekrar)"
          secureTextEntry
          value={confirmPin}
          onChangeText={setConfirmPin}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.button} onPress={handleChangePin}>
          <Text style={styles.buttonText}>Şifreyi Güncelle</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  content: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
  },
  icon: { marginBottom: 32, marginTop: 16 },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: Colors.white,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
