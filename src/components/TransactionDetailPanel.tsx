import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import type { Transaction } from '../supabase';

function formatAmount(n: number) {
  return new Intl.NumberFormat('fr-MG').format(n) + ' Ar';
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

interface TransactionDetailPanelProps {
  title: string;
  transactions: Transaction[];
  onClose: () => void;
}

export default function TransactionDetailPanel({ title, transactions, onClose }: TransactionDetailPanelProps) {
  const totalEntree = transactions.filter(t => t.type === 'entree').reduce((s, t) => s + t.amount, 0);
  const totalSortie = transactions.filter(t => t.type === 'sortie').reduce((s, t) => s + t.amount, 0);

  const ordered = [...transactions].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
        <Chip icon={<TrendingUpIcon />} label={`Entrées : ${formatAmount(totalEntree)}`} color="success" variant="outlined" />
        <Chip icon={<TrendingDownIcon />} label={`Dépenses : ${formatAmount(totalSortie)}`} color="error" variant="outlined" />
        <Chip label={`Solde : ${formatAmount(totalEntree - totalSortie)}`} color="primary" variant="outlined" />
      </Box>

      <Card>
        <CardContent sx={{ p: 1 }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' } }}>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Catégorie</TableCell>
                  <TableCell>Désignation</TableCell>
                  <TableCell align="right">Montant</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ordered.map(t => (
                  <TableRow key={t.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                    <TableCell>
                      <Typography variant="body2">{formatDate(t.transaction_date)}</Typography>
                    </TableCell>
                    <TableCell>
                      {t.type === 'entree' ? (
                        <Chip icon={<TrendingUpIcon />} label="Entrée" size="small" color="success" variant="outlined" />
                      ) : (
                        <Chip icon={<TrendingDownIcon />} label="Sortie" size="small" color="error" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{t.categories?.name ?? '-'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{t.designations?.name ?? t.designation_custom ?? '-'}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600} color={t.type === 'entree' ? 'success.main' : 'error.main'}>
                        {t.type === 'sortie' ? '- ' : '+ '}{formatAmount(t.amount)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
                {ordered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} sx={{ textAlign: 'center', color: 'text.secondary' }}>
                      Aucune transaction pour cette période.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
        <CardContent sx={{ p: 1, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button size="small" variant="text" onClick={onClose}>
            Fermer le détail
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
