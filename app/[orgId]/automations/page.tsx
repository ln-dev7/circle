import Automations from '@/components/common/automations/automations';
import Header from '@/components/layout/headers/automations/header';
import MainLayout from '@/components/layout/main-layout';

export default function AutomationsPage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <Automations />
      </MainLayout>
   );
}
