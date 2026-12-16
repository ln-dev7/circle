import Releases from '@/components/common/releases/releases';
import Header from '@/components/layout/headers/releases/header';
import MainLayout from '@/components/layout/main-layout';

export default function ReleasesPage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <Releases />
      </MainLayout>
   );
}
