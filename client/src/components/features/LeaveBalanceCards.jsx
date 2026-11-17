import React from 'react';

export default function LeaveBalanceCards({ balances = [] }) {
  if (!balances || balances.length === 0) {
    return null;
  }

  return (
    <div className="balance-grid" aria-label="Annual leave balances">
      {balances.map((item) => {
        const pctUsed =
          item.maxDaysPerYear > 0
            ? Math.min(100, Math.round((item.usedDays / item.maxDaysPerYear) * 100))
            : 0;

        return (
          <div
            key={item.leaveTypeId || item.typeName}
            className="balance-card"
          >
            <div className="balance-card__header">
              <div>
                <div className="balance-card__title">{item.typeName}</div>
                {item.requiresDocument && (
                  <span
                    style={{
                      fontSize: '0.72rem',
                      color: 'var(--cvsu-green-800)',
                      fontWeight: 600,
                    }}
                  >
                    📎 Requires Document
                  </span>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <span
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: 'var(--cvsu-green-800)',
                  }}
                >
                  {item.remainingDays}
                </span>
                <span
                  className="text-muted"
                  style={{ fontSize: '0.78rem', marginLeft: '0.2rem' }}
                >
                  / {item.maxDaysPerYear}d left
                </span>
              </div>
            </div>

            <div className="balance-card__bar" aria-hidden="true">
              <div
                className="balance-card__fill"
                style={{ width: `${pctUsed}%` }}
              />
            </div>

            <div className="balance-card__meta">
              <span>Used: {item.usedDays}d</span>
              <span>Pending: {item.pendingDays}d</span>
              <span>Available: {item.availableDays}d</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
