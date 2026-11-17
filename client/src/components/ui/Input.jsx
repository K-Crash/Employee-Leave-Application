import React from 'react';

export default function Input({ id, error, className = '', ...rest }) {
  const describedBy = error && id ? `${id}-error` : id ? `${id}-hint` : undefined;
  return (
    <input
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy}
      className={`form-input ${error ? 'form-input--error' : ''} ${className}`.trim()}
      {...rest}
    />
  );
}
