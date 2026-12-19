import { Suspense } from 'react';
import { AppShell } from '@/components/AppShell';
import { BudgetsView } from '@/components/BudgetsView';

export default function BudgetsPage() {
  return (
    <AppShell title="Budgets">
      <Suspense fallback={null}>
        <BudgetsView />
      </Suspense>
    </AppShell>
  );
}
