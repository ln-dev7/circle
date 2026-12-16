'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { shortTimeAgo } from '@/lib/time-ago';
import { formatCycleDateRange, getCurrentCycle } from '@/mock-data/cycles';
import { allDocuments } from '@/mock-data/documents';
import { projects } from '@/mock-data/projects';
import { pulsePreview, pulseUnreadCount, pulseUpdates } from '@/mock-data/pulse';
import { releases } from '@/mock-data/releases';
import { users } from '@/mock-data/users';
import { useIssuesStore } from '@/store/issues-store';
import { ArrowRight, FileText, Rocket, Zap } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

function Card({
   title,
   href,
   children,
   className,
}: {
   title: string;
   href?: string;
   children: React.ReactNode;
   className?: string;
}) {
   return (
      <section
         className={`rounded-xl border bg-container p-4 flex flex-col gap-3 ${className ?? ''}`}
      >
         <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">{title}</h2>
            {href && (
               <Link
                  href={href}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
               >
                  View all <ArrowRight className="size-3" />
               </Link>
            )}
         </div>
         {children}
      </section>
   );
}

/**
 * Workspace Home: a personal dashboard pulling from every area — focus
 * issues, current cycle, led projects, recent documents, latest release
 * and the newest Pulse updates.
 */
export default function WorkspaceHome() {
   const { orgId } = useParams<{ orgId: string }>();
   const { issues } = useIssuesStore();
   const me = users[0];
   const [greeting, setGreeting] = useState('Welcome back');
   const [mounted, setMounted] = useState(false);
   useEffect(() => {
      const hour = new Date().getHours();
      setGreeting(hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
      setMounted(true);
   }, []);

   const mine = useMemo(
      () => issues.filter((issue) => issue.assignee?.id === me.id),
      [issues, me.id]
   );
   const focus = mine.filter((issue) => issue.status.category === 'started').slice(0, 6);
   const todo = mine.filter((issue) => issue.status.category === 'unstarted').length;
   const done = mine.filter((issue) => issue.status.category === 'completed').length;
   const cycle = getCurrentCycle();
   const cyclePercent = cycle.scope ? Math.round((cycle.completed / cycle.scope) * 100) : 0;
   const led = projects.filter((project) => project.lead.id === me.id);
   const myProjects = (led.length > 0 ? led : projects).slice(0, 5);
   const recentDocs = [...allDocuments]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 4);
   const latest = releases[0];

   const stats = [
      { label: 'In progress', value: focus.length, href: `/${orgId}/my-issues` },
      { label: 'Todo', value: todo, href: `/${orgId}/my-issues` },
      { label: 'Completed', value: done, href: `/${orgId}/my-issues` },
      { label: 'Pulse updates', value: pulseUnreadCount, href: `/${orgId}/pulse` },
   ];

   return (
      <div className="w-full h-full overflow-y-auto">
         <div className="mx-auto max-w-5xl px-6 py-8 flex flex-col gap-6">
            <div className="flex items-center gap-3">
               <Avatar className="size-10">
                  <AvatarImage src={me.avatarUrl} alt={me.name} />
                  <AvatarFallback>{me.name[0]}</AvatarFallback>
               </Avatar>
               <div>
                  <h1 className="text-xl font-semibold">
                     {greeting}, {me.name.split(' ')[0]}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                     Here is what is happening across the workspace.
                  </p>
               </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
               {stats.map((stat) => (
                  <Link
                     key={stat.label}
                     href={stat.href}
                     className="rounded-xl border bg-container p-4 hover:bg-sidebar/50 transition-colors"
                  >
                     <div className="text-2xl font-semibold tabular-nums">{stat.value}</div>
                     <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </Link>
               ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
               <Card title="Your focus" href={`/${orgId}/my-issues`}>
                  {focus.length === 0 ? (
                     <p className="text-sm text-muted-foreground">
                        Nothing in progress. Pick something up!
                     </p>
                  ) : (
                     <div className="flex flex-col">
                        {focus.map((issue) => (
                           <Link
                              key={issue.id}
                              href={`/${orgId}/issue/${issue.identifier}`}
                              className="flex items-center gap-2 rounded-md px-2 -mx-2 h-9 text-sm hover:bg-sidebar/50"
                           >
                              <issue.priority.icon />
                              <span className="w-20 shrink-0 text-xs text-muted-foreground">
                                 {issue.identifier}
                              </span>
                              <issue.status.icon />
                              <span className="truncate">{issue.title}</span>
                           </Link>
                        ))}
                     </div>
                  )}
               </Card>

               <Card
                  title={`Current cycle · ${cycle.name}`}
                  href={`/${orgId}/team/${cycle.teamId}/cycles`}
               >
                  <p className="text-xs text-muted-foreground">{formatCycleDateRange(cycle)}</p>
                  <Progress value={cyclePercent} className="h-1.5" />
                  <div className="grid grid-cols-3 text-center text-xs">
                     <div>
                        <div className="text-base font-semibold tabular-nums">{cycle.scope}</div>
                        <div className="text-muted-foreground">Scope</div>
                     </div>
                     <div>
                        <div className="text-base font-semibold tabular-nums">{cycle.started}</div>
                        <div className="text-muted-foreground">Started</div>
                     </div>
                     <div>
                        <div className="text-base font-semibold tabular-nums">{cyclePercent}%</div>
                        <div className="text-muted-foreground">Completed</div>
                     </div>
                  </div>
               </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
               <Card
                  title={led.length > 0 ? 'Projects you lead' : 'Projects'}
                  href={`/${orgId}/projects`}
               >
                  {myProjects.map((project) => (
                     <Link
                        key={project.id}
                        href={`/${orgId}/project/${project.id}/overview`}
                        className="flex items-center gap-2 rounded-md px-2 -mx-2 h-9 text-sm hover:bg-sidebar/50"
                     >
                        <project.icon className="size-4 text-muted-foreground shrink-0" />
                        <span className="flex-1 truncate">{project.name}</span>
                        <span
                           className="size-2 rounded-full shrink-0"
                           style={{ backgroundColor: project.health.color }}
                           title={project.health.name}
                        />
                        <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                           {project.percentComplete}%
                        </span>
                     </Link>
                  ))}
               </Card>

               <Card title="Recent documents" href={`/${orgId}/documents?tab=recent`}>
                  {recentDocs.map((doc) => (
                     <Link
                        key={doc.id}
                        href={`/${orgId}/document/${doc.id}`}
                        className="flex items-center gap-2 rounded-md px-2 -mx-2 h-9 text-sm hover:bg-sidebar/50"
                     >
                        <FileText className="size-4 text-muted-foreground shrink-0" />
                        <span className="flex-1 truncate">{doc.name}</span>
                        <span className="text-xs text-muted-foreground">
                           {mounted ? shortTimeAgo(doc.updatedAt) : ''}
                        </span>
                     </Link>
                  ))}
               </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
               <Card title="Latest release" href={`/${orgId}/releases`}>
                  {latest && (
                     <Link
                        href={`/${orgId}/release/${latest.id}`}
                        className="flex items-center gap-3 rounded-lg border p-3 hover:bg-sidebar/50"
                     >
                        <Rocket className="size-5 text-indigo-500" />
                        <div className="flex flex-col">
                           <span className="font-mono text-sm font-medium">{latest.version}</span>
                           <span className="text-xs text-muted-foreground">
                              {latest.issueIdentifiers.length} issues · {latest.pipeline}
                           </span>
                        </div>
                     </Link>
                  )}
               </Card>
               <Card title="From Pulse" href={`/${orgId}/pulse`}>
                  {pulseUpdates.slice(0, 2).map((update) => (
                     <div key={update.id} className="flex gap-2 text-sm">
                        <Zap
                           className="size-4 mt-0.5 shrink-0"
                           style={{ color: update.subject.health.color }}
                        />
                        <div className="min-w-0">
                           <div className="font-medium truncate">{update.subject.name}</div>
                           <p className="text-xs text-muted-foreground line-clamp-2">
                              {pulsePreview(update)}
                           </p>
                        </div>
                     </div>
                  ))}
               </Card>
            </div>
         </div>
      </div>
   );
}
