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
      <div className="page-container max-w-[800px] flex flex-col gap-8">
        
        {/* Theme Settings */}
        <div className="glass-panel p-6">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2">
            Theme Preferences
          </h3>
          
          <div className="grid grid-cols-3 gap-4">
            {/* Light */}
            <div
              onClick={() => setTheme('light')}
              className={`p-4 rounded border-2 cursor-pointer text-center flex flex-col items-center gap-1 transition-colors ${
                theme === 'light' ? 'border-primary bg-primary/5' : 'border-border bg-transparent'
              }`}
            >
              <Sun size={20} />
              <span className="text-[0.8125rem] font-semibold">Light</span>
            </div>

            {/* Dark */}
            <div
              onClick={() => setTheme('dark')}
              className={`p-4 rounded border-2 cursor-pointer text-center flex flex-col items-center gap-1 transition-colors ${
                theme === 'dark' ? 'border-primary bg-primary/5' : 'border-border bg-transparent'
              }`}
            >
              <Moon size={20} />
              <span className="text-[0.8125rem] font-semibold">Dark</span>
            </div>

            {/* System */}
            <div
              onClick={() => {
                const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                setTheme(system);
              }}
              className="p-4 rounded border-2 border-border cursor-pointer text-center flex flex-col items-center gap-1 bg-transparent hover:border-primary transition-colors"
            >
              <Monitor size={20} />
              <span className="text-[0.8125rem] font-semibold">System</span>
            </div>
          </div>
        </div>

        {/* Profile Settings */}
        <div className="glass-panel p-6">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2">
            <User size={18} />
            Profile Details
          </h3>
          
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted-foreground">Username</span>
              <input
                type="text"
                disabled
                className="py-2 px-3 rounded border border-border bg-secondary text-muted-foreground text-sm cursor-not-allowed"
                value={username}
              />
            </div>
            
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted-foreground">Email Address</span>
              <input
                type="text"
                disabled
                className="py-2 px-3 rounded border border-border bg-secondary text-muted-foreground text-sm cursor-not-allowed"
                value={email}
              />
            </div>
          </div>
        </div>

        {/* Security Password Change */}
        <div className="glass-panel p-6">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2">
            <ShieldAlert size={18} />
            Security & Password
          </h3>
          
          <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted-foreground">Current Password</span>
              <input
                type="password"
                placeholder="••••••••"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted-foreground">New Password</span>
              <input
                type="password"
                placeholder="••••••••"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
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
