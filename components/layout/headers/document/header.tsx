'use client';

import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { getDocumentById } from '@/mock-data/documents';
import { useDocumentsStore } from '@/store/documents-store';
import { Bell, ChevronRight, FileText, Link2, MoreHorizontal, Share, Star } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';

export default function Header({ docId }: { docId: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const doc = getDocumentById(docId);
   const { favoriteIds, toggleFavorite } = useDocumentsStore();
   const favorite = favoriteIds.includes(docId);

   const copyLink = async () => {
      try {
         await navigator.clipboard.writeText(window.location.href);
         toast.success('Document link copied to clipboard');
      } catch {
         toast.error('Could not access the clipboard');
      }
   };

   return (
      <div className="w-full flex justify-between items-center border-b py-1.5 px-6 h-10 gap-3">
         <div className="flex items-center gap-1.5 min-w-0 text-sm">
            <SidebarTrigger />
            <Link
               href={`/${orgId}/documents`}
               className="hidden sm:flex items-center gap-1.5 text-muted-foreground hover:text-foreground truncate"
            >
               <span>{doc?.folderIcon}</span>
               <span className="truncate max-w-56">{doc?.folderName ?? 'Documents'}</span>
            </Link>
            <ChevronRight className="hidden sm:block size-3.5 text-muted-foreground shrink-0" />
            <FileText className="size-4 text-muted-foreground shrink-0" />
            <span className="font-medium truncate">{doc?.name ?? 'Document not found'}</span>
            <button
               onClick={() => toggleFavorite(docId)}
               aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
               className="rounded p-1 hover:bg-accent shrink-0"
            >
               <Star
                  className={cn(
                     'size-3.5',
                     favorite ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                  )}
               />
            </button>
            <Button size="xs" variant="ghost" aria-label="More">
               <MoreHorizontal className="size-4" />
            </Button>
         </div>
         <div className="flex items-center gap-1 shrink-0">
            <Button
               size="xs"
               variant="ghost"
               onClick={() => toast.success('Share settings opened')}
            >
               <Share className="size-3.5" />
               <span className="hidden sm:inline">Share</span>
            </Button>
            <Button size="xs" variant="ghost" onClick={copyLink} aria-label="Copy link">
               <Link2 className="size-4" />
            </Button>
            <Button
               size="xs"
               variant="ghost"
               onClick={() => toast.success('You will be notified of changes')}
               aria-label="Subscribe"
            >
               <Bell className="size-4" />
            </Button>
         </div>
      </div>
   );
}
