import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import CircularProgress from '@mui/material/CircularProgress';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { supabase } from '../supabase';
import type { Category, Designation, Transaction, TransactionType } from '../supabase';

export interface TransactionFormValues {
  type: TransactionType;
  category_id: string;
  designation_id: string | null;
  designation_custom: string | null;
  amount: number;
  note: string | null;
  transaction_date: string;
}

interface TransactionDialogProps {
  open: boolean;
  title: string;
  initial: Transaction | null;
  onClose: () => void;
  onSave: (values: TransactionFormValues) => Promise<void> | void;
}

export default function TransactionDialog({ open, title, initial, onClose, onSave }: TransactionDialogProps) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'entree');
  const [categories, setCategories] = useState<Category[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initial?.category_id ?? '');
  const [selectedDesignationId, setSelectedDesignationId] = useState<string | null>(initial?.designation_id ?? null);
  const [designationCustom, setDesignationCustom] = useState(initial?.designation_custom ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [date, setDate] = useState(initial?.transaction_date ?? new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const isEntree = type === 'entree';
  const accentColor = isEntree ? 'success.main' : 'error.main';

  useEffect(() => {
    let cancelled = false;
    setLoadingCategories(true);
    (async () => {
      const { data } = await supabase
        .from('categories')
        .select('*')
        .eq('type', type)
        .order('name');
      if (cancelled) return;
      setCategories((data as Category[]) ?? []);
      setLoadingCategories(false);
    })();
    return () => { cancelled = true; };
  }, [type]);

  useEffect(() => {
    if (!selectedCategoryId) {
      setDesignations([]);
      setSelectedDesignationId(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('designations')
        .select('*')
        .eq('category_id', selectedCategoryId)
        .order('name');
      if (cancelled) return;
      setDesignations((data as Designation[]) ?? []);
    })();
    return () => { cancelled = true; };
  }, [selectedCategoryId]);

  useEffect(() => {
    if (initial) {
      setType(initial.type);
      setSelectedCategoryId(initial.category_id);
      setSelectedDesignationId(initial.designation_id);
      setDesignationCustom(initial.designation_custom ?? '');
      setAmount(String(initial.amount));
      setNote(initial.note ?? '');
      setDate(initial.transaction_date);
    }
  }, [initial]);

  const categoryOptions = useMemo(() => categories.map(c => ({ value: c.id, label: c.name })), [categories]);
  const designationOptions = useMemo(() => designations.map(d => ({ value: d.id, label: d.name })), [designations]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!selectedCategoryId) return;
    const amountValue = Number(amount);
    if (!(amountValue > 0)) return;
    setSaving(true);
    try {
      const payload: TransactionFormValues = {
        type,
        category_id: selectedCategoryId,
        designation_id: selectedDesignationId,
        designation_custom: designationCustom.trim() || null,
        amount: amountValue,
        note: note.trim() || null,
        transaction_date: date,
      };
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    if (saving) return;
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
            {/* Type */}
            <ToggleButtonGroup
              value={type}
              exclusive
              onChange={(_, val: TransactionType | null) => val && setType(val)}
              fullWidth
              size="small"
            >
              <ToggleButton
                value="entree"
                sx={{ '&.Mui-selected': { bgcolor: 'success.light', color: 'success.dark' } }}
              >
                <TrendingUpIcon sx={{ mr: 0.5 }} /> Entrée
              </ToggleButton>
              <ToggleButton
                value="sortie"
                sx={{ '&.Mui-selected': { bgcolor: 'error.light', color: 'error.dark' } }}
              >
                <TrendingDownIcon sx={{ mr: 0.5 }} /> Sortie
              </ToggleButton>
            </ToggleButtonGroup>

            {/* Category */}
            <TextField
              select
              label="Catégorie"
              value={selectedCategoryId}
              onChange={e => { setSelectedCategoryId(e.target.value); setSelectedDesignationId(null); }}
              SelectProps={{ disabled: loadingCategories }}
              fullWidth
              required
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: accentColor } }}
            >
              {categoryOptions.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>

            {/* Designation */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Select
                label="Désignation"
                value={selectedDesignationId ?? ''}
                onChange={e => setSelectedDesignationId(e.target.value || null)}
                fullWidth
                size="small"
                disabled={!selectedCategoryId || designations.length === 0}
                renderValue={(selected: string) => {
                  if (!selected) return '';
                  const d = designations.find(x => x.id === selected);
                  return d ? d.name : '';
                }}
              >
                <MenuItem value=""><em>Aucune</em></MenuItem>
                {designationOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </Select>
              <TextField
                label="Désignation personnalisée"
                value={designationCustom}
                onChange={e => setDesignationCustom(e.target.value)}
                fullWidth
                size="small"
                placeholder="Saisir une désignation personnalisée"
              />
            </Box>

            {/* Amount */}
            <TextField
              type="number"
              label="Montant (Ar)"
              value={amount}
              onChange={e => {
                const v = e.target.value.replace(/[^0-9.]/g, '');
                setAmount(v);
              }}
              inputMode="decimal"
              fullWidth
              required
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: accentColor } }}
            />

            {/* Note */}
            <TextField
              label="Note (optionnel)"
              value={note}
              onChange={e => setNote(e.target.value)}
              fullWidth
              multiline
              rows={2}
            />

            {/* Date */}
            <TextField
              type="date"
              label="Date"
              value={date}
              onChange={e => setDate(e.target.value)}
              fullWidth
              size="small"
              required
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} color="inherit" disabled={saving}>
            Annuler
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!selectedCategoryId || saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{ bgcolor: accentColor, '&:hover': { bgcolor: accentColor === 'success.main' ? 'success.dark' : 'error.dark' } }}
          >
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
