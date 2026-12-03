import React, { useState } from 'react';

export default function EmployeePicture({ src, size, label = 'Profile picture' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const dimensions = { width: size, height: size };

  if (!src || src === failedSrc) {
    return (
      <span
        className="d-inline-flex flex-shrink-0 align-items-center justify-content-center rounded bg-body-secondary text-body-secondary text-center small"
        style={dimensions}
        role="img"
        aria-label="No profile picture"
      >
        {size > 48 ? 'No photo' : '—'}
      </span>
    );
  }

  return (
    <img
      className="rounded object-fit-cover flex-shrink-0"
      src={src}
      width={size}
      height={size}
      alt={label}
      onError={() => setFailedSrc(src)}
    />
  );
}
