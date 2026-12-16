import Workbench from '@/components/common/workbench/workbench';
import Header from '@/components/layout/headers/workbench/header';
import MainLayout from '@/components/layout/main-layout';

export default function WorkbenchPage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <Workbench />
      </MainLayout>
   );
}
