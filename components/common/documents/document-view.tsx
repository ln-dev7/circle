'use client';

import {
   DocumentOutline,
   getOutlineItems,
} from '@/components/common/projects/details/document-outline';
import { ContentBlocks, InlineText } from '@/components/common/issues/details/content-blocks';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { shortTimeAgo } from '@/lib/time-ago';
import { getDocumentById, getDocumentContent } from '@/mock-data/documents';
import { Bot, FileText } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Single document page: title, "Updated x ago", highlighted callouts, the
 * rich ContentBlock body and the hoverable outline rail.
 */
export default function DocumentView({ docId }: { docId: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const doc = getDocumentById(docId);
   const scrollRef = useRef<HTMLDivElement>(null);
   const content = useMemo(() => (doc ? getDocumentContent(doc) : null), [doc]);
   const [updated, setUpdated] = useState('');
   useEffect(() => {
      if (doc) setUpdated(shortTimeAgo(doc.updatedAt));
   }, [doc]);

   if (!doc || !content) {
      return (
         <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
            <FileText className="size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">This document does not exist.</p>
            <Button size="sm" variant="secondary" asChild>
               <Link href={`/${orgId}/documents`}>Back to documents</Link>
            </Button>
         </div>
      );
   }

   return (
      <div className="relative h-full">
         <div ref={scrollRef} className="h-full overflow-y-auto">
            <div className="flex justify-end px-4 pt-3">
               <Button size="xs" variant="outline" className="rounded-full" asChild>
                  <Link href={`/${orgId}/agent`}>
                     <Bot className="size-3.5" /> Agent
                  </Link>
               </Button>
            </div>
            <article className="mx-auto max-w-3xl px-6 pb-24 pt-6">
               <h1 className="text-2xl font-semibold tracking-tight">{doc.name}</h1>
               <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Avatar className="size-4">
                     <AvatarImage src={doc.creator.avatarUrl} alt={doc.creator.name} />
                     <AvatarFallback className="text-[8px]">{doc.creator.name[0]}</AvatarFallback>
                  </Avatar>
                  <span>Updated {updated}</span>
               </div>

               <div className="mt-8 flex flex-col gap-4">
                  {content.callouts.map((callout, index) => (
                     <div
                        key={index}
                        className="border-l-2 border-muted-foreground/40 pl-4 text-[15px] leading-relaxed"
                     >
                        <InlineText text={callout} />
                     </div>
                  ))}
               </div>

               <hr className="my-8 border-border" />

               <ContentBlocks blocks={content.blocks} />
            </article>
         </div>
         <DocumentOutline items={getOutlineItems(content.blocks)} scrollRef={scrollRef} />
      </div>
   );
}
