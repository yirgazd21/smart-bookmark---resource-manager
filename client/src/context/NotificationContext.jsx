import React, { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addNotification = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto dismiss after 4 seconds
    setTimeout(() => {
      removeNotification(id);
    }, 4000);
  }, []);

  const removeNotification = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // UI Toast Styling helpers
  const getToastColors = (type) => {
    switch (type) {
      case 'success':
        return { background: 'hsl(142.1 76.2% 36.3%)', color: '#fff' };
      case 'error':
        return { background: 'hsl(0 84.2% 60.2%)', color: '#fff' };
      case 'warning':
        return { background: 'hsl(38 92% 50%)', color: '#fff' };
      case 'info':
      default:
        return { background: 'hsl(221.2 83.2% 53.3%)', color: '#fff' };
    }
  };

  return (
    <NotificationContext.Provider value={{ addNotification, removeNotification }}>
      {children}
      <div className="toast-container">
        {toasts.map((toast) => {
          const colors = getToastColors(toast.type);
          return (
            <div
              key={toast.id}
              className="toast"
              style={{ backgroundColor: colors.background, color: colors.color }}
              onClick={() => removeNotification(toast.id)}
            >
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
