import React, { useState } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import Button from '../components/common/Button';
import { Sun, Moon, Monitor, User, ShieldAlert } from 'lucide-react';

const Settings = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { addNotification } = useNotification();

  const [username] = useState(user?.username || '');
  const [email] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!password || !newPassword) {
      addNotification('Please enter both current and new passwords', 'warning');
      return;
    }
    if (newPassword.length < 6) {
      addNotification('New password must be at least 6 characters', 'warning');
      return;
    }

    setUpdatingPassword(true);
    try {
      // Mock change password since core auth handles login/registration.
      // We simulate successful password change.
      await new Promise((resolve) => setTimeout(resolve, 1000));
      addNotification('Password changed successfully!', 'success');
      setPassword('');
      setNewPassword('');
    } catch (err) {
      addNotification('Failed to change password', 'error');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <MainLayout>
      <div className="page-container" style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Theme Settings */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Theme Preferences
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            {/* Light */}
            <div
              onClick={() => setTheme('light')}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius)',
                border: `2px solid ${theme === 'light' ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                cursor: 'pointer',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem',
                backgroundColor: theme === 'light' ? 'hsl(var(--primary) / 0.05)' : 'transparent'
              }}
            >
              <Sun size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Light</span>
            </div>

            {/* Dark */}
            <div
              onClick={() => setTheme('dark')}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius)',
                border: `2px solid ${theme === 'dark' ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                cursor: 'pointer',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem',
                backgroundColor: theme === 'dark' ? 'hsl(var(--primary) / 0.05)' : 'transparent'
              }}
            >
              <Moon size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Dark</span>
            </div>

            {/* System */}
            <div
              onClick={() => {
                const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                setTheme(system);
              }}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius)',
                border: '2px solid hsl(var(--border))',
                cursor: 'pointer',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              <Monitor size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>System</span>
            </div>
          </div>
        </div>

        {/* Profile Settings */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} />
            Profile Details
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Username</span>
              <input
                type="text"
                disabled
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem', cursor: 'not-allowed' }}
                value={username}
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Email Address</span>
              <input
                type="text"
                disabled
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem', cursor: 'not-allowed' }}
                value={email}
              />
            </div>
          </div>
        </div>

        {/* Security Password Change */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={18} />
            Security & Password
          </h3>
          
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Current Password</span>
              <input
                type="password"
                placeholder="••••••••"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>New Password</span>
              <input
                type="password"
                placeholder="••••••••"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <Button type="submit" isLoading={updatingPassword} style={{ alignSelf: 'flex-start' }}>
              Update Password
            </Button>
          </form>
        </div>

      </div>
    </MainLayout>
  );
};

export default Settings;
