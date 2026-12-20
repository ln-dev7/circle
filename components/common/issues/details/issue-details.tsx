'use client';

import { getIssueDetail } from '@/mock-data/issue-details';
import { useIssuesStore } from '@/store/issues-store';
import { Paperclip, Plus } from 'lucide-react';
import { ReactionBar } from '@/components/common/reactions/reaction-bar';
import { toast } from 'sonner';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { AssigneeUser } from '../assignee-user';
import { IssueLinks } from '../issue-links';
import { ActivityFeed } from './activity-feed';
import { SubIssueComposer } from './sub-issue-composer';
import { useSubIssuesStore } from '@/store/sub-issues-store';
import { ContentBlocks } from './content-blocks';
import { IssuePropertiesPanel } from './issue-properties-panel';
import { IssueToolbar } from './issue-toolbar';
import { AgentDockedPanel } from '@/components/common/agent/agent-panel';
import { useRightPanelStore } from '@/store/right-panel-store';

/**
 * Issue detail page: rich description, sub-issues, activity feed and a
 * properties sidebar — Linear-style.
 */
export default function IssueDetails() {
   const { orgId, issueId } = useParams<{ orgId: string; issueId: string }>();
   const { issues } = useIssuesStore();
   const { openPanel } = useRightPanelStore();
   const fileRef = useRef<HTMLInputElement>(null);
   const { children: createdChildren } = useSubIssuesStore();
   const [composerOpen, setComposerOpen] = useState(false);
   useEffect(() => setComposerOpen(false), [issueId]);

   const issue = useMemo(
      () => issues.find((candidate) => candidate.identifier === issueId),
      [issues, issueId]
   );

   const detail = useMemo(() => (issue ? getIssueDetail(issue) : null), [issue]);

   if (!issue || !detail) {
      return (
         <div className="flex flex-col items-center justify-center h-full gap-2 text-sm text-muted-foreground">
            <p>Issue {issueId} not found.</p>
            <Link href={`/${orgId ?? 'lndev-ui'}/team/CORE/all`} className="underline">
               Back to issues
            </Link>
         </div>
      );
   }

   const subIssues = [...(detail.subIssueIds ?? []), ...(createdChildren[issue.identifier] ?? [])]
      .map((identifier) => issues.find((candidate) => candidate.identifier === identifier))
      .filter((candidate) => candidate !== undefined);
   const completedSubIssues = subIssues.filter(
      (subIssue) => subIssue.status.category === 'completed'
   ).length;

   return (
      <div className="w-full h-full flex overflow-hidden">
         {/* Main column */}
         <div className="flex-1 min-w-0 h-full overflow-y-auto">
            <div className="sticky top-0 z-10 flex justify-end px-4 pt-3 pointer-events-none">
               <div className="pointer-events-auto">
                  <IssueToolbar issue={issue} />
               </div>
            </div>
            <div className="max-w-3xl mx-auto px-8 pb-10 pt-2">
               <h1 className="text-3xl font-semibold leading-tight text-balance">{issue.title}</h1>

               <div className="mt-6">
                  <ContentBlocks blocks={detail.description} />
               </div>

               <IssueLinks issue={issue} />

               {/* Quick actions */}
               <div className="flex items-center gap-2 mt-6 text-muted-foreground">
                  <ReactionBar targetId={`issue:${issue.identifier}`} size="md" side="bottom" />
                  <button
                     className="rounded-full p-1 hover:bg-accent hover:text-foreground"
                     aria-label="Attach file"
                     onClick={() => fileRef.current?.click()}
                  >
                     <Paperclip className="size-4" />
                  </button>
                  <input
                     ref={fileRef}
                     type="file"
                     className="hidden"
                     onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) toast.success(`${file.name} attached to ${issue.identifier}`);
                        event.target.value = '';
                     }}
                  />
               </div>

               {/* Sub-issues */}
               <div className="mt-8">
                  {subIssues.length > 0 && (
                     <>
                        <div className="mb-1 flex items-center gap-2">
                           <h2 className="text-sm font-medium">
                              Sub-issues{' '}
                              <span className="text-muted-foreground">
                                 {completedSubIssues}/{subIssues.length}
                              </span>
                           </h2>
                           <span className="h-1 w-16 overflow-hidden rounded-full bg-muted">
                              <span
                                 className="block h-full rounded-full bg-indigo-500 transition-all"
                                 style={{
                                    width: `${Math.round((completedSubIssues / subIssues.length) * 100)}%`,
                                 }}
                              />
                           </span>
                           <button
                              onClick={() => setComposerOpen(true)}
                              aria-label="Add sub-issue"
                              className="ml-auto rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                           >
                              <Plus className="size-4" />
                           </button>
                        </div>
                        <div className="flex flex-col border-t border-border/50">
                           {subIssues.map((subIssue) => (
                              <Link
                                 key={subIssue.id}
                                 href={`/${orgId ?? 'lndev-ui'}/issue/${subIssue.identifier}`}
                                 className="flex items-center gap-2.5 h-10 px-1 border-b border-border/50 hover:bg-sidebar/50 text-sm min-w-0"
                              >
                                 <subIssue.status.icon />
                                 <span className="text-muted-foreground shrink-0 text-xs font-medium">
                                    {subIssue.identifier}
                                 </span>
                                 <span className="truncate font-medium">{subIssue.title}</span>
                                 <span className="ml-auto shrink-0">
                                    <AssigneeUser user={subIssue.assignee} />
                                 </span>
                              </Link>
                           ))}
                        </div>
                     </>
                  )}
                  {composerOpen ? (
                     <SubIssueComposer parent={issue} onClose={() => setComposerOpen(false)} />
                  ) : (
                     subIssues.length === 0 && (
                        <button
                           onClick={() => setComposerOpen(true)}
                           className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                        >
                           <Plus className="size-4" />
                           Add sub-issues
                        </button>
                     )
                  )}
               </div>

               <div className="border-t border-border/60 mt-8" />

               <ActivityFeed activity={detail.activity} scopeId={issue.identifier} />
            </div>
         </div>

         {/* Properties sidebar */}
         <aside className="hidden lg:block w-80 shrink-0 border-l h-full overflow-y-auto bg-container px-5 py-6">
            <IssuePropertiesPanel issue={issue} detail={detail} />
         </aside>

         {openPanel === 'agent' && (
            <aside className="hidden lg:flex w-[380px] shrink-0 border-l h-full overflow-hidden bg-sidebar/30">
               <AgentDockedPanel />
            </aside>
         )}
      </div>
   );
}
