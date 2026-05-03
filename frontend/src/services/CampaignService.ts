import { Campaign } from '../models/Campaign';
import { AuthService } from './AuthService';
import { API_URL } from '../constants/Api';

async function authHeaders(): Promise<HeadersInit> {
  const token = await AuthService.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export class CampaignService {
  static async getMyCampaigns(): Promise<Campaign[]> {
    const res = await fetch(`${API_URL}/api/campaigns`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Kampanyalar yüklenemedi');
    return res.json();
  }

  static async getAllCampaigns(): Promise<Campaign[]> {
    const res = await fetch(`${API_URL}/api/campaigns/all`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Kampanyalar yüklenemedi');
    return res.json();
  }

  static async createCampaign(data: {
    title: string;
    description: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    targetType: 'all' | 'specific';
    targetEmails: string[];
    startDate: string;
    endDate: string;
  }): Promise<Campaign> {
    const res = await fetch(`${API_URL}/api/campaigns`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).detail || 'Kampanya oluşturulamadı');
    }
    return res.json();
  }

  static async deleteCampaign(id: string): Promise<void> {
    const res = await fetch(`${API_URL}/api/campaigns/${id}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error('Kampanya silinemedi');
  }

  static async toggleCampaign(id: string, isActive: boolean): Promise<void> {
    const res = await fetch(`${API_URL}/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: await authHeaders(),
      body: JSON.stringify({ isActive }),
    });
    if (!res.ok) throw new Error('Kampanya güncellenemedi');
  }
}
