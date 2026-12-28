import { supabase } from './supabase';
import { getDaysAgoStartIso, getTodayStartIso } from './formatters';
import type { CustomerLead, LeadsQueryParams } from '../types/lead';

export interface DailyCountPoint {
  dateKey: string;
  label: string;
  count: number;
}

export interface CategoryBreakdown {
  label: string;
  count: number;
  percentage: number;
}

export interface DashboardSummary {
  totalSubmissions: number;
  todaySubmissions: number;
  recentSubmissions: CustomerLead[];
  dailyTrend: DailyCountPoint[];
  profileBreakdown: CategoryBreakdown[];
  topCities: CategoryBreakdown[];
}

export interface LeadsPageResult {
  rows: CustomerLead[];
  totalCount: number;
}

function assertClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }
  return supabase;
}

function buildFilteredLeadsQuery(
  params: Pick<LeadsQueryParams, 'search' | 'city' | 'profile' | 'sortOrder'>
) {
  const client = assertClient();
  let query = client
    .from('leads')
    .select('id, name, mobile, city, profile, challenge, mother_tongue, age_group, investment_readiness, created_at', { count: 'exact' });

  const cleanSearch = params.search.trim().replace(/[,()]/g, ' ').replace(/\s+/g, ' ');
  if (cleanSearch) {
    const mobileDigits = cleanSearch.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (mobileDigits && mobileDigits === cleanSearch.replace(/[\s+-]/g, '')) {
      query = query.or(`name.ilike.%${cleanSearch}%,mobile.ilike.%${mobileDigits}%`);
    } else if (mobileDigits.length >= 3) {
      query = query.or(`name.ilike.%${cleanSearch}%,mobile.ilike.%${mobileDigits}%`);
    } else {
      query = query.ilike('name', `%${cleanSearch}%`);
    }
  }

  if (params.city && params.city !== 'all') {
    query = query.ilike('city', params.city);
  }

  if (params.profile && params.profile !== 'all') {
    query = query.eq('profile', params.profile);
  }

  query = query.order('created_at', { ascending: params.sortOrder === 'oldest' });
  return query;
}

export async function fetchLeads(params: LeadsQueryParams): Promise<LeadsPageResult> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  const { data, error, count } = await buildFilteredLeadsQuery(params).range(from, to);

  if (error) {
    throw new Error(error.message || 'Failed to load customer leads.');
  }

  return {
    rows: (data ?? []) as CustomerLead[],
    totalCount: count ?? 0,
  };
}

export async function fetchAllFilteredLeadsForCsv(
  params: Pick<LeadsQueryParams, 'search' | 'city' | 'profile' | 'sortOrder'>
): Promise<CustomerLead[]> {
  const batchSize = 1000;
  const allRows: CustomerLead[] = [];
  let pageIndex = 0;

  while (true) {
    const from = pageIndex * batchSize;
    const to = from + batchSize - 1;
    const { data, error } = await buildFilteredLeadsQuery(params).range(from, to);

    if (error) {
      throw new Error(error.message || 'Failed to export customer leads.');
    }

    const batch = (data ?? []) as CustomerLead[];
    allRows.push(...batch);

    if (batch.length < batchSize) {
      break;
    }
    pageIndex += 1;
  }

  return allRows;
}

export async function fetchLeadById(id: string): Promise<CustomerLead | null> {
  const client = assertClient();
  const { data, error } = await client
    .from('leads')
    .select('id, name, mobile, city, profile, challenge, mother_tongue, age_group, investment_readiness, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load customer details.');
  }

  return (data as CustomerLead | null) ?? null;
}

export async function fetchDistinctCities(): Promise<string[]> {
  const client = assertClient();

  const { data: rpcData, error: rpcError } = await client.rpc('get_distinct_lead_cities');
  if (!rpcError && Array.isArray(rpcData)) {
    return rpcData
      .map((item: { city?: string }) => item.city?.trim() || '')
      .filter(Boolean);
  }

  // Fallback if helper RPC was not installed
  const { data, error } = await client.from('leads').select('city').order('city', { ascending: true });
  if (error) {
    throw new Error(error.message || 'Failed to load city filters.');
  }

  const seen = new Map<string, string>();
  for (const row of (data ?? []) as Array<{ city: string }>) {
    const trimmed = row.city.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const client = assertClient();
  const todayStartIso = getTodayStartIso();
  const fourteenDaysStartIso = getDaysAgoStartIso(13);

  const [totalRes, todayRes, recentRes, overviewRes] = await Promise.all([
    client.from('leads').select('*', { count: 'exact', head: true }),
    client.from('leads').select('*', { count: 'exact', head: true }).gte('created_at', todayStartIso),
    client
      .from('leads')
      .select('id, name, mobile, city, profile, challenge, mother_tongue, age_group, investment_readiness, created_at')
      .order('created_at', { ascending: false })
      .limit(6),
    client.from('leads').select('city, profile, created_at').order('created_at', { ascending: false }).limit(5000),
  ]);

  if (totalRes.error) throw new Error(totalRes.error.message);
  if (todayRes.error) throw new Error(todayRes.error.message);
  if (recentRes.error) throw new Error(recentRes.error.message);
  if (overviewRes.error) throw new Error(overviewRes.error.message);

  const totalSubmissions = totalRes.count ?? 0;
  const todaySubmissions = todayRes.count ?? 0;
  const recentSubmissions = (recentRes.data ?? []) as CustomerLead[];
  const overviewRows = (overviewRes.data ?? []) as Array<{
    city: string;
    profile: string;
    created_at: string;
  }>;

  // Build 14-day local-date registration trend
  const dailyMap = new Map<string, DailyCountPoint>();
  const now = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(d);
    dailyMap.set(key, { dateKey: key, label, count: 0 });
  }

  const profileCounts = new Map<string, number>();
  const cityCounts = new Map<string, { display: string; count: number }>();

  for (const row of overviewRows) {
    if (row.created_at >= fourteenDaysStartIso) {
      const d = new Date(row.created_at);
      if (!Number.isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        const point = dailyMap.get(key);
        if (point) {
          point.count += 1;
        }
      }
    }

    const profileKey = row.profile.trim() || 'Other';
    profileCounts.set(profileKey, (profileCounts.get(profileKey) ?? 0) + 1);

    const cityTrimmed = row.city.trim();
    if (cityTrimmed) {
      const cityKey = cityTrimmed.toLowerCase();
      const existing = cityCounts.get(cityKey);
      if (existing) {
        existing.count += 1;
      } else {
        cityCounts.set(cityKey, { display: cityTrimmed, count: 1 });
      }
    }
  }

  const denom = overviewRows.length || 1;

  const profileBreakdown: CategoryBreakdown[] = Array.from(profileCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / denom) * 100),
    }));

  const topCities: CategoryBreakdown[] = Array.from(cityCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((entry) => ({
      label: entry.display,
      count: entry.count,
      percentage: Math.round((entry.count / denom) * 100),
    }));

  return {
    totalSubmissions,
    todaySubmissions,
    recentSubmissions,
    dailyTrend: Array.from(dailyMap.values()),
    profileBreakdown,
    topCities,
  };
}
