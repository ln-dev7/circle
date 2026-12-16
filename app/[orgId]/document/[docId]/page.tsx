import DocumentView from '@/components/common/documents/document-view';
import Header from '@/components/layout/headers/document/header';
import MainLayout from '@/components/layout/main-layout';

export default async function DocumentPage({ params }: { params: Promise<{ docId: string }> }) {
   const { docId } = await params;
   return (
      <MainLayout header={<Header docId={docId} />} headersNumber={1}>
         <DocumentView docId={docId} />
      </MainLayout>
   );
}
