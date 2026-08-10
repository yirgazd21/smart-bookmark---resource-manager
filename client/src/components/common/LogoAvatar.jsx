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
        className="inline-flex items-center justify-center font-bold text-white select-none shrink-0"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          fontSize: `${size * 0.5}px`,
          borderRadius: size <= 16 ? '2px' : '4px',
          backgroundColor: bgColor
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
      className="object-contain bg-white border border-border shrink-0"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size <= 16 ? '2px' : '4px'
      }}
      onError={() => setImgError(true)}
    />
  );
};

export default LogoAvatar;
