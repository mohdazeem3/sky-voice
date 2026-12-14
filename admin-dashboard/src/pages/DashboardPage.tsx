import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { fetchDashboardSummary, type DashboardSummary } from '../lib/leadsApi';
import { formatDateTime, formatIndianMobile } from '../lib/formatters';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';

export function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const fourteenDayTotal = useMemo(
    () => (summary ? summary.dailyTrend.reduce((acc, day) => acc + day.count, 0) : 0),
    [summary]
  );

  const maxDailyCount = useMemo(() => {
    if (!summary) return 1;
    return Math.max(1, ...summary.dailyTrend.map((d) => d.count));
  }, [summary]);

  if (loading) {
    return <LoadingState message="Loading customer submission overview..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load dashboard metrics"
        message={error}
        onRetry={loadSummary}
      />
    );
  }

  if (!summary) {
    return (
      <EmptyState
        title="No dashboard data available"
        description="Connect your Supabase database to view live customer registrations."
      />
    );
  }

  const topCity = summary.topCities[0];

  return (
    <div className="dashboard-stack">
      <div className="section-toolbar">
        <div>
          <h2 className="section-heading">Registration Overview</h2>
          <p className="section-caption">
            Live metrics directly from your Supabase leads table
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadSummary}>
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stat Cards */}
      <section className="stats-grid" aria-label="Key submission metrics">
        <article className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total Customer Submissions</span>
            <span className="stat-icon-box">
              <Users size={18} />
            </span>
          </div>
          <div className="stat-value">{summary.totalSubmissions.toLocaleString('en-IN')}</div>
          <p className="stat-foot">All recorded AIRAS eligibility leads</p>
        </article>

        <article className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Today&apos;s Submissions</span>
            <span className="stat-icon-box">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="stat-value">{summary.todaySubmissions.toLocaleString('en-IN')}</div>
          <p className="stat-foot">New registrations since 12:00 AM today</p>
        </article>

        <article className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Last 14 Days</span>
            <span className="stat-icon-box">
              <TrendingUp size={18} />
            </span>
          </div>
          <div className="stat-value">{fourteenDayTotal.toLocaleString('en-IN')}</div>
          <p className="stat-foot">Recent two-week registration volume</p>
        </article>

        <article className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Top City</span>
            <span className="stat-icon-box">
              <MapPin size={18} />
            </span>
          </div>
          <div className="stat-value stat-value-compact">
            {topCity ? topCity.label : '—'}
          </div>
          <p className="stat-foot">
            {topCity
              ? `${topCity.count} submission${topCity.count === 1 ? '' : 's'} (${topCity.percentage}%)`
              : 'No city data yet'}
          </p>
        </article>
      </section>

      {/* Registration Overview Charts & Breakdown */}
      <section className="overview-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Customer Registration Overview</h3>
              <p className="card-subtitle">Daily submissions across the last 14 days</p>
            </div>
            <span className="badge badge-blue">{fourteenDayTotal} in 14d</span>
          </div>

          {summary.totalSubmissions === 0 ? (
            <EmptyState
              title="No registrations yet"
              description="Once visitors submit the AIRAS Eligibility Test form, daily registration activity will appear here."
            />
          ) : (
            <div className="trend-chart" role="img" aria-label="14-day daily submissions chart">
              {summary.dailyTrend.map((point) => {
                const heightPct =
                  point.count === 0 ? 4 : Math.max(10, Math.round((point.count / maxDailyCount) * 100));
                return (
                  <div key={point.dateKey} className="trend-col">
                    <span className="trend-count">{point.count > 0 ? point.count : ''}</span>
                    <div className="trend-bar-track" title={`${point.label}: ${point.count} leads`}>
                      <div
                        className={`trend-bar ${point.count === 0 ? 'trend-bar-empty' : ''}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="trend-label">{point.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Applicant Profiles</h3>
              <p className="card-subtitle">Distribution by current profile</p>
            </div>
          </div>

          {summary.profileBreakdown.length === 0 ? (
            <EmptyState
              title="No profile data"
              description="Profile breakdowns will populate automatically as leads arrive."
            />
          ) : (
            <div className="breakdown-list">
              {summary.profileBreakdown.map((item) => (
                <div key={item.label} className="breakdown-item">
                  <div className="breakdown-meta">
                    <span className="breakdown-label">{item.label}</span>
                    <span className="breakdown-val">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.max(4, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Submissions */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recent Submissions</h3>
            <p className="card-subtitle">
              Latest customer enquiries — click any row to view complete details
            </p>
          </div>
          <Link to="/leads" className="btn btn-secondary btn-sm">
            <span>View All Leads</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {summary.recentSubmissions.length === 0 ? (
          <EmptyState
            title="No customer submissions yet"
            description="New enquiries submitted through the Sky Voice Languages sales page will appear here immediately."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Mobile Number</th>
                  <th>City</th>
                  <th>Current Profile</th>
                  <th>Submission Date</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentSubmissions.map((lead) => (
                  <tr
                    key={lead.id}
                    className="clickable-row"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/leads/${lead.id}`);
                      }
                    }}
                  >
                    <td className="cell-strong">{lead.name}</td>
                    <td className="cell-mono">{formatIndianMobile(lead.mobile)}</td>
                    <td>{lead.city}</td>
                    <td>
                      <span className="badge badge-soft">{lead.profile}</span>
                    </td>
                    <td className="cell-muted">{formatDateTime(lead.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
