import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { APP_MISSION, APP_NAME, APP_TAGLINE, ISSUE_CATEGORIES, TEAM_NAME } from '../lib/constants';
import { CategoryIcon } from '../components/CategoryIcon';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Capture & Upload Photo',
    description:
      'Snap a photograph directly from your mobile camera or choose an image from your gallery with automatic validation.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'AI Issue Estimate',
    description:
      'Secure server-side Google Gemini analysis classifies the possible issue type and estimates Low, Medium, or High severity.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Pin Exact Location',
    description:
      'Attach GPS coordinates via browser geolocation and confirm the street address or landmark on OpenStreetMap.',
    icon: MapPin,
  },
  {
    step: '04',
    title: 'Track Until Resolution',
    description:
      'Receive a unique complaint ID, follow every status update, and see municipal departments resolve reported problems.',
    icon: ClipboardCheck,
  },
];

const KEY_FEATURES = [
  {
    title: 'Gemini-Powered Classification',
    description:
      'Server-side image understanding identifies issue category and severity estimates while keeping API keys off the browser.',
    icon: Sparkles,
  },
  {
    title: 'Interactive OpenStreetMap',
    description:
      'Visualize reported issue pins by category and status on Leaflet maps without exposing citizens’ private information.',
    icon: MapPin,
  },
  {
    title: 'Role-Based Security',
    description:
      'Citizens only view their own complaint records. Administrative actions require verified admin claims and security rules.',
    icon: ShieldCheck,
  },
  {
    title: 'Real-Time Status History',
    description:
      'Every report moves cleanly through Submitted, Under Review, Assigned, In Progress, Resolved, or Rejected stages.',
    icon: ClipboardCheck,
  },
  {
    title: 'Push Notifications (FCM)',
    description:
      'Opt in to browser alerts for successful complaint submission, status transitions, and final issue resolution.',
    icon: BellRing,
  },
  {
    title: 'Mobile-First Accessibility',
    description:
      'Optimized for Android smartphones, tablets, and desktops with direct camera capture and fast responsive layouts.',
    icon: Smartphone,
  },
];

