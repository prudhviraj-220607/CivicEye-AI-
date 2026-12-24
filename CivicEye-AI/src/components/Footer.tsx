import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { APP_MISSION, APP_NAME, TEAM_NAME } from '../lib/constants';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => (
  <footer className="footer">
    <div className="container">
      <div className="footer-grid">
        <div>
          <BrandLogo />
          <p className="footer-desc">
            {APP_NAME} is an AI-assisted civic issue reporting and municipal management platform
            developed by Team <strong>{TEAM_NAME}</strong>.
          </p>
          <p
            style={{
              marginTop: 12,
              fontSize: '0.86rem',
              color: '#34D399',
              fontWeight: 600,
            }}
          >
            “{APP_MISSION}”
          </p>
        </div>

        <div>
          <h4>Platform</h4>
          <ul className="footer-links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/report">Report a Civic Issue</Link></li>
            <li><Link to="/map">Interactive Issue Map</Link></li>
            <li><Link to="/dashboard">Citizen Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4>Access & Security</h4>
          <ul className="footer-links">
            <li><Link to="/login">Citizen Login</Link></li>
            <li><Link to="/register">Create Account</Link></li>
            <li><Link to="/reset-password">Reset Password</Link></li>
            <li><Link to="/admin/login">Administrator Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4>Contact Team {TEAM_NAME}</h4>
          <div className="footer-contact-item">
            <Mail size={16} color="#34D399" />
            <span>support@civiceye-ai.example</span>
          </div>
          <div className="footer-contact-item">
            <MapPin size={16} color="#34D399" />
            <span>Smart City Innovation Lab</span>
          </div>
          <div className="footer-contact-item">
            <Globe size={16} color="#34D399" />
            <span>OpenStreetMap · Leaflet · Gemini AI</span>
          </div>
          <div className="footer-contact-item">
            <ShieldCheck size={16} color="#34D399" />
            <span>Role-Based Access & Privacy First</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {APP_NAME} · Team {TEAM_NAME}. All rights reserved.</span>
        <span>AI classifications are estimates, not official safety assessments.</span>
      </div>
    </div>
  </footer>
);
