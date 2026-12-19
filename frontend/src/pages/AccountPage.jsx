import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';

export function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <WorkspaceLayout>
      <div className="mx-auto max-w-[520px] space-y-6">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-[#1D1D1F]">Account</h1>

        <div className="apple-surface divide-y divide-[#E5E5EA] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-[14px] text-[#6E6E73]">Name</span>
            <span className="truncate text-[15px] font-medium text-[#1D1D1F]">{user?.fullName}</span>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-[14px] text-[#6E6E73]">Email</span>
            <span className="truncate text-[15px] text-[#1D1D1F]">{user?.email}</span>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-[14px] text-[#6E6E73]">Role</span>
            <Badge tone="neutral">{user?.role}</Badge>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-[14px] text-[#6E6E73]">Status</span>
            <Badge tone={user?.accountStatus === 'active' ? 'success' : 'neutral'}>
              {user?.accountStatus}
            </Badge>
          </div>
        </div>

        <div className="apple-surface overflow-hidden">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full px-5 py-3.5 text-center text-[15px] font-medium text-[#FF3B30] transition-colors hover:bg-black/[0.025]"
          >
            Sign out
          </button>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
