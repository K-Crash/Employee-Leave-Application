import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageContainer from '../components/layout/PageContainer';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const homePath = !user
    ? '/login'
    : user.role === 'admin'
    ? '/admin'
    : '/dashboard';

  return (
    <PageContainer>
      <div className="state-box state-box--error" style={{ padding: '3.5rem 1.5rem' }}>
        <div
          style={{
            fontSize: '3rem',
            fontWeight: 900,
            color: 'var(--danger)',
            marginBottom: '0.5rem',
          }}
        >
          403
        </div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
          Access Forbidden
        </h1>
        <p style={{ maxWidth: '520px', margin: '0 auto 1.5rem auto' }}>
          Your account role (<strong>{user ? user.role : 'guest'}</strong>) does
          not have permission to view this page. Role-Based Access Control is
          strictly enforced.
        </p>
        <Link to={homePath} className="btn btn--primary">
          Return to Authorized Dashboard
        </Link>
      </div>
    </PageContainer>
  );
}
