import { Clock, FileQuestion, ShieldAlert } from 'lucide-react';
import { TopNav } from '../components/layout/TopNav';
import { Footer } from '../components/layout/Footer';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';

function MinimalShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7]">
      <TopNav minimal />
      <main id="main-content" className="mx-auto flex w-full max-w-[480px] flex-1 items-center px-4 py-12">
        <div className="w-full">{children}</div>
      </main>
      <Footer />
    </div>
  );
}

export function PendingApprovalPage() {
  return (
    <MinimalShell>
      <EmptyState
        icon={Clock}
        title="Pending approval"
        description="Your teacher account is waiting for approval."
        action={<Button to="/">Back to Sign in</Button>}
      />
    </MinimalShell>
  );
}

export function ForbiddenPage() {
  return (
    <MinimalShell>
      <EmptyState
        icon={ShieldAlert}
        title="Access denied"
        action={<Button to="/resources">Library</Button>}
      />
    </MinimalShell>
  );
}

export function NotFoundPage() {
  return (
    <MinimalShell>
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        action={<Button to="/">Sign in</Button>}
      />
    </MinimalShell>
  );
}
