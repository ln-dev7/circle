'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { shortTimeAgo } from '@/lib/time-ago';
import { allDocuments, WorkspaceDocument } from '@/mock-data/documents';
import { useDocumentsStore } from '@/store/documents-store';
import {
   ArrowDown,
   ChevronDown,
   FileText,
   ListFilter,
   Pin,
   Plus,
   SlidersHorizontal,
   X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useMemo, useState } from 'react';

const TABS = ['recent', 'mine', 'shared'] as const;
const TAB_LABELS: Record<(typeof TABS)[number], string> = {
   recent: 'Recent',
   mine: 'My documents',
   shared: 'Shared with me',
};

function DocumentRow({
   doc,
   orgId,
   nested,
}: {
   doc: WorkspaceDocument;
   orgId: string;
   nested?: boolean;
}) {
   const { pinnedIds, togglePinned } = useDocumentsStore();
   const pinned = pinnedIds.includes(doc.id);
   return (
      <Link
         href={`/${orgId}/document/${doc.id}`}
         className="group grid grid-cols-[1fr_auto] md:grid-cols-[1fr_120px] items-center gap-3 mx-2 px-4 h-11 rounded-md hover:bg-sidebar/50 text-sm"
      >
         <span className={cn('flex items-center gap-2.5 min-w-0', nested && 'pl-5')}>
            <FileText className="size-4 text-muted-foreground shrink-0" />
            <span className="truncate">{doc.name}</span>
            {!nested && (
               <span className="hidden sm:inline text-xs text-muted-foreground truncate">
                  {doc.folderIcon} {doc.folderName}
               </span>
            )}
            <button
               onClick={(event) => {
                  event.preventDefault();
                  togglePinned(doc.id);
               }}
               aria-label={pinned ? 'Unpin document' : 'Pin document'}
               className={cn(
                  'shrink-0 rounded p-0.5 hover:bg-accent transition-opacity',
                  pinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
               )}
            >
               <Pin
                  className={cn('size-3', pinned ? 'text-foreground' : 'text-muted-foreground')}
               />
            </button>
         </span>
         <span className="text-xs text-muted-foreground">{shortTimeAgo(doc.updatedAt)}</span>
      </Link>
   );
}

function PinnedSection({ orgId }: { orgId: string }) {
   const { pinnedIds, pinnedCardDismissed, dismissPinnedCard, togglePinned } = useDocumentsStore();
   const pinned = allDocuments.filter((doc) => pinnedIds.includes(doc.id));
   if (pinnedCardDismissed && pinned.length === 0) return null;

   const chooser = (
      <Popover>
         <PopoverTrigger asChild>
            <Button size="xs" variant="outline" className="rounded-full">
               Choose documents
            </Button>
         </PopoverTrigger>
         <PopoverContent align="center" className="w-80 p-1.5 max-h-80 overflow-y-auto">
            {allDocuments.map((doc) => (
               <label
                  key={doc.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm hover:bg-accent/50 cursor-pointer"
               >
                  <Checkbox
                     checked={pinnedIds.includes(doc.id)}
                     onCheckedChange={() => togglePinned(doc.id)}
                  />
                  <span className="truncate">{doc.name}</span>
               </label>
            ))}
         </PopoverContent>
      </Popover>
   );

   return (
      <div className="relative mx-4 mt-3 mb-4 rounded-xl border border-dashed bg-sidebar/40 px-6 py-6">
         {!pinnedCardDismissed && (
            <button
               onClick={dismissPinnedCard}
               aria-label="Dismiss"
               className="absolute top-3 right-3 rounded p-1 text-muted-foreground hover:bg-accent"
            >
               <X className="size-4" />
            </button>
         )}
         {pinned.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
               <FileText className="size-4 text-muted-foreground" />
               <p className="text-sm font-medium">Pinned documents</p>
               <p className="text-xs text-muted-foreground">
                  Keep the documents you go back to most at the top
               </p>
               <div className="mt-2">{chooser}</div>
            </div>
         ) : (
            <div className="flex flex-col gap-3">
               <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Pin className="size-3" /> Pinned
                  <span className="ml-auto mr-6">{chooser}</span>
               </div>
               <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {pinned.map((doc) => (
                     <Link
                        key={doc.id}
                        href={`/${orgId}/document/${doc.id}`}
                        className="flex flex-col gap-2 rounded-lg border bg-container p-3 hover:bg-sidebar/50 transition-colors"
                     >
                        <span className="text-lg leading-none">{doc.icon}</span>
                        <span className="text-sm font-medium line-clamp-2">{doc.name}</span>
                        <span className="text-xs text-muted-foreground">
                           {doc.folderName} · {shortTimeAgo(doc.updatedAt)}
                        </span>
                     </Link>
                  ))}
               </div>
            </div>
         )}
      </div>
   );
}

