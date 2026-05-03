import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RecipeService } from '../src/services/RecipeService';
import { Recipe } from '../src/models/Recipe';
import { Colors } from '../src/constants/Colors';

export default function RecipesScreen() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadRecipes();
    }, [])
  );

  const loadRecipes = async () => {
    try {
      setError('');
      const data = await RecipeService.getRecipes();
      setRecipes(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={styles.title}>Tarifler</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/add-recipe')}>
          <Ionicons name="add" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.centered}>
          <Ionicons name="wifi-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.errorText}>Bağlantı kurulamadı</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadRecipes}>
            <Text style={styles.retryText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : recipes.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="book-outline" size={80} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Henüz tarif yok</Text>
          <Text style={styles.emptyDesc}>İlk tarifi siz ekleyin!</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/add-recipe')}>
            <Ionicons name="add" size={20} color={Colors.white} />
            <Text style={styles.emptyBtnText}>Tarif Ekle</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push({ pathname: '/recipe-detail', params: { recipeId: item.id } })}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardIcon}>
                  <Ionicons name="restaurant-outline" size={24} color={Colors.primary} />
                </View>
                <View style={styles.cardMeta}>
                  <Text style={styles.cardAuthor}>{item.authorName}</Text>
                  <Text style={styles.cardDate}>
                    {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
              <View style={styles.cardFooter}>
                <View style={styles.cardStat}>
                  <Ionicons name="list-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.cardStatText}>{item.ingredients.length} malzeme</Text>
                </View>
                <View style={styles.cardStat}>
                  <Ionicons name="chatbubble-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.cardStatText}>{item.commentCount} yorum</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
              </View>
            </TouchableOpacity>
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
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  cardIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center',
  },
  cardMeta: { flex: 1 },
  cardAuthor: { fontSize: 13, fontWeight: '600', color: Colors.text },
  cardDate: { fontSize: 11, color: Colors.textSecondary },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  cardDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginBottom: 12 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardStat: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  cardStatText: { fontSize: 12, color: Colors.textSecondary },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: Colors.text, marginTop: 16 },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, marginTop: 8 },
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
