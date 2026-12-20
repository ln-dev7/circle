'use client';

import { Button } from '@/components/ui/button';
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ArrowUpRight, Globe, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

interface SearchResult {
   url: string;
   title: string;
   description?: string;
}

export function useWebSearch(setDraft: Dispatch<SetStateAction<string>>) {
   const pending = useRef(false);
   const [open, setOpen] = useState(false);

   return {
      menuItem: (
         <DropdownMenuItem
            onSelect={() => {
               pending.current = true;
            }}
         >
            <Globe className="size-4" /> Search the web
         </DropdownMenuItem>
      ),
      // Wait until the dropdown releases its focus lock before opening another modal.
      onCloseAutoFocus(event: Event) {
         if (!pending.current) return;
         pending.current = false;
         event.preventDefault();
         setOpen(true);
      },
      dialog: open && (
         <WebSearchDialog
            onClose={() => setOpen(false)}
            onInsert={(url) => {
               setDraft((draft) => (draft && !/\s$/.test(draft) ? draft + ' ' + url : draft + url));
               setOpen(false);
            }}
         />
      ),
   };
}

function WebSearchDialog({
   onClose,
   onInsert,
}: {
   onClose: () => void;
   onInsert: (url: string) => void;
}) {
   const [query, setQuery] = useState('');
   const [results, setResults] = useState<SearchResult[]>([]);
   const [status, setStatus] = useState('');
   const [loading, setLoading] = useState(false);
   const request = useRef<AbortController | null>(null);
   useEffect(() => () => request.current?.abort(), []);

   const search = async () => {
      if (!query.trim() || loading) return;
      const controller = new AbortController();
      request.current = controller;
      setLoading(true);
      setResults([]);
      setStatus('Searching the web…');
      try {
         const response = await fetch('/api/web-search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: query.trim() }),
            signal: controller.signal,
         });
         if (!response.ok) throw new Error('Search unavailable');
         const data: { results: SearchResult[] } = await response.json();
         setResults(data.results);
         setStatus(data.results.length ? '' : 'No results found. Try different keywords.');
      } catch {
         if (!controller.signal.aborted) setStatus('Search unavailable. Please try again.');
      } finally {
         if (!controller.signal.aborted) setLoading(false);
      }
   };

   return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
         <DialogContent className="flex max-h-[85dvh] flex-col gap-3 p-4 sm:max-w-xl">
            <DialogHeader className="gap-1 text-left">
               <DialogTitle className="flex items-center gap-2 text-base">
                  <Globe className="size-4 text-muted-foreground" /> Search the web
               </DialogTitle>
               <DialogDescription className="text-xs leading-5">
                  Only your search terms are sent to Context.dev. Your draft stays in Circle.
               </DialogDescription>
            </DialogHeader>
            <form
               className="flex gap-2"
               onSubmit={(event) => {
                  event.preventDefault();
                  void search();
               }}
            >
               <Input
                  autoFocus
                  type="search"
                  aria-label="Search terms"
                  placeholder="Enter search terms…"
                  maxLength={256}
                  value={query}
                  readOnly={loading}
                  onChange={(event) => {
                     setQuery(event.target.value);
                     setResults([]);
                     setStatus('');
                  }}
               />
               <Button type="submit" disabled={loading || !query.trim()}>
                  {loading && <LoaderCircle className="size-4 animate-spin" />}
                  Search
               </Button>
            </form>
            <p role="status" className="text-sm text-muted-foreground empty:hidden">
               {status}
            </p>
            {results.length > 0 && (
               <ul
                  aria-label="Web results"
                  className="divide-y overflow-y-auto overscroll-contain border-t"
               >
                  {results.map(({ url, title, description }) => (
                     <li key={url} className="py-3 last:pb-1">
                        <div className="flex items-start justify-between gap-3">
                           <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group min-w-0 rounded-sm focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                           >
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                 <span className="truncate">{new URL(url).hostname}</span>
                                 <ArrowUpRight className="size-3 shrink-0" />
                              </span>
                              <span className="mt-1 line-clamp-2 break-words text-sm font-medium group-hover:underline">
                                 {title}
                              </span>
                           </a>
                           <Button variant="outline" size="sm" onClick={() => onInsert(url)}>
                              Insert link
                           </Button>
                        </div>
                        {description && (
                           <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-muted-foreground">
                              {description}
                           </p>
                        )}
                     </li>
                  ))}
               </ul>
            )}
         </DialogContent>
      </Dialog>
   );
}
