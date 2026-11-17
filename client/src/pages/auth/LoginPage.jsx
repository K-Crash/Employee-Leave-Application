import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CvsuSeal from '../../components/layout/CvsuSeal';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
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
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Please enter your CvSU email address.';
    if (!password) nextErrors.password = 'Please enter your password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });
      showToast(`Welcome back, ${loggedInUser.name}!`, 'success');
      const requestedFrom = location.state?.from;
      if (requestedFrom && requestedFrom !== '/login') {
        navigate(requestedFrom, { replace: true });
      } else {
        navigate(loggedInUser.role === 'admin' ? '/admin' : '/dashboard', {
          replace: true,
        });
      }
    } catch (err) {
      setFormError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
    setFormError('');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-card__seal">
          <div className="auth-card__seal-img">
            <CvsuSeal size={68} />
          </div>
          <h1 style={{ fontSize: '1.35rem', color: 'var(--cvsu-green-900)' }}>
            CvSU-CEIT Leave Portal
          </h1>
          <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
            Sign in with your Cavite State University Employee or Administrator account
          </p>
        </div>

        {formError && (
          <div
            className="state-box state-box--error"
            style={{
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              textAlign: 'left',
              fontSize: '0.9rem',
            }}
            role="alert"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            id="login-email"
            label="Email Address"
            required
            error={errors.email}
          >
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@cvsu.edu.ph"
              value={email}
              error={errors.email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField
            id="login-password"
            label="Password"
            required
            error={errors.password}
          >
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              error={errors.password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            block
            loading={submitting}
            style={{ marginTop: '0.5rem' }}
          >
            Sign In to Portal
          </Button>
        </form>

        <div
          style={{
            marginTop: '1rem',
            textAlign: 'center',
            fontSize: '0.9rem',
          }}
        >
          New faculty or staff member?{' '}
          <Link to="/register" style={{ fontWeight: 700 }}>
            Create an Employee Account
          </Link>
        </div>

        <div className="auth-demo-box">
          <div style={{ fontWeight: 700, marginBottom: '0.4rem' }}>
            Quick Fill Demo Credentials (DCIT 26 Evaluation):
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                fillDemoCredentials('juan.delacruz@cvsu.edu.ph', 'Employee@12345')
              }
            >
              Fill Employee (Prof. Juan)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                fillDemoCredentials('admin@cvsu.edu.ph', 'Admin@12345')
              }
            >
              Fill Admin (Dean&apos;s Office)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
