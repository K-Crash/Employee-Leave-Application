import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageContainer from '../components/layout/PageContainer';

export default function NotFoundPage() {
  const { user } = useAuth();
  const homePath = !user
    ? '/login'
    : user.role === 'admin'
    ? '/admin'
    : '/dashboard';

  return (
    <PageContainer>
      <div className="state-box" style={{ padding: '3.5rem 1.5rem' }}>
        <div
          style={{
            fontSize: '3rem',
            fontWeight: 900,
            color: 'var(--cvsu-green-800)',
            marginBottom: '0.5rem',
          }}
        >
          404
        </div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
          Page Not Found
        </h1>
        <p className="text-muted" style={{ maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
          The page or leave record you requested could not be found in the
          Cavite State University Leave Application System.
        </p>
        <Link to={homePath} className="btn btn--primary">
          Return to Home Dashboard
        </Link>
      </div>
    </PageContainer>
  );
}
