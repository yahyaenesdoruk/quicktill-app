import { Platform } from 'react-native';

// Android emülatör için 10.0.2.2, iOS/web için localhost
// Fiziksel cihaz kullanıyorsan bilgisayarının IP adresini yaz (ör: 'http://192.168.1.5:8000')
export const API_URL = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://localhost:8000',
}) as string;
