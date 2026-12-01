import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertCircle, RotateCw } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-[#FAFAFA]">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

export default function ProtectedRoute({ fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { isAuthenticated, isLoadingAuth, authChecked, authError, checkUserAuth, checkAppState } = useAuth();

  useEffect(() => {
    if (!authChecked && !isLoadingAuth) {
      checkUserAuth();
    }
  }, [authChecked, isLoadingAuth, checkUserAuth]);

  if (isLoadingAuth || !authChecked) {
    return fallback;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    if (authError.type === 'backend_unavailable') {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAFAFA] px-4">
          <div className="w-full max-w-md rounded-2xl border border-black/[0.08] bg-white p-6 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
              <AlertCircle size={20} strokeWidth={1.5} />
            </div>
            <h1 className="text-lg font-medium text-[#171717]">Backend unavailable</h1>
            <p className="mt-1.5 text-sm text-[#525252]">
              {authError.message || 'Cannot connect to the CRM backend server.'}
            </p>
            <Button onClick={checkAppState} className="mt-5 gap-2">
              <RotateCw size={15} strokeWidth={1.5} /> Retry connection
            </Button>
          </div>
        </div>
      );
    }
    return unauthenticatedElement;
  }

  if (!isAuthenticated) {
    return unauthenticatedElement;
  }

  return <Outlet />;
}
