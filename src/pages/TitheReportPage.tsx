import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTransactions } from '../hooks/useTransactions';

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function formatAmount(n: number) {
  return new Intl.NumberFormat('fr-MG').format(n) + ' Ar';
}

const DIMES_NAME = 'Dîmes';
const OFFRANDES_NAME = 'Offrandes';
const DONS_NAME = 'Dons pour leur services';

interface ReportRow {
  year: number;
  month: number;
  label: string;
  totalEntree: number;
  totalTithesPaid: number;
  totalOfferingsPaid: number;
  totalDonations: number;
  restTithes: number;
  restOfferings: number;
  restDonations: number;
}

export default function TitheReportPage() {
  const { transactions, loading } = useTransactions({ mode: 'all' });

  const rows = useMemo((): ReportRow[] => {
    const grouped = new Map<string, ReportRow>();
    for (const t of transactions) {
      const d = new Date(t.transaction_date);
      const year = d.getFullYear();
      const month = d.getMonth();
      const key = `${year}-${month}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          year,
          month,
          label: `${MONTHS_FR[month]} ${year}`,
          totalEntree: 0,
          totalTithesPaid: 0,
          totalOfferingsPaid: 0,
          totalDonations: 0,
          restTithes: 0,
          restOfferings: 0,
          restDonations: 0,
        });
      }
      const row = grouped.get(key)!;
      if (t.type === 'entree') {
        row.totalEntree += t.amount;
      } else if (t.type === 'sortie') {
        const name = t.designations?.name ?? '';
        if (name === DIMES_NAME) row.totalTithesPaid += t.amount;
        else if (name === OFFRANDES_NAME) row.totalOfferingsPaid += t.amount;
        else if (name === DONS_NAME) row.totalDonations += t.amount;
      }
    }
    return Array.from(grouped.values())
      .map((r) => ({
        ...r,
        restTithes: r.totalEntree * 0.1 - r.totalTithesPaid,
        restOfferings: r.totalEntree * 0.05 - r.totalOfferingsPaid,
        restDonations: r.totalEntree * 0.05 - r.totalDonations,
      }))
      .sort((a, b) => a.year - b.year || a.month - b.month);
  }, [transactions]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        totalEntree: acc.totalEntree + r.totalEntree,
        totalTithesPaid: acc.totalTithesPaid + r.totalTithesPaid,
        totalOfferingsPaid: acc.totalOfferingsPaid + r.totalOfferingsPaid,
        totalDonations: acc.totalDonations + r.totalDonations,
        restTithes: acc.restTithes + r.restTithes,
        restOfferings: acc.restOfferings + r.restOfferings,
        restDonations: acc.restDonations + r.restDonations,
      }),
      {
        totalEntree: 0,
        totalTithesPaid: 0,
        totalOfferingsPaid: 0,
        totalDonations: 0,
        restTithes: 0,
        restOfferings: 0,
        restDonations: 0,
      }
    );
  }, [rows]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        Rapport en chargement…
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Rapport mensuel &mdash; Dîmes &amp; Offrandes
      </Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
        <Chip label={`Reste dîmes : ${formatAmount(totals.restTithes)}`} color="warning" variant="outlined" />
        <Chip label={`Reste offrandes : ${formatAmount(totals.restOfferings)}`} color="warning" variant="outlined" />
        <Chip label={`Reste dons : ${formatAmount(totals.restDonations)}`} color="warning" variant="outlined" />
      </Stack>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' } }}>
              <TableCell>Mois</TableCell>
              <TableCell align="right">Entrées</TableCell>
              <TableCell align="right">Dîmes payées</TableCell>
              <TableCell align="right">Offrandes payées</TableCell>
              <TableCell align="right">Dons</TableCell>
              <TableCell align="right">Reste dîmes (10%)</TableCell>
              <TableCell align="right">Reste offrandes (5%)</TableCell>
              <TableCell align="right">Reste dons (5%)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={`${r.year}-${r.month}`}>
                <TableCell component="th" scope="row">
                  <Typography variant="body2">{r.label}</Typography>
                </TableCell>
                <TableCell align="right">{formatAmount(r.totalEntree)}</TableCell>
                <TableCell align="right">{formatAmount(r.totalTithesPaid)}</TableCell>
                <TableCell align="right">{formatAmount(r.totalOfferingsPaid)}</TableCell>
                <TableCell align="right">{formatAmount(r.totalDonations)}</TableCell>
                <TableCell align="right">{formatAmount(r.restTithes)}</TableCell>
                <TableCell align="right">{formatAmount(r.restOfferings)}</TableCell>
                <TableCell align="right">{formatAmount(r.restDonations)}</TableCell>
              </TableRow>
            ))}
            {rows.length > 0 && (
              <TableRow sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>
                <TableCell>Total</TableCell>
                <TableCell align="right">{formatAmount(totals.totalEntree)}</TableCell>
                <TableCell align="right">{formatAmount(totals.totalTithesPaid)}</TableCell>
                <TableCell align="right">{formatAmount(totals.totalOfferingsPaid)}</TableCell>
                <TableCell align="right">{formatAmount(totals.totalDonations)}</TableCell>
                <TableCell align="right">{formatAmount(totals.restTithes)}</TableCell>
                <TableCell align="right">{formatAmount(totals.restOfferings)}</TableCell>
                <TableCell align="right">{formatAmount(totals.restDonations)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {rows.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
          Aucune donnée disponible.
        </Box>
      )}
    </Box>
  );
}
