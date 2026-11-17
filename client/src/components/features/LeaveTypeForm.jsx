import React, { useState, useEffect } from 'react';
import FormField from '../ui/FormField';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Select from '../ui/Select';
import Button from '../ui/Button';

export default function LeaveTypeForm({
  initialValues = null,
  onSubmit,
  onCancel,
}) {
  const [typeName, setTypeName] = useState('');
  const [maxDaysPerYear, setMaxDaysPerYear] = useState('15');
  const [description, setDescription] = useState('');
  const [requiresDocument, setRequiresDocument] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setTypeName(initialValues.typeName || '');
      setMaxDaysPerYear(String(initialValues.maxDaysPerYear || 15));
      setDescription(initialValues.description || '');
      setRequiresDocument(Boolean(initialValues.requiresDocument));
      setIsActive(
        initialValues.isActive !== undefined ? initialValues.isActive : true
      );
    } else {
      setTypeName('');
      setMaxDaysPerYear('15');
      setDescription('');
      setRequiresDocument(false);
      setIsActive(true);
    }
    setErrors({});
    setFormError('');
  }, [initialValues]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextErrors = {};

    if (typeName.trim().length < 2 || typeName.trim().length > 60) {
      nextErrors.typeName = 'Leave type name must be 2–60 characters.';
    }
    const days = Number(maxDaysPerYear);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      nextErrors.maxDaysPerYear = 'Max days per year must be 1–365.';
    }
    if (description.trim().length > 300) {
      nextErrors.description = 'Description must not exceed 300 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        typeName: typeName.trim(),
        maxDaysPerYear: days,
        description: description.trim(),
        requiresDocument,
        isActive,
      });
      if (!initialValues) {
        setTypeName('');
        setMaxDaysPerYear('15');
        setDescription('');
        setRequiresDocument(false);
        setIsActive(true);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save leave type.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <div
          className="state-box state-box--error"
          style={{ padding: '0.75rem 1rem', marginBottom: '1rem', textAlign: 'left' }}
          role="alert"
        >
          {formError}
        </div>
      )}

      <div className="form-grid">
        <FormField
          id="lt-name"
          label="Leave Type Name"
          required
          error={errors.typeName}
        >
          <Input
            id="lt-name"
            placeholder="e.g., Vacation Leave"
            value={typeName}
            error={errors.typeName}
            onChange={(e) => setTypeName(e.target.value)}
          />
        </FormField>

        <FormField
          id="lt-days"
          label="Max Working Days / Year"
          required
          error={errors.maxDaysPerYear}
        >
          <Input
            id="lt-days"
            type="number"
            min="1"
            max="365"
            value={maxDaysPerYear}
            error={errors.maxDaysPerYear}
            onChange={(e) => setMaxDaysPerYear(e.target.value)}
          />
        </FormField>

        <FormField id="lt-doc" label="Supporting Document Requirement">
          <Select
            id="lt-doc"
            value={requiresDocument ? 'true' : 'false'}
            onChange={(e) => setRequiresDocument(e.target.value === 'true')}
          >
            <option value="false">Optional Attachment</option>
            <option value="true">Mandatory Attachment Required</option>
          </Select>
        </FormField>

        <FormField id="lt-active" label="Availability Status">
          <Select
            id="lt-active"
            value={isActive ? 'true' : 'false'}
            onChange={(e) => setIsActive(e.target.value === 'true')}
          >
            <option value="true">Active (Visible on Apply Form)</option>
            <option value="false">Inactive (Hidden from Apply Form)</option>
          </Select>
        </FormField>

        <FormField
          id="lt-desc"
          label="Description & Policy Guidelines"
          className="form-grid__full"
          error={errors.description}
          hint={`${description.trim().length} / 300 characters`}
        >
          <Textarea
            id="lt-desc"
            maxLength={300}
            placeholder="Describe eligibility rules and required supporting attachments…"
            value={description}
            error={errors.description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
      </div>

      <div className="form-actions">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" loading={submitting}>
          {initialValues ? 'Update Leave Type' : 'Add Leave Type'}
        </Button>
      </div>
    </form>
  );
}
