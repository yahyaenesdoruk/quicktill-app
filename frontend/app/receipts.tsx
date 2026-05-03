import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ReceiptService } from '../src/services/ReceiptService';
import { Receipt } from '../src/models/Receipt';
import { Colors } from '../src/constants/Colors';
import { Texts } from '../src/constants/Texts';

export default function ReceiptsScreen() {
  const router = useRouter();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadReceipts();
    }, [])
  );

  const loadReceipts = async () => {
    const data = await ReceiptService.getReceipts();
    setReceipts(data);
    setLoading(false);
  };

  const handleDeleteReceipt = (receipt: Receipt) => {
    Alert.alert(
      'Fişi Sil',
      `${receipt.receiptId} numaralı fişi silmek istediğinize emin misiniz?`,
      [
        { text: Texts.common.cancel, style: 'cancel' },
        {
          text: Texts.receipt.delete,
          style: 'destructive',
          onPress: async () => {
            await ReceiptService.deleteReceipt(receipt.id);
            loadReceipts();
          },
        },
      ]
    );
  };

  const renderReceipt = ({ item }: { item: Receipt }) => (
    <TouchableOpacity
      style={styles.receiptCard}
      onPress={() =>
        router.push({
          pathname: '/receipt-detail',
          params: { receiptId: item.id },
        })
      }
    >
      <View style={styles.receiptHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name="receipt" size={24} color={Colors.primary} />
        </View>
        <View style={styles.receiptInfo}>
          <Text style={styles.receiptId}>{item.receiptId}</Text>
          <Text style={styles.receiptDate}>
            {item.date} - {item.time}
          </Text>
        </View>
      </View>
      <View style={styles.receiptFooter}>
        <View>
          <Text style={styles.itemCount}>
            {item.itemCount} {Texts.cart.itemCount}
          </Text>
        </View>
        <Text style={styles.totalAmount}>
          {item.total.toFixed(2)} {Texts.common.tl}
        </Text>
        <TouchableOpacity
          style={styles.deleteIconButton}
          onPress={(e) => {
            e.stopPropagation();
            handleDeleteReceipt(item);
          }}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{Texts.receipts.title}</Text>
      </View>

      {receipts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={80} color={Colors.textSecondary} />
          <Text style={styles.emptyText}>{Texts.receipts.empty}</Text>
          <Text style={styles.emptyDesc}>{Texts.receipts.emptyDesc}</Text>
        </View>
      ) : (
        <FlatList
          data={receipts}
          keyExtractor={(item) => item.id}
          renderItem={renderReceipt}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
  },
  list: {
    padding: 16,
  },
  receiptCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  receiptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  receiptInfo: {
    flex: 1,
  },
  receiptId: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  receiptDate: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  receiptFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.surface,
    paddingTop: 12,
  },
  itemCount: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    flex: 1,
    textAlign: 'right',
    marginRight: 12,
  },
  deleteIconButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
});
