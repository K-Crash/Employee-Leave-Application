import React from 'react';

export default function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <div className="card__header">
          {title && <h2 className="card__title">{title}</h2>}
          {actions && <div>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
