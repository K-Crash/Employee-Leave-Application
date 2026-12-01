import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { registerApi } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CvsuSeal from '../../components/layout/CvsuSeal';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { CEIT_DEPARTMENTS } from '../../components/features/dateFormatters';

const CVSU_EMAIL_ERROR_MESSAGE =
  'Please use your official CvSU email address ending in @cvsu.edu.ph.';

function isOfficialCvsuEmail(rawEmail) {
  if (typeof rawEmail !== 'string') return false;
  const normalized = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return false;
  const parts = normalized.split('@');
  return parts.length === 2 && parts[1] === 'cvsu.edu.ph';
}

export default function RegisterPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sex, setSex] = useState('');
  const [department, setDepartment] = useState(CEIT_DEPARTMENTS[0]);
  const [position, setPosition] = useState('Instructor');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [registrationSuccessMessage, setRegistrationSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin' : '/dashboard'}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setRegistrationSuccessMessage('');
    const errs = {};

    if (name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!isOfficialCvsuEmail(email)) {
      errs.email = CVSU_EMAIL_ERROR_MESSAGE;
    }
    if (sex !== 'Male' && sex !== 'Female') {
      errs.sex = 'Please select your sex (Male or Female).';
    }
    if (!CEIT_DEPARTMENTS.includes(department)) {
      errs.department = 'Please select a valid CEIT department.';
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      errs.password =
        'Password must be at least 8 characters with uppercase, lowercase, and a number.';
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await registerApi({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        sex,
        department,
        position,
        password,
      });
      const confirmMsg =
        res?.message ||
        'Your account registration has been submitted successfully. Please wait for an administrator to verify and approve your account before logging in.';
      setRegistrationSuccessMessage(confirmMsg);
      showToast(confirmMsg, 'success', 7000);
      setName('');
      setEmail('');
      setSex('');
      setDepartment(CEIT_DEPARTMENTS[0]);
      setPosition('Instructor');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch (err) {
      setFormError(err.message || 'Registration failed.');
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
    <div className="auth-wrapper">
      <div className="auth-card auth-card--wide">
        <div className="auth-card__seal">
          <div className="auth-card__seal-img">
            <CvsuSeal size={60} />
          </div>
          <h1 style={{ fontSize: '1.35rem', color: 'var(--cvsu-green-900)' }}>
            Employee Account Registration
          </h1>
          <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
            College of Engineering and Information Technology (CEIT) — Faculty &amp; Staff
          </p>
        </div>

        {registrationSuccessMessage && (
          <div
            className="state-box"
            style={{
              padding: '1rem 1.15rem',
              marginBottom: '1.25rem',
              textAlign: 'left',
              background: 'var(--status-approved-bg)',
              color: 'var(--status-approved-fg)',
              borderColor: 'rgba(11, 93, 42, 0.35)',
            }}
            role="status"
          >
            <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
              ⏳ Registration Submitted — Pending Administrator Verification
            </div>
            <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.92rem' }}>
              {registrationSuccessMessage}
            </p>
            <Link to="/login" className="btn btn--primary btn--sm">
              Return to Sign In Page
            </Link>
          </div>
        )}

        {formError && (
          <div
            className="state-box state-box--error"
            style={{ padding: '0.75rem 1rem', marginBottom: '1rem', textAlign: 'left' }}
            role="alert"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <FormField
              id="reg-name"
              label="Full Name"
              required
              error={fieldErrors.name}
            >
              <Input
                id="reg-name"
                placeholder="e.g., Prof. Juan Dela Cruz"
                value={name}
                error={fieldErrors.name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField
              id="reg-email"
              label="CvSU Email Address"
              required
              error={fieldErrors.email}
            >
              <Input
                id="reg-email"
                type="email"
                placeholder="juan.delacruz@cvsu.edu.ph"
                value={email}
                error={fieldErrors.email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>

            <FormField
              id="reg-dept"
              label="CEIT Department / Unit"
              required
              error={fieldErrors.department}
            >
              <Select
                id="reg-dept"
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
              id="reg-sex"
              label="Sex"
              required
              error={fieldErrors.sex}
            >
              <Select
                id="reg-sex"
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
              id="reg-pos"
              label="Position"
              required
              error={fieldErrors.position}
            >
              <Select
                id="reg-pos"
                value={position}
                error={fieldErrors.position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="Professor">Professor</option>
                <option value="Instructor">Instructor</option>
                <option value="Staff">University Staff</option>
              </Select>
            </FormField>

            <div className="form-grid form-grid__full">
              <FormField
                id="reg-password"
                label="Password"
                required
                error={fieldErrors.password}
                hint="Min 8 chars, 1 uppercase, 1 lowercase, 1 number."
              >
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <Input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={password}
                    error={fieldErrors.password}
                    style={{ paddingRight: '2.75rem' }}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '0.5rem',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0.35rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </FormField>

              <FormField
                id="reg-confirm"
                label="Confirm Password"
                required
                error={fieldErrors.confirmPassword}
              >
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <Input
                    id="reg-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    error={fieldErrors.confirmPassword}
                    style={{ paddingRight: '2.75rem' }}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    aria-pressed={showConfirmPassword}
                    title={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    style={{
                      position: 'absolute',
                      right: '0.5rem',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0.35rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {showConfirmPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </FormField>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            block
            loading={submitting}
            style={{ marginTop: '0.5rem' }}
          >
            Register Employee Account
          </Button>
        </form>

        <div
          style={{
            marginTop: '1rem',
            textAlign: 'center',
            fontSize: '0.9rem',
          }}
        >
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 700 }}>
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}
