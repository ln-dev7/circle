import AutomationDetails from '@/components/common/automations/automation-details';
import Header from '@/components/layout/headers/automation/header';
import MainLayout from '@/components/layout/main-layout';

export default async function AutomationPage({
   params,
}: {
   params: Promise<{ automationId: string }>;
}) {
   const { automationId } = await params;
   return (
      <MainLayout header={<Header automationId={automationId} />} headersNumber={1}>
         <AutomationDetails automationId={automationId} />
      </MainLayout>
   );
}