export const HomePage: React.FC = () => {
  return (
    <div className="animate-fade-up">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="container hero-inner">
          <div>
            <div className="hero-eyebrow">
              <span className="hero-pulse" aria-hidden="true" />
              Team {TEAM_NAME} · Smart City Platform
            </div>
            <h1 className="hero-title">
              See the Problem. <span>Report the Problem.</span> Improve the City.
            </h1>
            <p className="hero-subtitle">
              {APP_NAME} is the {APP_TAGLINE.toLowerCase()} that connects citizens and municipal
              departments through AI-assisted photo triage, GPS location tagging, and transparent
              end-to-end complaint tracking.
            </p>
            <div className="hero-actions">
              <Link to="/report" className="btn btn-primary btn-lg">
                Report a Civic Issue
                <ArrowRight size={18} />
              </Link>
              <Link to="/map" className="btn btn-outline-light btn-lg">
                Explore Live Map
              </Link>
            </div>
            <div className="hero-meta-row">
              <span className="hero-meta-item">
                <CheckCircle2 size={16} color="#34D399" /> 6 Infrastructure Categories
              </span>
              <span className="hero-meta-item">
                <Lock size={16} color="#34D399" /> Privacy-Preserving Map
              </span>
              <span className="hero-meta-item">
                <Sparkles size={16} color="#34D399" /> Server-Side Gemini AI
              </span>
            </div>
          </div>

          <aside className="hero-panel" aria-label="CivicEye AI workflow summary">
            <div className="hero-panel-header">
              <span className="hero-panel-title">Smart Reporting Pipeline</span>
              <span className="badge badge-green">Live Architecture</span>
            </div>
            <div className="hero-flow-list">
              <div className="hero-flow-item">
                <div className="hero-flow-icon">
                  <Camera size={19} />
                </div>
                <div>
                  <div className="hero-flow-title">1. Citizen Evidence Upload</div>
                  <div className="hero-flow-desc">
                    JPEG, PNG, or WebP photos up to 5 MB captured from camera or gallery.
                  </div>
                </div>
              </div>
              <div className="hero-flow-item">
                <div className="hero-flow-icon">
                  <Cpu size={19} />
                </div>
                <div>
                  <div className="hero-flow-title">2. Gemini Severity Estimate</div>
                  <div className="hero-flow-desc">
                    Secure Cloud Function classifies issue & flags Low, Medium, or High priority.
                  </div>
                </div>
              </div>
              <div className="hero-flow-item">
                <div className="hero-flow-icon">
                  <MapPin size={19} />
                </div>
                <div>
                  <div className="hero-flow-title">3. GPS + OpenStreetMap Pinning</div>
                  <div className="hero-flow-desc">
                    Exact coordinates attached to route crews directly to the affected site.
                  </div>
                </div>
              </div>
              <div className="hero-flow-item">
                <div className="hero-flow-icon">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <div className="hero-flow-title">4. Audited Municipal Resolution</div>
                  <div className="hero-flow-desc">
                    Authorized admins assign departments, log remarks, and update status history.
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Project Introduction */}
      <section className="home-section">
        <div className="container">
          <div className="section-heading">
            <span className="page-eyebrow">Project Introduction</span>
            <h2>Built for Transparent Urban Governance</h2>
            <p>
              Traditional civic hotlines make it difficult to verify issues, prioritize urgency, and
              inform residents about progress. {APP_NAME} replaces guesswork with structured,
              evidence-backed reporting.
            </p>
          </div>
          <div className="intro-grid">
            <div className="card card-hover">
              <div className="feature-icon">
                <Camera size={21} />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>For Citizens</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Submit issues in under a minute from your phone, review the AI estimate before
                confirming, and track every official remark under one unique complaint ID.
              </p>
            </div>
            <div className="card card-hover">
              <div className="feature-icon" style={{ background: 'var(--navy-50)', color: 'var(--navy-800)' }}>
                <ShieldCheck size={21} />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>For Administrators</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Filter complaints by category, severity, and status, verify AI insights alongside
                uploaded photos, and dispatch the right municipal department quickly.
              </p>
            </div>
            <div className="card card-hover">
              <div className="feature-icon">
                <Lock size={21} />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>Security & Privacy First</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Strict Firestore and Storage rules isolate citizen records, keep Gemini API keys
                server-only, and anonymize pins shown on the public issue map.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="home-section home-section-alt">
        <div className="container">
          <div className="section-heading">
            <span className="page-eyebrow">How It Works</span>
            <h2>Four Steps From Observation to Action</h2>
            <p>Every report follows a structured, auditable lifecycle designed for accountability.</p>
          </div>
          <div className="steps-grid">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="step-card card-hover">
                  <div className="step-number">{item.step}</div>
                  <Icon size={20} color="#059669" style={{ marginBottom: 10 }} />
                  <h3 style={{ fontSize: '1.04rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Issue Categories */}
      <section className="home-section">
        <div className="container">
          <div className="section-heading">
            <span className="page-eyebrow">Supported Categories</span>
            <h2>Civic Infrastructure Issues We Track</h2>
            <p>
              Select a category directly or let the AI analysis estimate which department handles
              the problem.
            </p>
          </div>
          <div className="categories-grid">
            {ISSUE_CATEGORIES.map((category) => (
              <Link
                key={category.id}
                to={`/report?category=${category.id}`}
                className="category-card"
              >
                <div className="category-icon-box" style={{ backgroundColor: category.color }}>
                  <CategoryIcon category={category.id} size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.02rem', marginBottom: 5 }}>{category.label}</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {category.description}
                  </p>
                </div>
                <span
                  style={{
                    marginTop: 'auto',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: 'var(--navy-700)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  Report this issue <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="home-section home-section-alt">
        <div className="container">
          <div className="section-heading">
            <span className="page-eyebrow">Key Features</span>
            <h2>Engineered for Reliability and Public Trust</h2>
            <p>Modern smart-city capabilities without compromising privacy or honest reporting.</p>
          </div>
          <div className="features-grid">
            {KEY_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card card-hover">
                  <div className="feature-icon">
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.04rem', marginBottom: 7 }}>{feature.title}</h3>
                  <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="home-section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#34D399',
                }}
              >
                {APP_MISSION}
              </span>
              <h2>Help Make Your Neighborhood Safer Today</h2>
              <p>
                Create a free citizen account to submit reports with photo evidence, review AI
                severity estimates, and track resolution progress.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Citizen Account
              </Link>
              <Link to="/login" className="btn btn-outline-light btn-lg">
                Citizen Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
