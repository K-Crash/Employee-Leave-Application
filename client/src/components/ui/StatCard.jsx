import React from 'react';

export default function StatCard({
  label,
  value,
  sub,
  icon = '📋',
  variant = 'default',
}) {
  const variantClass =
    variant === 'pending'
      ? 'stat-card--pending'
      : variant === 'approved'
      ? 'stat-card--approved'
      : variant === 'rejected'
      ? 'stat-card--rejected'
      : '';

  return (
    <div className={`stat-card ${variantClass}`.trim()}>
      <div>
        <div className="stat-card__label">{label}</div>
        <div className="stat-card__value">{value}</div>
        {sub && <div className="stat-card__sub">{sub}</div>}
      </div>
      <div className="stat-card__icon" aria-hidden="true">
        {icon}
      </div>
    </div>
  );
}
