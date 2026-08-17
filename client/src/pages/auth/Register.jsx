import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import Button from '../../components/common/Button';
import { Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const { register, loginWithGoogle, user } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState({});
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      if (res.ok) {
        const json = await res.json();
        // Remove "other" to keep interests list clean and structured
        setCategories(json.data.filter((c) => c.slug !== 'other'));
      }
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  };

  const handleGoogleCredentialResponse = async (response) => {
    setLoading(true);
    setError('');
    try {
      const data = await loginWithGoogle(response.credential);
      addNotification('Registration completed with Google!', 'success');
      if (data && data.user && data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Google Sign-up failed. Please try again.');
      addNotification('Google Sign-in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, navigate]);

  useEffect(() => {
    const initGoogle = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || "704875322971-your-google-client-id.apps.googleusercontent.com",
          callback: handleGoogleCredentialResponse
        });
        window.google.accounts.id.renderButton(
          document.getElementById("google-signup-btn"),
          { theme: "outline", size: "large", width: 356 }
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

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleToggleCategory = (id) => {
    setSelectedCategoryIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const preferenceIds = Object.keys(selectedCategoryIds).filter((id) => selectedCategoryIds[id]);
      await register(username, email, password, preferenceIds);
      addNotification('Registration successful! Welcome.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
      addNotification('Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div className="w-full max-w-[420px] p-10 bg-card border border-border rounded shadow-lg">
        <div className="text-center mb-8">
          <h2 className="text-[1.75rem] font-extrabold text-primary mb-2 tracking-tight">SmartBookmark</h2>
          <p className="text-sm text-muted-foreground">Create an account to start managing bookmarks</p>
        </div>

        {error && (
          <div className="py-3 px-4 rounded bg-destructive/10 text-destructive text-[0.8125rem] font-medium mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-5 flex flex-col gap-1.5">
            <label htmlFor="username" className="text-[0.8125rem] font-semibold text-muted-foreground">Username</label>
            <input
              id="username"
              type="text"
              className="py-2.5 px-3.5 rounded border border-border bg-transparent text-foreground text-sm outline-none w-full transition-colors focus:border-primary"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. johndoe"
              required
            />
          </div>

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

          <div className="mb-5 flex flex-col gap-1.5">
            <label htmlFor="password" className="text-[0.8125rem] font-semibold text-muted-foreground">Password</label>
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

          {/* Interests Checklist Section */}
          {categories.length > 0 && (
            <div className="mb-5 flex flex-col gap-1.5">
              <label className="text-[0.8125rem] font-semibold text-muted-foreground">Select your Topics of Interest</label>
              <div className="max-h-[130px] overflow-y-auto border border-border rounded p-2.5 grid grid-cols-2 gap-2 mt-0.5">
                {categories.map((c) => (
                  <label
                    key={c._id}
                    className="flex items-center gap-2 text-xs cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedCategoryIds[c._id]}
                      onChange={() => handleToggleCategory(c._id)}
                      className="cursor-pointer"
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <Button type="submit" isLoading={loading} style={{ width: '100%', marginTop: '0.75rem' }}>
            Sign Up
          </Button>

          {/* Social Divider */}
          <div className="flex items-center gap-2 my-5 text-muted-foreground text-[0.75rem]">
            <div className="flex-1 h-[1px] bg-border"></div>
            <span>OR</span>
            <div className="flex-1 h-[1px] bg-border"></div>
          </div>

          {/* Google Sign-in Container */}
          <div className="flex justify-center">
            <div id="google-signup-btn" className="w-full flex justify-center"></div>
          </div>
        </form>

        <div className="text-center mt-6 text-[0.8125rem] text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
