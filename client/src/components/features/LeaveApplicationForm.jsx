import React, { useState, useMemo } from 'react';
import FormField from '../ui/FormField';
import Select from '../ui/Select';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import FileInput from '../ui/FileInput';
import Button from '../ui/Button';
import {
  calculateWorkingDaysClient,
  getMinAllowedStartDate,
  toInputDateValue,
} from './dateFormatters';

export default function LeaveApplicationForm({
  leaveTypes = [],
  balances = [],
  initialValues = null,
  onSubmit,
  onCancel,
  submitLabel = 'Submit Leave Application',
}) {
  const [leaveType, setLeaveType] = useState(
    initialValues && initialValues.leaveType
      ? String(initialValues.leaveType._id || initialValues.leaveType)
      : ''
  );
  const [startDate, setStartDate] = useState(
    initialValues ? toInputDateValue(initialValues.startDate) : ''
  );
  const [endDate, setEndDate] = useState(
    initialValues ? toInputDateValue(initialValues.endDate) : ''
  );
  const [reason, setReason] = useState(
    initialValues ? initialValues.reason || '' : ''
  );
  const [file, setFile] = useState(null);
  const [removeDocument, setRemoveDocument] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const minStartDate = useMemo(() => getMinAllowedStartDate(), []);

  const selectedTypeObj = useMemo(
    () => leaveTypes.find((lt) => String(lt._id) === String(leaveType)) || null,
    [leaveTypes, leaveType]
  );

  const selectedBalance = useMemo(
    () =>
      balances.find((b) => String(b.leaveTypeId) === String(leaveType)) || null,
    [balances, leaveType]
  );

  const workingDays = useMemo(
    () => calculateWorkingDaysClient(startDate, endDate),
    [startDate, endDate]
  );

  const existingDocName =
    initialValues && initialValues.documentURL
      ? initialValues.originalDocumentName || initialValues.documentURL
      : '';

  const hasEffectiveDocument = Boolean(
    file || (existingDocName && !removeDocument)
  );

  const validateClient = () => {
    const errs = {};
    if (!leaveType) {
      errs.leaveType = 'Please select a leave type.';
    }
    if (!startDate) {
      errs.startDate = 'Please select a start date.';
    }
    if (!endDate) {
      errs.endDate = 'Please select an end date.';
    }
    if (startDate && endDate) {
      if (endDate < startDate) {
        errs.endDate = 'End date must be on or after the start date.';
      } else if (workingDays < 1) {
        errs.startDate =
          'Selected date range must include at least 1 working day (Monday–Friday).';
      }
    }
    const trimmed = reason.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      errs.reason = 'Reason must be between 10 and 500 characters.';
    }
    if (
      selectedTypeObj &&
      selectedTypeObj.requiresDocument &&
      !hasEffectiveDocument
    ) {
      errs.document = `${selectedTypeObj.typeName} requires an attached supporting document (PDF, JPG, or PNG).`;
    }
    if (
      selectedBalance &&
      workingDays > 0 &&
      workingDays >
        selectedBalance.availableDays +
          (initialValues &&
          String(initialValues.leaveType?._id || initialValues.leaveType) ===
            String(leaveType)
            ? Number(initialValues.numberOfDays) || 0
            : 0)
    ) {
      errs.endDate = `Requested ${workingDays} working day(s) exceeds your available balance for ${selectedTypeObj?.typeName}.`;
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validateClient();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }

    const formData = new FormData();
    formData.append('leaveType', leaveType);
    formData.append('startDate', startDate);
    formData.append('endDate', endDate);
    formData.append('reason', reason.trim());
    if (file) {
      formData.append('document', file);
    }
    if (removeDocument) {
      formData.append('removeDocument', 'true');
    }

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      setFormError(err.message || 'Failed to save leave application.');
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        err.errors.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setFieldErrors((prev) => ({ ...prev, ...mapped }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <div
          className="state-box state-box--error"
          style={{ padding: '0.85rem 1rem', marginBottom: '1rem', textAlign: 'left' }}
          role="alert"
        >
          <strong>Error:</strong> {formError}
        </div>
      )}

      <div className="form-grid">
        <FormField
          id="leaveType"
          label="Leave Category / Type"
          required
          className="form-grid__full"
          error={fieldErrors.leaveType}
          hint={
            selectedTypeObj
              ? `${selectedTypeObj.description || ''} (Max ${
                  selectedTypeObj.maxDaysPerYear
                } working days/year${
                  selectedTypeObj.requiresDocument
                    ? ' · Supporting document required'
                    : ' · Supporting document optional'
                })`
              : 'Choose the official CvSU leave category that applies to your request.'
          }
        >
          <Select
            id="leaveType"
            value={leaveType}
            error={fieldErrors.leaveType}
            onChange={(e) => {
              setLeaveType(e.target.value);
              setFieldErrors((prev) => ({ ...prev, leaveType: '' }));
            }}
          >
            <option value="">-- Select Leave Type --</option>
            {leaveTypes.map((lt) => (
              <option key={lt._id} value={lt._id}>
                {lt.typeName} ({lt.maxDaysPerYear} days/yr
                {lt.requiresDocument ? ' • Doc Required' : ''})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="startDate"
          label="Start Date"
          required
          error={fieldErrors.startDate}
          hint="First day of leave (weekends are excluded from working day count)."
        >
          <Input
            id="startDate"
            type="date"
            min={minStartDate}
            value={startDate}
            error={fieldErrors.startDate}
            onChange={(e) => {
              const val = e.target.value;
              setStartDate(val);
              if (!endDate || endDate < val) {
                setEndDate(val);
              }
              setFieldErrors((prev) => ({ ...prev, startDate: '', endDate: '' }));
            }}
          />
        </FormField>

        <FormField
          id="endDate"
          label="End Date"
          required
          error={fieldErrors.endDate}
          hint="Last day of leave (must be on or after the start date)."
        >
          <Input
            id="endDate"
            type="date"
            min={startDate || minStartDate}
            value={endDate}
            error={fieldErrors.endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setFieldErrors((prev) => ({ ...prev, endDate: '' }));
            }}
          />
        </FormField>

        <div className="form-grid__full">
          <div
            style={{
              padding: '0.85rem 1rem',
              background: 'var(--cvsu-green-50)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '0.5rem',
            }}
          >
            <div>
              <strong>Number of working days (Mon–Fri): </strong>
              <span
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--cvsu-green-800)',
                }}
              >
                {workingDays}
              </span>
            </div>
            {selectedBalance && (
              <div style={{ fontSize: '0.88rem' }}>
                Remaining <strong>{selectedBalance.typeName}</strong> balance:{' '}
                <strong>{selectedBalance.remainingDays}</strong> day(s) (
                {selectedBalance.availableDays} available after pending)
              </div>
            )}
          </div>
        </div>

        <FormField
          id="reason"
          label="Reason for Leave"
          required
          className="form-grid__full"
          error={fieldErrors.reason}
          hint={`Provide a clear reason or destination details (${reason.trim().length} / 500 characters, min 10).`}
        >
          <Textarea
            id="reason"
            maxLength={500}
            placeholder="State the purpose of your leave and any class/laboratory coverage arrangements…"
            value={reason}
            error={fieldErrors.reason}
            onChange={(e) => {
              setReason(e.target.value);
              setFieldErrors((prev) => ({ ...prev, reason: '' }));
            }}
          />
        </FormField>

        <FormField
          id="document"
          label="Supporting Document (PDF, JPG, PNG — Max 5 MB)"
          required={Boolean(selectedTypeObj && selectedTypeObj.requiresDocument)}
          className="form-grid__full"
          error={fieldErrors.document}
          hint={
            selectedTypeObj && selectedTypeObj.requiresDocument
              ? `Required for ${selectedTypeObj.typeName}. Attach a medical certificate, endorsement, or official ID.`
              : 'Optional for this leave type (recommended for Sick Leave exceeding 3 days).'
          }
        >
          <FileInput
            id="document"
            file={file}
            onChange={(selected) => {
              setFile(selected);
              if (selected) setRemoveDocument(false);
              setFieldErrors((prev) => ({ ...prev, document: '' }));
            }}
            onError={(msg) =>
              setFieldErrors((prev) => ({ ...prev, document: msg }))
            }
            existingDocumentName={existingDocName}
            removeExisting={removeDocument}
            onToggleRemoveExisting={() => setRemoveDocument((prev) => !prev)}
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
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
