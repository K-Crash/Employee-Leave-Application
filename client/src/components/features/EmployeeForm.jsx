import React, { useState } from 'react';
import FormField from '../ui/FormField';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { CEIT_DEPARTMENTS } from './dateFormatters';

export default function EmployeeForm({
  initialValues = null,
  isEdit = false,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(initialValues?.name || '');
  const [email, setEmail] = useState(initialValues?.email || '');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState(
    initialValues?.department &&
      CEIT_DEPARTMENTS.includes(initialValues.department)
      ? initialValues.department
      : CEIT_DEPARTMENTS[0]
  );
  const [position, setPosition] = useState(
    initialValues?.position || 'Instructor'
  );
  const [sex, setSex] = useState(initialValues?.sex || '');
  const [role, setRole] = useState(initialValues?.role || 'employee');
  const [accountStatus, setAccountStatus] = useState(
    initialValues?.accountStatus || 'Approved'
  );
  const [isActive, setIsActive] = useState(
    initialValues?.isActive !== undefined ? initialValues.isActive : true
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = {};

    if (name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!isEdit && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!isEdit || password.length > 0) {
      if (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        errs.password =
          'Password must be at least 8 characters and include uppercase, lowercase, and a number.';
      }
    }
    if (!CEIT_DEPARTMENTS.includes(department)) {
      errs.department = 'Please select a valid CEIT department.';
    }
    if (role === 'employee' && sex !== 'Male' && sex !== 'Female') {
      errs.sex = 'Please select Male or Female for employee accounts.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const effectiveIsActive =
        accountStatus === 'Approved' ? Boolean(isActive) : false;
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: department.trim(),
        position,
        sex: sex || null,
        role,
        accountStatus,
        isActive: effectiveIsActive,
      };
      if (!isEdit || password.length > 0) {
        payload.password = password;
      }
      await onSubmit(payload);
    } catch (err) {
      setFormError(err.message || 'Failed to save user record.');
      if (Array.isArray(err.errors)) {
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
          {formError}
        </div>
      )}

      <div className="form-grid">
        <FormField
          id="emp-name"
          label="Full Name"
          required
          error={fieldErrors.name}
        >
          <Input
            id="emp-name"
            value={name}
            error={fieldErrors.name}
            placeholder="e.g., Prof. Juan Dela Cruz"
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>

        <FormField
          id="emp-email"
          label="CvSU Email Address"
          required
          error={fieldErrors.email}
          hint={isEdit ? 'Email address cannot be changed after creation.' : undefined}
        >
          <Input
            id="emp-email"
            type="email"
            value={email}
            disabled={isEdit}
            error={fieldErrors.email}
            placeholder="juan.delacruz@cvsu.edu.ph"
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField
          id="emp-department"
          label="CEIT Department / Unit"
          required
          error={fieldErrors.department}
        >
          <Select
            id="emp-department"
            value={department}
            error={fieldErrors.department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            {CEIT_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="emp-position"
          label="Academic / Staff Position"
          required
          error={fieldErrors.position}
        >
          <Select
            id="emp-position"
            value={position}
            error={fieldErrors.position}
            onChange={(e) => setPosition(e.target.value)}
          >
            <option value="Professor">Professor</option>
            <option value="Instructor">Instructor</option>
            <option value="Staff">University Staff</option>
            <option value="Administrator">Administrator</option>
          </Select>
        </FormField>

        <FormField
          id="emp-sex"
          label="Sex"
          required={role === 'employee'}
          error={fieldErrors.sex}
          hint="Determines statutory parental leave eligibility (Maternity Leave for Female, Paternity Leave for Male)."
        >
          <Select
            id="emp-sex"
            value={sex}
            error={fieldErrors.sex}
            onChange={(e) => {
              setSex(e.target.value);
              setFieldErrors((prev) => ({ ...prev, sex: '' }));
            }}
          >
            <option value="">-- Select Sex --</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </Select>
        </FormField>

        <FormField
          id="emp-role"
          label="System Role"
          required
          error={fieldErrors.role}
        >
          <Select
            id="emp-role"
            value={role}
            error={fieldErrors.role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="employee">Employee (Faculty / Staff)</option>
            <option value="admin">Administrator (Dean&apos;s Office)</option>
          </Select>
        </FormField>

        <FormField
          id="emp-verification-status"
          label="Account Verification Status"
          required
        >
          <Select
            id="emp-verification-status"
            value={accountStatus}
            onChange={(e) => {
              const next = e.target.value;
              setAccountStatus(next);
              if (next === 'Approved') {
                setIsActive(true);
              } else {
                setIsActive(false);
              }
            }}
          >
            <option value="Approved">Approved (Verified &amp; Eligible to Log In)</option>
            <option value="Pending Verification">Pending Verification</option>
            <option value="Rejected">Rejected</option>
          </Select>
        </FormField>

        <FormField
          id="emp-password"
          label={isEdit ? 'Reset Password (Optional)' : 'Initial Password'}
          required={!isEdit}
          className="form-grid__full"
          error={fieldErrors.password}
          hint="Minimum 8 characters with at least 1 uppercase letter, 1 lowercase letter, and 1 number."
        >
          <Input
            id="emp-password"
            type="password"
            value={password}
            error={fieldErrors.password}
            placeholder={
              isEdit
                ? 'Leave blank to keep existing password'
                : 'Enter initial password (e.g., Employee@12345)'
            }
            onChange={(e) => setPassword(e.target.value)}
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
          {isEdit ? 'Save Changes' : 'Create Employee Account'}
        </Button>
      </div>
    </form>
  );
}
