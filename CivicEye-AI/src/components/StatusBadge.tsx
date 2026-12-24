import React from 'react';
import { SEVERITY_COLORS, STATUS_COLORS } from '../lib/constants';
import type { ComplaintStatus, SeverityLevel } from '../types';

export const StatusBadge: React.FC<{ status: ComplaintStatus }> = ({ status }) => {
  const palette = STATUS_COLORS[status];
  return (
    <span
      className="badge"
      style={{ backgroundColor: palette.bg, color: palette.text, borderColor: palette.border }}
    >
      <span className="badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
};

export const SeverityBadge: React.FC<{ severity: SeverityLevel }> = ({ severity }) => {
  const palette = SEVERITY_COLORS[severity];
  return (
    <span
      className="badge"
      style={{ backgroundColor: palette.bg, color: palette.text, borderColor: palette.border }}
    >
      {severity} Severity
    </span>
  );
};
