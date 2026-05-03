import AsyncStorage from '@react-native-async-storage/async-storage';
import { ShoppingList, ShoppingListItem } from '../models/ShoppingList';

const LISTS_KEY = '@quicktill_shopping_lists';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export class ShoppingListService {
  static async getLists(): Promise<ShoppingList[]> {
    try {
      const data = await AsyncStorage.getItem(LISTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  static async saveLists(lists: ShoppingList[]): Promise<void> {
    await AsyncStorage.setItem(LISTS_KEY, JSON.stringify(lists));
  }

  static async createList(name: string): Promise<ShoppingList> {
    const lists = await this.getLists();
    const newList: ShoppingList = {
      id: generateId(),
      name,
      items: [],
      createdAt: new Date().toISOString(),
    };
    lists.unshift(newList);
    await this.saveLists(lists);
    return newList;
  }

  static async deleteList(listId: string): Promise<void> {
    const lists = await this.getLists();
    await this.saveLists(lists.filter(l => l.id !== listId));
  }

  static async getList(listId: string): Promise<ShoppingList | null> {
    const lists = await this.getLists();
    return lists.find(l => l.id === listId) ?? null;
  }

  static async addItem(listId: string, name: string, quantity: string): Promise<void> {
    const lists = await this.getLists();
    const list = lists.find(l => l.id === listId);
    if (!list) return;
    list.items.push({ id: generateId(), name, quantity, checked: false });
    await this.saveLists(lists);
  }

  static async toggleItem(listId: string, itemId: string): Promise<void> {
    const lists = await this.getLists();
    const list = lists.find(l => l.id === listId);
    if (!list) return;
    const item = list.items.find(i => i.id === itemId);
    if (item) item.checked = !item.checked;
    await this.saveLists(lists);
  }

  static async deleteItem(listId: string, itemId: string): Promise<void> {
    const lists = await this.getLists();
    const list = lists.find(l => l.id === listId);
    if (!list) return;
    list.items = list.items.filter(i => i.id !== itemId);
    await this.saveLists(lists);
  }
}
