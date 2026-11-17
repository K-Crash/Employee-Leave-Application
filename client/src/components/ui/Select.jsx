import React from 'react';

export default function Select({
  id,
  error,
  children,
  className = '',
  ...rest
}) {
  const describedBy = error && id ? `${id}-error` : id ? `${id}-hint` : undefined;
  return (
    <select
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy}
      className={`form-select ${error ? 'form-select--error' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </select>
  );
}
