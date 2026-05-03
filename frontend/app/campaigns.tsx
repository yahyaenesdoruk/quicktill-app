import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { CampaignService } from '../src/services/CampaignService';
import { Campaign } from '../src/models/Campaign';
import { Colors } from '../src/constants/Colors';
import { useAuth } from '../src/context/AuthContext';

export default function CampaignsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadCampaigns();
    }, [])
  );

  const loadCampaigns = async () => {
    try {
      setError('');
      const data = user?.role === 'admin'
        ? await CampaignService.getAllCampaigns()
        : await CampaignService.getMyCampaigns();
      setCampaigns(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (campaign: Campaign) => {
    Alert.alert('Kampanyayı Sil', `"${campaign.title}" silinsin mi?`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive',
        onPress: async () => {
          try {
            await CampaignService.deleteCampaign(campaign.id);
            loadCampaigns();
          } catch (e: any) {
            Alert.alert('Hata', e.message);
          }
        },
      },
    ]);
  };

  const handleToggle = async (campaign: Campaign) => {
    try {
      await CampaignService.toggleCampaign(campaign.id, !campaign.isActive);
      loadCampaigns();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const formatDiscount = (c: Campaign) =>
    c.discountType === 'percentage' ? `%${c.discountValue}` : `${c.discountValue}₺`;

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Kampanyalar</Text>
        {user?.role === 'admin' && (
          <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/add-campaign')}>
            <Ionicons name="add" size={24} color={Colors.white} />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <View style={styles.centered}>
          <Ionicons name="wifi-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.errorText}>Bağlantı kurulamadı</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadCampaigns}>
            <Text style={styles.retryText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : campaigns.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="pricetag-outline" size={80} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Aktif kampanya yok</Text>
          <Text style={styles.emptyDesc}>
            {user?.role === 'admin'
              ? 'Yeni kampanya oluşturmak için + butonuna basın'
              : 'Şu an geçerli bir kampanya bulunmuyor'}
          </Text>
          {user?.role === 'admin' && (
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/add-campaign')}>
              <Ionicons name="add" size={20} color={Colors.white} />
              <Text style={styles.emptyBtnText}>Kampanya Oluştur</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={campaigns}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={[styles.card, !item.isActive && styles.cardInactive]}>
              <View style={styles.cardTop}>
                <View style={[
                  styles.discountBadge,
                  item.targetType === 'specific' && styles.discountBadgeSpecific,
                ]}>
                  <Text style={styles.discountText}>{formatDiscount(item)} İndirim</Text>
                </View>
                <View style={[
                  styles.targetBadge,
                  item.targetType === 'specific' ? styles.targetSpecific : styles.targetAll,
                ]}>
                  <Ionicons
                    name={item.targetType === 'all' ? 'people-outline' : 'person-outline'}
                    size={12}
                    color={item.targetType === 'all' ? Colors.primary : '#7B1FA2'}
                  />
                  <Text style={[
                    styles.targetText,
                    item.targetType === 'specific' && styles.targetTextSpecific,
                  ]}>
                    {item.targetType === 'all' ? 'Herkese Özel' : 'Kişiye Özel'}
                  </Text>
                </View>
                {!item.isActive && (
                  <View style={styles.inactiveBadge}>
                    <Text style={styles.inactiveText}>Pasif</Text>
                  </View>
                )}
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.description}</Text>

              <View style={styles.cardDates}>
                <Ionicons name="calendar-outline" size={13} color={Colors.textSecondary} />
                <Text style={styles.datesText}>
                  {new Date(item.startDate).toLocaleDateString('tr-TR')} –{' '}
                  {new Date(item.endDate).toLocaleDateString('tr-TR')}
                </Text>
              </View>

              {user?.role === 'admin' && (
                <View style={styles.adminActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, item.isActive ? styles.pauseBtn : styles.activateBtn]}
                    onPress={() => handleToggle(item)}
                  >
                    <Ionicons
                      name={item.isActive ? 'pause' : 'play'}
                      size={14} color={Colors.white}
                    />
                    <Text style={styles.actionBtnText}>
                      {item.isActive ? 'Duraklat' : 'Aktifleştir'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(item)}>
                    <Ionicons name="trash-outline" size={14} color={Colors.white} />
                    <Text style={styles.actionBtnText}>Sil</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { fontSize: 24, fontWeight: '700', color: Colors.text },
  addBtn: {
    backgroundColor: Colors.primary, width: 44, height: 44,
    borderRadius: 22, justifyContent: 'center', alignItems: 'center',
  },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    elevation: 2, shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4,
    gap: 8,
  },
  cardInactive: { opacity: 0.6 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  discountBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  discountBadgeSpecific: { backgroundColor: '#F3E5F5' },
  discountText: { fontSize: 13, fontWeight: '700', color: Colors.primaryDark },
  targetBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  targetAll: { backgroundColor: '#E8F5E9' },
  targetSpecific: { backgroundColor: '#F3E5F5' },
  targetText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  targetTextSpecific: { color: '#7B1FA2' },
  inactiveBadge: { backgroundColor: Colors.border, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  inactiveText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  cardDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  cardDates: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  datesText: { fontSize: 12, color: Colors.textSecondary },
  adminActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 8, borderRadius: 8,
  },
  pauseBtn: { backgroundColor: Colors.textSecondary },
  activateBtn: { backgroundColor: Colors.primary },
  deleteBtn: { backgroundColor: Colors.error },
  actionBtnText: { fontSize: 13, fontWeight: '600', color: Colors.white },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: Colors.text, marginTop: 16 },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 14,
    borderRadius: 12, marginTop: 24,
  },
  emptyBtnText: { fontSize: 16, fontWeight: '600', color: Colors.white },
  errorText: { fontSize: 16, color: Colors.textSecondary, marginTop: 12 },
  retryBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: Colors.primary, borderRadius: 12 },
  retryText: { fontSize: 15, fontWeight: '600', color: Colors.white },
});
