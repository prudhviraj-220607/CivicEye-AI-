import React from 'react';
import { Eye } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => (
  <span className="brand">
    <span className="brand-icon" aria-hidden="true">
      <Eye size={21} strokeWidth={2.4} />
    </span>
    {!compact && (
      <span className="brand-text">
        CivicEye <span>AI</span>
      </span>
    )}
  </span>
);
