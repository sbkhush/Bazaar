import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert, LogOut, Loader2, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';

export const RestrictedAccessPage: React.FC = () => {
  const { currentUser, loading, isBlocked, assignedShops, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6 gap-2 text-xs text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#065F46]" /> Checking access status...
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const allSuspended =
    assignedShops.length > 0 &&
    assignedShops.every((s) => (s.shopStatus || s.status) === 'suspended');

  if (!isBlocked && !allSuspended) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-rose-200 rounded-2xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo variant="full" tone="dark" size="sm" />
        </div>
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-slate-900">
            {isBlocked ? 'Account Access Suspended' : 'Store Workspace Suspended'}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isBlocked
              ? `Access for ${currentUser.email} has been restricted by SB Khush platform administration. Contact support if you believe this is an error.`
              : `All stores assigned to ${currentUser.email} are currently suspended by platform administration. Your store records remain safely preserved—please contact SB Khush Support to reactivate.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => logout().then(() => navigate('/login'))}
            className="flex-1 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
          <Link
            to="/"
            className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" /> Platform Home
          </Link>
        </div>
      </div>
    </div>
  );
};
