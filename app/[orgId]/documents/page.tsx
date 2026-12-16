import Documents from '@/components/common/documents/documents';
import Header from '@/components/layout/headers/documents/header';
import MainLayout from '@/components/layout/main-layout';

export default function DocumentsPage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <Documents />
      </MainLayout>
   );
}
