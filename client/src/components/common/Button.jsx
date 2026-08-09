import React from 'react';
import Spinner from './Spinner';

const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'medium',
  disabled = false,
  isLoading = false,
  style = {}
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          backgroundColor: 'hsl(var(--secondary))',
          color: 'hsl(var(--secondary-foreground))',
          border: '1px solid hsl(var(--border))'
        };
      case 'danger':
        return {
          backgroundColor: 'hsl(var(--destructive))',
          color: '#fff',
          border: 'none'
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'hsl(var(--foreground))',
          border: '1px solid hsl(var(--border))'
        };
      case 'primary':
      default:
        return {
          backgroundColor: 'hsl(var(--primary))',
          color: '#fff',
          border: 'none'
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return { padding: '0.375rem 0.75rem', fontSize: '0.8125rem' };
      case 'large':
        return { padding: '0.75rem 1.5rem', fontSize: '1rem' };
      case 'medium':
      default:
        return { padding: '0.5rem 1.25rem', fontSize: '0.875rem' };
    }
  };

  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--radius)',
    fontWeight: '600',
    cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    opacity: disabled || isLoading ? 0.65 : 1,
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
    outline: 'none',
    gap: '0.5rem',
    ...getVariantStyles(),
    ...getSizeStyles(),
    ...style
  };

  return (
    <button
      type={type}
      style={baseStyle}
      onClick={disabled || isLoading ? undefined : onClick}
      disabled={disabled || isLoading}
    >
      {isLoading && <Spinner size="small" color={variant === 'primary' || variant === 'danger' ? 'white' : 'primary'} />}
      {children}
    </button>
  );
};

export default Button;
