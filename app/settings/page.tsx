import { AppShell } from '@/components/AppShell';
import { SettingsView } from '@/components/SettingsView';

export default function SettingsPage() {
  return (
    <AppShell title="Settings">
      <SettingsView />
    </AppShell>
  );
}
