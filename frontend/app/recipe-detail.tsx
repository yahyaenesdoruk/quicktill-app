import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RecipeService } from '../src/services/RecipeService';
import { Recipe, RecipeComment } from '../src/models/Recipe';
import { Colors } from '../src/constants/Colors';
import { useAuth } from '../src/context/AuthContext';

export default function RecipeDetailScreen() {
  const router = useRouter();
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const { user } = useAuth();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [recipeId]);

  const loadData = async () => {
    if (!recipeId) return;
    try {
      const [r, c] = await Promise.all([
        RecipeService.getRecipe(recipeId),
        RecipeService.getComments(recipeId),
      ]);
      setRecipe(r);
      setComments(c);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      const c = await RecipeService.addComment(recipeId, newComment.trim());
      setComments(prev => [...prev, c]);
      setNewComment('');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Tarifi Sil', 'Bu tarif silinsin mi?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive',
        onPress: async () => {
          try {
            await RecipeService.deleteRecipe(recipeId);
            router.back();
          } catch (e: any) {
            Alert.alert('Hata', e.message);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!recipe) return null;

  const canDelete = user?.role === 'admin' || user?.id === recipe.authorId;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Tarif Detayı</Text>
        {canDelete ? (
          <TouchableOpacity onPress={handleDelete}>
            <Ionicons name="trash-outline" size={22} color={Colors.error} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.recipeTitle}>{recipe.title}</Text>
        <View style={styles.authorRow}>
          <Ionicons name="person-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.authorText}>
            {recipe.authorName} · {new Date(recipe.createdAt).toLocaleDateString('tr-TR')}
          </Text>
        </View>

        <Text style={styles.description}>{recipe.description}</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="list" size={16} color={Colors.primary} /> Malzemeler
          </Text>
          {recipe.ingredients.map((ing, i) => (
            <View key={i} style={styles.bulletRow}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>{ing}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="document-text-outline" size={16} color={Colors.primary} /> Yapılışı
          </Text>
          {recipe.steps.map((step, i) => (
            <View key={i} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{i + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="chatbubbles-outline" size={16} color={Colors.primary} /> Yorumlar ({comments.length})
          </Text>

          {comments.length === 0 && (
            <Text style={styles.noComments}>Henüz yorum yok. İlk yorumu siz yazın!</Text>
          )}

          {comments.map(c => (
            <View key={c.id} style={styles.comment}>
              <View style={styles.commentHeader}>
                <Text style={styles.commentAuthor}>{c.userName}</Text>
                <Text style={styles.commentDate}>
                  {new Date(c.createdAt).toLocaleDateString('tr-TR')}
                </Text>
              </View>
              <Text style={styles.commentText}>{c.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.commentInput}>
        <TextInput
          style={styles.commentField}
          placeholder="Yorum yaz..."
          value={newComment}
          onChangeText={setNewComment}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!newComment.trim() || submitting) && styles.sendBtnDisabled]}
          onPress={handleComment}
          disabled={!newComment.trim() || submitting}
        >
          {submitting
            ? <ActivityIndicator color={Colors.white} size="small" />
            : <Ionicons name="send" size={20} color={Colors.white} />
          }
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 16,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: Colors.text, marginHorizontal: 12 },
  content: { padding: 16, gap: 16 },
  recipeTitle: { fontSize: 26, fontWeight: '800', color: Colors.text, lineHeight: 32 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorText: { fontSize: 13, color: Colors.textSecondary },
  description: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  section: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16, gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 15, color: Colors.text, lineHeight: 22 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    flexShrink: 0, marginTop: 2,
  },
  stepNumberText: { fontSize: 13, fontWeight: '700', color: Colors.white },
  stepText: { flex: 1, fontSize: 15, color: Colors.text, lineHeight: 22 },
  noComments: { fontSize: 14, color: Colors.textSecondary, fontStyle: 'italic' },
  comment: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 12, gap: 4 },
  commentHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  commentAuthor: { fontSize: 13, fontWeight: '700', color: Colors.text },
  commentDate: { fontSize: 12, color: Colors.textSecondary },
  commentText: { fontSize: 14, color: Colors.text, lineHeight: 20 },
  commentInput: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    backgroundColor: Colors.white, padding: 12,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  commentField: {
    flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, maxHeight: 100,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
