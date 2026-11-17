import React from 'react';

export default function PageContainer({ children }) {
  return (
    <main id="main-content" className="page-main" tabIndex={-1}>
      {children}
    </main>
  );
}
