import type { CustomerLead } from '../types/lead';

export function formatIndianMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDateShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTodayStartIso(): string {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return startOfDay.toISOString();
}

export function getDaysAgoStartIso(daysAgo: number): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 0, 0, 0, 0);
  return start.toISOString();
}

function escapeCsvCell(value: string): string {
  // Prefix potential spreadsheet formula characters to prevent CSV formula injection.
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildLeadsCsv(leads: CustomerLead[]): string {
  const headers = [
    'Customer Name',
    'Mobile Number',
    'City',
    'Current Profile',
    'Speaking Challenge',
    'Mother Tongue',
    'Age Group',
    'Investment Readiness',
    'Submission Date',
  ];

  const rows = leads.map((lead) =>
    [
      escapeCsvCell(lead.name),
      escapeCsvCell(formatIndianMobile(lead.mobile)),
      escapeCsvCell(lead.city),
      escapeCsvCell(lead.profile),
      escapeCsvCell(lead.challenge),
      escapeCsvCell(lead.mother_tongue ?? ''),
      escapeCsvCell(lead.age_group ?? ''),
      escapeCsvCell(lead.investment_readiness ?? ''),
      escapeCsvCell(formatDateTime(lead.created_at)),
    ].join(',')
  );

  return ['\uFEFF' + headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function downloadCsvFile(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
