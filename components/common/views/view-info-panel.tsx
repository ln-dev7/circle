'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Issue } from '@/mock-data/issues';
import { teams } from '@/mock-data/teams';
import { View } from '@/mock-data/views';
import { Building2, MoreHorizontal, Star, UserRound, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

const TABS = ['assignees', 'labels', 'projects', 'teams'] as const;
type Tab = (typeof TABS)[number];

interface Row {
   key: string;
   label: string;
   count: number;
   avatar?: string;
   color?: string;
   icon?: React.ReactNode;
}

/** Number of issues per assignee / label / project / team, most first. */
function useBreakdown(issues: Issue[], tab: Tab): Row[] {
   return useMemo(() => {
      const rows = new Map<string, Row>();
      const add = (row: Omit<Row, 'count'>) => {
         const current = rows.get(row.key);
         rows.set(row.key, { ...row, count: (current?.count ?? 0) + 1 });
      };
      issues.forEach((issue) => {
         if (tab === 'assignees') {
            add(
               issue.assignee
                  ? {
                       key: issue.assignee.id,
                       label: issue.assignee.name,
                       avatar: issue.assignee.avatarUrl,
                    }
                  : {
                       key: 'none',
                       label: 'No assignee',
                       icon: <UserRound className="size-4 text-muted-foreground" />,
                    }
            );
         } else if (tab === 'labels') {
            if (issue.labels.length === 0) add({ key: 'none', label: 'No label' });
            issue.labels.forEach((label) =>
               add({ key: label.id, label: label.name, color: label.color })
            );
         } else if (tab === 'projects') {
            add(
               issue.project
                  ? {
                       key: issue.project.id,
                       label: issue.project.name,
                       icon: <issue.project.icon className="size-4 text-muted-foreground" />,
                    }
                  : { key: 'none', label: 'No project' }
            );
         } else {
            const team = teams.find((entry) => entry.id === issue.project?.teamId) ?? teams[0];
            add({
               key: team.id,
               label: team.name,
               icon: <span className="text-sm">{team.icon}</span>,
            });
         }
      });
      return [...rows.values()].sort((a, b) => b.count - a.count);
   }, [issues, tab]);
}

/**
 * Saved view details panel: name + description card, Visibility / Owner
 * card and an Assignees / Labels / Projects / Teams breakdown.
 */
export function ViewInfoPanel({ view, issues }: { view: View; issues: Issue[] }) {
   const [tab, setTab] = useState<Tab>('assignees');
   const [starred, setStarred] = useState(false);
   const rows = useBreakdown(issues, tab);
   const team = view.teamId ? teams.find((entry) => entry.id === view.teamId) : undefined;

   return (
      <div className="flex w-full flex-col gap-3 overflow-y-auto p-3">
         <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
               <span className="text-base">{view.icon}</span>
               <span className="flex-1 truncate font-medium">{view.name}</span>
               <button
                  onClick={() => setStarred((value) => !value)}
                  aria-label="Favorite"
                  className="rounded p-1 hover:bg-accent"
               >
                  <Star
                     className={cn(
                        'size-4',
                        starred ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                     )}
                  />
               </button>
               <MoreHorizontal className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{view.description}</p>
         </div>

         <div className="rounded-lg border p-4 flex flex-col gap-3 text-sm">
            <div className="grid grid-cols-[100px_1fr] items-center">
               <span className="text-muted-foreground">Visibility</span>
               <span className="flex items-center gap-2">
                  {team ? (
                     <Users className="size-4 text-muted-foreground" />
                  ) : (
                     <Building2 className="size-4 text-muted-foreground" />
                  )}
                  {team ? team.name : 'Workspace'}
               </span>
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center">
               <span className="text-muted-foreground">Owner</span>
               <span className="flex items-center gap-2 min-w-0">
                  <Avatar className="size-5">
                     <AvatarImage src={view.owner.avatarUrl} alt={view.owner.name} />
                     <AvatarFallback className="text-[9px]">{view.owner.name[0]}</AvatarFallback>
                  </Avatar>
                  <span className="truncate">{view.owner.name}</span>
               </span>
            </div>
         </div>

         <div className="rounded-lg border p-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-2">
               {TABS.map((candidate) => (
                  <button
                     key={candidate}
                     onClick={() => setTab(candidate)}
                     className={cn(
                        'flex-1 rounded-full border px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                        tab === candidate
                           ? 'bg-accent border-transparent'
                           : 'text-muted-foreground hover:bg-accent/50'
                     )}
                  >
                     {candidate}
                  </button>
               ))}
            </div>
            {rows.map((row) => (
               <div
                  key={row.key}
                  className="flex items-center gap-2 rounded-md px-2 h-9 text-sm hover:bg-sidebar/50"
               >
                  {row.avatar ? (
                     <Avatar className="size-5">
                        <AvatarImage src={row.avatar} alt={row.label} />
                        <AvatarFallback className="text-[9px]">{row.label[0]}</AvatarFallback>
                     </Avatar>
                  ) : row.color ? (
                     <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                     />
                  ) : (
                     (row.icon ?? <span className="size-5" />)
                  )}
                  <span className="flex-1 truncate">{row.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{row.count}</span>
               </div>
            ))}
            {rows.length === 0 && (
               <p className="px-2 py-4 text-sm text-muted-foreground">No issues in this view.</p>
            )}
         </div>
      </div>
   );
}
