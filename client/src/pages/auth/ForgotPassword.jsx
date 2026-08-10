import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';

const ForgotPassword = () => {
  const { addNotification } = useNotification();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/forgot-password', {
        email: email.toLowerCase().trim()
      });

      if (res.ok) {
        setSuccess(true);
        addNotification('Recovery link sent to email!', 'success');
      } else {
        const json = await res.json();
        setError(json.message || 'Failed to send recovery link.');
        addNotification('Failed to send recovery link', 'error');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure. Please try again.');
      addNotification('Connection failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-[400px] p-10 bg-card border border-border rounded shadow-lg">
        <div className="text-center mb-8">
          <h2 className="text-[1.75rem] font-extrabold text-primary mb-2 tracking-tight">Reset Password</h2>
          <p className="text-sm text-muted-foreground">Enter your email to receive a recovery link</p>
        </div>

        {error && (
          <div className="py-3 px-4 rounded bg-destructive/10 text-destructive text-[0.8125rem] font-medium mb-5">
            {error}
          </div>
        )}

        {success ? (
          <div className="flex flex-col gap-6 text-center">
            <div className="p-4 rounded bg-success/10 text-success text-sm font-medium leading-relaxed">
              If that email is registered, we have sent a password recovery link. Please check your inbox (and check the server console in development mode).
            </div>
            <Link to="/login" className="text-primary font-semibold text-sm underline">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-5 flex flex-col gap-1.5">
              <label htmlFor="email" className="text-[0.8125rem] font-semibold text-muted-foreground">Email Address</label>
              <input
                id="email"
                type="email"
                className="py-2.5 px-3.5 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. john@example.com"
                required
              />
            </div>

            <Button type="submit" isLoading={loading} style={{ width: '100%', marginTop: '0.5rem' }}>
              Send Recovery Link
            </Button>

            <div className="text-center mt-6 text-[0.8125rem] text-muted-foreground">
              Remember your password?{' '}
              <Link to="/login" className="text-primary font-semibold">
                Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
