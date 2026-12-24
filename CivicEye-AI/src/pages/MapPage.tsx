import React, { useEffect, useMemo, useState } from 'react';
import { Lock, MapPin, RefreshCw } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { IssueMap } from '../components/LeafletMap';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';
import { COMPLAINT_STATUSES, getCategoryMeta, ISSUE_CATEGORIES } from '../lib/constants';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import { formatDateShort } from '../lib/validation';
import { fetchPublicIssuePins } from '../services/complaintService';
import type { ComplaintStatus, IssueCategoryId, PublicIssuePin } from '../types';

export const MapPage: React.FC = () => {
  const [pins, setPins] = useState<PublicIssuePin[]>([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategoryId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadPins = async () => {
    if (!isFirebaseConfigured) {
      setPins([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchPublicIssuePins();
      setPins(data);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Unable to load public issue markers.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPins();
  }, []);

  const filteredPins = useMemo(() => {
    return pins.filter((pin) => {
      if (categoryFilter !== 'all' && pin.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && pin.status !== statusFilter) return false;
      return true;
    });
  }, [pins, categoryFilter, statusFilter]);

  return (
    <div className="container page-section animate-fade-up">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Interactive OpenStreetMap</span>
          <h1 className="page-title">Public Civic Issue Map</h1>
          <p className="page-subtitle">
            Explore reported infrastructure issues by category and status. Personal citizen
            information is never exposed publicly.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-green">
            <Lock size={13} /> Privacy Protected
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadPins}
            disabled={loading || !isFirebaseConfigured}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <PendingBackendAlert feature="Live Civic Issue Map" />
      </div>

      {/* Category Filter Chips */}
      <div className="chip-row" role="group" aria-label="Filter map by category">
        <button
          type="button"
          className={`chip${categoryFilter === 'all' ? ' active' : ''}`}
          onClick={() => setCategoryFilter('all')}
        >
          All Categories
        </button>
        {ISSUE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`chip${categoryFilter === cat.id ? ' active' : ''}`}
            onClick={() => setCategoryFilter(cat.id)}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>
          <div>{error}</div>
        </div>
      )}

      <div className="map-layout">
        <aside className="card card-compact">
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label htmlFor="map-status-filter" className="form-label">
              Filter by Status
            </label>
            <select
              id="map-status-filter"
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ComplaintStatus)}
            >
              <option value="all">All Statuses</option>
              {COMPLAINT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              marginBottom: 10,
            }}
          >
            Showing {filteredPins.length} public marker{filteredPins.length === 1 ? '' : 's'}
          </div>

          {loading ? (
            <div className="loading-screen" style={{ minHeight: 160 }}>
              <div className="spinner-ring" />
              <span>Loading map pins…</span>
            </div>
          ) : filteredPins.length === 0 ? (
            <div className="empty-state" style={{ padding: '26px 12px' }}>
              <div className="empty-state-icon">
                <MapPin size={24} />
              </div>
              <div className="empty-state-title" style={{ fontSize: '0.96rem' }}>
                No Public Pins Available
              </div>
              <p className="empty-state-desc" style={{ fontSize: '0.82rem' }}>
                {isFirebaseConfigured
                  ? 'No anonymized issue markers match the active filters yet.'
                  : 'Connect Firebase Firestore and deploy the publicIssues projection (Phase 7/8) to view live markers.'}
              </p>
            </div>
          ) : (
            <div className="map-sidebar-list">
              {filteredPins.map((pin) => {
                const meta = getCategoryMeta(pin.category);
                return (
                  <button
                    key={pin.complaintId}
                    type="button"
                    className={`map-issue-item${selectedId === pin.complaintId ? ' selected' : ''}`}
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => setSelectedId(pin.complaintId)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem', color: meta.color }}>
                        <CategoryIcon category={pin.category} size={15} /> {meta.shortLabel}
                      </span>
                      <span className="mono-id" style={{ fontSize: '0.73rem' }}>
                        {pin.complaintId}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 7 }}>
                      {pin.address}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <StatusBadge status={pin.status} />
                      <SeverityBadge severity={pin.severity} />
                      <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                        {formatDateShort(pin.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <div className="map-frame">
          <IssueMap
            pins={filteredPins}
            selectedId={selectedId}
            onSelectPin={(id) => setSelectedId(id)}
          />
        </div>
      </div>
    </div>
  );
};
