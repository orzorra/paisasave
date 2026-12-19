import { AppShell } from '@/components/AppShell';
import { TodayDashboard } from '@/components/TodayDashboard';

export default function TodayPage() {
  return (
    <AppShell title="Today">
      <TodayDashboard />
    </AppShell>
  );
}
