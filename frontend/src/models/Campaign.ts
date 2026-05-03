export interface Campaign {
  id: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  targetType: 'all' | 'specific';
  targetEmails: string[];
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
}
