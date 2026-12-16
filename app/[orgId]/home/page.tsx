import WorkspaceHome from '@/components/common/home/workspace-home';
import Header from '@/components/layout/headers/home/header';
import MainLayout from '@/components/layout/main-layout';

export default function HomePage() {
   return (
      <MainLayout header={<Header />} headersNumber={1}>
         <WorkspaceHome />
      </MainLayout>
   );
}
