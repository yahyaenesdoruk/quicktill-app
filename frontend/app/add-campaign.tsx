import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CampaignService } from '../src/services/CampaignService';
import { Colors } from '../src/constants/Colors';

export default function AddCampaignScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'specific'>('all');
  const [targetEmailsText, setTargetEmailsText] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) { Alert.alert('Hata', 'Kampanya başlığı girin'); return; }
    if (!description.trim()) { Alert.alert('Hata', 'Açıklama girin'); return; }
    if (!discountValue.trim() || isNaN(parseFloat(discountValue)) || parseFloat(discountValue) <= 0) {
      Alert.alert('Hata', 'Geçerli bir indirim değeri girin'); return;
    }
    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert('Hata', 'Başlangıç ve bitiş tarihi girin (GG.AA.YYYY)'); return;
    }
    if (targetType === 'specific' && !targetEmailsText.trim()) {
      Alert.alert('Hata', 'En az bir e-posta adresi girin'); return;
    }

    const parseDate = (str: string) => {
      const parts = str.split('.');
      if (parts.length !== 3) return null;
      return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).toISOString();
    };

    const start = parseDate(startDate);
    const end = parseDate(endDate);
    if (!start || !end) { Alert.alert('Hata', 'Tarih formatı: GG.AA.YYYY'); return; }
    if (new Date(end) < new Date(start)) {
      Alert.alert('Hata', 'Bitiş tarihi başlangıçtan önce olamaz'); return;
    }

    const targetEmails = targetType === 'specific'
      ? targetEmailsText.split(/[\n,]/).map(e => e.trim()).filter(Boolean)
      : [];

    setLoading(true);
    try {
      await CampaignService.createCampaign({
        title: title.trim(),
        description: description.trim(),
        discountType,
        discountValue: parseFloat(discountValue),
        targetType,
        targetEmails,
        startDate: start,
        endDate: end,
      });
      Alert.alert('Başarılı', 'Kampanya oluşturuldu!', [
        { text: 'Tamam', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kampanya Oluştur</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Kampanya Başlığı</Text>
        <TextInput style={styles.input} placeholder="ör: Hafta Sonu İndirimi" value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Açıklama</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Kampanya detaylarını açıklayın..."
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>İndirim Türü</Text>
        <View style={styles.radioRow}>
          {(['percentage', 'fixed'] as const).map(type => (
            <TouchableOpacity
              key={type}
              style={[styles.radioBtn, discountType === type && styles.radioBtnActive]}
              onPress={() => setDiscountType(type)}
            >
              <Text style={[styles.radioText, discountType === type && styles.radioTextActive]}>
                {type === 'percentage' ? 'Yüzde (%)' : 'Sabit (₺)'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>
          İndirim Değeri ({discountType === 'percentage' ? '%' : '₺'})
        </Text>
        <TextInput
          style={styles.input}
          placeholder={discountType === 'percentage' ? 'ör: 20' : 'ör: 50'}
          value={discountValue}
          onChangeText={setDiscountValue}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Kampanya Hedefi</Text>
        <View style={styles.radioRow}>
          {(['all', 'specific'] as const).map(type => (
            <TouchableOpacity
              key={type}
              style={[styles.radioBtn, targetType === type && styles.radioBtnActive]}
              onPress={() => setTargetType(type)}
            >
              <Ionicons
                name={type === 'all' ? 'people-outline' : 'person-outline'}
                size={16}
                color={targetType === type ? Colors.white : Colors.text}
              />
              <Text style={[styles.radioText, targetType === type && styles.radioTextActive]}>
                {type === 'all' ? 'Herkese' : 'Kişiye Özel'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {targetType === 'specific' && (
          <>
            <Text style={styles.label}>E-posta Adresleri</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder={'Her satıra veya virgülle ayırarak e-posta girin:\nornek@mail.com\nbirisi@mail.com'}
              value={targetEmailsText}
              onChangeText={setTargetEmailsText}
              multiline
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </>
        )}

        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <Text style={styles.label}>Başlangıç</Text>
            <TextInput
              style={styles.input}
              placeholder="GG.AA.YYYY"
              value={startDate}
              onChangeText={setStartDate}
              keyboardType="numeric"
              maxLength={10}
            />
          </View>
          <View style={styles.dateField}>
            <Text style={styles.label}>Bitiş</Text>
            <TextInput
              style={styles.input}
              placeholder="GG.AA.YYYY"
              value={endDate}
              onChangeText={setEndDate}
              keyboardType="numeric"
              maxLength={10}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={Colors.white} />
            : <>
              <Ionicons name="pricetag" size={20} color={Colors.white} />
              <Text style={styles.saveBtnText}>Kampanyayı Yayınla</Text>
            </>
          }
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  form: { padding: 16, gap: 4 },
  label: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    padding: 14, fontSize: 15, backgroundColor: Colors.white,
  },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  radioRow: { flexDirection: 'row', gap: 10 },
  radioBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    padding: 12, borderRadius: 12, borderWidth: 2, borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  radioBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  radioText: { fontSize: 14, fontWeight: '600', color: Colors.text },
  radioTextActive: { color: Colors.white },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateField: { flex: 1 },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.primary, padding: 16, borderRadius: 12, marginTop: 20,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
