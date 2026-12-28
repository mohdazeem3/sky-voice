import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  fetchAllFilteredLeadsForCsv,
  fetchDistinctCities,
  fetchLeads,
} from '../lib/leadsApi';
import {
  buildLeadsCsv,
  downloadCsvFile,
  formatDateTime,
  formatIndianMobile,
} from '../lib/formatters';
import { PROFILE_OPTIONS, type CustomerLead, type SortOrder } from '../types/lead';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export function LeadsPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [profileFilter, setProfileFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Debounce search input to avoid querying on every keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Load distinct cities for the city dropdown filter
  useEffect(() => {
    let mounted = true;
    fetchDistinctCities()
      .then((list) => {
        if (mounted) setCities(list);
      })
      .catch(() => {
        // Non-blocking: city filter still works with default "All Cities"
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchLeads({
        search: debouncedSearch,
        city: cityFilter,
        profile: profileFilter,
        sortOrder,
        page,
        pageSize,
      });
      setLeads(result.rows);
      setTotalCount(result.totalCount);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load customer leads.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, cityFilter, profileFilter, sortOrder, page, pageSize]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) || cityFilter !== 'all' || profileFilter !== 'all';

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCityFilter('all');
    setProfileFilter('all');
    setSortOrder('newest');
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const allMatching = await fetchAllFilteredLeadsForCsv({
        search: debouncedSearch,
        city: cityFilter,
        profile: profileFilter,
        sortOrder,
      });

      if (allMatching.length === 0) {
        setExportError('No matching customer records available to export.');
        return;
      }

      const csv = buildLeadsCsv(allMatching);
      const dateStamp = new Date().toISOString().slice(0, 10);
      downloadCsvFile(csv, `skyvoice-customer-leads-${dateStamp}.csv`);
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);

  return (
    <div className="dashboard-stack">
      <div className="section-toolbar">
        <div>
          <h2 className="section-heading">Customer Leads</h2>
          <p className="section-caption">
            Search, filter, inspect, and export AIRAS Eligibility Test submissions
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleExportCsv}
          disabled={exporting || loading || totalCount === 0}
        >
          <Download size={16} />
          <span>{exporting ? 'Exporting CSV...' : 'Export CSV'}</span>
        </button>
      </div>

      {exportError && (
        <div className="alert-banner alert-error" role="alert">
          <span>{exportError}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setExportError(null)}
            aria-label="Dismiss export error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <section className="card filters-card" aria-label="Search and filter customer leads">
        <div className="filters-grid">
          <div className="filter-field filter-search">
            <label htmlFor="lead-search" className="filter-label">
              Search Name or Mobile
            </label>
            <div className="input-with-icon">
              <Search size={16} className="input-icon" />
              <input
                id="lead-search"
                type="search"
                className="form-input form-input-icon"
                placeholder="Search by customer name or 10-digit mobile..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-field">
            <label htmlFor="city-filter" className="filter-label">
              <Filter size={13} />
              <span>City</span>
            </label>
            <select
              id="city-filter"
              className="form-select"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="profile-filter" className="filter-label">
              <Filter size={13} />
              <span>Current Profile</span>
            </label>
            <select
              id="profile-filter"
              className="form-select"
              value={profileFilter}
              onChange={(e) => {
                setProfileFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Profiles</option>
              {PROFILE_OPTIONS.map((profile) => (
                <option key={profile} value={profile}>
                  {profile}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="sort-order" className="filter-label">
              <ArrowUpDown size={13} />
              <span>Sort Order</span>
            </label>
            <select
              id="sort-order"
              className="form-select"
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value as SortOrder);
                setPage(1);
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="filters-footer">
          <div className="results-summary">
            Showing <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong> of{' '}
            <strong>{totalCount.toLocaleString('en-IN')}</strong> customer{' '}
            {totalCount === 1 ? 'record' : 'records'}
          </div>

          <div className="filters-actions">
            {hasActiveFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={14} />
                <span>Reset Filters</span>
              </button>
            )}
            <label className="page-size-control">
              <span>Rows:</span>
              <select
                className="form-select form-select-compact"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Leads Data Table */}
      <section className="card">
        {loading ? (
          <LoadingState message="Fetching customer leads from Supabase..." />
        ) : error ? (
          <ErrorState
            title="Failed to load customer leads"
            message={error}
            onRetry={loadLeads}
          />
        ) : leads.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No matching customer leads' : 'No customer leads yet'}
            description={
              hasActiveFilters
                ? 'Try adjusting your search term, city, or profile filter.'
                : 'Customer submissions from the Sky Voice Languages sales page will appear here.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Clear All Filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Mobile Number</th>
                    <th>City</th>
                    <th>Current Profile</th>
                    <th>Mother Tongue</th>
                    <th>Age Group</th>
                    <th>Investment Readiness</th>
                    <th>Speaking Challenge</th>
                    <th>Submission Date</th>
                    <th className="col-action">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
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
                      <td>{lead.mother_tongue || '—'}</td>
                      <td>{lead.age_group || '—'}</td>
                      <td>{lead.investment_readiness || '—'}</td>
                      <td className="cell-challenge" title={lead.challenge}>
                        {lead.challenge}
                      </td>
                      <td className="cell-muted">{formatDateTime(lead.created_at)}</td>
                      <td className="col-action">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/leads/${lead.id}`);
                          }}
                          aria-label={`View details for ${lead.name}`}
                        >
                          <Eye size={15} />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination-bar">
              <span className="pagination-info">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </span>
              <div className="pagination-buttons">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
