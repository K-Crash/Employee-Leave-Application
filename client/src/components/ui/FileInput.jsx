import React, { useState } from 'react';

const MAX_MB = 5;
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];
const ALLOWED_EXT_REGEX = /\.(pdf|jpg|jpeg|png)$/i;

export default function FileInput({
  id = 'document',
  file,
  onChange,
  onError,
  existingDocumentName,
  removeExisting,
  onToggleRemoveExisting,
}) {
  const [inputKey, setInputKey] = useState(0);

  const handleFileChange = (e) => {
    const selected = e.target.files && e.target.files[0];
    if (!selected) {
      onChange(null);
      return;
    }

    if (
      !ALLOWED_TYPES.includes(selected.type) ||
      !ALLOWED_EXT_REGEX.test(selected.name)
    ) {
      if (onError) {
        onError('Only PDF, JPG, JPEG, and PNG files are allowed.');
      }
      setInputKey((k) => k + 1);
      onChange(null);
      return;
    }

    if (selected.size > MAX_MB * 1024 * 1024) {
      if (onError) {
        onError(`File size must not exceed ${MAX_MB} MB.`);
      }
      setInputKey((k) => k + 1);
      onChange(null);
      return;
    }

    if (onError) onError('');
    onChange(selected);
  };

  const handleClearSelected = () => {
    setInputKey((k) => k + 1);
    onChange(null);
    if (onError) onError('');
  };

  return (
    <div>
      <input
        key={inputKey}
        id={id}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="form-input"
        onChange={handleFileChange}
      />

      {file && (
        <div
          style={{
            marginTop: '0.5rem',
            padding: '0.5rem 0.75rem',
            background: 'var(--cvsu-green-50)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.86rem',
            overflowWrap: 'anywhere',
          }}
        >
          <span>
            📎 Selected: <strong>{file.name}</strong> (
            {(file.size / 1024).toFixed(1)} KB)
          </span>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleClearSelected}
          >
            Remove file
          </button>
        </div>
      )}

      {!file && existingDocumentName && (
        <div
          style={{
            marginTop: '0.5rem',
            padding: '0.5rem 0.75rem',
            background: removeExisting ? 'var(--danger-bg)' : 'var(--cvsu-green-50)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.86rem',
            overflowWrap: 'anywhere',
          }}
        >
          <span>
            {removeExisting ? (
              <>Current attachment marked for removal: {existingDocumentName}</>
            ) : (
              <>
                Current attachment: <strong>{existingDocumentName}</strong>
              </>
            )}
          </span>
          {onToggleRemoveExisting && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={onToggleRemoveExisting}
            >
              {removeExisting ? 'Keep attachment' : 'Remove attachment'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
