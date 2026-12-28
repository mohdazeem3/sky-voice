import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Copy,
  MapPin,
  MessageSquareQuote,
  Phone,
  User,
} from 'lucide-react';
import { fetchLeadById } from '../lib/leadsApi';
import { formatDateTime, formatIndianMobile } from '../lib/formatters';
import type { CustomerLead } from '../types/lead';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [lead, setLead] = useState<CustomerLead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadLead = useCallback(async () => {
    if (!id) {
      setError('Missing customer record ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const record = await fetchLeadById(id);
      setLead(record);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load customer details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadLead();
  }, [loadLead]);

  const handleCopyMobile = async () => {
    if (!lead) return;
    try {
      await navigator.clipboard.writeText(formatIndianMobile(lead.mobile));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  return (
    <div className="dashboard-stack">
      <div className="detail-nav-row">
        <Link to="/leads" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Customer Leads</span>
        </Link>
      </div>

      {loading ? (
        <div className="card">
          <LoadingState message="Loading customer record..." />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState
            title="Could not load customer details"
            message={error}
            onRetry={loadLead}
          />
        </div>
      ) : !lead ? (
        <div className="card">
          <EmptyState
            title="Customer record not found"
            description="This lead may have been removed or you do not have permission to view it."
            action={
              <Link to="/leads" className="btn btn-primary">
                Return to Leads List
              </Link>
            }
          />
        </div>
      ) : (
        <article className="card detail-card">
          <div className="detail-header">
            <div className="detail-avatar" aria-hidden="true">
              {lead.name.trim().charAt(0).toUpperCase() || 'C'}
            </div>
            <div className="detail-header-text">
              <div className="detail-title-row">
                <h2 className="detail-name">{lead.name}</h2>
                <span className="badge badge-blue">{lead.profile}</span>
              </div>
              <p className="detail-meta">
                Submitted on {formatDateTime(lead.created_at)}
              </p>
            </div>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-item-label">
                <User size={15} />
                <span>Customer Name</span>
              </div>
              <div className="detail-item-value">{lead.name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <Phone size={15} />
                <span>Mobile Number</span>
              </div>
              <div className="detail-item-value detail-mobile-row">
                <span className="cell-mono">{formatIndianMobile(lead.mobile)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleCopyMobile}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <MapPin size={15} />
                <span>City</span>
              </div>
              <div className="detail-item-value">{lead.city}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <Briefcase size={15} />
                <span>Current Profile</span>
              </div>
              <div className="detail-item-value">{lead.profile}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <span>Mother Tongue</span>
              </div>
              <div className="detail-item-value">{lead.mother_tongue || '—'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <span>Age Group</span>
              </div>
              <div className="detail-item-value">{lead.age_group || '—'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <span>Investment Readiness</span>
              </div>
              <div className="detail-item-value">{lead.investment_readiness || '—'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <Calendar size={15} />
                <span>Submission Date</span>
              </div>
              <div className="detail-item-value">{formatDateTime(lead.created_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-item-label">
                <span>Record ID</span>
              </div>
              <div className="detail-item-value cell-mono detail-id">{lead.id}</div>
            </div>
          </div>

          <div className="challenge-callout">
            <div className="detail-item-label">
              <MessageSquareQuote size={16} />
              <span>Speaking Challenge</span>
            </div>
            {lead.challenge.includes(' | ') ? (
              <ul style={{ margin: '4px 0 0', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {lead.challenge.split(' | ').map((item) => (
                  <li key={item} className="challenge-callout-text">
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="challenge-callout-text">{lead.challenge}</p>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
