import React from 'react';

const Spinner = ({ size = 'medium', color = 'primary' }) => {
  const getSizeStyle = () => {
    switch (size) {
      case 'small': return { width: '1.25rem', height: '1.25rem', borderWidth: '2px' };
      case 'large': return { width: '3rem', height: '3rem', borderWidth: '4px' };
      case 'medium':
      default:
        return { width: '2rem', height: '2rem', borderWidth: '3px' };
    }
  };

  const getColorHex = () => {
    return color === 'white' ? '#fff' : 'hsl(var(--primary))';
  };

  const spinnerStyle = {
    ...getSizeStyle(),
    borderStyle: 'solid',
    borderColor: `${getColorHex()} transparent transparent transparent`,
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  };

  return (
    <>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
      <div style={spinnerStyle} />
    </>
  );
};

export default Spinner;
