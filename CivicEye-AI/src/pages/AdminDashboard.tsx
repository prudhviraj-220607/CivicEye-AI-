import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Cpu,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { LocationPickerMap } from '../components/LeafletMap';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  AI_DISCLAIMER,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  getCategoryMeta,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { formatDateTime } from '../lib/validation';
import {
  adminUpdateComplaint,
  fetchAllComplaintsForAdmin,
  fetchComplaintUpdates,
} from '../services/complaintService';
import type {
  ComplaintRecord,
  ComplaintStatus,
  ComplaintUpdate,
  IssueCategoryId,
  SeverityLevel,
} from '../types';

const STATUS_PIE_COLORS: Record<ComplaintStatus, string> = {
  Submitted: '#2563EB',
  'Under Review': '#D97706',
  Assigned: '#7C3AED',
  'In Progress': '#0284C7',
  Resolved: '#10B981',
  Rejected: '#DC2626',
};

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategoryId>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');

  // Active complaint review modal
  const [selected, setSelected] = useState<ComplaintRecord | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<ComplaintUpdate[]>([]);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Submitted');
  const [nextDepartment, setNextDepartment] = useState<string>('Unassigned');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const records = await fetchAllComplaintsForAdmin();
      setComplaints(records);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not fetch complaints.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openReviewModal = async (record: ComplaintRecord) => {
    setSelected(record);
    setNextStatus(record.status);
    setNextDepartment(record.assignedDepartment || 'Unassigned');
    setRemarks('');
    setSelectedHistory([]);
    try {
      const history = await fetchComplaintUpdates(record.complaintId);
      setSelectedHistory(history);
    } catch {
      setSelectedHistory([]);
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !user) return;
    setSaving(true);
    try {
      await adminUpdateComplaint({
        complaintId: selected.complaintId,
        ownerUid: selected.userId,
        status: nextStatus,
        assignedDepartment: nextDepartment,
        remarks,
        adminUid: user.uid,
      });
      showToast({
        type: 'success',
        title: 'Complaint Updated',
        description: `${selected.complaintId} updated to ${nextStatus}.`,
      });
      setSelected(null);
      await loadAll();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        description: getFirebaseErrorMessage(err, 'Could not save administrator update.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && c.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.complaintId.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.assignedDepartment || '').toLowerCase().includes(q)
      );
    });
  }, [complaints, searchQuery, categoryFilter, severityFilter, statusFilter]);

  const metrics = useMemo(() => {
    const total = complaints.length;
    const highSeverity = complaints.filter((c) => c.severity === 'High' && c.status !== 'Resolved').length;
    const active = complaints.filter(
      (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
    ).length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    return { total, highSeverity, active, resolved };
  }, [complaints]);

  const categoryChartData = useMemo(() => {
    return ISSUE_CATEGORIES.map((cat) => ({
      name: cat.shortLabel,
      count: complaints.filter((c) => c.category === cat.id).length,
      color: cat.color,
    }));
  }, [complaints]);

  const statusChartData = useMemo(() => {
    return COMPLAINT_STATUSES.map((status) => ({
      name: status,
      value: complaints.filter((c) => c.status === status).length,
      color: STATUS_PIE_COLORS[status],
    })).filter((entry) => entry.value > 0);
  }, [complaints]);

  return (
    <div className="container page-section animate-fade-up">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            <ShieldCheck size={14} /> Municipal Operations Console
          </span>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-subtitle">
            Review submitted evidence, validate Gemini AI estimates, assign departments, and manage
            official resolution statuses.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={loadAll} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh Records
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: 20 }}>
          <div>{error}</div>
        </div>
      )}

      {/* KPI Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Reports</div>
            <div className="stat-value">{loading ? '—' : metrics.total}</div>
          </div>
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>
            <ClipboardList size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Open High Severity</div>
            <div className="stat-value">{loading ? '—' : metrics.highSeverity}</div>
          </div>
          <div className="stat-icon" style={{ background: '#FEF2F2', color: '#B91C1C' }}>
            <AlertTriangle size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Queue</div>
            <div className="stat-value">{loading ? '—' : metrics.active}</div>
          </div>
          <div className="stat-icon" style={{ background: '#FEF3C7', color: '#B45309' }}>
            <ShieldCheck size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Resolved</div>
            <div className="stat-value">{loading ? '—' : metrics.resolved}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#047857' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      {complaints.length > 0 && (
        <div className="charts-grid">
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              Complaints by Category
            </h2>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -18, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" height={48} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {categoryChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              Status Distribution
            </h2>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label
                  >
                    {statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filters + Table */}
      <div className="card">
        <div className="filter-bar">
          <div className="input-with-icon">
            <Search size={16} className="input-icon" />
            <input
              type="search"
              className="form-input"
              placeholder="Search ID, address, description, department…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategoryId)}
          >
            <option value="all">All Categories</option>
            {ISSUE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortLabel}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | SeverityLevel)}
          >
            <option value="all">All Severities</option>
            {SEVERITY_LEVELS.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ComplaintStatus)}
          >
            <option value="all">All Statuses</option>
            {COMPLAINT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-screen" style={{ minHeight: 180 }}>
            <div className="spinner-ring" />
            <span>Loading complaint queue…</span>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <ClipboardList size={26} />
            </div>
            <h3 className="empty-state-title">No Matching Complaints</h3>
            <p className="empty-state-desc">
              {complaints.length === 0
                ? 'No citizen complaints have been stored in Firestore yet.'
                : 'Adjust your search query or filters to view matching complaints.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Department</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredComplaints.map((record) => {
                  const meta = getCategoryMeta(record.category);
                  return (
                    <tr key={record.complaintId}>
                      <td className="mono-id">{record.complaintId}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <span style={{ color: meta.color, display: 'inline-flex' }}>
                            <CategoryIcon category={record.category} size={15} />
                          </span>
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td style={{ maxWidth: 200 }}>{record.address}</td>
                      <td><SeverityBadge severity={record.severity} /></td>
                      <td><StatusBadge status={record.status} /></td>
                      <td>{record.assignedDepartment || 'Unassigned'}</td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {formatDateTime(record.createdAt)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm"
                          onClick={() => openReviewModal(record)}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review & Update Modal */}
      {selected && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="modal-card">
            <div className="card-header" style={{ marginBottom: 16 }}>
              <div>
                <span className="page-eyebrow">Admin Complaint Review</span>
                <h2 id="modal-title" className="card-title mono-id" style={{ fontSize: '1.25rem' }}>
                  {selected.complaintId}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 18 }}>
              <div>
                <img
                  src={selected.imageUrl}
                  alt={`Evidence for ${selected.complaintId}`}
                  style={{
                    width: '100%',
                    height: 220,
                    objectFit: 'cover',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                  }}
                />
              </div>
              <div className="picker-map-wrap" style={{ height: 220 }}>
                {selected.latitude !== null && selected.longitude !== null ? (
                  <LocationPickerMap
                    latitude={selected.latitude}
                    longitude={selected.longitude}
                    interactive={false}
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      background: 'var(--surface)',
                      color: 'var(--text-muted)',
                      fontSize: '0.86rem',
                      textAlign: 'center',
                      padding: 16,
                    }}
                  >
                    <MapPin size={22} />
                    <span>No GPS coordinates were attached to this report.</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <StatusBadge status={selected.status} />
                <SeverityBadge severity={selected.severity} />
                <span className="badge badge-navy">{getCategoryMeta(selected.category).label}</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                <strong>Address:</strong> {selected.address}
              </p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong>Description:</strong> {selected.description}
              </p>
            </div>

            {selected.aiClassification && (
              <div className="ai-panel" style={{ marginBottom: 18, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                  <Cpu size={16} color="#047857" /> AI Analysis Estimate:{' '}
                  {selected.aiClassification.detectedIssue}
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {selected.aiClassification.explanation}
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  {selected.aiClassification.disclaimer || AI_DISCLAIMER}
                </p>
              </div>
            )}

            <form className="form-stack" onSubmit={handleSaveUpdate}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="admin-status" className="form-label">
                    Update Status
                  </label>
                  <select
                    id="admin-status"
                    className="form-select"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                  >
                    {COMPLAINT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="admin-dept" className="form-label">
                    Assign Department
                  </label>
                  <select
                    id="admin-dept"
                    className="form-select"
                    value={nextDepartment}
                    onChange={(e) => setNextDepartment(e.target.value)}
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="admin-remarks" className="form-label">
                  Administrator Remarks
                </label>
                <textarea
                  id="admin-remarks"
                  className="form-textarea"
                  style={{ minHeight: 84 }}
                  placeholder="Explain the action taken, assigned crew reference, or reason for rejection…"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <Link
                  to={`/complaints/${selected.complaintId}`}
                  className="btn btn-outline btn-sm"
                  onClick={() => setSelected(null)}
                >
                  <ExternalLink size={14} /> Open Full Tracking Page
                </Link>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 size={16} className="spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <Save size={16} /> Save Update
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {selectedHistory.length > 0 && (
              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                <h3 className="card-title" style={{ marginBottom: 12, fontSize: '0.95rem' }}>
                  Previous Status History
                </h3>
                <div className="timeline-list">
                  {selectedHistory.map((item) => (
                    <div key={item.updateId} className="timeline-item">
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
                        <StatusBadge status={item.status} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(item.updatedAt)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {item.remarks}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
