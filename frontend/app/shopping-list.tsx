import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, TextInput, Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ShoppingListService } from '../src/services/ShoppingListService';
import { ShoppingList } from '../src/models/ShoppingList';
import { Colors } from '../src/constants/Colors';

export default function ShoppingListScreen() {
  const router = useRouter();
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newListName, setNewListName] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadLists();
    }, [])
  );

  const loadLists = async () => {
    setLists(await ShoppingListService.getLists());
  };

  const handleCreate = async () => {
    if (!newListName.trim()) {
      Alert.alert('Hata', 'Liste adı girin');
      return;
    }
    await ShoppingListService.createList(newListName.trim());
    setNewListName('');
    setModalVisible(false);
    loadLists();
  };

  const handleDelete = (list: ShoppingList) => {
    Alert.alert(
      'Listeyi Sil',
      `"${list.name}" listesi silinsin mi?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil', style: 'destructive',
          onPress: async () => {
            await ShoppingListService.deleteList(list.id);
            loadLists();
          },
        },
      ]
    );
  };

  const checkedCount = (list: ShoppingList) => list.items.filter(i => i.checked).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Alışveriş Listeleri</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {lists.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="list-outline" size={80} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Henüz liste yok</Text>
          <Text style={styles.emptyDesc}>Yeni bir alışveriş listesi oluşturun</Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={20} color={Colors.white} />
            <Text style={styles.emptyButtonText}>Liste Oluştur</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={lists}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push({ pathname: '/shopping-list-detail', params: { listId: item.id } })}
            >
              <View style={styles.cardIcon}>
                <Ionicons name="list" size={28} color={Colors.primary} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardSub}>
                  {checkedCount(item)}/{item.items.length} tamamlandı
                </Text>
              </View>
              {item.items.length > 0 && (
                <View style={[
                  styles.progressBar,
                  { width: `${item.items.length > 0 ? (checkedCount(item) / item.items.length) * 100 : 0}%` as any }
                ]} />
              )}
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
              >
                <Ionicons name="trash-outline" size={18} color={Colors.error} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Yeni Liste</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Liste adı (ör: Haftalık Alışveriş)"
              value={newListName}
              onChangeText={setNewListName}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => { setModalVisible(false); setNewListName(''); }}
              >
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.confirmBtn]} onPress={handleCreate}>
                <Text style={styles.confirmBtnText}>Oluştur</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  title: { fontSize: 24, fontWeight: '700', color: Colors.text },
  addButton: {
    backgroundColor: Colors.primary, width: 44, height: 44,
    borderRadius: 22, justifyContent: 'center', alignItems: 'center',
  },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    overflow: 'hidden',
    elevation: 2, shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardIcon: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center',
  },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  cardSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  progressBar: {
    position: 'absolute', bottom: 0, left: 0, height: 3,
    backgroundColor: Colors.primary, borderBottomLeftRadius: 16,
  },
  deleteBtn: { padding: 4 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: Colors.text, marginTop: 16 },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },
  emptyButton: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 14,
    borderRadius: 12, marginTop: 24,
  },
  emptyButtonText: { fontSize: 16, fontWeight: '600', color: Colors.white },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 32 },
  modal: { backgroundColor: Colors.white, borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  modalInput: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    padding: 14, fontSize: 16, marginBottom: 20,
  },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: Colors.surface },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: Colors.text },
  confirmBtn: { backgroundColor: Colors.primary },
  confirmBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});
