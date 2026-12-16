import ReleaseDetails from '@/components/common/releases/release-details';
import Header from '@/components/layout/headers/releases/header';
import MainLayout from '@/components/layout/main-layout';

export default async function ReleasePage({ params }: { params: Promise<{ releaseId: string }> }) {
   const { releaseId } = await params;
   return (
      <MainLayout header={<Header releaseId={releaseId} />} headersNumber={1}>
         <ReleaseDetails releaseId={releaseId} />
      </MainLayout>
   );
}
