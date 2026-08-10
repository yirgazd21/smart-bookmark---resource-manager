import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import { Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || !confirmPassword) return;

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Token is missing. Please use a valid reset link.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.post(`/api/auth/reset-password/${token}`, {
        password
      });

      if (res.ok) {
        setSuccess(true);
        addNotification('Password reset successfully! Please sign in.', 'success');
        setTimeout(() => navigate('/login'), 3000);
      } else {
        const json = await res.json();
        setError(json.message || 'Failed to reset password. The link may have expired.');
        addNotification('Password reset failed', 'error');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failed. Please try again.');
      addNotification('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-[400px] p-10 bg-card border border-border rounded shadow-lg">
        <div className="text-center mb-8">
          <h2 className="text-[1.75rem] font-extrabold text-primary mb-2 tracking-tight">New Password</h2>
          <p className="text-sm text-muted-foreground">Choose a secure password for your account</p>
        </div>

        {error && (
          <div className="py-3 px-4 rounded bg-destructive/10 text-destructive text-[0.8125rem] font-medium mb-5">
            {error}
          </div>
        )}

        {success ? (
          <div className="p-4 rounded bg-success/10 text-success text-sm font-medium text-center leading-relaxed">
            Password reset successful! Redirecting you to login...
          </div>
        ) : !token ? (
          <div className="text-center text-muted-foreground text-sm">
            <p className="mb-4">No password recovery token was found. Please request a new link.</p>
            <Link to="/forgot-password" className="text-primary font-semibold underline">
              Request Recovery Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-5 flex flex-col gap-1.5">
              <label htmlFor="password" className="text-[0.8125rem] font-semibold text-muted-foreground">New Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="py-2.5 pl-3.5 pr-10 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-muted-foreground flex items-center p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="mb-5 flex flex-col gap-1.5">
              <label htmlFor="confirmPassword" className="text-[0.8125rem] font-semibold text-muted-foreground">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                className="py-2.5 px-3.5 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <Button type="submit" isLoading={loading} style={{ width: '100%', marginTop: '0.5rem' }}>
              Update Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
