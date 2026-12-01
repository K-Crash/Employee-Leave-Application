import React, { useState } from 'react';

export default function CvsuSeal({ size = 44, className = '' }) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src="/cvsu-logo.png"
        alt="Cavite State University Official Seal"
        width={size}
        height={size}
        className={className}
        style={{ objectFit: 'contain' }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Cavite State University Shield"
    >
      <defs>
        <linearGradient id="cvsuShieldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0a7a38" />
          <stop offset="100%" stopColor="#053b1c" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 L56 14 V30 C56 46 45 55 32 60 C19 55 8 46 8 30 V14 Z"
        fill="url(#cvsuShieldGrad)"
        stroke="#f2b705"
        strokeWidth="3"
      />
      <polygon points="32,13 47,38 17,38" fill="#f2b705" opacity="0.95" />
      <text
        x="32"
        y="50"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Merriweather, Georgia, serif"
        fontWeight="bold"
        fontSize="9"
      >
        1906
      </text>
    </svg>
  );
}
