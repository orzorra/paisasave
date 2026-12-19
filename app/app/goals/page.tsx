import { AppShell } from '@/components/AppShell';
import { GoalsView } from '@/components/GoalsView';

export default function GoalsPage() {
  return (
    <AppShell title="Goals">
      <GoalsView />
    </AppShell>
  );
}
