import LeaveDashboard from '@/components/LeaveDashboard';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Leave Management</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage employee leave requests, view team availability, and analyze leave trends.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex h-64 items-center justify-center rounded-xl border bg-card">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Loading dashboard...</p>
            </div>
          </div>
        }
      >
        <LeaveDashboard />
      </Suspense>
    </div>
  );
}