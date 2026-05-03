import AsyncStorage from '@react-native-async-storage/async-storage';

const ADMIN_PIN_KEY = '@quicktill_admin_pin';
const DEFAULT_PIN = '1453';

export class AdminService {
  static async getPin(): Promise<string> {
    try {
      const pin = await AsyncStorage.getItem(ADMIN_PIN_KEY);
      return pin ?? DEFAULT_PIN;
    } catch {
      return DEFAULT_PIN;
    }
  }

  static async verifyPin(input: string): Promise<boolean> {
    const pin = await this.getPin();
    return input === pin;
  }

  static async setPin(newPin: string): Promise<void> {
    await AsyncStorage.setItem(ADMIN_PIN_KEY, newPin);
  }
}
