'use client';

import { DiffView } from '@/components/common/reviews/diff-view';
import { Button } from '@/components/ui/button';
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { automationTemplates } from '@/mock-data/automations';
import { BuildAgent } from '@/mock-data/build';
import { Issue } from '@/mock-data/issues';
import { status as allStatus } from '@/mock-data/status';
import { BuildSession, useBuildStore } from '@/store/build-store';
import { useIssuesStore } from '@/store/issues-store';
import {
   Check,
   ChevronDown,
   CircleX,
   Cloud,
   Copy,
   GitMerge,
   GitPullRequestArrow,
   Loader2,
   Play,
   Plus,
   RotateCcw,
   Square,
   SquareTerminal,
   Workflow,
   Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

function AgentAvatar({ agent, className }: { agent?: BuildAgent; className?: string }) {
   if (!agent) return null;
   if (agent.id === 'circle-code') return <SquareTerminal className={cn('size-4', className)} />;
   return (
      <span
         className={cn(
            'inline-flex size-4 items-center justify-center rounded text-[8px] font-semibold text-white',
            className
         )}
         style={{ backgroundColor: agent.color }}
      >
         {agent.initials}
      </span>
   );
}

const copy = async (label: string, text: string) => {
   try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard`);
   } catch {
      toast.error('Could not access the clipboard');
   }
};

/* ------------------------------ Setup dialogs ----------------------------- */

const REPOS = ['ln-dev7/circle', 'ln-dev7/square-ui', 'ln-dev7/travora', 'ln-dev7/icons-animated'];

function CodeAccessDialog({
   open,
   onOpenChange,
   onDone,
}: {
   open: boolean;
   onOpenChange: (open: boolean) => void;
   onDone: () => void;
}) {
   const [stage, setStage] = useState<'intro' | 'connecting' | 'repos'>('intro');
   const [selected, setSelected] = useState<string[]>(['ln-dev7/circle']);
   useEffect(() => {
      if (open) setStage('intro');
   }, [open]);

   return (
      <Dialog open={open} onOpenChange={onOpenChange}>
         <DialogContent className="sm:max-w-md">
            <DialogHeader>
               <DialogTitle>Set up Circle Code</DialogTitle>
               <DialogDescription>
                  Circle Code isn&apos;t set up for you or your workspace yet.
               </DialogDescription>
            </DialogHeader>
            {stage === 'intro' && (
               <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div>
                     <p className="text-sm font-medium">Circle Code</p>
                     <p className="text-xs text-muted-foreground">
                        Give Circle Code access to your repositories
                     </p>
                  </div>
                  <Button
                     size="sm"
                     onClick={() => {
                        setStage('connecting');
                        setTimeout(() => setStage('repos'), 1600);
                     }}
                  >
                     Enable code access
                  </Button>
               </div>
            )}
            {stage === 'connecting' && (
               <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground justify-center">
                  <Loader2 className="size-4 animate-spin" /> Connecting to GitHub…
               </div>
            )}
            {stage === 'repos' && (
               <div className="flex flex-col gap-3">
                  <p className="text-sm">Choose the repositories Circle Code can work in:</p>
                  <div className="flex flex-col rounded-lg border">
                     {REPOS.map((repo) => (
                        <label
                           key={repo}
                           className="flex items-center justify-between border-b last:border-b-0 px-3 py-2 text-sm cursor-pointer"
                        >
                           <span className="font-mono text-xs">{repo}</span>
                           <Switch
                              checked={selected.includes(repo)}
                              onCheckedChange={() =>
                                 setSelected((list) =>
                                    list.includes(repo)
                                       ? list.filter((entry) => entry !== repo)
                                       : [...list, repo]
                                 )
                              }
                           />
                        </label>
                     ))}
                  </div>
                  <Button
                     disabled={selected.length === 0}
                     onClick={() => {
                        onDone();
                        onOpenChange(false);
                        toast.success(
                           `Circle Code can now work in ${selected.length} repositories`
                        );
                     }}
                  >
                     Save and start building
                  </Button>
               </div>
            )}
         </DialogContent>
      </Dialog>
   );
}

function LocalAgentDialog({
   open,
   onOpenChange,
}: {
   open: boolean;
   onOpenChange: (open: boolean) => void;
}) {
   const { addLocalAgent } = useBuildStore();
   const [connected, setConnected] = useState(false);
   const token = 'clk_8f2a91d4e7';
   useEffect(() => {
      if (!open) return;
      setConnected(false);
      const timer = setTimeout(() => {
         addLocalAgent('MacBook Pro');
         setConnected(true);
         toast.success('MacBook Pro connected as a local agent');
      }, 4500);
      return () => clearTimeout(timer);
   }, [open, addLocalAgent]);

   const commands = ['npm install -g @circle/agent', `circle agent connect --token ${token}`];
   return (
      <Dialog open={open} onOpenChange={onOpenChange}>
         <DialogContent className="sm:max-w-lg">
            <DialogHeader>
               <DialogTitle>Set up a local agent</DialogTitle>
               <DialogDescription>
                  Run builds on your own machine with your tools and credentials.
               </DialogDescription>
            </DialogHeader>
            <ol className="flex flex-col gap-3 text-sm">
               {commands.map((command, index) => (
                  <li key={command} className="flex flex-col gap-1.5">
                     <span className="text-muted-foreground">
                        {index + 1}. {index === 0 ? 'Install the CLI' : 'Connect this workspace'}
                     </span>
                     <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 font-mono text-xs">
                        <span className="flex-1 truncate">{command}</span>
                        <button onClick={() => copy('Command', command)} aria-label="Copy command">
                           <Copy className="size-3.5 text-muted-foreground hover:text-foreground" />
                        </button>
                     </div>
                  </li>
               ))}
            </ol>
            <div
               className={cn(
                  'flex items-center gap-2 rounded-md border px-3 py-2 text-sm',
                  connected ? 'border-green-500/40 text-green-600' : 'text-muted-foreground'
               )}
            >
               {connected ? (
                  <>
                     <Check className="size-4" /> MacBook Pro is connected and selected for Build
                  </>
               ) : (
                  <>
                     <Loader2 className="size-4 animate-spin" /> Waiting for a machine to connect…
                  </>
               )}
            </div>
            <Button disabled={!connected} onClick={() => onOpenChange(false)}>
               Done
            </Button>
         </DialogContent>
      </Dialog>
   );
}

/* ------------------------------ Session rows ------------------------------ */

function SessionRow({ session, issue }: { session: BuildSession; issue: Issue }) {
   const { agents, stopBuild, startBuild, markMerged } = useBuildStore();
   const { updateIssueStatus } = useIssuesStore();
   const agent = agents.find((entry) => entry.id === session.agentId);
   const [logOpen, setLogOpen] = useState(false);
   const [diffOpen, setDiffOpen] = useState(false);
   const [elapsed, setElapsed] = useState(0);

   useEffect(() => {
      if (session.status !== 'running') {
         setElapsed(Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 1000));
         return;
      }
      const timer = setInterval(
         () => setElapsed(Math.round((Date.now() - session.startedAt) / 1000)),
         500
      );
      return () => clearInterval(timer);
   }, [session.status, session.startedAt, session.finishedAt]);

   const progress = Math.round(((session.stepIndex + 1) / session.steps.length) * 100);

   return (
      <div className="flex flex-col gap-1.5 rounded-lg border bg-container p-2.5 text-sm">
         <div className="flex items-center gap-2">
            <AgentAvatar agent={agent} />
            <span className="truncate font-medium">{agent?.name}</span>
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">{elapsed}s</span>
         </div>

         {session.status === 'running' && (
            <>
               <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  <span className="truncate">{session.steps[session.stepIndex]}…</span>
               </div>
               <Progress value={progress} className="h-1" />
            </>
         )}
         {session.status === 'failed' && (
            <div className="flex items-center gap-1.5 text-xs text-red-500">
               <CircleX className="size-3.5" /> Tests failed
            </div>
         )}
         {session.status === 'stopped' && (
            <div className="text-xs text-muted-foreground">Stopped</div>
         )}
         {(session.status === 'succeeded' || session.status === 'merged') && session.pr && (
            <button
               onClick={() => setDiffOpen(true)}
               className="flex items-center gap-1.5 text-left text-xs hover:underline min-w-0"
            >
               {session.status === 'merged' ? (
                  <GitMerge className="size-3.5 shrink-0 text-purple-500" />
               ) : (
                  <GitPullRequestArrow className="size-3.5 shrink-0 text-green-500" />
               )}
               <span className="truncate">{session.pr.title}</span>
               <span className="shrink-0 text-green-600">+{session.pr.additions}</span>
               <span className="shrink-0 text-red-500">−{session.pr.deletions}</span>
            </button>
         )}

         <div className="flex flex-wrap items-center gap-1">
            <Button size="xs" variant="ghost" onClick={() => setLogOpen((value) => !value)}>
               {logOpen ? 'Hide log' : 'Log'}
            </Button>
            {session.status === 'running' && (
               <Button size="xs" variant="ghost" onClick={() => stopBuild(session.id)}>
                  <Square className="size-3" /> Stop
               </Button>
            )}
            {(session.status === 'failed' || session.status === 'stopped') && (
               <Button size="xs" variant="ghost" onClick={() => startBuild(issue, session.agentId)}>
                  <RotateCcw className="size-3" /> Retry
               </Button>
            )}
            {session.status === 'succeeded' && session.pr && (
               <>
                  <Button size="xs" variant="ghost" onClick={() => setDiffOpen(true)}>
                     View diff
                  </Button>
                  <Button
                     size="xs"
                     variant="ghost"
                     onClick={() => {
                        markMerged(session.id);
                        const done = allStatus.find((entry) => entry.id === 'done');
                        if (done) updateIssueStatus(issue.id, done);
                        toast.success(`#${session.pr?.number} merged`, {
                           description: `${issue.identifier} moved to Done`,
                        });
                     }}
                  >
                     <GitMerge className="size-3" /> Merge
                  </Button>
               </>
            )}
         </div>

         {logOpen && (
            <div className="rounded-md bg-muted/50 p-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
               {session.log.map((line, index) => (
                  <div key={index}>{line}</div>
               ))}
            </div>
         )}

         {session.pr && (
            <Dialog open={diffOpen} onOpenChange={setDiffOpen}>
               <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                     <DialogTitle className="flex items-center gap-2">
                        <GitPullRequestArrow className="size-4 text-green-500" />#
                        {session.pr.number} {session.pr.title}
                     </DialogTitle>
                     <DialogDescription>
                        {session.pr.branch} · {session.pr.files.length} files · +
                        {session.pr.additions} −{session.pr.deletions}
                     </DialogDescription>
                  </DialogHeader>
                  <div className="flex flex-col gap-4">
                     {session.pr.files.map((file) => (
                        <DiffView key={file.path} diff={file} />
                     ))}
                  </div>
               </DialogContent>
            </Dialog>
         )}
      </div>
   );
}

