import { Recipe, RecipeComment } from '../models/Recipe';
import { AuthService } from './AuthService';
import { API_URL } from '../constants/Api';

async function authHeaders(): Promise<HeadersInit> {
  const token = await AuthService.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export class RecipeService {
  static async getRecipes(): Promise<Recipe[]> {
    const res = await fetch(`${API_URL}/api/recipes`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Tarifler yüklenemedi');
    return res.json();
  }

  static async getRecipe(id: string): Promise<Recipe> {
    const res = await fetch(`${API_URL}/api/recipes/${id}`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Tarif bulunamadı');
    return res.json();
  }

  static async createRecipe(data: {
    title: string;
    description: string;
    ingredients: string[];
    steps: string[];
  }): Promise<Recipe> {
    const res = await fetch(`${API_URL}/api/recipes`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).detail || 'Tarif eklenemedi');
    }
    return res.json();
  }

  static async deleteRecipe(id: string): Promise<void> {
    const res = await fetch(`${API_URL}/api/recipes/${id}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Tarif silinemedi');
  }

  static async getComments(recipeId: string): Promise<RecipeComment[]> {
    const res = await fetch(`${API_URL}/api/recipes/${recipeId}/comments`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Yorumlar yüklenemedi');
    return res.json();
  }

  static async addComment(recipeId: string, text: string): Promise<RecipeComment> {
    const res = await fetch(`${API_URL}/api/recipes/${recipeId}/comments`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).detail || 'Yorum eklenemedi');
    }
    return res.json();
  }
}
