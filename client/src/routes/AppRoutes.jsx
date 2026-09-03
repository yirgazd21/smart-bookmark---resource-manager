import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute, { AdminRoute } from './ProtectedRoute';

// Import Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import Dashboard from '../pages/Dashboard';
import Explore from '../pages/Explore';
import Bookmarks from '../pages/Bookmarks';
import Favorites from '../pages/Favorites';
import Collections from '../pages/Collections';
import Search from '../pages/Search';
import ImportBookmarks from '../pages/ImportBookmarks';
import ExportBookmarks from '../pages/ExportBookmarks';
import Settings from '../pages/Settings';
import AdminDashboard from '../pages/admin/AdminDashboard';
import LinkHealth from '../pages/LinkHealth';
import SharedCollection from '../pages/SharedCollection';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Navigate to="/explore" replace />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/shared/:identifier" element={<SharedCollection />} />

      {/* Authenticated Pages */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/bookmarks" element={<Bookmarks />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/search" element={<Search />} />
        <Route path="/import" element={<ImportBookmarks />} />
        <Route path="/export" element={<ExportBookmarks />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/health" element={<LinkHealth />} />
      </Route>

      {/* Admin Protected Pages */}
      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      {/* Redirect wildcards */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRoutes;