/* --------------------------------- Section -------------------------------- */

/**
 * "Build" block at the top of the issue properties: split button to hand
 * the issue to a coding agent (cloud or local), agent picker, related
 * automations, auto-build toggle and the live build sessions.
 */
export function BuildSection({ issue }: { issue: Issue }) {
   const {
      agents,
      selectedAgentId,
      sessions,
      autoBuild,
      selectAgent,
      completeSetup,
      startBuild,
      toggleAutoBuild,
   } = useBuildStore();
   const [setupOpen, setSetupOpen] = useState(false);
   const [localOpen, setLocalOpen] = useState(false);
   const selected = agents.find((agent) => agent.id === selectedAgentId) ?? agents[0];
   const issueSessions = sessions.filter((session) => session.issueIdentifier === issue.identifier);
   const running = issueSessions.some((session) => session.status === 'running');
   const cloud = agents.filter((agent) => agent.kind === 'cloud');
   const local = agents.filter((agent) => agent.kind === 'local');
   const matchingAutomations = automationTemplates.filter((template) =>
      issue.labels.some((label) => label.id === 'bug')
         ? template.categories.includes('engineering')
         : template.categories.includes('triage')
   );

   // Auto-build: when the issue enters Todo, hand it to the selected agent.
   const statusCategory = issue.status.category;
   useEffect(() => {
      if (!autoBuild[issue.identifier] || statusCategory !== 'unstarted') return;
      if (running || selected.needsSetup) return;
      startBuild(issue);
      toast(`Auto-build: ${selected.name} picked up ${issue.identifier}`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [statusCategory]);

   const build = () => {
      if (selected.needsSetup) {
         setSetupOpen(true);
         return;
      }
      startBuild(issue);
      toast(`${selected.name} started working on ${issue.identifier}`);
   };

   return (
      <div className="flex flex-col gap-2">
         <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full border bg-container shadow-xs ring-1 ring-indigo-500/20">
               <button
                  onClick={build}
                  disabled={running}
                  className="flex items-center gap-1.5 rounded-l-full py-1 pl-2.5 pr-2 text-sm hover:bg-accent/60 disabled:opacity-60"
               >
                  {running ? (
                     <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                     <SquareTerminal className="size-3.5" />
                  )}
                  {running ? 'Building…' : 'Build'}
               </button>
               <DropdownMenu>
                  <DropdownMenuTrigger
                     className="rounded-r-full border-l py-1.5 pl-1.5 pr-2 hover:bg-accent/60 outline-none"
                     aria-label="Choose build agent"
                  >
                     <ChevronDown className="size-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-64">
                     <DropdownMenuLabel className="flex items-center gap-1.5">
                        <Cloud className="size-3.5" /> Cloud
                     </DropdownMenuLabel>
                     {cloud.map((agent) => (
                        <DropdownMenuItem key={agent.id} onClick={() => selectAgent(agent.id)}>
                           <AgentAvatar agent={agent} />
                           <span>{agent.name}</span>
                           {agent.needsSetup && (
                              <span className="rounded border px-1 text-[10px] text-muted-foreground">
                                 Needs setup
                              </span>
                           )}
                           {agent.id === selectedAgentId && <Check className="ml-auto size-4" />}
                        </DropdownMenuItem>
                     ))}
                     <DropdownMenuSeparator />
                     <DropdownMenuLabel>Local</DropdownMenuLabel>
                     {local.map((agent) => (
                        <DropdownMenuItem key={agent.id} onClick={() => selectAgent(agent.id)}>
                           <AgentAvatar agent={agent} />
                           <span>{agent.name}</span>
                           {agent.id === selectedAgentId && <Check className="ml-auto size-4" />}
                        </DropdownMenuItem>
                     ))}
                     <DropdownMenuItem onClick={() => setLocalOpen(true)}>
                        <Plus className="size-4" /> Set up local agents…
                     </DropdownMenuItem>
                  </DropdownMenuContent>
               </DropdownMenu>
            </div>
            <span className="truncate text-xs text-muted-foreground">with {selected.name}</span>
         </div>

         <Popover>
            <PopoverTrigger className="flex items-center gap-2 rounded-md px-1 py-0.5 text-sm text-muted-foreground hover:bg-accent/50 hover:text-foreground w-fit">
               <Workflow className="size-3.5" /> Automations
               <span className="text-xs">{matchingAutomations.length}</span>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-1.5">
               {matchingAutomations.map((template) => (
                  <div
                     key={template.id}
                     className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent/50"
                  >
                     <Zap className="size-3.5 text-muted-foreground" />
                     <span className="flex-1 truncate">{template.name}</span>
                     <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                           toast(`Running “${template.name}” on ${issue.identifier}…`);
                           setTimeout(
                              () =>
                                 toast.success(`“${template.name}” finished`, {
                                    description: `${template.action.label} on ${issue.identifier}`,
                                 }),
                              2200
                           );
                        }}
                     >
                        <Play className="size-3" /> Run
                     </Button>
                  </div>
               ))}
            </PopoverContent>
         </Popover>

         <label className="flex items-center gap-2 px-1 text-sm text-muted-foreground cursor-pointer">
            <Switch
               checked={Boolean(autoBuild[issue.identifier])}
               onCheckedChange={() => {
                  toggleAutoBuild(issue.identifier);
                  toast.success(
                     autoBuild[issue.identifier]
                        ? 'Auto-build turned off'
                        : `${selected.name} will build automatically when this issue moves to Todo`
                  );
               }}
               className="scale-75 -ml-1"
            />
            Auto-build
         </label>

         {issueSessions.length > 0 && (
            <div className="flex flex-col gap-2">
               {issueSessions.map((session) => (
                  <SessionRow key={session.id} session={session} issue={issue} />
               ))}
            </div>
         )}

         <CodeAccessDialog
            open={setupOpen}
            onOpenChange={setSetupOpen}
            onDone={() => {
               completeSetup(selected.id);
               startBuild(issue, selected.id);
            }}
         />
         <LocalAgentDialog open={localOpen} onOpenChange={setLocalOpen} />
      </div>
   );
}
