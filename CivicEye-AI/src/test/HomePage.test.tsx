import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HomePage } from '../pages/HomePage';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';

describe('CivicEye AI UI components', () => {
  it('renders HomePage branding, mission, and all issue categories', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Team UrbanVision/i)).toBeInTheDocument();
    expect(screen.getByText(/See the Problem\./i)).toBeInTheDocument();
    expect(screen.getByText('Potholes and damaged roads')).toBeInTheDocument();
    expect(screen.getByText('Garbage overflow')).toBeInTheDocument();
    expect(screen.getByText('Broken streetlights')).toBeInTheDocument();
    expect(screen.getByText('Water pipeline leakage')).toBeInTheDocument();
    expect(screen.getByText('Drainage problems')).toBeInTheDocument();
    expect(screen.getByText('Other public infrastructure issues')).toBeInTheDocument();
  });

  it('renders status and severity badges', () => {
    render(
      <>
        <StatusBadge status="Under Review" />
        <SeverityBadge severity="High" />
      </>
    );

    expect(screen.getByText('Under Review')).toBeInTheDocument();
    expect(screen.getByText('High Severity')).toBeInTheDocument();
  });
});
