import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const { login, loginWithGoogle, user } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleCredentialResponse = async (response) => {
    setLoading(true);
    setError('');
    try {
      const data = await loginWithGoogle(response.credential);
      addNotification('Logged in with Google successfully!', 'success');
      const from = location.state?.from?.pathname || (data?.user?.role === 'ADMIN' ? '/admin' : '/dashboard');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Google Sign-in failed. Please try again.');
      addNotification('Google Sign-in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (user.role === 'USER' && window.location.pathname === '/admin/login') {
        return;
      }
      const from = location.state?.from?.pathname || (user.role === 'ADMIN' ? '/admin' : '/dashboard');
      navigate(from, { replace: true });
    }
  }, [user, navigate, location]);

  useEffect(() => {
    const initGoogle = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          // Dev client ID (works out-of-the-box or can be overridden)
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || "704875322971-your-google-client-id.apps.googleusercontent.com",
          callback: handleGoogleCredentialResponse
        });
        window.google.accounts.id.renderButton(
          document.getElementById("google-signin-btn"),
          { theme: "outline", size: "large", width: 336 }
        );
      }
    };

    if (window.google) {
      initGoogle();
    } else {
      const interval = setInterval(() => {
        if (window.google) {
          initGoogle();
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await login(email, password);
      addNotification('Logged in successfully!', 'success');
      const from = location.state?.from?.pathname || (data?.user?.role === 'ADMIN' ? '/admin' : '/dashboard');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
      addNotification('Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-[400px] p-10 bg-card border border-border rounded shadow-lg">
        <div className="text-center mb-8">
          <h2 className="text-[1.75rem] font-extrabold text-primary mb-2 tracking-tight">SmartBookmark</h2>
          <p className="text-sm text-muted-foreground">Sign in to manage your web resources</p>
        </div>

        {error && (
          <div className="py-3 px-4 rounded bg-destructive/10 text-destructive text-[0.8125rem] font-medium mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-5 flex flex-col gap-1.5">
            <label htmlFor="email" className="text-[0.8125rem] font-semibold text-muted-foreground">Username or Email</label>
            <input
              id="email"
              type="text"
              className="py-2.5 px-3.5 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. johndoe or john@example.com"
            />
          </div>

          <div className="mb-5 flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="password" className="text-[0.8125rem] font-semibold text-muted-foreground">Password</label>
              <Link to="/forgot-password" className="text-[0.75rem] text-primary font-semibold">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="py-2.5 pl-3.5 pr-10 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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

          <Button type="submit" isLoading={loading} style={{ width: '100%', marginTop: '0.5rem' }}>
            Sign In
          </Button>

          {/* Social Divider */}
          <div className="flex items-center gap-2 my-5 text-muted-foreground text-[0.75rem]">
            <div className="flex-1 h-[1px] bg-border"></div>
            <span>OR</span>
            <div className="flex-1 h-[1px] bg-border"></div>
          </div>

          {/* Google Sign-in Container */}
          <div className="flex justify-center">
            <div id="google-signin-btn" className="w-full flex justify-center"></div>
          </div>
        </form>

        <div className="text-center mt-6 text-[0.8125rem] text-muted-foreground">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary font-semibold">
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
