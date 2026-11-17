import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { registerApi } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CvsuSeal from '../../components/layout/CvsuSeal';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { CEIT_DEPARTMENTS } from '../../components/features/dateFormatters';

export default function RegisterPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState(CEIT_DEPARTMENTS[0]);
  const [position, setPosition] = useState('Instructor');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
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
    const errs = {};

    if (name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please provide a valid email address.';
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
      await registerApi({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department,
        position,
        password,
      });
      showToast(
        'Registration complete! Please sign in with your new account.',
        'success'
      );
      navigate('/login');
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
                {CEIT_DEPARTMENTS.filter((d) => d !== "CEIT Dean's Office").map(
                  (dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  )
                )}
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

            <FormField
              id="reg-password"
              label="Password"
              required
              error={fieldErrors.password}
              hint="Min 8 chars, 1 uppercase, 1 lowercase, 1 number."
            >
              <Input
                id="reg-password"
                type="password"
                placeholder="Create a strong password"
                value={password}
                error={fieldErrors.password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </FormField>

            <FormField
              id="reg-confirm"
              label="Confirm Password"
              required
              error={fieldErrors.confirmPassword}
            >
              <Input
                id="reg-confirm"
                type="password"
                placeholder="Re-enter password"
                value={confirmPassword}
                error={fieldErrors.confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>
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
