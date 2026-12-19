import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
      <div className="mx-auto max-w-[520px] space-y-8">
        <h1 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[#1D1D1F]">Account</h1>

        <div className="space-y-5 rounded-[18px] border border-[#E5E5EA] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div>
            <p className="text-[12px] font-medium text-[#6E6E73]">Name</p>
            <p className="mt-0.5 text-[15px] font-medium text-[#1D1D1F]">{user?.fullName}</p>
          </div>
          <div className="border-t border-[#E5E5EA] pt-4">
            <p className="text-[12px] font-medium text-[#6E6E73]">Email</p>
            <p className="mt-0.5 text-[15px] text-[#1D1D1F]">{user?.email}</p>
          </div>
          <div className="flex items-center gap-6 border-t border-[#E5E5EA] pt-4">
            <div>
              <p className="mb-1 text-[12px] font-medium text-[#6E6E73]">Role</p>
              <Badge tone="info">{user?.role}</Badge>
            </div>
            <div>
              <p className="mb-1 text-[12px] font-medium text-[#6E6E73]">Status</p>
              <Badge tone={user?.accountStatus === 'active' ? 'success' : 'neutral'}>
                {user?.accountStatus}
              </Badge>
            </div>
          </div>
          <div className="border-t border-[#E5E5EA] pt-4">
            <Button variant="outline" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
