import { useEffect, useState } from 'react';
import { getTransactions, type Transaction, type TransactionFilter } from '../supabase';

export function useTransactions(filter: TransactionFilter = {}) {
  const { mode, selectedYear, selectedMonth, rangeStart, rangeEnd, reloadKey } = filter;
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getTransactions({ mode, selectedYear, selectedMonth, rangeStart, rangeEnd, reloadKey });
      if (cancelled) return;
      setTransactions(data);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [mode, selectedYear, selectedMonth, rangeStart, rangeEnd, reloadKey]);

  return { transactions, loading, setTransactions };
}
