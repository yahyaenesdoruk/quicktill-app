import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { NfcAnimation } from '../src/components/NfcAnimation';
import { CartService } from '../src/services/CartService';
import { ReceiptService } from '../src/services/ReceiptService';
import { CartItem } from '../src/models/CartItem';
import { Colors } from '../src/constants/Colors';
import { Texts } from '../src/constants/Texts';

const isWeb = Platform.OS === 'web';

export default function PaymentScreen() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [nfcSupported, setNfcSupported] = useState<boolean | null>(isWeb ? false : null);
  const [processing, setProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nfcStarted = useRef(false);

  useEffect(() => {
    loadCart();
    if (!isWeb) {
      initNfc();
    }
    return cleanup;
  }, []);

  const loadCart = async () => {
    const data = await CartService.getCart();
    setCart(data);
  };

  const initNfc = async () => {
    try {
      const NfcManager = (await import('react-native-nfc-manager')).default;
      const { NfcEvents } = await import('react-native-nfc-manager');
      const supported = await NfcManager.isSupported();
      setNfcSupported(supported);

      if (supported) {
        await NfcManager.start();
        nfcStarted.current = true;

        NfcManager.setEventListener(NfcEvents.DiscoverTag, () => {
          onNfcDetected(NfcManager, NfcEvents);
        });

        await NfcManager.registerTagEvent();
      }
    } catch {
      setNfcSupported(false);
    }
  };

  const onNfcDetected = async (NfcManager: any, NfcEvents: any) => {
    NfcManager.unregisterTagEvent().catch(() => {});
    NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
    handlePaymentSuccess('NFC');
  };

  const cleanup = () => {
    if (nfcStarted.current) {
      import('react-native-nfc-manager').then(({ default: NfcManager, NfcEvents }) => {
        NfcManager.unregisterTagEvent().catch(() => {});
        NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
      }).catch(() => {});
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  const handlePaymentSuccess = async (method: 'NFC' | 'Simulated') => {
    if (processing) return;
    setProcessing(true);
    timeoutRef.current = setTimeout(async () => {
      await ReceiptService.generateReceipt(cart, method);
      await CartService.clearCart();
      setPaymentSuccess(true);
      timeoutRef.current = setTimeout(() => {
        router.replace('/receipts');
      }, 2000);
    }, 1500);
  };

  const total = CartService.calculateTotal(cart);
  const itemCount = CartService.getItemCount(cart);

  if (paymentSuccess) {
    return (
      <View style={styles.container}>
        <View style={styles.successContainer}>
          <Ionicons name="checkmark-circle" size={120} color={Colors.success} />
          <Text style={styles.successText}>Ödeme Alındı!</Text>
          <Text style={styles.successSubtext}>{Texts.receipt.thanksMessage}</Text>
        </View>
      </View>
    );
  }

  if (processing) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={{ width: 24 }} />
          <Text style={styles.headerTitle}>{Texts.payment.title}</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.processingContainer}>
          <NfcAnimation />
          <Text style={styles.processingTitle}>Ödeme Alınıyor...</Text>
          <Text style={styles.processingHint}>Lütfen bekleyin</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{Texts.payment.title}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryTitle}>{Texts.payment.summary}</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{itemCount} {Texts.cart.itemCount}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{Texts.payment.total}</Text>
            <Text style={styles.totalValue}>{total.toFixed(2)} {Texts.common.tl}</Text>
          </View>
        </View>

        {nfcSupported === true && (
          <View style={styles.nfcContainer}>
            <NfcAnimation />
            <Text style={styles.nfcPrompt}>Kartınızı veya telefonunuzu okutun</Text>
            <Text style={styles.nfcHint}>Herhangi bir NFC kart veya cihazı telefona yaklaştırın</Text>
            <TouchableOpacity style={styles.manualButton} onPress={() => handlePaymentSuccess('Simulated')}>
              <Text style={styles.manualButtonText}>Manuel Ödeme Al</Text>
            </TouchableOpacity>
          </View>
        )}

        {nfcSupported === false && (
          <View style={styles.nfcContainer}>
            <NfcAnimation />
            <Text style={styles.nfcPrompt}>Ödeme Hazır</Text>
            <Text style={styles.nfcHint}>
              {isWeb ? 'Web üzerinden ödeme için butona basın' : 'Bu cihaz NFC desteklemiyor'}
            </Text>
            <TouchableOpacity style={styles.simulateButton} onPress={() => handlePaymentSuccess('Simulated')}>
              <Ionicons name="card-outline" size={24} color={Colors.white} />
              <Text style={styles.simulateButtonText}>{Texts.payment.simulateButton}</Text>
            </TouchableOpacity>
          </View>
        )}

        {nfcSupported === null && (
          <View style={styles.nfcContainer}>
            <NfcAnimation />
            <Text style={styles.nfcHint}>NFC kontrol ediliyor...</Text>
          </View>
        )}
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
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  content: { flex: 1, padding: 16 },
  summaryContainer: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  summaryTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  summaryRow: { marginBottom: 8 },
  summaryLabel: { fontSize: 16, color: Colors.textSecondary },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    borderStyle: 'dashed',
    marginVertical: 16,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 18, fontWeight: '700', color: Colors.text },
  totalValue: { fontSize: 28, fontWeight: '700', color: Colors.primary },
  nfcContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  nfcPrompt: { fontSize: 22, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  nfcHint: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
  simulateButton: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  simulateButtonText: { fontSize: 16, fontWeight: '700', color: Colors.white },
  manualButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  manualButtonText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  processingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  processingTitle: { fontSize: 24, fontWeight: '700', color: Colors.primary },
  processingHint: { fontSize: 14, color: Colors.textSecondary },
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  successText: { fontSize: 32, fontWeight: '800', color: Colors.success },
  successSubtext: { fontSize: 16, color: Colors.text, textAlign: 'center' },
});
