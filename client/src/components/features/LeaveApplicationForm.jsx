import React, { useState, useMemo } from 'react';
import FormField from '../ui/FormField';
import Select from '../ui/Select';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import FileInput from '../ui/FileInput';
import Button from '../ui/Button';
import {
  calculateWorkingDaysClient,
  calculateCalendarDaysClient,
  getMinAllowedStartDate,
  toInputDateValue,
  MATERNITY_LEAVE_CATEGORIES,
} from './dateFormatters';

export default function LeaveApplicationForm({
  employee = null,
  leaveTypes = [],
  balances = [],
  preselectedLeaveTypeId = '',
  initialValues = null,
  onSubmit,
  onCancel,
  submitLabel = 'Submit Leave Application',
}) {
  const [leaveType, setLeaveType] = useState(
    initialValues && initialValues.leaveType
      ? String(initialValues.leaveType._id || initialValues.leaveType)
      : preselectedLeaveTypeId
      ? String(preselectedLeaveTypeId)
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

  // Parental Leave Shared Dates
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    initialValues?.expectedDeliveryDate
      ? toInputDateValue(initialValues.expectedDeliveryDate)
      : ''
  );
  const [actualDeliveryDate, setActualDeliveryDate] = useState(
    initialValues?.actualDeliveryDate
      ? toInputDateValue(initialValues.actualDeliveryDate)
      : ''
  );

  // Maternity Leave Fields (RA 11210 / RA 8972)
  const [parentalCategory, setParentalCategory] = useState(
    initialValues?.parentalCategory || MATERNITY_LEAVE_CATEGORIES[0].value
  );
  const [isSoloParent, setIsSoloParent] = useState(
    initialValues?.maternityDetails?.isSoloParent ? 'Yes' : 'No'
  );
  const [hasSoloParentId, setHasSoloParentId] = useState(
    initialValues?.maternityDetails?.hasSoloParentId ? 'Yes' : 'No'
  );
  const [soloParentIdNumber, setSoloParentIdNumber] = useState(
    initialValues?.maternityDetails?.soloParentIdNumber || ''
  );
  const [extensionNoticeProvided, setExtensionNoticeProvided] = useState(
    Boolean(initialValues?.maternityDetails?.extensionNoticeProvided)
  );
  const [allocationEnabled, setAllocationEnabled] = useState(
    Boolean(initialValues?.maternityDetails?.allocationEnabled)
  );
  const [allocationDays, setAllocationDays] = useState(
    String(initialValues?.maternityDetails?.allocationDays || '7')
  );
  const [allocationRecipientType, setAllocationRecipientType] = useState(
    initialValues?.maternityDetails?.allocationRecipientType || 'Father'
  );
  const [allocationRecipientName, setAllocationRecipientName] = useState(
    initialValues?.maternityDetails?.allocationRecipientName || ''
  );
  const [allocationRecipientRelationship, setAllocationRecipientRelationship] =
    useState(
      initialValues?.maternityDetails?.allocationRecipientRelationship || ''
    );
  const [allocationMotherConsent, setAllocationMotherConsent] = useState(
    Boolean(initialValues?.maternityDetails?.allocationMotherConsent)
  );
  const [
    allocationFatherEmployedAndCohabiting,
    setAllocationFatherEmployedAndCohabiting,
  ] = useState(
    Boolean(
      initialValues?.maternityDetails?.allocationFatherEmployedAndCohabiting
    )
  );

  // Paternity Leave Fields (RA 8187)
  const [civilStatus, setCivilStatus] = useState(
    initialValues?.paternityDetails?.civilStatus || ''
  );
  const [isLegallyMarried, setIsLegallyMarried] = useState(
    initialValues?.paternityDetails
      ? initialValues.paternityDetails.isLegallyMarried
        ? 'Yes'
        : 'No'
      : ''
  );
  const [spouseName, setSpouseName] = useState(
    initialValues?.paternityDetails?.spouseName || ''
  );
  const [isCohabitingWithSpouse, setIsCohabitingWithSpouse] = useState(
    initialValues?.paternityDetails
      ? initialValues.paternityDetails.isCohabitingWithSpouse
        ? 'Yes'
        : 'No'
      : ''
  );
  const [deliveryType, setDeliveryType] = useState(
    initialValues?.paternityDetails?.deliveryType || ''
  );
  const [previousDeliveriesCovered, setPreviousDeliveriesCovered] = useState(
    initialValues?.paternityDetails !== undefined &&
      initialValues?.paternityDetails?.previousDeliveriesCovered !== undefined
      ? String(initialValues.paternityDetails.previousDeliveriesCovered)
      : '0'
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

  const isMaternity = Boolean(
    selectedTypeObj && /maternity/i.test(selectedTypeObj.typeName || '')
  );
  const isPaternity = Boolean(
    selectedTypeObj && /paternity/i.test(selectedTypeObj.typeName || '')
  );

  const selectedMaternityConfig = useMemo(
    () =>
      MATERNITY_LEAVE_CATEGORIES.find((c) => c.value === parentalCategory) ||
      MATERNITY_LEAVE_CATEGORIES[0],
    [parentalCategory]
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

  const calendarDays = useMemo(
    () => calculateCalendarDaysClient(startDate, endDate),
    [startDate, endDate]
  );

  const effectiveDays = isMaternity ? calendarDays : workingDays;

  const existingDocName =
    initialValues && initialValues.documentURL
      ? initialValues.originalDocumentName || initialValues.documentURL
      : '';

  const hasEffectiveDocument = Boolean(
    file || (existingDocName && !removeDocument)
  );

  // Live RA 8187 Paternity Eligibility Issues Preview
  const livePaternityIssues = useMemo(() => {
    if (!isPaternity) return [];
    const issues = [];
    if (civilStatus && civilStatus !== 'Married') {
      issues.push(
        'Civil status must be Married to qualify for statutory paternity leave under RA 8187.'
      );
    }
    if (isLegallyMarried === 'No') {
      issues.push(
        'RA 8187 requires the male employee to be legally married to the child’s mother.'
      );
    }
    if (isCohabitingWithSpouse === 'No') {
      issues.push(
        'RA 8187 requires the employee to be cohabiting with his lawful spouse (subject to legal exceptions).'
      );
    }
    if (Number(previousDeliveriesCovered) >= 4) {
      issues.push(
        'Statutory paternity leave applies only to the first four (4) deliveries covered by RA 8187.'
      );
    }
    if (workingDays > 7) {
      issues.push(
        `Requested ${workingDays} working day(s) exceeds the statutory 7 working days entitlement under RA 8187.`
      );
    }
    if (!hasEffectiveDocument) {
      issues.push(
        'Supporting documentation (Marriage Certificate, Paternity Notification Form, Birth/Medical Certificate) should be attached.'
      );
    }
    return issues;
  }, [
    isPaternity,
    civilStatus,
    isLegallyMarried,
    isCohabitingWithSpouse,
    previousDeliveriesCovered,
    workingDays,
    hasEffectiveDocument,
  ]);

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
      } else if (!isMaternity && workingDays < 1) {
        errs.startDate =
          'Selected date range must include at least 1 working day (Monday–Friday).';
      } else if (isMaternity && calendarDays < 1) {
        errs.startDate = 'Maternity leave must cover at least 1 calendar day.';
      }
    }

    const trimmed = reason.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      errs.reason = isPaternity
        ? 'Employee remarks must be between 10 and 500 characters.'
        : 'Reason must be between 10 and 500 characters.';
    }

    if (isMaternity) {
      if (calendarDays > selectedMaternityConfig.maxDays) {
        errs.endDate = `${selectedMaternityConfig.value} cannot exceed ${selectedMaternityConfig.maxDays} calendar days.`;
      }
      if (!hasEffectiveDocument) {
        errs.document =
          parentalCategory === 'Miscarriage / Emergency Termination of Pregnancy'
            ? 'A medical certificate or supporting medical documentation is required.'
            : 'Supporting documentation is required for Maternity Leave.';
      }
      if (
        parentalCategory === 'Solo Parent Additional Leave' &&
        hasSoloParentId === 'Yes' &&
        !soloParentIdNumber.trim()
      ) {
        errs.soloParentIdNumber =
          'Please enter your Solo Parent ID number when Solo Parent ID is available.';
      }
      if (allocationEnabled) {
        const alloc = Number(allocationDays);
        if (!Number.isInteger(alloc) || alloc < 1 || alloc > 7) {
          errs.allocationDays = 'Allocation days must be between 1 and 7.';
        }
        if (allocationRecipientName.trim().length < 2) {
          errs.allocationRecipientName =
            'Please provide the full name of the allocation recipient.';
        }
        if (
          allocationRecipientType === 'Alternate Caregiver' &&
          allocationRecipientRelationship.trim().length < 2
        ) {
          errs.allocationRecipientRelationship =
            'Please specify the relationship of the alternate caregiver.';
        }
        if (!allocationMotherConsent) {
          errs.allocationMotherConsent =
            "The mother's written consent is required for leave allocation.";
        }
      }
    } else if (isPaternity) {
      if (!civilStatus) {
        errs.civilStatus = 'Please select your civil status.';
      }
      if (!isLegallyMarried) {
        errs.isLegallyMarried = 'Please indicate whether you are legally married.';
      }
      if (isLegallyMarried === 'Yes' && spouseName.trim().length < 2) {
        errs.spouseName = "Please enter your lawful spouse's full name.";
      }
      if (!isCohabitingWithSpouse) {
        errs.isCohabitingWithSpouse =
          'Please indicate whether you are cohabiting with your lawful spouse.';
      }
      if (!expectedDeliveryDate) {
        errs.expectedDeliveryDate = 'Expected date of delivery is required.';
      }
      if (!deliveryType) {
        errs.deliveryType = 'Please select the type of delivery.';
      }
    } else {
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

    if (isMaternity) {
      formData.append('parentalCategory', parentalCategory);
      if (expectedDeliveryDate) {
        formData.append('expectedDeliveryDate', expectedDeliveryDate);
      }
      if (actualDeliveryDate) {
        formData.append('actualDeliveryDate', actualDeliveryDate);
      }
      if (parentalCategory === 'Solo Parent Additional Leave') {
        formData.append('isSoloParent', isSoloParent);
        formData.append('hasSoloParentId', hasSoloParentId);
        formData.append('soloParentIdNumber', soloParentIdNumber.trim());
      }
      if (parentalCategory === 'Optional Extension') {
        formData.append(
          'extensionNoticeProvided',
          String(extensionNoticeProvided)
        );
      }
      formData.append('allocationEnabled', String(allocationEnabled));
      if (allocationEnabled) {
        formData.append('allocationDays', allocationDays);
        formData.append('allocationRecipientType', allocationRecipientType);
        formData.append(
          'allocationRecipientName',
          allocationRecipientName.trim()
        );
        formData.append(
          'allocationRecipientRelationship',
          allocationRecipientRelationship.trim()
        );
        formData.append(
          'allocationMotherConsent',
          String(allocationMotherConsent)
        );
        formData.append(
          'allocationFatherEmployedAndCohabiting',
          String(allocationFatherEmployedAndCohabiting)
        );
      }
    } else if (isPaternity) {
      formData.append('civilStatus', civilStatus);
      formData.append('isLegallyMarried', isLegallyMarried);
      formData.append('spouseName', spouseName.trim());
      formData.append('isCohabitingWithSpouse', isCohabitingWithSpouse);
      formData.append('expectedDeliveryDate', expectedDeliveryDate);
      if (actualDeliveryDate) {
        formData.append('actualDeliveryDate', actualDeliveryDate);
      }
      formData.append('deliveryType', deliveryType);
      formData.append('previousDeliveriesCovered', previousDeliveriesCovered);
    }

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

  const canAllocateMaternity =
    isMaternity &&
    (parentalCategory === 'Standard Maternity Leave – Live Birth' ||
      parentalCategory === 'Solo Parent Additional Leave');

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
              ? `${selectedTypeObj.description || ''} (${
                  isMaternity
                    ? 'Calendar days per RA 11210'
                    : `Max ${selectedTypeObj.maxDaysPerYear} working days/year`
                }${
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

        {/* FEMALE EMPLOYEE — MATERNITY LEAVE SPECIFIC FIELDS (RA 11210) */}
        {isMaternity && (
          <>
            <FormField
              id="parentalCategory"
              label="Maternity Leave Category (RA 11210)"
              required
              className="form-grid__full"
              error={fieldErrors.parentalCategory}
              hint={`${selectedMaternityConfig.summary} (${selectedMaternityConfig.durationLabel} · ${selectedMaternityConfig.compensation})`}
            >
              <Select
                id="parentalCategory"
                value={parentalCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setParentalCategory(val);
                  if (
                    val !== 'Standard Maternity Leave – Live Birth' &&
                    val !== 'Solo Parent Additional Leave'
                  ) {
                    setAllocationEnabled(false);
                  }
                }}
              >
                {MATERNITY_LEAVE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.value} — {cat.durationLabel} ({cat.compensation})
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="form-grid__full">
              <div
                style={{
                  padding: '0.75rem 1rem',
                  background:
                    selectedMaternityConfig.compensation === 'Without Pay'
                      ? 'var(--status-pending-bg)'
                      : 'var(--status-approved-bg)',
                  color:
                    selectedMaternityConfig.compensation === 'Without Pay'
                      ? 'var(--status-pending-fg)'
                      : 'var(--status-approved-fg)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                Compensation Type: {selectedMaternityConfig.compensation} ·
                Statutory Maximum: {selectedMaternityConfig.maxDays} calendar
                days ({selectedMaternityConfig.law})
              </div>
            </div>

            <FormField
              id="expectedDeliveryDate"
              label="Expected Delivery Date"
              error={fieldErrors.expectedDeliveryDate}
            >
              <Input
                id="expectedDeliveryDate"
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </FormField>

            <FormField
              id="actualDeliveryDate"
              label="Actual Delivery Date (When Applicable)"
              error={fieldErrors.actualDeliveryDate}
            >
              <Input
                id="actualDeliveryDate"
                type="date"
                value={actualDeliveryDate}
                onChange={(e) => setActualDeliveryDate(e.target.value)}
              />
            </FormField>

            {parentalCategory === 'Solo Parent Additional Leave' && (
              <>
                <FormField
                  id="isSoloParent"
                  label="Qualified Solo Parent Status (RA 8972)"
                  required
                >
                  <Select
                    id="isSoloParent"
                    value={isSoloParent}
                    onChange={(e) => setIsSoloParent(e.target.value)}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes — Qualified Solo Mother</option>
                  </Select>
                </FormField>

                <FormField
                  id="hasSoloParentId"
                  label="Solo Parent ID Availability"
                  required
                >
                  <Select
                    id="hasSoloParentId"
                    value={hasSoloParentId}
                    onChange={(e) => setHasSoloParentId(e.target.value)}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes — Valid Solo Parent ID Available</option>
                  </Select>
                </FormField>

                {hasSoloParentId === 'Yes' && (
                  <FormField
                    id="soloParentIdNumber"
                    label="Solo Parent ID Number"
                    required
                    className="form-grid__full"
                    error={fieldErrors.soloParentIdNumber}
                  >
                    <Input
                      id="soloParentIdNumber"
                      placeholder="Enter official Solo Parent ID number"
                      value={soloParentIdNumber}
                      error={fieldErrors.soloParentIdNumber}
                      onChange={(e) => setSoloParentIdNumber(e.target.value)}
                    />
                  </FormField>
                )}

                <div className="form-grid__full">
                  <div
                    className="state-box"
                    style={{
                      margin: 0,
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.85rem',
                      background: 'var(--status-pending-bg)',
                      color: 'var(--status-pending-fg)',
                    }}
                  >
                    <strong>Administrator Verification Required:</strong> The
                    additional 15 calendar days (total 120 calendar days) is not
                    automatically granted. The Administrator will verify your
                    Solo Parent eligibility and attached documentation prior to
                    approval.
                  </div>
                </div>
              </>
            )}

            {parentalCategory === 'Optional Extension' && (
              <div className="form-grid__full">
                <div
                  className="state-box"
                  style={{
                    margin: 0,
                    padding: '0.85rem 1rem',
                    textAlign: 'left',
                    fontSize: '0.86rem',
                    background: 'var(--status-pending-bg)',
                    color: 'var(--status-pending-fg)',
                  }}
                >
                  <strong>WITHOUT PAY Extension Notice (RA 11210):</strong> This
                  optional 30-day extension for live childbirth is{' '}
                  <strong>WITHOUT PAY</strong> and requires Administrator
                  approval.
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginTop: '0.6rem',
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={extensionNoticeProvided}
                      onChange={(e) =>
                        setExtensionNoticeProvided(e.target.checked)
                      }
                    />
                    I confirm written notice was provided at least 45 days before
                    the end of the 105-day paid maternity leave (subject to
                    applicable legal exceptions).
                  </label>
                </div>
              </div>
            )}

            {canAllocateMaternity && (
              <div className="form-grid__full">
                <div
                  style={{
                    padding: '0.9rem 1rem',
                    background: 'var(--cvsu-green-50)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontWeight: 700,
                      color: 'var(--cvsu-green-900)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={allocationEnabled}
                      onChange={(e) => setAllocationEnabled(e.target.checked)}
                    />
                    Optional: Allocate up to 7 Days of Maternity Leave to Father
                    or Alternate Caregiver (Deducted from existing entitlement)
                  </label>
                  <p
                    className="text-muted"
                    style={{ fontSize: '0.82rem', margin: '0.35rem 0 0 0' }}
                  >
                    Does not add an extra 7 days. Requires the mother&apos;s
                    written consent and verification of statutory conditions.
                  </p>

                  {allocationEnabled && (
                    <div className="form-grid" style={{ marginTop: '0.85rem' }}>
                      <FormField
                        id="allocationDays"
                        label="Days to Allocate (1–7)"
                        required
                        error={fieldErrors.allocationDays}
                      >
                        <Input
                          id="allocationDays"
                          type="number"
                          min="1"
                          max="7"
                          value={allocationDays}
                          error={fieldErrors.allocationDays}
                          onChange={(e) => setAllocationDays(e.target.value)}
                        />
                      </FormField>

                      <FormField
                        id="allocationRecipientType"
                        label="Recipient Type"
                        required
                      >
                        <Select
                          id="allocationRecipientType"
                          value={allocationRecipientType}
                          onChange={(e) =>
                            setAllocationRecipientType(e.target.value)
                          }
                        >
                          <option value="Father">Child&apos;s Father</option>
                          <option value="Alternate Caregiver">
                            Qualified Alternate Caregiver
                          </option>
                        </Select>
                      </FormField>

                      <FormField
                        id="allocationRecipientName"
                        label="Recipient Full Name"
                        required
                        error={fieldErrors.allocationRecipientName}
                      >
                        <Input
                          id="allocationRecipientName"
                          value={allocationRecipientName}
                          error={fieldErrors.allocationRecipientName}
                          onChange={(e) =>
                            setAllocationRecipientName(e.target.value)
                          }
                        />
                      </FormField>

                      {allocationRecipientType === 'Alternate Caregiver' && (
                        <FormField
                          id="allocationRecipientRelationship"
                          label="Relationship to Child / Mother"
                          required
                          error={fieldErrors.allocationRecipientRelationship}
                        >
                          <Input
                            id="allocationRecipientRelationship"
                            placeholder="e.g., Relative within 4th degree of consanguinity / current partner"
                            value={allocationRecipientRelationship}
                            error={fieldErrors.allocationRecipientRelationship}
                            onChange={(e) =>
                              setAllocationRecipientRelationship(e.target.value)
                            }
                          />
                        </FormField>
                      )}

                      {allocationRecipientType === 'Father' && (
                        <div className="form-grid__full">
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              fontSize: '0.86rem',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={allocationFatherEmployedAndCohabiting}
                              onChange={(e) =>
                                setAllocationFatherEmployedAndCohabiting(
                                  e.target.checked
                                )
                              }
                            />
                            Confirm father meets applicable employment and
                            cohabitation requirements under RA 11210.
                          </label>
                        </div>
                      )}

                      <div className="form-grid__full">
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '0.86rem',
                            fontWeight: 600,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={allocationMotherConsent}
                            onChange={(e) =>
                              setAllocationMotherConsent(e.target.checked)
                            }
                          />
                          I provide my written consent to allocate the specified
                          maternity leave days from my existing entitlement. *
                        </label>
                        {fieldErrors.allocationMotherConsent && (
                          <span className="form-field__error" role="alert">
                            {fieldErrors.allocationMotherConsent}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* MALE EMPLOYEE — PATERNITY LEAVE SPECIFIC FIELDS (RA 8187) */}
        {isPaternity && (
          <>
            {employee && (
              <>
                <FormField id="pat-emp-name" label="Employee Name">
                  <Input id="pat-emp-name" value={employee.name || ''} disabled />
                </FormField>
                <FormField id="pat-emp-id" label="Employee ID">
                  <Input id="pat-emp-id" value={employee._id || ''} disabled />
                </FormField>
                <FormField
                  id="pat-emp-sex"
                  label="Sex (Retrieved from Employee Account)"
                >
                  <Input
                    id="pat-emp-sex"
                    value={employee.sex || 'Not Set'}
                    disabled
                  />
                </FormField>
              </>
            )}

            <FormField
              id="civilStatus"
              label="Civil Status"
              required
              error={fieldErrors.civilStatus}
            >
              <Select
                id="civilStatus"
                value={civilStatus}
                error={fieldErrors.civilStatus}
                onChange={(e) => setCivilStatus(e.target.value)}
              >
                <option value="">-- Select Civil Status --</option>
                <option value="Married">Married</option>
                <option value="Single">Single</option>
                <option value="Widowed">Widowed</option>
                <option value="Separated">Separated</option>
              </Select>
            </FormField>

            <FormField
              id="isLegallyMarried"
              label="Is the employee legally married?"
              required
              error={fieldErrors.isLegallyMarried}
            >
              <Select
                id="isLegallyMarried"
                value={isLegallyMarried}
                error={fieldErrors.isLegallyMarried}
                onChange={(e) => setIsLegallyMarried(e.target.value)}
              >
                <option value="">-- Select Yes or No --</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </Select>
            </FormField>

            <FormField
              id="spouseName"
              label="Spouse's Full Name"
              required={isLegallyMarried === 'Yes'}
              error={fieldErrors.spouseName}
            >
              <Input
                id="spouseName"
                placeholder="Full name of lawful spouse"
                value={spouseName}
                error={fieldErrors.spouseName}
                onChange={(e) => setSpouseName(e.target.value)}
              />
            </FormField>

            <FormField
              id="isCohabitingWithSpouse"
              label="Is the employee cohabiting with their lawful spouse?"
              required
              error={fieldErrors.isCohabitingWithSpouse}
            >
              <Select
                id="isCohabitingWithSpouse"
                value={isCohabitingWithSpouse}
                error={fieldErrors.isCohabitingWithSpouse}
                onChange={(e) => setIsCohabitingWithSpouse(e.target.value)}
              >
                <option value="">-- Select Yes or No --</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </Select>
            </FormField>

            <FormField
              id="deliveryType"
              label="Type of Delivery"
              required
              error={fieldErrors.deliveryType}
            >
              <Select
                id="deliveryType"
                value={deliveryType}
                error={fieldErrors.deliveryType}
                onChange={(e) => setDeliveryType(e.target.value)}
              >
                <option value="">-- Select Delivery Type --</option>
                <option value="Live Birth">Live Birth</option>
                <option value="Miscarriage">Miscarriage</option>
              </Select>
            </FormField>

            <FormField
              id="previousDeliveriesCovered"
              label="Number of Previous Deliveries Covered by the Benefit"
              required
              error={fieldErrors.previousDeliveriesCovered}
              hint="Statutory paternity leave under RA 8187 applies to the first four (4) deliveries."
            >
              <Input
                id="previousDeliveriesCovered"
                type="number"
                min="0"
                max="20"
                value={previousDeliveriesCovered}
                error={fieldErrors.previousDeliveriesCovered}
                onChange={(e) => setPreviousDeliveriesCovered(e.target.value)}
              />
            </FormField>

            <FormField
              id="pat-expectedDeliveryDate"
              label="Expected Date of Delivery"
              required
              error={fieldErrors.expectedDeliveryDate}
            >
              <Input
                id="pat-expectedDeliveryDate"
                type="date"
                value={expectedDeliveryDate}
                error={fieldErrors.expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </FormField>

            <FormField
              id="pat-actualDeliveryDate"
              label="Actual Date of Delivery (When Applicable)"
              error={fieldErrors.actualDeliveryDate}
            >
              <Input
                id="pat-actualDeliveryDate"
                type="date"
                value={actualDeliveryDate}
                onChange={(e) => setActualDeliveryDate(e.target.value)}
              />
            </FormField>

            {livePaternityIssues.length > 0 && (
              <div className="form-grid__full">
                <div
                  className="state-box state-box--error"
                  style={{
                    margin: 0,
                    padding: '0.85rem 1rem',
                    textAlign: 'left',
                    fontSize: '0.86rem',
                  }}
                  role="alert"
                >
                  <strong>
                    RA 8187 Statutory Eligibility Notice — Unmet Requirement(s):
                  </strong>
                  <ul style={{ margin: '0.4rem 0 0.4rem 0', paddingLeft: '1.2rem' }}>
                    {livePaternityIssues.map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                  <span>
                    Because one or more statutory conditions are unmet, this
                    request will <strong>not</strong> be classified as statutory
                    paternity leave and will be flagged for Administrator review.
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        <FormField
          id="startDate"
          label={isPaternity ? 'Requested Leave Start Date' : 'Start Date'}
          required
          error={fieldErrors.startDate}
          hint={
            isMaternity
              ? 'First calendar day of maternity leave.'
              : 'First day of leave (weekends are excluded from working day count).'
          }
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
          label={isPaternity ? 'Requested Leave End Date' : 'End Date'}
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
              <strong>
                {isMaternity
                  ? 'Number of calendar days requested: '
                  : 'Number of working days (Mon–Fri): '}
              </strong>
              <span
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--cvsu-green-800)',
                }}
              >
                {effectiveDays}
              </span>
            </div>
            {selectedBalance && !isMaternity && (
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
          label={isPaternity ? 'Employee Remarks' : 'Reason for Leave'}
          required
          className="form-grid__full"
          error={fieldErrors.reason}
          hint={`Provide clear details (${reason.trim().length} / 500 characters, min 10).`}
        >
          <Textarea
            id="reason"
            maxLength={500}
            placeholder={
              isPaternity
                ? 'State delivery details, notification details, or any special circumstances for Administrator review…'
                : 'State the purpose of your leave and any class/laboratory coverage arrangements…'
            }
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
          label="Supporting Documents (PDF, JPG, PNG — Max 5 MB)"
          required={Boolean(
            isMaternity || (selectedTypeObj && selectedTypeObj.requiresDocument && !isPaternity)
          )}
          className="form-grid__full"
          error={fieldErrors.document}
          hint={
            isPaternity
              ? 'Upload Marriage Certificate / proof of marriage, Paternity Notification Form, Child’s Birth Certificate (for live birth), or Medical Certificate (for miscarriage).'
              : isMaternity
              ? 'Required: Medical certificate, clinical abstract, Solo Parent ID (for solo mothers), or written consent (for 7-day allocation).'
              : selectedTypeObj && selectedTypeObj.requiresDocument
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
