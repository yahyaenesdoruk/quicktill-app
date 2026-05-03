import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, TextInput, Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ShoppingListService } from '../src/services/ShoppingListService';
import { ShoppingList, ShoppingListItem } from '../src/models/ShoppingList';
import { Colors } from '../src/constants/Colors';

export default function ShoppingListDetailScreen() {
  const router = useRouter();
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const [list, setList] = useState<ShoppingList | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [listId])
  );

  const loadList = async () => {
    if (!listId) return;
    setList(await ShoppingListService.getList(listId));
  };

  const handleAddItem = async () => {
    if (!itemName.trim()) {
      Alert.alert('Hata', 'Ürün adı girin');
      return;
    }
    await ShoppingListService.addItem(listId, itemName.trim(), itemQty.trim());
    setItemName('');
    setItemQty('');
    setModalVisible(false);
    loadList();
  };

  const handleToggle = async (item: ShoppingListItem) => {
    await ShoppingListService.toggleItem(listId, item.id);
    loadList();
  };

  const handleDeleteItem = async (item: ShoppingListItem) => {
    await ShoppingListService.deleteItem(listId, item.id);
    loadList();
  };

  if (!list) return null;

  const checked = list.items.filter(i => i.checked).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{list.name}</Text>
          <Text style={styles.headerSub}>{checked}/{list.items.length} tamamlandı</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {list.items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cart-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyText}>Listeye ürün ekleyin</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => setModalVisible(true)}>
            <Text style={styles.emptyBtnText}>Ürün Ekle</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={[styles.item, item.checked && styles.itemChecked]}>
              <TouchableOpacity style={styles.checkbox} onPress={() => handleToggle(item)}>
                <Ionicons
                  name={item.checked ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={item.checked ? Colors.primary : Colors.textSecondary}
                />
              </TouchableOpacity>
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, item.checked && styles.itemNameDone]}>
                  {item.name}
                </Text>
                {item.quantity ? (
                  <Text style={styles.itemQty}>{item.quantity}</Text>
                ) : null}
              </View>
              <TouchableOpacity onPress={() => handleDeleteItem(item)}>
                <Ionicons name="close-circle-outline" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Ürün Ekle</Text>
            <TextInput
              style={styles.input}
              placeholder="Ürün adı (ör: Domates)"
              value={itemName}
              onChangeText={setItemName}
              autoFocus
            />
            <TextInput
              style={styles.input}
              placeholder="Miktar (ör: 1 kg, 3 adet) — opsiyonel"
              value={itemQty}
              onChangeText={setItemQty}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => { setModalVisible(false); setItemName(''); setItemQty(''); }}
              >
                <Text style={styles.cancelText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.confirmBtn]} onPress={handleAddItem}>
                <Text style={styles.confirmText}>Ekle</Text>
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
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 16,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  headerSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addBtn: {
    backgroundColor: Colors.primary, width: 40, height: 40,
    borderRadius: 20, justifyContent: 'center', alignItems: 'center',
  },
  list: { padding: 16, gap: 8 },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.white, borderRadius: 12, padding: 14,
  },
  itemChecked: { opacity: 0.6 },
  checkbox: { padding: 2 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '500', color: Colors.text },
  itemNameDone: { textDecorationLine: 'line-through', color: Colors.textSecondary },
  itemQty: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  emptyBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { fontSize: 15, fontWeight: '600', color: Colors.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    padding: 14, fontSize: 16, marginBottom: 12,
  },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: Colors.surface },
  cancelText: { fontSize: 15, fontWeight: '600', color: Colors.text },
  confirmBtn: { backgroundColor: Colors.primary },
  confirmText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});
