import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, FlatList, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ProductService } from '../src/services/ProductService';
import { CartService } from '../src/services/CartService';
import { Product } from '../src/models/Product';
import { Colors } from '../src/constants/Colors';

const isWeb = Platform.OS === 'web';

function NativeScanner({ onBarCodeScanned, onShowList }: {
  onBarCodeScanned: (data: string) => void;
  onShowList: () => void;
}) {
  const [scanned, setScanned] = useState(false);
  const [CameraView, setCameraView] = useState<any>(null);
  const [permission, setPermission] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const cam = await import('expo-camera');
      const [perm, requestPerm] = cam.useCameraPermissions
        ? [null, null]
        : [null, null];
      setCameraView(() => cam.CameraView);
      const result = await cam.Camera.requestCameraPermissionsAsync();
      setPermission(result);
    })();
  }, []);

  if (!CameraView || !permission) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.message}>Kamera yükleniyor...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.message}>Kamera izni gerekli</Text>
        <TouchableOpacity style={styles.listBtn} onPress={onShowList}>
          <Text style={styles.listBtnText}>Ürün Listesinden Seç</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'],
        }}
        onBarcodeScanned={scanned ? undefined : (r: any) => {
          setScanned(true);
          onBarCodeScanned(r.data);
          setTimeout(() => setScanned(false), 2000);
        }}
      />
      <View style={styles.headerScanner}>
        <View style={{ width: 44 }} />
        <Text style={styles.headerTitleWhite}>Barkod Okut</Text>
        <TouchableOpacity onPress={onShowList} style={styles.headerBtn}>
          <Ionicons name="list" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>
      <View style={styles.overlay}>
        <View style={styles.scanArea}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
      </View>
      <View style={styles.instructionContainer}>
        <Text style={styles.instruction}>Barkodu kare içine hizalayın</Text>
      </View>
    </View>
  );
}

export default function ScannerScreen() {
  const router = useRouter();
  const [showList, setShowList] = useState(isWeb);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    const data = await ProductService.getProducts();
    setProducts(data);
  };

  const handleBarCodeScanned = async (barcode: string) => {
    const product = await ProductService.findProductByBarcode(barcode);
    if (product) {
      await CartService.addProduct(product);
      Alert.alert('Eklendi', product.name, [{ text: 'Tamam', onPress: () => router.back() }]);
    } else {
      Alert.alert('Bulunamadı', `Barkod: ${barcode}`);
    }
  };

  const handleProductSelect = async (product: Product) => {
    await CartService.addProduct(product);
    Alert.alert('Eklendi', product.name, [{ text: 'Tamam', onPress: () => router.back() }]);
  };

  if (showList) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ürün Listesi</Text>
          {!isWeb ? (
            <TouchableOpacity onPress={() => setShowList(false)} style={styles.headerBtn}>
              <Ionicons name="camera" size={24} color={Colors.primary} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.productCard} onPress={() => handleProductSelect(item)}>
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productBarcode}>{item.barcode}</Text>
              </View>
              <Text style={styles.productPrice}>{item.price.toFixed(2)} ₺</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.list}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerOverlay}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>
      <NativeScanner
        onBarCodeScanned={handleBarCodeScanned}
        onShowList={() => setShowList(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  centered: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingTop: Platform.OS === 'android' ? 48 : 16,
  },
  headerBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerOverlay: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 48 : 16,
    left: 16,
    zIndex: 20,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  headerScanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: Platform.OS === 'android' ? 48 : 16,
  },
  headerTitleWhite: { fontSize: 18, fontWeight: '700', color: Colors.white },
  message: { fontSize: 16, color: Colors.text, textAlign: 'center', marginBottom: 16 },
  listBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  listBtnText: { color: Colors.white, fontWeight: '700', fontSize: 15 },
  list: { padding: 16 },
  productCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '600', color: Colors.text },
  productBarcode: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  productPrice: { fontSize: 18, fontWeight: '700', color: Colors.primary },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanArea: { width: 280, height: 280, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: Colors.primary },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  instructionContainer: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  instruction: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.white,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
});
