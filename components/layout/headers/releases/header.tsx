'use client';

import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { getReleaseById, releasePipeline } from '@/mock-data/releases';
import { Bot, ChevronRight, MoreHorizontal, Star } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

/** Releases breadcrumb header; pass a `releaseId` on a single release page. */
export default function Header({ releaseId }: { releaseId?: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const [starred, setStarred] = useState(false);
   const release = releaseId ? getReleaseById(releaseId) : undefined;

   return (
      <div className="w-full flex justify-between items-center border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-1.5 text-sm min-w-0">
            <SidebarTrigger />
            <Link
               href={`/${orgId}/releases`}
               className="text-muted-foreground hover:text-foreground"
            >
               Releases
            </Link>
            <ChevronRight className="size-3.5 text-muted-foreground" />
            {release ? (
               <>
                  <Link
                     href={`/${orgId}/releases`}
                     className="text-muted-foreground hover:text-foreground"
                  >
                     {releasePipeline}
                  </Link>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                  <span className="font-medium font-mono">{release.version}</span>
               </>
            ) : (
               <span className="font-medium">{releasePipeline}</span>
            )}
            <button
               onClick={() => setStarred((value) => !value)}
               className="rounded p-1 hover:bg-accent"
               aria-label="Favorite"
            >
               <Star
                  className={cn(
                     'size-3.5',
                     starred ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                  )}
               />
            </button>
            <Button size="xs" variant="ghost" aria-label="More">
               <MoreHorizontal className="size-4" />
            </Button>
         </div>
         <Button size="xs" variant="outline" className="rounded-full" asChild>
            <Link href={`/${orgId}/agent`}>
               <Bot className="size-3.5" /> Agent
            </Link>
         </Button>
      </div>
   );
}
