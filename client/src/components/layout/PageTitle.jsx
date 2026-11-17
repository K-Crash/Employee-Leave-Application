import React from 'react';

export default function PageTitle({ title, subtitle, actions }) {
  return (
    <div className="page-title-bar">
      <div>
        <h1 className="page-title-bar__heading">{title}</h1>
        {subtitle && <p className="page-title-bar__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-title-bar__actions">{actions}</div>}
    </div>
  );
}
