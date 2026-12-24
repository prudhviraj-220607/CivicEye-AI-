import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Cpu,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { LocationPickerMap } from '../components/LeafletMap';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { AI_DISCLAIMER, getCategoryMeta } from '../lib/constants';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { formatDateTime } from '../lib/validation';
import { fetchComplaintById, fetchComplaintUpdates } from '../services/complaintService';
import type { ComplaintRecord, ComplaintStatus, ComplaintUpdate } from '../types';

const HAPPY_PATH_STEPS: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
];

export const ComplaintDetailPage: React.FC = () => {
  const { complaintId } = useParams<{ complaintId: string }>();
  const { user, isAdmin } = useAuth();

  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!complaintId) return;
      setLoading(true);
      setError('');
      try {
        const record = await fetchComplaintById(complaintId);
        if (!active) return;
        if (!record) {
          setError('No complaint found with this ID.');
          setLoading(false);
          return;
        }
        if (user && record.userId !== user.uid && !isAdmin) {
          setError('You do not have permission to view this private complaint record.');
          setLoading(false);
          return;
        }
        setComplaint(record);
        const history = await fetchComplaintUpdates(
          complaintId,
          isAdmin ? undefined : user?.uid
        );
        if (active) setUpdates(history);
      } catch (err) {
        if (active) {
          setError(getFirebaseErrorMessage(err, 'Failed to load complaint details.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [complaintId, user, isAdmin]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner-ring" />
        <span>Loading complaint record…</span>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="container page-section">
        <div className="card empty-state" style={{ maxWidth: 560, margin: '30px auto' }}>
          <div className="empty-state-icon" style={{ background: '#FEF2F2', color: '#B91C1C' }}>
            <ShieldAlert size={26} />
          </div>
          <h2 className="empty-state-title">Unable to Open Complaint</h2>
          <p className="empty-state-desc">{error || 'Complaint record not found.'}</p>
          <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 8 }}>
            <ArrowLeft size={15} /> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const meta = getCategoryMeta(complaint.category);
  const currentStepIdx = HAPPY_PATH_STEPS.indexOf(complaint.status);
  const isRejected = complaint.status === 'Rejected';

  return (
    <div className="container page-section animate-fade-up">
      <div style={{ marginBottom: 14 }}>
        <Link
          to={isAdmin ? '/admin' : '/dashboard'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.88rem',
            fontWeight: 600,
            color: 'var(--navy-700)',
          }}
        >
          <ArrowLeft size={16} /> Back to {isAdmin ? 'Admin Console' : 'Dashboard'}
        </Link>
      </div>

      <div className="page-header">
        <div>
          <span className="page-eyebrow">Complaint Tracking</span>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono-id" style={{ fontSize: 'inherit' }}>
              {complaint.complaintId}
            </span>
          </h1>
          <p className="page-subtitle" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: meta.color }}>
              <CategoryIcon category={complaint.category} size={17} /> {meta.label}
            </span>
            <StatusBadge status={complaint.status} />
            <SeverityBadge severity={complaint.severity} />
          </p>
        </div>
      </div>

      {/* Status Stepper */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 className="card-title" style={{ marginBottom: 12 }}>
          Lifecycle Progress
        </h2>
        {isRejected ? (
          <div className="alert alert-danger">
            <div>
              <div className="alert-title">Complaint Rejected</div>
              Review the status history below for the administrator’s explanation.
            </div>
          </div>
        ) : (
          <div className="status-stepper" aria-label="Complaint status progress">
            {HAPPY_PATH_STEPS.map((step, idx) => {
              const isDone = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <React.Fragment key={step}>
                  <div className={`step-node${isDone ? ' done' : ''}${isCurrent ? ' current' : ''}`}>
                    <span className="step-circle">{isDone ? '✓' : idx + 1}</span>
                    <span className="step-label">{step}</span>
                  </div>
                  {idx < HAPPY_PATH_STEPS.length - 1 && <div className="step-connector" />}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      <div className="detail-grid">
        <div className="form-stack">
          {/* Evidence Photo */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img
              src={complaint.imageUrl}
              alt={`Submitted photograph for ${complaint.complaintId}`}
              style={{ width: '100%', maxHeight: 420, objectFit: 'cover' }}
            />
            <div style={{ padding: 20 }}>
              <h2 className="card-title" style={{ marginBottom: 8 }}>
                Reported Description
              </h2>
              <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                {complaint.description}
              </p>
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              Status History & Remarks
            </h2>
            {updates.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No status updates logged yet.
              </p>
            ) : (
              <div className="timeline-list">
                {updates.map((item) => (
                  <div key={item.updateId} className="timeline-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                      <StatusBadge status={item.status} />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(item.updatedAt)}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {item.remarks}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="form-stack">
          {/* Metadata */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              Complaint Details
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Building2 size={17} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Assigned Department</div>
                  <strong>{complaint.assignedDepartment || 'Unassigned'}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <MapPin size={17} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Address / Location</div>
                  <strong>{complaint.address}</strong>
                  {complaint.latitude !== null && complaint.longitude !== null && (
                    <div className="mono-id" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {complaint.latitude.toFixed(6)}, {complaint.longitude.toFixed(6)}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Calendar size={17} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Submitted / Last Updated</div>
                  <div>{formatDateTime(complaint.createdAt)}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Updated: {formatDateTime(complaint.updatedAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Location Map */}
          {complaint.latitude !== null && complaint.longitude !== null && (
            <div className="card card-compact">
              <h3 className="card-title" style={{ marginBottom: 10 }}>
                Location Map
              </h3>
              <div className="picker-map-wrap">
                <LocationPickerMap
                  latitude={complaint.latitude}
                  longitude={complaint.longitude}
                  interactive={false}
                />
              </div>
            </div>
          )}

          {/* AI Analysis Card */}
          <div className="ai-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Cpu size={18} color="#047857" />
              <h3 className="card-title" style={{ fontSize: '0.98rem' }}>
                AI Classification Estimate
              </h3>
            </div>
            {complaint.aiClassification ? (
              <>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>
                  {complaint.aiClassification.detectedIssue}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  {complaint.aiClassification.explanation}
                </p>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {complaint.aiClassification.disclaimer || AI_DISCLAIMER}
                </div>
              </>
            ) : (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                No automated AI analysis was attached to this complaint; category and severity were
                selected manually by the citizen.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
