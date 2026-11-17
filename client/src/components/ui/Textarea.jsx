import React from 'react';

export default function Textarea({ id, error, className = '', ...rest }) {
  const describedBy = error && id ? `${id}-error` : id ? `${id}-hint` : undefined;
  return (
    <textarea
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy}
      className={`form-textarea ${error ? 'form-textarea--error' : ''} ${className}`.trim()}
      {...rest}
    />
  );
}
