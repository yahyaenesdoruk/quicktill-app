import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RecipeService } from '../src/services/RecipeService';
import { Colors } from '../src/constants/Colors';

export default function AddRecipeScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [steps, setSteps] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);

  const updateIngredient = (index: number, value: string) => {
    const updated = [...ingredients];
    updated[index] = value;
    setIngredients(updated);
  };

  const addIngredient = () => setIngredients(prev => [...prev, '']);

  const removeIngredient = (index: number) => {
    if (ingredients.length === 1) return;
    setIngredients(prev => prev.filter((_, i) => i !== index));
  };

  const updateStep = (index: number, value: string) => {
    const updated = [...steps];
    updated[index] = value;
    setSteps(updated);
  };

  const addStep = () => setSteps(prev => [...prev, '']);

  const removeStep = (index: number) => {
    if (steps.length === 1) return;
    setSteps(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title.trim()) { Alert.alert('Hata', 'Tarif adı girin'); return; }
    if (!description.trim()) { Alert.alert('Hata', 'Açıklama girin'); return; }

    const cleanIngredients = ingredients.filter(i => i.trim());
    const cleanSteps = steps.filter(s => s.trim());

    if (cleanIngredients.length === 0) { Alert.alert('Hata', 'En az bir malzeme girin'); return; }
    if (cleanSteps.length === 0) { Alert.alert('Hata', 'En az bir adım girin'); return; }

    setLoading(true);
    try {
      await RecipeService.createRecipe({
        title: title.trim(),
        description: description.trim(),
        ingredients: cleanIngredients,
        steps: cleanSteps,
      });
      Alert.alert('Başarılı', 'Tarif eklendi!', [{ text: 'Tamam', onPress: () => router.back() }]);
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
        <Text style={styles.headerTitle}>Tarif Ekle</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Tarif Adı</Text>
        <TextInput style={styles.input} placeholder="ör: Fırın Tavuk" value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Açıklama</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Tarif hakkında kısa bir açıklama..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.label}>Malzemeler</Text>
          <TouchableOpacity onPress={addIngredient} style={styles.sectionAddBtn}>
            <Ionicons name="add" size={18} color={Colors.primary} />
            <Text style={styles.sectionAddText}>Ekle</Text>
          </TouchableOpacity>
        </View>
        {ingredients.map((ing, i) => (
          <View key={i} style={styles.listRow}>
            <View style={styles.rowNum}>
              <Text style={styles.rowNumText}>{i + 1}</Text>
            </View>
            <TextInput
              style={[styles.input, styles.rowInput]}
              placeholder={`Malzeme ${i + 1} (ör: 2 adet yumurta)`}
              value={ing}
              onChangeText={v => updateIngredient(i, v)}
            />
            <TouchableOpacity onPress={() => removeIngredient(i)} disabled={ingredients.length === 1}>
              <Ionicons name="close-circle" size={22}
                color={ingredients.length === 1 ? Colors.border : Colors.error} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.sectionHeader}>
          <Text style={styles.label}>Yapılışı</Text>
          <TouchableOpacity onPress={addStep} style={styles.sectionAddBtn}>
            <Ionicons name="add" size={18} color={Colors.primary} />
            <Text style={styles.sectionAddText}>Ekle</Text>
          </TouchableOpacity>
        </View>
        {steps.map((step, i) => (
          <View key={i} style={styles.listRow}>
            <View style={[styles.rowNum, styles.rowNumPrimary]}>
              <Text style={[styles.rowNumText, { color: Colors.white }]}>{i + 1}</Text>
            </View>
            <TextInput
              style={[styles.input, styles.rowInput, styles.textarea]}
              placeholder={`${i + 1}. adım...`}
              value={step}
              onChangeText={v => updateStep(i, v)}
              multiline
            />
            <TouchableOpacity onPress={() => removeStep(i)} disabled={steps.length === 1}>
              <Ionicons name="close-circle" size={22}
                color={steps.length === 1 ? Colors.border : Colors.error} />
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={Colors.white} />
            : <>
              <Ionicons name="checkmark" size={20} color={Colors.white} />
              <Text style={styles.saveBtnText}>Tarifi Kaydet</Text>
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
  form: { padding: 16, gap: 8 },
  label: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    padding: 14, fontSize: 15, backgroundColor: Colors.white, marginBottom: 4,
  },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionAddBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionAddText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  rowNum: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.border,
    justifyContent: 'center', alignItems: 'center', marginTop: 12, flexShrink: 0,
  },
  rowNumPrimary: { backgroundColor: Colors.primary },
  rowNumText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  rowInput: { flex: 1, marginBottom: 0 },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.primary, padding: 16, borderRadius: 12, marginTop: 16,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
