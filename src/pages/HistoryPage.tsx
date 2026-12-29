import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import type { SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BalanceIcon from '@mui/icons-material/AccountBalanceWallet';
import { supabase } from '../supabase';
import { useTransactions } from '../hooks/useTransactions';
import TransactionList from '../components/TransactionList';
import TransactionDialog from '../components/TransactionDialog';
import type { TransactionFormValues } from '../components/TransactionDialog';
import type { Transaction } from '../supabase';

type HistoryMode = 'month' | 'year' | 'all';

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function formatAmount(n: number) {
  return new Intl.NumberFormat('fr-MG').format(n) + ' Ar';
}

export default function HistoryPage() {
  const now = new Date();
  const [mode, setMode] = useState<HistoryMode>('month');
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'entree' | 'sortie' | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [reloadFlag, setReloadFlag] = useState(0);
  const [editDialog, setEditDialog] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null });

  function refreshRequest() {
    setReloadFlag(f => f + 1);
  }

  async function handleSaveTransaction(values: TransactionFormValues) {
    if (!editDialog.editing) return;
    const { error } = await supabase
      .from('transactions')
      .update(values)
      .eq('id', editDialog.editing.id);
    if (error) throw error;
    setEditDialog({ open: false, editing: null });
    refreshRequest();
  }

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const { transactions, loading } = useTransactions({
    mode,
    selectedYear,
    selectedMonth,
    reloadKey: reloadFlag,
  });

  const summary = useMemo(() => ({
    entree: transactions.filter(t => t.type === 'entree').reduce((s, t) => s + t.amount, 0),
    sortie: transactions.filter(t => t.type === 'sortie').reduce((s, t) => s + t.amount, 0),
  }), [transactions]);

  // Running balance computed over the filtered period only
  const periodBalance = summary.entree - summary.sortie;
  const balanceMap = useMemo(() => {
    const map: Record<string, number> = {};
    const ordered = [...transactions].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));
    let running = periodBalance;
    for (const t of ordered) {
      map[t.id] = running;
      running -= t.type === 'entree' ? t.amount : -t.amount;
    }
    return map;
  }, [transactions, periodBalance]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter(t => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && (t.categories?.name ?? '') !== categoryFilter) return false;
      if (!q) return true;
      return (
        (t.categories?.name ?? '').toLowerCase().includes(q) ||
        (t.designations?.name ?? t.designation_custom ?? '').toLowerCase().includes(q) ||
        (t.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const t of transactions) {
      if (t.categories?.name) set.add(t.categories.name);
    }
    return Array.from(set).sort();
  }, [transactions]);

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>Historique des transactions</Typography>

      {/* Filters */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start" flexWrap="wrap">
            <ButtonGroup variant="outlined" size="small">
              <Button variant={mode === 'month' ? 'contained' : 'outlined'} onClick={() => setMode('month')}>Mois</Button>
              <Button variant={mode === 'year' ? 'contained' : 'outlined'} onClick={() => setMode('year')}>Année</Button>
              <Button variant={mode === 'all' ? 'contained' : 'outlined'} onClick={() => setMode('all')}>Tout</Button>
            </ButtonGroup>

            {(mode === 'month' || mode === 'year') && (
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Année</InputLabel>
                <Select value={selectedYear} label="Année" onChange={(e: SelectChangeEvent<number>) => setSelectedYear(Number(e.target.value))}>
                  {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                </Select>
              </FormControl>
            )}

            {mode === 'month' && (
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Mois</InputLabel>
                <Select value={selectedMonth} label="Mois" onChange={(e: SelectChangeEvent<number>) => setSelectedMonth(Number(e.target.value))}>
                  {MONTHS.map((m, i) => <MenuItem key={i} value={i}>{m}</MenuItem>)}
                </Select>
              </FormControl>
            )}

            <ButtonGroup variant="outlined" size="small" sx={{ ml: 1 }}>
              <Button variant={typeFilter === 'all' ? 'contained' : 'outlined'} onClick={() => setTypeFilter('all')}>Tout</Button>
              <Button variant={typeFilter === 'entree' ? 'contained' : 'outlined'} onClick={() => setTypeFilter('entree')}>
                <TrendingUpIcon fontSize="small" /> Entrée
              </Button>
              <Button variant={typeFilter === 'sortie' ? 'contained' : 'outlined'} onClick={() => setTypeFilter('sortie')}>
                <TrendingDownIcon fontSize="small" /> Sortie
              </Button>
            </ButtonGroup>

            <FormControl size="small" sx={{ minWidth: 160, ml: 1 }}>
              <InputLabel>Catégorie</InputLabel>
              <Select value={categoryFilter} label="Catégorie" onChange={(e: SelectChangeEvent<string>) => setCategoryFilter(e.target.value)}>
                <MenuItem value="all">Toutes</MenuItem>
                {categories.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </Select>
            </FormControl>

            <TextField
              label="Rechercher"
              size="small"
              value={search}
              sx={{ minWidth: 200 }}
              onChange={e => setSearch(e.target.value)}
            />
          </Stack>
        </CardContent>
      </Card>

      {/* Summary */}
      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
        <Chip icon={<TrendingUpIcon />} label={`Entrées : ${formatAmount(summary.entree)}`} color="success" variant="outlined" />
        <Chip icon={<TrendingDownIcon />} label={`Sorties : ${formatAmount(summary.sortie)}`} color="error" variant="outlined" />
        <Chip icon={<BalanceIcon />} label={`Solde : ${formatAmount(summary.entree - summary.sortie)}`} color="primary" variant="outlined" />
      </Stack>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Card>
          <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
            <Typography variant="h6" sx={{ px: 1, pb: 2 }}>
              Liste des transactions
              <Chip label={filtered.length} size="small" sx={{ ml: 1 }} />
            </Typography>
            <TransactionList transactions={filtered} onDelete={() => void refreshRequest()} onEdit={t => setEditDialog({ open: true, editing: t })} balanceMap={balanceMap} />
          </CardContent>
        </Card>
      )}
      <TransactionDialog
        open={editDialog.open}
        title="Modifier la transaction"
        initial={editDialog.editing}
        onClose={() => setEditDialog({ open: false, editing: null })}
        onSave={handleSaveTransaction}
      />
    </Box>
  );
}