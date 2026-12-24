import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { PendingBackendAlert } from '../components/ConfigNotice';
import { LocationPickerMap } from '../components/LeafletMap';
import { SeverityBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  AI_DISCLAIMER,
  getCategoryMeta,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '../lib/constants';
import { getFirebaseErrorMessage, isFirebaseConfigured } from '../lib/firebase';
import {
  formatDateTime,
  formatFileSize,
  validateAddress,
  validateCoordinates,
  validateDescription,
  validateImageFile,
} from '../lib/validation';
import { analyzeIssueImage } from '../services/aiService';
import { submitComplaint } from '../services/complaintService';
import type { AIAnalysisResult, IssueCategoryId, SeverityLevel } from '../types';

export const ReportIssuePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const initialCategory = searchParams.get('category') as IssueCategoryId | null;
  const validInitialCategory = ISSUE_CATEGORIES.some((c) => c.id === initialCategory)
    ? (initialCategory as IssueCategoryId)
    : 'potholes';

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<IssueCategoryId>(validInitialCategory);
  const [severity, setSeverity] = useState<SeverityLevel>('Medium');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [submittedAtPreview] = useState<string>(() => new Date().toISOString());

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [imageError, setImageError] = useState('');

  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [locationError, setLocationError] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [aiError, setAiError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedComplaintId, setSubmittedComplaintId] = useState('');

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleFileSelected = (file: File | null) => {
    setImageError('');
    setAiResult(null);
    setAiError('');

    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setImageError(validation.error || 'Invalid image file.');
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }

    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl('');
    setImageError('');
    setAiResult(null);
    setAiError('');
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleDetectLocation = () => {
    setLocationError('');
    setLocationMessage('');

    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported by your browser. Enter address manually or click on the map.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setLocationMessage(`GPS location captured (±${Math.round(position.coords.accuracy)} m accuracy).`);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'Location permission denied. Allow location access in your browser or tap the map below to set the pin manually.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocationError('GPS signal unavailable. Please try again or pick the location on the map.');
        } else {
          setLocationError('Location request timed out. Please retry or set the pin manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleRunAiAnalysis = async () => {
    setAiError('');
    if (!imageFile) {
      setAiError('Upload a photograph first to run AI issue analysis.');
      return;
    }
    if (!isFirebaseConfigured || !user) {
      setAiError(
        'AI image analysis requires a signed-in session and the deployed Gemini Cloud Function (Phase 5). You can still review and select the category manually.'
      );
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeIssueImage(imageFile, category);
      setAiResult(result);
      showToast({
        type: 'info',
        title: 'AI Analysis Complete',
        description: 'Review the suggested category and severity estimate before submitting.',
      });
    } catch (err) {
      setAiError(
        getFirebaseErrorMessage(
          err,
          'AI analysis service is unavailable. Verify the Cloud Function and Gemini API key are configured.'
        )
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyAiEstimate = () => {
    if (!aiResult) return;
    setCategory(aiResult.category);
    setSeverity(aiResult.severity);
    showToast({
      type: 'success',
      title: 'Estimate Applied',
      description: 'AI-estimated category and severity have been applied. You can override them anytime.',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!isFirebaseConfigured) {
      setFormError('Firebase backend is pending configuration (.env). Cannot store complaints yet.');
      return;
    }
    if (!user) {
      setFormError('Please sign in to submit a civic issue complaint.');
      return;
    }

    const imgCheck = validateImageFile(imageFile);
    if (!imgCheck.valid) {
      setImageError(imgCheck.error || 'Valid image required.');
      setFormError(imgCheck.error || 'Valid image required.');
      return;
    }
    const descCheck = validateDescription(description);
    if (!descCheck.valid) {
      setFormError(descCheck.error || 'Enter a valid description.');
      return;
    }
    const addrCheck = validateAddress(address);
    if (!addrCheck.valid) {
      setFormError(addrCheck.error || 'Enter a valid address.');
      return;
    }
    const coordCheck = validateCoordinates(latitude, longitude);
    if (!coordCheck.valid) {
      setFormError(coordCheck.error || 'Invalid coordinates.');
      return;
    }

    setSubmitting(true);
    try {
      const record = await submitComplaint(user.uid, {
        category,
        description,
        imageFile: imageFile!,
        latitude,
        longitude,
        address,
        severity,
        aiClassification: aiResult,
      });

      setSubmittedComplaintId(record.complaintId);
      showToast({
        type: 'success',
        title: 'Complaint Submitted!',
        description: `Tracking ID: ${record.complaintId}`,
      });
    } catch (err) {
      setFormError(getFirebaseErrorMessage(err, 'Failed to submit complaint. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedComplaintId) {
    return (
      <div className="container page-section animate-fade-up">
        <div className="card empty-state" style={{ maxWidth: 600, margin: '24px auto' }}>
          <div className="empty-state-icon" style={{ background: '#ECFDF5', color: '#047857' }}>
            <CheckCircle2 size={32} />
          </div>
          <h1 className="page-title" style={{ fontSize: '1.6rem' }}>
            Complaint Submitted Successfully
          </h1>
          <p className="empty-state-desc">
            Your civic issue report has been securely saved and queued for municipal review. Save
            your unique complaint ID below to track status changes.
          </p>
          <div
            className="mono-id"
            style={{
              fontSize: '1.25rem',
              padding: '12px 22px',
              background: 'var(--navy-50)',
              border: '1px solid var(--border-strong)',
              borderRadius: 12,
              margin: '8px 0',
            }}
          >
            {submittedComplaintId}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 12 }}>
            <Link to={`/complaints/${submittedComplaintId}`} className="btn btn-primary">
              Track Complaint Status
            </Link>
            <Link to="/dashboard" className="btn btn-outline">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section animate-fade-up">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Citizen Reporting</span>
          <h1 className="page-title">Report a Civic Issue</h1>
          <p className="page-subtitle">
            Upload a clear photograph, optionally run secure Gemini AI analysis, pin the exact GPS
            location, and submit your complaint for municipal action.
          </p>
        </div>
        <span className="badge badge-navy">
          <Clock size={13} /> {formatDateTime(submittedAtPreview)}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
        <PendingBackendAlert feature="Complaint Submission & Gemini AI Analysis" />
        {!user && isFirebaseConfigured && (
          <div className="alert alert-info">
            <div>
              Please{' '}
              <Link to="/login" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                sign in
              </Link>{' '}
              or{' '}
              <Link to="/register" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                register
              </Link>{' '}
              before submitting a complaint or invoking AI analysis.
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="report-layout" noValidate>
        {/* Main Form Column */}
        <div className="form-stack">
          {/* Step 1: Category */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              1. Select Issue Category
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Choose the closest infrastructure problem type. You can update this after AI review.
            </p>
            <div className="category-picker" role="radiogroup" aria-label="Civic issue category">
              {ISSUE_CATEGORIES.map((item) => {
                const selected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`category-option${selected ? ' selected' : ''}`}
                    onClick={() => setCategory(item.id)}
                  >
                    <span style={{ color: item.color, display: 'inline-flex' }}>
                      <CategoryIcon category={item.id} size={20} />
                    </span>
                    <span className="category-option-label">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Photo Upload */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              2. Upload Photograph
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Accepted formats: JPEG, PNG, or WebP · Maximum file size: 5 MB.
            </p>

            {/* Hidden inputs for Camera & Gallery */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelected(e.target.files?.[0] || null)}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelected(e.target.files?.[0] || null)}
            />

            {!imageFile ? (
              <div className="upload-dropzone">
                <ImagePlus size={36} color="#059669" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                  Add photo evidence of the civic issue
                </div>
                <p className="form-hint" style={{ marginTop: 4 }}>
                  Clear daylight images improve manual review and Gemini AI accuracy.
                </p>
                <div className="upload-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => cameraInputRef.current?.click()}
                  >
                    <Camera size={17} /> Use Camera
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => galleryInputRef.current?.click()}
                  >
                    <ImagePlus size={17} /> Choose from Gallery
                  </button>
                </div>
              </div>
            ) : (
              <div className="image-preview-box">
                <img src={imagePreviewUrl} alt="Preview of uploaded civic issue photograph" />
                <div className="image-preview-bar">
                  <div>
                    <strong>{imageFile.name}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>
                      ({formatFileSize(imageFile.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleRemoveImage}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            )}

            {imageError && (
              <div className="alert alert-danger" role="alert" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} className="alert-icon" />
                <div>{imageError}</div>
              </div>
            )}
          </div>

          {/* Step 3: Description & Severity */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              3. Describe the Issue
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Help field crews understand the risk, nearby landmarks, and duration of the issue.
            </p>

            <div className="form-stack">
              <div className="form-group">
                <label htmlFor="issue-severity" className="form-label">
                  Estimated Severity
                  <span className="form-label-optional">Reviewed before submission</span>
                </label>
                <select
                  id="issue-severity"
                  className="form-select"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                >
                  {SEVERITY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="issue-description" className="form-label">
                  Issue Description
                  <span className="form-label-optional">{description.length}/1000</span>
                </label>
                <textarea
                  id="issue-description"
                  className="form-textarea"
                  placeholder="Describe what is damaged, any hazard to pedestrians or vehicles, and how long it has been present..."
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
                <span className="form-hint">Minimum 15 characters. Avoid including personal phone numbers or IDs.</span>
              </div>
            </div>
          </div>

          {/* Step 4: Location & GPS */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">4. Location & GPS Coordinates</h2>
                <p className="card-subtitle">
                  Use browser GPS detection or click directly on the map to pin the issue location.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDetectLocation}
                disabled={locating}
              >
                {locating ? (
                  <>
                    <Loader2 size={15} className="spin" /> Locating…
                  </>
                ) : (
                  <>
                    <LocateFixed size={15} /> Use My GPS
                  </>
                )}
              </button>
            </div>

            <div className="form-stack">
              {locationMessage && (
                <div className="alert alert-success">
                  <MapPin size={16} className="alert-icon" />
                  <div>{locationMessage}</div>
                </div>
              )}
              {locationError && (
                <div className="alert alert-warning" role="alert">
                  <AlertTriangle size={16} className="alert-icon" />
                  <div>{locationError}</div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="issue-address" className="form-label">
                  Address or Location Name
                </label>
                <input
                  id="issue-address"
                  type="text"
                  className="form-input"
                  placeholder="e.g., Near Central Library Gate 2, MG Road"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="issue-lat" className="form-label">
                    Latitude <span className="form-label-optional">Optional</span>
                  </label>
                  <input
                    id="issue-lat"
                    type="number"
                    step="0.000001"
                    className="form-input"
                    placeholder="e.g., 12.971599"
                    value={latitude ?? ''}
                    onChange={(e) =>
                      setLatitude(e.target.value === '' ? null : Number(e.target.value))
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="issue-lng" className="form-label">
                    Longitude <span className="form-label-optional">Optional</span>
                  </label>
                  <input
                    id="issue-lng"
                    type="number"
                    step="0.000001"
                    className="form-input"
                    placeholder="e.g., 77.594566"
                    value={longitude ?? ''}
                    onChange={(e) =>
                      setLongitude(e.target.value === '' ? null : Number(e.target.value))
                    }
                  />
                </div>
              </div>

              <div className="picker-map-wrap">
                <LocationPickerMap
                  latitude={latitude}
                  longitude={longitude}
                  onChange={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                    setLocationMessage('Map pin updated.');
                  }}
                />
              </div>
              <span className="form-hint">
                Click anywhere on the OpenStreetMap preview to place or refine the exact pin.
              </span>
            </div>
          </div>

          {formError && (
            <div className="alert alert-danger" role="alert">
              <AlertTriangle size={18} className="alert-icon" />
              <div>{formError}</div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting || !isFirebaseConfigured || !user}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Submitting Report…
                </>
              ) : (
                <>
                  <Send size={18} /> Submit Complaint
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => navigate('/dashboard')}
            >
              Cancel
            </button>
          </div>
        </div>

        {/* AI Analysis Sidebar */}
        <aside className="sticky-sidebar">
          <div className="ai-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Cpu size={20} color="#047857" />
              <h2 className="card-title" style={{ fontSize: '1.04rem' }}>
                Gemini AI Image Analysis
              </h2>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Runs securely on the backend via Firebase Cloud Functions. The API key is never exposed
              in your browser.
            </p>

            <button
              type="button"
              className="btn btn-navy btn-full"
              onClick={handleRunAiAnalysis}
              disabled={!imageFile || analyzing}
            >
              {analyzing ? (
                <>
                  <Loader2 size={16} className="spin" /> Analyzing Photograph…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Analyze Uploaded Photo
                </>
              )}
            </button>

            {!isFirebaseConfigured && (
              <p className="form-hint" style={{ marginTop: 10 }}>
                Status: <strong>Pending Firebase + Gemini Function Deployment</strong> (no fake
                results generated).
              </p>
            )}

            {aiError && (
              <div className="alert alert-warning" role="alert" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} className="alert-icon" />
                <div style={{ fontSize: '0.82rem' }}>{aiError}</div>
              </div>
            )}

            {aiResult && (
              <div style={{ marginTop: 16 }}>
                <div className="badge badge-green" style={{ marginBottom: 8 }}>
                  <CheckCircle2 size={13} /> Estimate Ready for Review
                </div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)', fontSize: '0.96rem' }}>
                  {aiResult.detectedIssue}
                </div>
                <div className="ai-result-grid">
                  <div className="ai-metric">
                    <div className="ai-metric-label">Category</div>
                    <div className="ai-metric-value">
                      {getCategoryMeta(aiResult.category).shortLabel}
                    </div>
                  </div>
                  <div className="ai-metric">
                    <div className="ai-metric-label">Severity</div>
                    <div className="ai-metric-value">
                      <SeverityBadge severity={aiResult.severity} />
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  {aiResult.explanation}
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={handleApplyAiEstimate}
                >
                  Apply AI Estimate to Form
                </button>
              </div>
            )}

            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid #A7F3D0',
                fontSize: '0.77rem',
                color: 'var(--text-secondary)',
              }}
            >
              <strong>Important Notice:</strong> {AI_DISCLAIMER}
            </div>
          </div>

          <div className="card card-compact">
            <h3 style={{ fontSize: '0.92rem', marginBottom: 8 }}>Submission Checklist</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <li style={{ color: imageFile ? '#047857' : undefined }}>
                {imageFile ? '✓' : '○'} Validated photograph (JPEG/PNG/WebP ≤ 5 MB)
              </li>
              <li style={{ color: description.trim().length >= 15 ? '#047857' : undefined }}>
                {description.trim().length >= 15 ? '✓' : '○'} Clear description (15+ characters)
              </li>
              <li style={{ color: address.trim().length >= 5 ? '#047857' : undefined }}>
                {address.trim().length >= 5 ? '✓' : '○'} Street address or landmark
              </li>
              <li style={{ color: latitude !== null && longitude !== null ? '#047857' : undefined }}>
                {latitude !== null && longitude !== null ? '✓' : '○'} GPS coordinates (recommended)
              </li>
            </ul>
          </div>
        </aside>
      </form>
    </div>
  );
};
