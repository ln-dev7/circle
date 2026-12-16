'use client';

import { ContentBlocks } from '@/components/common/issues/details/content-blocks';
import { IssueToolbar } from '@/components/common/issues/details/issue-toolbar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { getCycleById } from '@/mock-data/cycles';
import { getIssueDetail } from '@/mock-data/issue-details';
import { teams } from '@/mock-data/teams';
import { useBuildStore } from '@/store/build-store';
import { useIssuesStore } from '@/store/issues-store';
import { useWorkbenchStore } from '@/store/workbench-store';
import { GitPullRequestArrow, Link2, Maximize2, Plus, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
   return (
      <span
         className={cn(
            'inline-flex max-w-52 items-center gap-1.5 rounded-full border bg-container px-2 py-0.5 text-xs',
            className
         )}
      >
         {children}
      </span>
   );
}

function OpenIssuePicker() {
   const { issues } = useIssuesStore();
   const { openTab } = useWorkbenchStore();
   const [query, setQuery] = useState('');
   const [open, setOpen] = useState(false);
   const results = useMemo(() => {
      const normalized = query.toLowerCase();
      return issues
         .filter(
            (issue) =>
               issue.identifier.toLowerCase().includes(normalized) ||
               issue.title.toLowerCase().includes(normalized)
         )
         .slice(0, 8);
   }, [issues, query]);
   return (
      <Popover open={open} onOpenChange={setOpen}>
         <PopoverTrigger asChild>
            <Button size="xs" variant="ghost" aria-label="Open an issue">
               <Plus className="size-3.5" />
            </Button>
         </PopoverTrigger>
         <PopoverContent align="start" className="w-80 p-1.5">
            <div className="flex items-center gap-2 border-b px-2 pb-1.5">
               <Search className="size-3.5 text-muted-foreground" />
               <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Open an issue…"
                  className="flex-1 bg-transparent text-sm outline-none"
               />
            </div>
            <div className="max-h-72 overflow-y-auto pt-1">
               {results.map((issue) => (
                  <button
                     key={issue.id}
                     onClick={() => {
                        openTab(issue.identifier);
                        setOpen(false);
                        setQuery('');
                     }}
                     className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                  >
                     <issue.status.icon />
                     <span className="w-16 shrink-0 text-xs text-muted-foreground">
                        {issue.identifier}
                     </span>
                     <span className="truncate">{issue.title}</span>
                  </button>
               ))}
            </div>
         </PopoverContent>
      </Popover>
   );
}

/** Right side of the Workbench: issues opened as tabs, compact issue view. */
export function WorkbenchIssuePanel() {
   const { orgId } = useParams<{ orgId: string }>();
   const { issues } = useIssuesStore();
   const { sessions } = useBuildStore();
   const { tabs, activeTab, setActiveTab, closeTab, setPanelOpen } = useWorkbenchStore();
   const issue = issues.find((entry) => entry.identifier === activeTab);
   const detail = issue ? getIssueDetail(issue) : null;
   const cycle = issue?.cycleId ? getCycleById(issue.cycleId) : undefined;
   const team = teams[0];
   const builtPr = sessions.find(
      (session) => session.issueIdentifier === issue?.identifier && session.pr
   )?.pr;
   const pr = builtPr
      ? { title: builtPr.title }
      : detail?.prLinks?.[0]
        ? { title: detail.prLinks[0].title }
        : null;
   const relatedCount = (detail?.relatedIds?.length ?? 0) + (detail?.blockedByIds?.length ?? 0);

   return (
      <div className="flex h-full flex-col">
         <div className="flex h-10 items-center gap-1 border-b px-2">
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
               {tabs.map((identifier) => {
                  const tabIssue = issues.find((entry) => entry.identifier === identifier);
                  if (!tabIssue) return null;
                  return (
                     <div
                        key={identifier}
                        className={cn(
                           'group/tab flex max-w-48 shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs',
                           identifier === activeTab
                              ? 'bg-accent border-transparent'
                              : 'text-muted-foreground hover:bg-accent/50'
                        )}
                     >
                        <button
                           onClick={() => setActiveTab(identifier)}
                           className="flex min-w-0 items-center gap-1.5"
                        >
                           <tabIssue.status.icon />
                           <span className="truncate">{tabIssue.title}</span>
                        </button>
                        <button
                           onClick={() => closeTab(identifier)}
                           aria-label="Close tab"
                           className="opacity-0 group-hover/tab:opacity-100"
                        >
                           <X className="size-3" />
                        </button>
                     </div>
                  );
               })}
               <OpenIssuePicker />
            </div>
            {issue && (
               <Button size="xs" variant="ghost" asChild aria-label="Open full page">
                  <Link href={`/${orgId}/issue/${issue.identifier}`}>
                     <Maximize2 className="size-3.5" />
                  </Link>
               </Button>
            )}
            <Button
               size="xs"
               variant="ghost"
               aria-label="Close panel"
               onClick={() => setPanelOpen(false)}
            >
               <X className="size-3.5" />
            </Button>
         </div>

         {!issue || !detail ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
               <Link2 className="size-5" />
               Open an issue to work on it next to the chat.
               <OpenIssuePicker />
            </div>
         ) : (
            <div className="flex-1 overflow-y-auto">
               <div className="flex justify-end px-4 pt-3">
                  <IssueToolbar issue={issue} hideAgent />
               </div>
               <div className="px-6 pb-10">
                  <h2 className="text-2xl font-semibold leading-tight">{issue.title}</h2>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                     {pr && (
                        <Chip>
                           <GitPullRequestArrow className="size-3 shrink-0 text-green-500" />
                           <span className="truncate">{pr.title}</span>
                        </Chip>
                     )}
                     <Chip>
                        <span>{team.icon}</span> {team.name}
                     </Chip>
                     <Chip>
                        <issue.status.icon /> {issue.status.name}
                     </Chip>
                     <Chip>
                        <issue.priority.icon /> {issue.priority.name}
                     </Chip>
                     {issue.assignee && (
                        <Chip>
                           <Avatar className="size-3.5">
                              <AvatarImage
                                 src={issue.assignee.avatarUrl}
                                 alt={issue.assignee.name}
                              />
                              <AvatarFallback className="text-[7px]">
                                 {issue.assignee.name[0]}
                              </AvatarFallback>
                           </Avatar>
                           {issue.assignee.name}
                        </Chip>
                     )}
                     {issue.project && (
                        <Chip>
                           <issue.project.icon className="size-3 shrink-0" />
                           <span className="truncate">{issue.project.name}</span>
                        </Chip>
                     )}
                     {issue.labels.map((label) => (
                        <Chip key={label.id}>
                           <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: label.color }}
                           />
                           {label.name}
                        </Chip>
                     ))}
                     {cycle && <Chip>{cycle.name}</Chip>}
                     {relatedCount > 0 && <Chip>{relatedCount} related</Chip>}
                  </div>
                  <div className="mt-6">
                     <ContentBlocks blocks={detail.description} />
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}
