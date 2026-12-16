import Pulse from '@/components/common/pulse/pulse';
import Header from '@/components/layout/headers/pulse/header';
import MainLayout from '@/components/layout/main-layout';

export default function PulsePage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <Pulse />
      </MainLayout>
   );
}
