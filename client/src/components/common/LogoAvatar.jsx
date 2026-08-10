import React, { useState } from 'react';

const LogoAvatar = ({ logo, title, size = 32 }) => {
  const [imgError, setImgError] = useState(!logo);

  // Generate a consistent HSL color based on title hash
  const generateColor = (str) => {
    let hash = 0;
    for (let i = 0; i < (str || '').length; i++) {
      hash = (str || '').charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash % 360);
    return `hsl(${h}, 60%, 45%)`;
  };

  if (imgError || !logo) {
    const firstChar = title ? title.charAt(0).toUpperCase() : '?';
    const bgColor = generateColor(title);
    
    return (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: size <= 16 ? '2px' : '4px',
          backgroundColor: bgColor,
          color: '#fff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          fontSize: `${size * 0.5}px`,
          userSelect: 'none',
          flexShrink: 0
        }}
      >
        {firstChar}
      </div>
    );
  }

  return (
    <img
      src={logo}
      alt=""
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size <= 16 ? '2px' : '4px',
        objectFit: 'contain',
        backgroundColor: '#fff',
        border: '1px solid hsl(var(--border))',
        flexShrink: 0
      }}
      onError={() => setImgError(true)}
    />
  );
};

export default LogoAvatar;
