'use client';

import { AgentScope } from '@/mock-data/agent-context';
import { getCurrentCycle, getUpcomingCycle } from '@/mock-data/cycles';
import { teams } from '@/mock-data/teams';
import { users } from '@/mock-data/users';
import { filterIssuesForView, getViewById } from '@/mock-data/views';
import { AgentChatContext } from '@/store/agent-chat-store';
import { useIssuesStore } from '@/store/issues-store';
import { useParams, usePathname } from 'next/navigation';
import { useMemo } from 'react';

/**
 * What the contextual Agent is looking at, derived from the current route:
 * an issue page, a team's issue list, a cycle, "My issues", a saved view or
 * a project. Returns the reply scope plus the context chip.
 */
export function useAgentScope(): { scope: AgentScope; context?: AgentChatContext } {
   const pathname = usePathname();
   const params = useParams<{
      issueId?: string;
      teamId?: string;
      viewId?: string;
      projectId?: string;
   }>();
   const { issues } = useIssuesStore();

   return useMemo(() => {
      if (params.issueId) {
         const issue = issues.find((entry) => entry.identifier === params.issueId);
         if (issue)
            return {
               scope: { kind: 'issue', issue },
               context: {
                  kind: 'issue',
                  label: `${issue.identifier} ${issue.title}`,
                  ref: issue.identifier,
               },
            };
      }
      if (params.teamId && pathname.includes('/cycle/')) {
         const cycle = pathname.includes('/upcoming') ? getUpcomingCycle() : getCurrentCycle();
         const list = issues.filter((issue) => issue.cycleId === cycle.id);
         return {
            scope: { kind: 'issues', label: cycle.name, issues: list },
            context: {
               kind: 'issues',
               label: `${cycle.name} · ${list.length} issues`,
               ref: cycle.id,
            },
         };
      }
      if (params.teamId && /\/(all|active|backlog)$/.test(pathname)) {
         const team = teams.find((entry) => entry.id === params.teamId) ?? teams[0];
         return {
            scope: { kind: 'issues', label: `${team.name} issues`, issues },
            context: {
               kind: 'issues',
               label: `${team.name} · ${issues.length} issues`,
               ref: team.id,
            },
         };
      }
      if (pathname.endsWith('/my-issues')) {
         const list = issues.filter((issue) => issue.assignee?.id === users[0].id);
         return {
            scope: { kind: 'issues', label: 'My issues', issues: list },
            context: { kind: 'issues', label: `My issues · ${list.length}`, ref: 'my-issues' },
         };
      }
      if (params.viewId) {
         const view = getViewById(params.viewId);
         if (view && view.type === 'issue') {
            const list = filterIssuesForView(view);
            return {
               scope: { kind: 'issues', label: view.name, issues: list },
               context: { kind: 'issues', label: `${view.name} · ${list.length}`, ref: view.id },
            };
         }
      }
      if (params.projectId) {
         const list = issues.filter((issue) => issue.project?.id === params.projectId);
         const name = list[0]?.project?.name ?? 'Project';
         return {
            scope: { kind: 'issues', label: name, issues: list },
            context: {
               kind: 'issues',
               label: `${name} · ${list.length} issues`,
               ref: params.projectId,
            },
         };
      }
      return { scope: { kind: 'none' } };
   }, [pathname, params.issueId, params.teamId, params.viewId, params.projectId, issues]);
}
