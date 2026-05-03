import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/Colors';
import { useAuth } from '../src/context/AuthContext';

export default function AdminPanelScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  if (user?.role !== 'admin') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Yönetici Paneli</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.noAccess}>
          <Ionicons name="lock-closed" size={72} color={Colors.error} />
          <Text style={styles.noAccessTitle}>Erişim Yok</Text>
          <Text style={styles.noAccessText}>
            Bu alana erişmek için yönetici hesabı gereklidir.
          </Text>
        </View>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert(
      'Çıkış Yap',
      'Hesabınızdan çıkmak istediğinize emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Yönetici Paneli</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.userBadge}>
        <Ionicons name="person-circle-outline" size={20} color={Colors.primary} />
        <Text style={styles.userEmail}>{user.email}</Text>
        <View style={styles.adminTag}>
          <Text style={styles.adminTagText}>Admin</Text>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.grid}>
        <TouchableOpacity style={styles.card} onPress={() => router.push('/add-barcode-product')}>
          <Ionicons name="barcode-outline" size={48} color={Colors.primary} />
          <Text style={styles.cardTitle}>Barkodlu Ürün Ekle</Text>
          <Text style={styles.cardDesc}>Barkod okutarak ürün kaydet</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/add-manual-product')}>
          <Ionicons name="create-outline" size={48} color={Colors.primary} />
          <Text style={styles.cardTitle}>Manuel Ürün Ekle</Text>
          <Text style={styles.cardDesc}>Barkodsuz ürün kaydet</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/product-management')}>
          <Ionicons name="list-outline" size={48} color={Colors.error} />
          <Text style={styles.cardTitle}>Ürün Listesi</Text>
          <Text style={styles.cardDesc}>Ürünleri görüntüle ve sil</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.logoutCard]} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={48} color={Colors.error} />
          <Text style={[styles.cardTitle, { color: Colors.error }]}>Çıkış Yap</Text>
          <Text style={styles.cardDesc}>Hesabınızdan çıkın</Text>
        </TouchableOpacity>
      </ScrollView>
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
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  userEmail: { flex: 1, fontSize: 14, color: Colors.textSecondary },
  adminTag: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  adminTagText: { fontSize: 11, fontWeight: '700', color: Colors.white },
  content: { flex: 1 },
  grid: { padding: 16, gap: 16 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  logoutCard: { borderWidth: 1, borderColor: '#FFCDD2' },
  cardTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, marginTop: 16, marginBottom: 8 },
  cardDesc: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  noAccess: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  noAccessTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.error,
    marginTop: 16,
    marginBottom: 8,
  },
  noAccessText: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
