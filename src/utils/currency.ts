import type { TransactionType } from '../types/database';

/**
 * Currency Formatting Utility for Recapt
 * Ledger amounts are stored as positive integers in Indonesian Rupiah (IDR).
 */

export function formatIDR(amount: number): string {
  if (isNaN(amount)) return 'Rp 0';
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));

  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatIDRWithSign(amount: number, type?: TransactionType): string {
  if (isNaN(amount)) return 'Rp 0';
  const absFormatted = formatIDR(Math.abs(amount));
  if (type === 'income' || type === 'saving_withdrawal') return `+ ${absFormatted}`;
  if (type === 'outcome' || type === 'debt_payment') return `- ${absFormatted}`;
  if (type === 'paylater_expense') return absFormatted;
  if (amount < 0) return `- ${absFormatted}`;
  return absFormatted;
}
