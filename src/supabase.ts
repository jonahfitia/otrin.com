import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export const supabase = createClient(supabaseUrl, supabasePublishableKey);

let iconColumnEnabled: boolean | null = null;

export async function isIconColumnEnabled(): Promise<boolean> {
  if (iconColumnEnabled !== null) return iconColumnEnabled;
  const { error } = await supabase.from('categories').select('icon').limit(1);
  iconColumnEnabled = !error;
  return iconColumnEnabled;
}

export type TransactionType = 'entree' | 'sortie';

export type TransactionFilter = {
  mode?: 'month' | 'year' | 'range' | 'all';
  selectedYear?: number;
  selectedMonth?: number;
  rangeStart?: string;
  rangeEnd?: string;
  reloadKey?: number;
};

export async function getTransactions(filter: TransactionFilter = {}): Promise<Transaction[]> {
  let query = supabase
    .from('transactions')
    .select('*, categories(id,type,name), designations(id,category_id,name)')
    .order('transaction_date', { ascending: false });

  if (filter.mode === 'month' && filter.selectedYear !== undefined && filter.selectedMonth !== undefined) {
    const start = new Date(filter.selectedYear, filter.selectedMonth, 1).toISOString().split('T')[0];
    const end = new Date(filter.selectedYear, filter.selectedMonth + 1, 0).toISOString().split('T')[0];
    query = query.gte('transaction_date', start).lte('transaction_date', end);
  } else if (filter.mode === 'year' && filter.selectedYear !== undefined) {
    query = query.gte('transaction_date', `${filter.selectedYear}-01-01`).lte('transaction_date', `${filter.selectedYear}-12-31`);
  } else if (filter.mode === 'range' && filter.rangeStart && filter.rangeEnd) {
    query = query.gte('transaction_date', filter.rangeStart).lte('transaction_date', filter.rangeEnd);
  }

  const { data } = await query;
  return (data as Transaction[]) ?? [];
}

export interface Category {
  id: string;
  type: TransactionType;
  name: string;
  icon: string | null;
}

export interface Designation {
  id: string;
  category_id: string;
  name: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category_id: string;
  designation_id: string | null;
  designation_custom: string | null;
  amount: number;
  note: string | null;
  transaction_date: string;
  created_at: string;
  categories?: Category;
  designations?: Designation;
}