/**
 * Workspace "Documents" page: Recent / My documents / Shared with me tabs
 * (URL-synced), a pinned documents card and documents grouped by folder.
 */
export default function Documents() {
   const { orgId } = useParams<{ orgId: string }>();
   const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('mine'));
   const [mounted, setMounted] = useState(false);
   useEffect(() => setMounted(true), []);

   const docs = useMemo(() => {
      const source =
         tab === 'mine'
            ? allDocuments.filter((doc) => doc.mine)
            : tab === 'shared'
              ? allDocuments.filter((doc) => doc.sharedWithMe)
              : allDocuments;
      return [...source].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
   }, [tab]);

   const folders = useMemo(() => {
      const map = new Map<string, { name: string; icon: string; docs: WorkspaceDocument[] }>();
      docs.forEach((doc) => {
         const entry = map.get(doc.folderId) ?? {
            name: doc.folderName,
            icon: doc.folderIcon,
            docs: [],
         };
         entry.docs.push(doc);
         map.set(doc.folderId, entry);
      });
      return [...map.entries()];
   }, [docs]);

   return (
      <div className="w-full h-full overflow-y-auto pb-6">
         <div className="flex items-center justify-between px-4 pt-3">
            <div className="flex items-center gap-1.5">
               {TABS.map((candidate) => (
                  <button
                     key={candidate}
                     onClick={() => setTab(candidate)}
                     className={cn(
                        'px-2.5 py-1 rounded-full border text-xs font-medium transition-colors',
                        tab === candidate
                           ? 'bg-accent border-transparent'
                           : 'text-muted-foreground hover:bg-accent/50'
                     )}
                  >
                     {TAB_LABELS[candidate]}
                  </button>
               ))}
            </div>
            <div className="flex items-center gap-1">
               <Button size="xs" variant="ghost" aria-label="Filter">
                  <ListFilter className="size-4" />
               </Button>
               <Button size="xs" variant="ghost" aria-label="Display options">
                  <SlidersHorizontal className="size-4" />
               </Button>
            </div>
         </div>

         {mounted && <PinnedSection orgId={orgId} />}

         <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_120px] gap-3 mx-2 px-4 py-2 text-xs text-muted-foreground">
            <span>Name</span>
            <span className="flex items-center gap-1">
               Last edited <ArrowDown className="size-3" />
            </span>
         </div>

         {docs.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-muted-foreground">
               No documents here yet.
            </p>
         )}

         {tab === 'recent'
            ? docs.map((doc) => <DocumentRow key={doc.id} doc={doc} orgId={orgId} />)
            : folders.map(([folderId, folder]) => (
                 <Collapsible key={folderId} defaultOpen className="group/folder">
                    <div className="flex items-center mx-2 rounded-md bg-sidebar/60 hover:bg-sidebar pr-2">
                       <CollapsibleTrigger asChild>
                          <button className="flex flex-1 items-center gap-2 px-3 h-9 text-sm">
                             <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-data-[state=closed]/folder:-rotate-90" />
                             <span className="leading-none">{folder.icon}</span>
                             <span className="font-medium">{folder.name}</span>
                             <span className="text-muted-foreground">{folder.docs.length}</span>
                          </button>
                       </CollapsibleTrigger>
                       <Button size="xs" variant="ghost" aria-label="New document in folder">
                          <Plus className="size-3.5" />
                       </Button>
                    </div>
                    <CollapsibleContent>
                       {folder.docs.map((doc) => (
                          <DocumentRow key={doc.id} doc={doc} orgId={orgId} nested />
                       ))}
                    </CollapsibleContent>
                 </Collapsible>
              ))}
      </div>
   );
}
