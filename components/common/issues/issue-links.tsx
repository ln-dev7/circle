'use client';

import { Button } from '@/components/ui/button';
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { canPreview, normalizeLink, type IssueLink } from '@/lib/issue-links';
import type { Issue } from '@/mock-data/issues';
import { useIssuesStore } from '@/store/issues-store';
import { ArrowUpRight, Copy, Globe, LoaderCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

export function AddLinkDialog({ issue, onClose }: { issue: Issue; onClose: () => void }) {
   const [input, setInput] = useState('');
   const [loading, setLoading] = useState(false);
   const [failed, setFailed] = useState(false);
   const request = useRef<AbortController | null>(null);
   useEffect(() => () => request.current?.abort(), []);

   const url = normalizeLink(input);
   const duplicate = issue.links?.some((link) => link.url === url);
   const previewable = url && canPreview(url);

   let message = '';
   if (duplicate) message = 'This link is already attached.';
   else if (failed) message = 'Preview unavailable. Try again or add the link without a preview.';
   else if (input.trim() && !url) message = 'Enter a valid HTTP or HTTPS URL without credentials.';
   else if (url && !previewable) message = 'This URL can only be added without a preview.';

   const add = async (preview: boolean) => {
      if (!url || duplicate || loading) return;
      const link: IssueLink = { url };
      if (preview) {
         if (!previewable) return;
         const controller = new AbortController();
         request.current = controller;
         setLoading(true);
         setFailed(false);
         try {
            const response = await fetch('/api/link-preview', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ url }),
               signal: controller.signal,
            });
            if (!response.ok) throw new Error('Preview unavailable');
            const { title, description }: IssueLink = await response.json();
            link.title = title;
            link.description = description;
         } catch {
            if (!controller.signal.aborted) {
               setLoading(false);
               setFailed(true);
            }
            return;
         }
         if (controller.signal.aborted) return;
      }

      const { getIssueById, updateIssue } = useIssuesStore.getState();
      const current = getIssueById(issue.id);
      if (current && !current.links?.some((entry) => entry.url === url)) {
         updateIssue(issue.id, { links: [...(current.links ?? []), link] });
         toast.success(`Link added to ${issue.identifier}`);
      }
      onClose();
   };

   return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
         <DialogContent className="sm:max-w-md">
            <DialogHeader>
               <DialogTitle>Add link to {issue.identifier}</DialogTitle>
               <DialogDescription>
                  Only “Add with preview” sends the URL to Context.dev. Use it for public pages
                  only.
               </DialogDescription>
            </DialogHeader>
            <form
               className="space-y-4"
               onSubmit={(event) => {
                  event.preventDefault();
                  void add(false);
               }}
            >
               <Input
                  autoFocus
                  aria-label="Link URL"
                  placeholder="https://…"
                  inputMode="url"
                  value={input}
                  disabled={loading}
                  onChange={(event) => {
                     setInput(event.target.value);
                     setFailed(false);
                  }}
               />
               <div role="status" className="text-xs text-muted-foreground empty:hidden">
                  {message}
               </div>
               <DialogFooter>
                  <Button
                     size="sm"
                     type="submit"
                     variant="outline"
                     disabled={!url || duplicate || loading}
                  >
                     Add link
                  </Button>
                  <Button
                     size="sm"
                     type="button"
                     disabled={!previewable || duplicate || loading}
                     onClick={() => add(true)}
                  >
                     {loading ? (
                        <>
                           <LoaderCircle className="animate-spin" />
                           Loading preview…
                        </>
                     ) : (
                        'Add with preview'
                     )}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}

export function IssueLinks({ issue }: { issue: Issue }) {
   const updateIssue = useIssuesStore((state) => state.updateIssue);
   if (!issue.links?.length) return null;

   return (
      <ul aria-label="Attached links" className="mt-5 space-y-2">
         {issue.links.map(({ url, title, description }) => (
            <li
               key={url}
               className="relative rounded-lg border transition-colors hover:bg-sidebar/50"
            >
               <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg p-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
               >
                  <span className="flex items-center gap-1.5 pr-16 text-xs text-muted-foreground">
                     <Globe className="size-3.5 shrink-0" />
                     <span className="truncate">{new URL(url).hostname}</span>
                     <ArrowUpRight className="size-3.5 shrink-0" />
                  </span>
                  <span className="mt-2 block truncate font-medium">{title || url}</span>
                  {description && (
                     <span className="mt-0.5 line-clamp-2 break-words text-xs leading-5 text-muted-foreground">
                        {description}
                     </span>
                  )}
               </a>
               <div className="absolute right-1.5 top-1.5 flex text-muted-foreground">
                  <Button
                     size="icon"
                     variant="ghost"
                     className="size-7"
                     aria-label="Copy link"
                     title="Copy link"
                     onClick={async () => {
                        try {
                           await navigator.clipboard.writeText(url);
                           toast.success('Link copied');
                        } catch {
                           toast.error('Could not access the clipboard');
                        }
                     }}
                  >
                     <Copy className="size-3.5" />
                  </Button>
                  <Button
                     size="icon"
                     variant="ghost"
                     className="size-7"
                     aria-label="Remove link"
                     title="Remove link"
                     onClick={() => {
                        updateIssue(issue.id, {
                           links: issue.links?.filter((link) => link.url !== url),
                        });
                        toast.success('Link removed');
                     }}
                  >
                     <X className="size-4" />
                  </Button>
               </div>
            </li>
         ))}
      </ul>
   );
}
