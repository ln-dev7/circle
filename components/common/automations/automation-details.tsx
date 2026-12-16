'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
   AutomationStep,
   getAutomationInstructions,
   getAutomationRuns,
   workspaceAutomations,
} from '@/mock-data/automations';
import { useAutomationsStore } from '@/store/automations-store';
import { useIssuesStore } from '@/store/issues-store';
import { CheckCircle2, CircleSlash, Filter, Play, XCircle, Zap } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { StepIcon } from './automations';

function StepCard({
   kind,
   title,
   step,
   children,
}: {
   kind: string;
   title: string;
   step?: AutomationStep;
   children?: React.ReactNode;
}) {
   return (
      <div className="rounded-xl border bg-container p-4 shadow-xs">
         <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {kind}
         </div>
         <div className="mt-1.5 flex items-center gap-2 text-sm font-medium">
            {step ? (
               <StepIcon step={step} />
            ) : (
               <Filter className="size-3.5 text-muted-foreground" />
            )}
            {title}
         </div>
         {children}
      </div>
   );
}

const Connector = () => <div className="mx-auto h-6 w-px bg-border" />;

const RESULT_META = {
   success: { icon: CheckCircle2, className: 'text-green-500', label: 'Succeeded' },
   skipped: { icon: CircleSlash, className: 'text-muted-foreground', label: 'Skipped' },
   failed: { icon: XCircle, className: 'text-red-500', label: 'Failed' },
} as const;

/** Automation page: step flow, agent instructions, properties and run history. */
export default function AutomationDetails({ automationId }: { automationId: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const { mine, toggle } = useAutomationsStore();
   const { issues } = useIssuesStore();
   const automation =
      mine.find((entry) => entry.id === automationId) ??
      workspaceAutomations.find((entry) => entry.id === automationId);
   const editable = Boolean(mine.find((entry) => entry.id === automationId));
   const [instructions, setInstructions] = useState(() =>
      automation ? getAutomationInstructions(automation) : ''
   );
   const [localEnabled, setLocalEnabled] = useState(automation?.enabled ?? false);
   const runs = useMemo(
      () =>
         automation
            ? getAutomationRuns(
                 automation,
                 issues.slice(0, 40).map((issue) => issue.identifier)
              )
            : [],
      [automation, issues]
   );

   if (!automation) {
      return (
         <div className="h-full flex flex-col items-center justify-center gap-3">
            <p className="text-sm text-muted-foreground">This automation does not exist.</p>
            <Button size="sm" variant="secondary" asChild>
               <Link href={`/${orgId}/automations`}>Back to automations</Link>
            </Button>
         </div>
      );
   }

   const enabled = editable ? automation.enabled : localEnabled;

   return (
      <div className="flex h-full">
         <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-2xl px-6 py-10">
               <h1 className="text-2xl font-semibold">{automation.name}</h1>
               <p className="mt-2 text-sm text-muted-foreground">{automation.description}</p>

               <div className="mt-8">
                  <StepCard
                     kind="When"
                     title={automation.trigger.label}
                     step={automation.trigger}
                  />
                  <Connector />
                  <StepCard kind="If" title="Only issues in my teams">
                     <p className="mt-1 text-xs text-muted-foreground">
                        Excludes canceled and duplicate issues.
                     </p>
                  </StepCard>
                  <Connector />
                  <StepCard kind="Then" title={automation.action.label} step={automation.action} />
               </div>

               <div className="mt-8 flex flex-col gap-2">
                  <span className="text-sm font-medium">Agent instructions</span>
                  <textarea
                     value={instructions}
                     onChange={(event) => setInstructions(event.target.value)}
                     rows={5}
                     className="w-full resize-none rounded-xl border bg-container px-4 py-3 text-sm outline-none focus:border-foreground/30"
                  />
                  <div className="flex justify-end gap-2">
                     <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toast.success('Test run started — results in a few seconds')}
                     >
                        <Play className="size-3.5" /> Test run
                     </Button>
                     <Button size="sm" onClick={() => toast.success('Automation saved')}>
                        Save
                     </Button>
                  </div>
               </div>

               <div className="mt-10">
                  <h2 className="text-sm font-medium mb-2">Run history</h2>
                  {runs.length === 0 ? (
                     <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                        No runs yet. The first one happens on the next trigger.
                     </p>
                  ) : (
                     <div className="rounded-xl border overflow-hidden">
                        {runs.map((run) => {
                           const meta = RESULT_META[run.result];
                           return (
                              <div
                                 key={run.id}
                                 className="flex items-center gap-3 border-b last:border-b-0 px-4 h-11 text-sm"
                              >
                                 <meta.icon className={cn('size-4 shrink-0', meta.className)} />
                                 <span className="flex-1 truncate">{run.summary}</span>
                                 {run.identifier && (
                                    <Link
                                       href={`/${orgId}/issue/${run.identifier}`}
                                       className="hidden sm:block font-mono text-xs text-muted-foreground hover:text-foreground"
                                    >
                                       {run.identifier}
                                    </Link>
                                 )}
                                 <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                                    {run.durationSec}s
                                 </span>
                                 <span className="w-16 text-right text-xs text-muted-foreground">
                                    {run.daysAgo === 0 ? 'today' : `${run.daysAgo}d ago`}
                                 </span>
                              </div>
                           );
                        })}
                     </div>
                  )}
               </div>
            </div>
         </div>

         <aside className="hidden lg:flex w-[320px] shrink-0 flex-col gap-4 border-l p-5 text-sm">
            <div className="flex items-center justify-between">
               <span className="text-muted-foreground">Enabled</span>
               <Switch
                  checked={enabled}
                  onCheckedChange={() => {
                     if (editable) toggle(automation.id);
                     else setLocalEnabled((value) => !value);
                     toast.success(enabled ? 'Automation paused' : 'Automation enabled');
                  }}
               />
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-y-3">
               <span className="text-muted-foreground">Owner</span>
               <span className="flex items-center gap-2 min-w-0">
                  <Avatar className="size-5">
                     <AvatarImage src={automation.owner.avatarUrl} alt={automation.owner.name} />
                     <AvatarFallback className="text-[9px]">
                        {automation.owner.name[0]}
                     </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{automation.owner.name}</span>
               </span>
               <span className="text-muted-foreground">Runs</span>
               <span className="tabular-nums">{automation.runs}</span>
               <span className="text-muted-foreground">Last run</span>
               <span>
                  {automation.lastRunDaysAgo === undefined
                     ? 'Never'
                     : automation.lastRunDaysAgo === 0
                       ? 'Today'
                       : `${automation.lastRunDaysAgo}d ago`}
               </span>
               <span className="text-muted-foreground">Credits</span>
               <span className="flex items-center gap-1">
                  <Zap className="size-3.5 text-blue-500" />${(automation.runs * 0.04).toFixed(2)}{' '}
                  used
               </span>
            </div>
         </aside>
      </div>
   );
}
