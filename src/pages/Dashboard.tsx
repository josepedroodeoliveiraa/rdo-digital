import { AppLayout } from '@/components/layout/AppLayout';
import { PipelineOverview } from '@/components/dashboard/PipelineOverview';
import { AlertsPreview } from '@/components/dashboard/AlertsPreview';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { RecentRDOs } from '@/components/dashboard/RecentRDOs';

export default function Dashboard() {
  return (
    <AppLayout title="RDO Digital">
      <div className="animate-fade-in">
        <QuickActions />
        <AlertsPreview />
        <PipelineOverview />
        <RecentRDOs />
      </div>
    </AppLayout>
  );
}
