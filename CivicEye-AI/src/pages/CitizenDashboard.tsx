import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileText,
  PlusCircle,
  RefreshCw,
  SearchCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCategoryMeta, ISSUE_CATEGORIES } from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { formatDateTime } from '../lib/validation';
import { fetchCitizenComplaints } from '../services/complaintService';
import {
  fetchUserNotifications,
  listenToForegroundNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';
import type { AppNotification, ComplaintRecord } from '../types';

export const CitizenDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadComplaints = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [data, notifList] = await Promise.all([
        fetchCitizenComplaints(user.uid),
        fetchUserNotifications(user.uid).catch(() => [] as AppNotification[]),
      ]);
      setComplaints(data);
      setNotifications(notifList);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not load your complaints.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    listenToForegroundNotifications(({ title, body }) => {
      showToast({ type: 'info', title, description: body });
      if (user) {
        fetchUserNotifications(user.uid)
          .then(setNotifications)
          .catch(() => undefined);
      }
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => {
      cleanup?.();
    };
  }, [user, showToast]);

  const unreadIds = useMemo(
    () => notifications.filter((n) => !n.read).map((n) => n.notificationId),
    [notifications]
  );

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.notificationId === id ? { ...n, read: true } : n))
    );
    await markNotificationAsRead(id).catch(() => undefined);
  };

  const handleMarkAllRead = async () => {
    if (unreadIds.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await markAllNotificationsAsRead(unreadIds).catch(() => undefined);
  };

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter(
      (c) => c.status === 'Submitted' || c.status === 'Assigned' || c.status === 'In Progress'
    ).length;
    const underReview = complaints.filter((c) => c.status === 'Under Review').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    return { total, pending, underReview, resolved };
  }, [complaints]);

  const chartData = useMemo(() => {
    return ISSUE_CATEGORIES.map((cat) => ({
      name: cat.shortLabel,
      count: complaints.filter((c) => c.category === cat.id).length,
      color: cat.color,
    }));
  }, [complaints]);

  return (
    <div className="container page-section animate-fade-up">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Citizen Dashboard</span>
          <h1 className="page-title">Welcome, {profile?.name || 'Citizen'}</h1>
          <p className="page-subtitle">
            Monitor your submitted civic issue reports, track live status updates, and report new
            infrastructure problems.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={loadComplaints} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <Link to="/report" className="btn btn-primary">
            <PlusCircle size={16} /> Report New Issue
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: 20 }}>
          <div>{error}</div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Complaints</div>
            <div className="stat-value">{loading ? '—' : stats.total}</div>
          </div>
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>
            <FileText size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Pending / Active</div>
            <div className="stat-value">{loading ? '—' : stats.pending}</div>
          </div>
          <div className="stat-icon" style={{ background: '#FEF3C7', color: '#B45309' }}>
            <Clock size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Under Review</div>
            <div className="stat-value">{loading ? '—' : stats.underReview}</div>
          </div>
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#6D28D9' }}>
            <SearchCheck size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Resolved</div>
            <div className="stat-value">{loading ? '—' : stats.resolved}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#047857' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      {/* Category Breakdown Chart & Quick Action */}
      <div className="dashboard-split">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Your Reports by Category</h2>
              <p className="card-subtitle">Live counts calculated from your submitted complaints.</p>
            </div>
          </div>
          {complaints.length === 0 && !loading ? (
            <div className="empty-state" style={{ padding: '28px 16px' }}>
              <p className="empty-state-desc">
                Your category distribution chart will appear here once you submit your first civic
                issue report.
              </p>
            </div>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-15}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h2 className="card-title">Report an Infrastructure Hazard</h2>
            <p className="card-subtitle" style={{ marginTop: 6 }}>
              Upload a photograph from your camera or gallery, request an automated Gemini AI
              severity estimate, tag your GPS coordinates, and receive a unique tracking ID.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/report" className="btn btn-primary btn-full">
              <PlusCircle size={17} /> Submit New Complaint
            </Link>
            <Link to="/map" className="btn btn-outline btn-full">
              View Public Issue Map <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Notifications */}
      {notifications.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Bell size={18} color="#059669" />
              <h2 className="card-title">Recent Notifications</h2>
              {unreadIds.length > 0 && (
                <span className="badge badge-green">{unreadIds.length} new</span>
              )}
            </div>
            {unreadIds.length > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.slice(0, 6).map((note) => (
              <div
                key={note.notificationId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: note.read ? '#fff' : '#ECFDF5',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy-900)' }}>
                    {note.title}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {note.body}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {formatDateTime(note.createdAt)} ·{' '}
                    <Link
                      to={`/complaints/${note.complaintId}`}
                      style={{ color: 'var(--navy-700)', fontWeight: 600 }}
                    >
                      View {note.complaintId}
                    </Link>
                  </div>
                </div>
                {!note.read && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleMarkRead(note.notificationId)}
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Complaint History */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Complaint History</h2>
            <p className="card-subtitle">Only you and authorized administrators can view these private records.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-screen" style={{ minHeight: 180 }}>
            <div className="spinner-ring" />
            <span>Loading your complaints…</span>
          </div>
        ) : complaints.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <FileText size={26} />
            </div>
            <h3 className="empty-state-title">No Complaints Submitted Yet</h3>
            <p className="empty-state-desc">
              When you report a pothole, broken streetlight, garbage overflow, or water leak, it
              will appear here with its live status timeline.
            </p>
            <Link to="/report" className="btn btn-primary" style={{ marginTop: 8 }}>
              <PlusCircle size={16} /> Report Your First Issue
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((complaint) => {
                  const meta = getCategoryMeta(complaint.category);
                  return (
                    <tr key={complaint.complaintId}>
                      <td className="mono-id">{complaint.complaintId}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                          <span style={{ color: meta.color, display: 'inline-flex' }}>
                            <CategoryIcon category={complaint.category} size={16} />
                          </span>
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td style={{ maxWidth: 220 }}>{complaint.address}</td>
                      <td>
                        <SeverityBadge severity={complaint.severity} />
                      </td>
                      <td>
                        <StatusBadge status={complaint.status} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {formatDateTime(complaint.createdAt)}
                      </td>
                      <td>
                        <Link
                          to={`/complaints/${complaint.complaintId}`}
                          className="btn btn-outline btn-sm"
                        >
                          Track <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
