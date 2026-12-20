'use client';

import { runAgent } from '@/components/common/agent/agent-runner';
import { CyclePlayIcon } from '@/components/common/cycles/cycle-line';
import { AddLinkDialog } from '@/components/common/issues/issue-links';
import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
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
   DropdownMenuShortcut,
   DropdownMenuSub,
   DropdownMenuSubContent,
   DropdownMenuSubTrigger,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { notifyIssueCreated, nextIssueIdentifier } from '@/lib/issue-toast';
import { issueAsMarkdown, issueAsPrompt, issueEverythingAsMarkdown } from '@/lib/issue-markdown';
import { parseWhen } from '@/lib/parse-when';
import { cn } from '@/lib/utils';
import { branchNameFor, getScopedAnswer } from '@/mock-data/agent-context';
import { automationTemplates } from '@/mock-data/automations';
import { getCurrentCycle, getUpcomingCycle } from '@/mock-data/cycles';
import { Issue } from '@/mock-data/issues';
import { labels as allLabels } from '@/mock-data/labels';
import { priorities } from '@/mock-data/priorities';
import { releasePipelines } from '@/mock-data/releases';
import { status as allStatus } from '@/mock-data/status';
import { teams } from '@/mock-data/teams';
import { users } from '@/mock-data/users';
import { useAgentChatStore } from '@/store/agent-chat-store';
import { useAgentPanelStore } from '@/store/agent-panel-store';
import { useIssuesStore } from '@/store/issues-store';
import { useRightPanelStore } from '@/store/right-panel-store';
import { useWorkbenchStore } from '@/store/workbench-store';
import {
   addDays,
   addHours,
   addMonths,
   format,
   nextFriday,
   nextMonday,
   setHours,
   setMinutes,
   startOfDay,
} from 'date-fns';
import {
   AlarmClock,
   AppWindow,
   Ban,
   BarChart3,
   Bell,
   BellOff,
   BookOpen,
   Bot,
   Box,
   Bug,
   CalendarCheck,
   CalendarDays,
   CalendarPlus,
   CalendarX,
   Check,
   CircleCheck,
   CircleSlash,
   CircleX,
   Clipboard,
   Copy,
   CopyPlus,
   ExternalLink,
   FileStack,
   FileText,
   Files,
   Flag,
   Gauge,
   GitBranch,
   GitPullRequestArrow,
   Hammer,
   History,
   IdCard,
   Lightbulb,
   Link,
   Link2,
   ListPlus,
   ListTree,
   Monitor,
   MoreHorizontal,
   OctagonAlert,
   Play,
   Repeat,
   Rocket,
   Sparkles,
   Star,
   Tag,
   Trash2,
   Type,
   UserX,
   UsersRound,
   Zap,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

/* --------------------------------- Helpers -------------------------------- */

const copyText = async (label: string, text: string, html?: string) => {
   try {
      if (html && typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
         await navigator.clipboard.write([
            new ClipboardItem({
               'text/plain': new Blob([text], { type: 'text/plain' }),
               'text/html': new Blob([html], { type: 'text/html' }),
            }),
         ]);
      } else {
         await navigator.clipboard.writeText(text);
      }
      toast.success(`${label} copied to clipboard`);
   } catch {
      toast.error('Could not access the clipboard');
   }
};

const dayHint = (date: Date, now: Date) =>
   format(date, date.getFullYear() === now.getFullYear() ? 'EEE, d MMM' : 'EEE, d MMM, yyyy');
const timeHint = (date: Date) => format(date, 'EEE, d MMM, h:mm a');

/** Search fields currently on screen; the deepest (last opened) one gets typed keys. */
const searchStack: HTMLInputElement[] = [];

/**
 * Search field at the top of a sub-menu. Typing goes to the deepest open
 * sub-menu's field even when the pointer (and Radix focus) is on a menu
 * item, so "Due date → type 7 days → Enter" always works.
 */
function MenuSearch({
   placeholder,
   value,
   onChange,
   onEnter,
}: {
   placeholder: string;
   value: string;
   onChange: (value: string) => void;
   onEnter?: () => void;
}) {
   const ref = useRef<HTMLInputElement>(null);

   useEffect(() => {
      const input = ref.current;
      if (!input) return;
      searchStack.push(input);
      const onKeyDown = (event: KeyboardEvent) => {
         if (searchStack[searchStack.length - 1] !== input) return;
         if (document.activeElement === input) return;
         const printable =
            event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
         if (!printable && event.key !== 'Backspace') return;
         event.stopPropagation();
         input.focus();
      };
      window.addEventListener('keydown', onKeyDown, true);
      return () => {
         window.removeEventListener('keydown', onKeyDown, true);
         const index = searchStack.indexOf(input);
         if (index !== -1) searchStack.splice(index, 1);
      };
   }, []);

   return (
      <div className="-mx-1 -mt-1 mb-1 border-b px-3 py-2">
         <input
            ref={ref}
            autoFocus
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
               if (event.key === 'Enter' && onEnter) {
                  event.preventDefault();
                  onEnter();
                  return;
               }
               if (!['ArrowDown', 'ArrowUp', 'Escape', 'Tab'].includes(event.key)) {
                  event.stopPropagation();
               }
            }}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
         />
      </div>
   );
}

function Hint({ children }: { children: React.ReactNode }) {
   return (
      <span className="ml-auto pl-4 text-xs text-muted-foreground tabular-nums">{children}</span>
   );
}

const matches = (label: string, query: string) =>
   label.toLowerCase().includes(query.trim().toLowerCase());

type DialogKind = 'link' | 'pr' | 'history' | 'due' | 'remind' | null;

/* ---------------------------------- Menu ---------------------------------- */

/**
 * Issue "⋯" menu, mirroring Linear: every entry has its icon, sub-menus
 * have search fields (teams, natural-language due dates and reminders,
 * pipelines → releases, templates, automations) and every action works on
 * the mock store (or the clipboard). Shortcuts listed in the menu work too
 * when you're not typing.
 */
export function IssueActionsMenu({
   issue,
   favorite,
   onToggleFavorite,
}: {
   issue: Issue;
   favorite: boolean;
   onToggleFavorite: () => void;
}) {
   const router = useRouter();
   const { orgId } = useParams<{ orgId: string }>();
   const { issues, addIssue, deleteIssue, updateIssue, updateIssueStatus } = useIssuesStore();
   const { openPanelOfType } = useRightPanelStore();
   const { dockedChatId, setDockedChat } = useAgentPanelStore();
   const { sendMessage } = useAgentChatStore();
   const { openTab } = useWorkbenchStore();

   const [subscribed, setSubscribed] = useState(true);
   const [confirmDelete, setConfirmDelete] = useState(false);
   const [dialog, setDialog] = useState<DialogKind>(null);
   const [input, setInput] = useState('');
   const [teamId, setTeamId] = useState(teams[0].id);
   const [release, setRelease] = useState<{ pipeline: string; id: string; name: string } | null>(
      null
   );
   const [reminder, setReminder] = useState<Date | null>(null);
   const [customDate, setCustomDate] = useState<Date | undefined>();
   const [customTime, setCustomTime] = useState('09:00');
   // One search query per sub-menu.
   const [search, setSearch] = useState<Record<string, string>>({});
   const query = (key: string) => search[key] ?? '';
   const setQuery = (key: string) => (value: string) =>
      setSearch((current) => ({ ...current, [key]: value }));
   const [now, setNow] = useState(() => new Date());
   const [menuOpen, setMenuOpen] = useState(false);

   const url = () => `${window.location.origin}/${orgId}/issue/${issue.identifier}`;
   const branch = branchNameFor(issue);

   /* ------------------------------ Actions ------------------------------ */

   const openInWorkbench = () => {
      openTab(issue.identifier);
      router.push(`/${orgId}/workbench`);
   };

   const findSuggestions = () => {
      openPanelOfType('agent');
      const prompt = 'Find related issues and suggest labels, owner and priority';
      const answer = getScopedAnswer('find related issues', { kind: 'issue', issue }, issues);
      if (!answer) return;
      const result = sendMessage(prompt, {
         chatId: dockedChatId,
         activate: false,
         reply: answer.reply,
         steps: answer.steps,
         context: {
            kind: 'issue',
            label: `${issue.identifier} ${issue.title}`,
            ref: issue.identifier,
         },
      });
      if (result.chatId !== dockedChatId) setDockedChat(result.chatId);
      runAgent(result.chatId, result.assistantMessageId, answer.reply, prompt, answer.steps);
   };

   const createIssue = (title: string, extra: Partial<Issue> = {}) => {
      const identifier = nextIssueIdentifier(issues.map((entry) => entry.identifier));
      const todo = allStatus.find((entry) => entry.id === 'to-do') ?? issue.status;
      addIssue({
         ...issue,
         links: undefined,
         id: `${Date.now()}`,
         identifier,
         title,
         status: todo,
         createdAt: new Date().toISOString(),
         ...extra,
      });
      return identifier;
   };

   const createRelated = (title: string) => {
      const identifier = createIssue(title);
      notifyIssueCreated({ identifier, title }, () => router.push(`/${orgId}/issue/${identifier}`));
   };

   const setStatus = (id: string) => {
      const target = allStatus.find((entry) => entry.id === id);
      if (!target) return;
      updateIssueStatus(issue.id, target);
      toast.success(`${issue.identifier} marked as ${target.name}`);
   };

   const setDueDate = (date: Date | null) => {
      updateIssue(issue.id, { dueDate: date ? format(date, 'yyyy-MM-dd') : undefined });
      toast.success(date ? `Due date set to ${format(date, 'EEE, d MMM')}` : 'Due date removed');
   };

   const remind = (date: Date, label?: string) => {
      setReminder(date);
      toast.success(`Reminder set${label ? ` — ${label.toLowerCase()}` : ''}`, {
         description: `You'll get an inbox notification for ${issue.identifier} on ${timeHint(date)}`,
      });
   };

   const clearField = (
      field: 'assignee' | 'priority' | 'labels' | 'project' | 'cycle' | 'dueDate'
   ) => {
      const patch: Partial<Issue> =
         field === 'assignee'
            ? { assignee: null }
            : field === 'priority'
              ? {
                   priority:
                      priorities.find((entry) => entry.id === 'no-priority') ?? issue.priority,
                }
              : field === 'labels'
                ? { labels: [] }
                : field === 'project'
                  ? { project: undefined }
                  : field === 'cycle'
                    ? { cycleId: '' }
                    : { dueDate: undefined };
      updateIssue(issue.id, patch);
      toast.success(
         {
            assignee: 'Assignee removed',
            priority: 'Priority removed',
            labels: 'Labels removed',
            project: 'Removed from project',
            cycle: 'Removed from cycle',
            dueDate: 'Due date removed',
         }[field]
      );
   };

   const copyActions = {
      id: () => copyText('Issue ID', issue.identifier),
      url: () => copyText('Issue URL', url()),
      title: () => copyText('Title', issue.title),
      titleAsLink: () =>
         copyText(
            'Title as link',
            `[${issue.identifier} ${issue.title}](${url()})`,
            `<a href="${url()}">${issue.identifier} ${issue.title}</a>`
         ),
      markdown: () => copyText('Issue as Markdown', issueAsMarkdown(issue)),
      everything: () => copyText('Everything as Markdown', issueEverythingAsMarkdown(issue, url())),
      prompt: () => copyText('Prompt', issueAsPrompt(issue, branch)),
      branch: () => copyText('Branch name', branch),
   };

   const remove = () => {
      const snapshot = issue;
      deleteIssue(issue.id);
      router.push(`/${orgId}/team/CORE/all`);
      toast(`${snapshot.identifier} deleted`, {
         description: 'Available in “Recently deleted” for 30 days',
         action: { label: 'Undo', onClick: () => addIssue(snapshot) },
      });
   };

   const submitPr = () => {
      toast.success(`Pull request #${input.replace('#', '')} linked`);
      setDialog(null);
      setInput('');
   };

   /* ----------------------------- Shortcuts ----------------------------- */

   useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
         const target = event.target as HTMLElement | null;
         if (target?.closest('input, textarea, [contenteditable="true"], [role="menu"]')) return;
         const mod = event.metaKey || event.ctrlKey;
         if (mod && event.altKey && event.code === 'KeyJ') {
            event.preventDefault();
            openInWorkbench();
         } else if (mod && event.altKey && event.code === 'KeyC') {
            event.preventDefault();
            copyActions.everything();
         } else if (mod && event.altKey && event.code === 'KeyP') {
            event.preventDefault();
            copyActions.prompt();
         } else if (mod && event.shiftKey && event.code === 'Quote') {
            event.preventDefault();
            copyActions.title();
         } else if (
            mod &&
            !event.shiftKey &&
            !event.altKey &&
            event.code === 'KeyC' &&
            !window.getSelection()?.toString()
         ) {
            event.preventDefault();
            copyActions.titleAsLink();
         } else if (event.shiftKey && !mod && event.code === 'KeyS') {
            event.preventDefault();
            setSubscribed((value) => {
               toast.success(value ? 'Unsubscribed' : 'Subscribed to updates');
               return !value;
            });
         } else if (mod && event.key === 'Backspace') {
            event.preventDefault();
            setConfirmDelete(true);
         }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [issue.identifier]);

   /* --------------------------- Computed options ------------------------ */

   const current = getCurrentCycle();
   const upcoming = getUpcomingCycle();

   const dueOptions = useMemo(
      () => [
         { label: 'Tomorrow', date: startOfDay(addDays(now, 1)) },
         { label: 'End of this week', date: startOfDay(nextFriday(now)) },
         { label: 'In one week', date: startOfDay(addDays(now, 7)) },
         { label: 'End of this cycle', date: new Date(`${current.endDate}T00:00:00`) },
         { label: 'End of next cycle', date: new Date(`${upcoming.endDate}T00:00:00`) },
      ],
      [now, current.endDate, upcoming.endDate]
   );

   const remindOptions = useMemo(() => {
      const morning = setMinutes(setHours(now, 9), 0);
      return [
         { label: 'In the morning', date: morning > now ? morning : addDays(morning, 1) },
         { label: 'An hour from now', date: addHours(now, 1) },
         { label: 'In 3 hours', date: addHours(now, 3) },
         { label: 'This evening', date: setMinutes(setHours(now, 18), 0) },
         { label: 'Tomorrow', date: addDays(morning, 1) },
         { label: 'Next week', date: setMinutes(setHours(nextMonday(now), 9), 0) },
         { label: 'A month from now', date: addMonths(morning, 1) },
         {
            label: 'Next cycle',
            date: setMinutes(setHours(new Date(`${upcoming.startDate}T00:00:00`), 9), 0),
            noHint: true,
         },
      ].filter((option) => option.label !== 'This evening' || option.date > now);
   }, [now, upcoming.startDate]);

   const parsedDue = parseWhen(query('due'), now, false);
   const parsedRemind = parseWhen(query('remind'), now, true);

   const templates = [
      { name: 'Bug report', icon: Bug, label: 'bug', priority: 'high' },
      { name: 'Feature request', icon: Lightbulb, label: 'feature', priority: 'medium' },
      { name: 'Documentation', icon: BookOpen, label: 'documentation', priority: 'low' },
      { name: 'Performance', icon: Gauge, label: 'performance', priority: 'high' },
   ];

   const subTrigger = 'gap-2';
   const sub = 'min-w-56';

   return (
      <>
         <DropdownMenu
            open={menuOpen}
            onOpenChange={(open) => {
               setMenuOpen(open);
               if (open) {
                  setNow(new Date());
                  setSearch({});
               }
            }}
         >
            <DropdownMenuTrigger
               className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
               aria-label="Issue actions"
            >
               <MoreHorizontal className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
               {/* Team */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <UsersRound className="size-4" /> Team
                     <DropdownMenuShortcut>⌘⇧M</DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-64">
                     <MenuSearch
                        placeholder="Move to team…"
                        value={query('team')}
                        onChange={setQuery('team')}
                     />
                     {teams
                        .filter((team) => matches(`${team.name} ${team.id}`, query('team')))
                        .map((team) => (
                           <DropdownMenuItem
                              key={team.id}
                              onClick={() => {
                                 if (team.id === teamId) return;
                                 setTeamId(team.id);
                                 toast.success(`${issue.identifier} moved to ${team.name}`);
                              }}
                           >
                              <span className="w-4 text-center">{team.icon}</span>
                              <span className="truncate">{team.name}</span>
                              <span className="text-xs text-muted-foreground">{team.id}</span>
                              {team.id === teamId && <Check className="ml-auto size-4" />}
                           </DropdownMenuItem>
                        ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Due date */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <CalendarPlus className="size-4" /> Due date
                     <DropdownMenuShortcut>⇧D</DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-72">
                     <MenuSearch
                        placeholder="Try: 24h, 7 days, Feb 9"
                        value={query('due')}
                        onChange={setQuery('due')}
                        onEnter={() => {
                           if (!parsedDue) return;
                           setDueDate(parsedDue);
                           setMenuOpen(false);
                        }}
                     />
                     {parsedDue && (
                        <DropdownMenuItem onClick={() => setDueDate(parsedDue)}>
                           <CalendarCheck className="size-4" /> Due
                           <Hint>{dayHint(parsedDue, now)}</Hint>
                        </DropdownMenuItem>
                     )}
                     {matches('Custom…', query('due')) && (
                        <DropdownMenuItem
                           onClick={() => {
                              setCustomDate(
                                 issue.dueDate ? new Date(`${issue.dueDate}T00:00:00`) : undefined
                              );
                              setDialog('due');
                           }}
                        >
                           <CalendarDays className="size-4" /> Custom…
                        </DropdownMenuItem>
                     )}
                     {dueOptions
                        .filter((option) => matches(option.label, query('due')))
                        .map((option) => (
                           <DropdownMenuItem
                              key={option.label}
                              onClick={() => setDueDate(option.date)}
                           >
                              <CalendarDays className="size-4" /> {option.label}
                              <Hint>{dayHint(option.date, now)}</Hint>
                           </DropdownMenuItem>
                        ))}
                     {issue.dueDate && (
                        <>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem onClick={() => setDueDate(null)}>
                              <CalendarX className="size-4" /> Remove due date
                              <Hint>{dayHint(new Date(`${issue.dueDate}T00:00:00`), now)}</Hint>
                           </DropdownMenuItem>
                        </>
                     )}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Release: pipeline › releases */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <Rocket className="size-4" /> Release
                     <DropdownMenuShortcut>⌥R</DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-60">
                     <MenuSearch
                        placeholder="Select pipeline…"
                        value={query('pipeline')}
                        onChange={setQuery('pipeline')}
                     />
                     {releasePipelines
                        .filter((pipeline) => matches(pipeline.name, query('pipeline')))
                        .map((pipeline) => {
                           const key = `release-${pipeline.id}`;
                           const list = pipeline.releases.filter((entry) =>
                              matches(entry.name, query(key))
                           );
                           const planned = list.filter((entry) => entry.status === 'planned');
                           const completed = list.filter((entry) => entry.status === 'completed');
                           const item = (entry: (typeof list)[number]) => (
                              <DropdownMenuItem
                                 key={entry.id}
                                 onClick={() => {
                                    setRelease({
                                       pipeline: pipeline.name,
                                       id: entry.id,
                                       name: entry.name,
                                    });
                                    toast.success(`${issue.identifier} added to ${entry.name}`, {
                                       description: pipeline.name,
                                       ...(pipeline.id === 'lndev-ui' &&
                                       entry.status === 'completed'
                                          ? {
                                               action: {
                                                  label: 'View release',
                                                  onClick: () =>
                                                     router.push(`/${orgId}/release/${entry.id}`),
                                               },
                                            }
                                          : {}),
                                    });
                                 }}
                              >
                                 <span
                                    className={cn(
                                       'inline-flex size-4 items-center justify-center rounded',
                                       entry.status === 'planned'
                                          ? 'border border-dashed border-indigo-400'
                                          : 'bg-indigo-500 text-white'
                                    )}
                                 >
                                    <Rocket className="size-2.5" />
                                 </span>
                                 <span className="font-mono text-xs">{entry.name}</span>
                                 <span className="text-xs text-muted-foreground">
                                    {format(new Date(`${entry.date}T12:00:00`), 'MMM d')}
                                 </span>
                                 {release?.id === entry.id && <Check className="ml-auto size-4" />}
                              </DropdownMenuItem>
                           );
                           return (
                              <DropdownMenuSub key={pipeline.id}>
                                 <DropdownMenuSubTrigger className={subTrigger}>
                                    <span className="truncate">{pipeline.name}</span>
                                    {release?.pipeline === pipeline.name && (
                                       <Check className="ml-auto size-3.5" />
                                    )}
                                 </DropdownMenuSubTrigger>
                                 <DropdownMenuSubContent className="w-64">
                                    <MenuSearch
                                       placeholder={`Add to ${pipeline.name} releases…`}
                                       value={query(key)}
                                       onChange={setQuery(key)}
                                    />
                                    {planned.length > 0 && (
                                       <DropdownMenuLabel className="text-xs text-muted-foreground">
                                          Planned
                                       </DropdownMenuLabel>
                                    )}
                                    {planned.map(item)}
                                    {completed.length > 0 && (
                                       <DropdownMenuLabel className="text-xs text-muted-foreground">
                                          Completed
                                       </DropdownMenuLabel>
                                    )}
                                    {completed.map(item)}
                                    {list.length === 0 && (
                                       <p className="px-2 py-2 text-xs text-muted-foreground">
                                          No releases
                                       </p>
                                    )}
                                 </DropdownMenuSubContent>
                              </DropdownMenuSub>
                           );
                        })}
                     {release && (
                        <>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem
                              onClick={() => {
                                 setRelease(null);
                                 toast.success(`Removed from ${release.name}`);
                              }}
                           >
                              <CircleSlash className="size-4" /> Remove from {release.name}
                           </DropdownMenuItem>
                        </>
                     )}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               <DropdownMenuItem onClick={() => setDialog('link')}>
                  <Link2 className="size-4" /> Add link…
                  <DropdownMenuShortcut>Ctrl L</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem onClick={() => setDialog('pr')}>
                  <GitPullRequestArrow className="size-4" /> Add pull request…
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={() => {
                     router.push(`/${orgId}/documents`);
                     toast.success(`Document created for ${issue.identifier}`);
                  }}
               >
                  <FileText className="size-4" /> Add document
               </DropdownMenuItem>

               <DropdownMenuSeparator />

               {/* Create related */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <ListPlus className="size-4" /> Create related
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className={sub}>
                     <DropdownMenuItem
                        onClick={() => createRelated(`Sub-issue of ${issue.identifier}`)}
                     >
                        <ListTree className="size-4" /> Sub-issue
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => createRelated(`Related to ${issue.identifier}`)}
                     >
                        <Link className="size-4" /> Related issue
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => createRelated(`Blocks ${issue.identifier}`)}>
                        <Ban className="size-4" /> Blocking issue
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => createRelated(`Blocked by ${issue.identifier}`)}
                     >
                        <OctagonAlert className="size-4" /> Blocked by issue
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Mark as */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <Flag className="size-4" /> Mark as
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className={sub}>
                     <DropdownMenuItem onClick={() => setStatus('done')}>
                        <CircleCheck className="size-4 text-indigo-500" /> Done
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setStatus('canceled')}>
                        <CircleX className="size-4" /> Canceled
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setStatus('duplicate')}>
                        <Copy className="size-4" /> Duplicate
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Remove */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <CircleSlash className="size-4" /> Remove
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className={sub}>
                     <DropdownMenuItem
                        disabled={!issue.assignee}
                        onClick={() => clearField('assignee')}
                     >
                        <UserX className="size-4" /> Assignee
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        disabled={issue.priority.id === 'no-priority'}
                        onClick={() => clearField('priority')}
                     >
                        <BarChart3 className="size-4" /> Priority
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        disabled={issue.labels.length === 0}
                        onClick={() => clearField('labels')}
                     >
                        <Tag className="size-4" /> All labels
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        disabled={!issue.project}
                        onClick={() => clearField('project')}
                     >
                        <Box className="size-4" /> From project
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        disabled={!issue.cycleId}
                        onClick={() => clearField('cycle')}
                     >
                        <CyclePlayIcon className="size-4" /> From cycle
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        disabled={!issue.dueDate}
                        onClick={() => clearField('dueDate')}
                     >
                        <CalendarX className="size-4" /> Due date
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               <DropdownMenuSeparator />

               {/* Copy */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <Clipboard className="size-4" /> Copy
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-72">
                     <DropdownMenuItem onClick={copyActions.id}>
                        <IdCard className="size-4" /> ID
                        <DropdownMenuShortcut>⌘.</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={copyActions.url}>
                        <Link2 className="size-4" /> URL
                        <DropdownMenuShortcut>⌘⇧,</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={copyActions.title}>
                        <Type className="size-4" /> Title
                        <DropdownMenuShortcut>⌘⇧&apos;</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={copyActions.titleAsLink}>
                        <Link className="size-4" /> Title as link
                        <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuSeparator />
                     <DropdownMenuItem onClick={copyActions.markdown}>
                        <FileText className="size-4" /> As Markdown
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={copyActions.everything}>
                        <Files className="size-4" /> Everything as Markdown
                        <DropdownMenuShortcut>⌘⌥C</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={copyActions.prompt}>
                        <Bot className="size-4" /> As prompt
                        <DropdownMenuShortcut>⌘⌥P</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuSeparator />
                     <DropdownMenuItem onClick={copyActions.branch}>
                        <GitBranch className="size-4" /> Branch name
                        <DropdownMenuShortcut>⌘⇧.</DropdownMenuShortcut>
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Convert to */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <Repeat className="size-4" /> Convert to
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className={sub}>
                     <DropdownMenuItem
                        onClick={() => toast.success(`${issue.identifier} converted to a project`)}
                     >
                        <Box className="size-4" /> Project
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => toast.success(`${issue.identifier} converted to a document`)}
                     >
                        <FileText className="size-4" /> Document
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               <DropdownMenuItem
                  onClick={() => {
                     const id = createIssue(`${issue.title} (copy)`, {
                        status: issue.status,
                        links: issue.links,
                     });
                     router.push(`/${orgId}/issue/${id}`);
                     toast.success(`Copied as ${id}`);
                  }}
               >
                  <CopyPlus className="size-4" /> Make a copy…
               </DropdownMenuItem>

               {/* Apply template */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <FileStack className="size-4" /> Apply template
                     <DropdownMenuShortcut>⌘⌥T</DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-60">
                     <MenuSearch
                        placeholder="Apply template…"
                        value={query('template')}
                        onChange={setQuery('template')}
                     />
                     {templates
                        .filter((template) => matches(template.name, query('template')))
                        .map((template) => (
                           <DropdownMenuItem
                              key={template.name}
                              onClick={() => {
                                 const label = allLabels.find(
                                    (entry) => entry.id === template.label
                                 );
                                 const priority = priorities.find(
                                    (entry) => entry.id === template.priority
                                 );
                                 const setPriority =
                                    priority && issue.priority.id === 'no-priority';
                                 updateIssue(issue.id, {
                                    labels:
                                       label && !issue.labels.some((entry) => entry.id === label.id)
                                          ? [...issue.labels, label]
                                          : issue.labels,
                                    ...(setPriority ? { priority } : {}),
                                 });
                                 toast.success(`“${template.name}” template applied`, {
                                    description: `${label?.name ?? ''} label${setPriority ? ` · ${priority?.name} priority` : ''}`,
                                 });
                              }}
                           >
                              <template.icon className="size-4" /> {template.name}
                           </DropdownMenuItem>
                        ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               {/* Open in */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <ExternalLink className="size-4" /> Open in
                     <DropdownMenuShortcut>W then O</DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className={sub}>
                     <DropdownMenuItem onClick={() => window.open(url(), '_blank')}>
                        <AppWindow className="size-4" /> New tab
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => toast('Opening in the desktop app…')}>
                        <Monitor className="size-4" /> Desktop app
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={openInWorkbench}>
                        <Hammer className="size-4" /> Workbench
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               <DropdownMenuSeparator />

               <DropdownMenuItem
                  onClick={() => {
                     onToggleFavorite();
                     toast.success(favorite ? 'Removed from favorites' : 'Added to favorites');
                  }}
               >
                  <Star className={cn('size-4', favorite && 'fill-yellow-400 text-yellow-400')} />
                  {favorite ? 'Unfavorite' : 'Favorite'}
                  <DropdownMenuShortcut>⌥F</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem onClick={openInWorkbench}>
                  <Hammer className="size-4" /> Open in workbench
                  <DropdownMenuShortcut>⌘⌥J</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={() => {
                     setSubscribed((value) => !value);
                     toast.success(subscribed ? 'Unsubscribed' : 'Subscribed to updates');
                  }}
               >
                  {subscribed ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                  {subscribed ? 'Unsubscribe' : 'Subscribe'}
                  <DropdownMenuShortcut>⇧S</DropdownMenuShortcut>
               </DropdownMenuItem>

               {/* Remind me */}
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <AlarmClock className="size-4" /> Remind me
                     <DropdownMenuShortcut>
                        {reminder ? format(reminder, 'MMM d') : '⇧H'}
                     </DropdownMenuShortcut>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-80">
                     <MenuSearch
                        placeholder="Try: 4 pm, 2 days, in 5 weeks…"
                        value={query('remind')}
                        onChange={setQuery('remind')}
                        onEnter={() => {
                           if (!parsedRemind) return;
                           remind(parsedRemind);
                           setMenuOpen(false);
                        }}
                     />
                     {parsedRemind && (
                        <DropdownMenuItem onClick={() => remind(parsedRemind)}>
                           <AlarmClock className="size-4" /> Remind me
                           <Hint>{timeHint(parsedRemind)}</Hint>
                        </DropdownMenuItem>
                     )}
                     {remindOptions
                        .filter((option) => matches(option.label, query('remind')))
                        .map((option) => (
                           <DropdownMenuItem
                              key={option.label}
                              onClick={() => remind(option.date, option.label)}
                           >
                              <AlarmClock className="size-4" /> {option.label}
                              {!option.noHint && <Hint>{timeHint(option.date)}</Hint>}
                           </DropdownMenuItem>
                        ))}
                     {matches('Custom…', query('remind')) && (
                        <DropdownMenuItem
                           onClick={() => {
                              setCustomDate(undefined);
                              setCustomTime('09:00');
                              setDialog('remind');
                           }}
                        >
                           <AlarmClock className="size-4" /> Custom…
                        </DropdownMenuItem>
                     )}
                     {reminder && (
                        <>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem
                              onClick={() => {
                                 setReminder(null);
                                 toast.success('Reminder removed');
                              }}
                           >
                              <CircleSlash className="size-4" /> Remove reminder
                              <Hint>{timeHint(reminder)}</Hint>
                           </DropdownMenuItem>
                        </>
                     )}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>

               <DropdownMenuSeparator />

               <DropdownMenuItem onClick={findSuggestions}>
                  <Sparkles className="size-4" /> Find suggestions
               </DropdownMenuItem>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className={subTrigger}>
                     <Play className="size-4" /> Run automation…
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-64">
                     <MenuSearch
                        placeholder="Run automation…"
                        value={query('automation')}
                        onChange={setQuery('automation')}
                     />
                     {automationTemplates
                        .filter((template) => matches(template.name, query('automation')))
                        .map((template) => (
                           <DropdownMenuItem
                              key={template.id}
                              onClick={() => {
                                 toast(`Running “${template.name}”…`);
                                 setTimeout(
                                    () =>
                                       toast.success(
                                          `“${template.name}” done on ${issue.identifier}`
                                       ),
                                    2000
                                 );
                              }}
                           >
                              <Zap className="size-4" />
                              <span className="truncate">{template.name}</span>
                           </DropdownMenuItem>
                        ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuItem onClick={() => setDialog('history')}>
                  <History className="size-4" /> Show description history
               </DropdownMenuItem>

               <DropdownMenuSeparator />

               <DropdownMenuItem
                  className="text-red-500 focus:text-red-500"
                  onClick={() => setConfirmDelete(true)}
               >
                  <Trash2 className="size-4" /> Delete
                  <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
               </DropdownMenuItem>
            </DropdownMenuContent>
         </DropdownMenu>

         {/* Delete confirmation */}
         <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
               <AlertDialogHeader>
                  <AlertDialogTitle>
                     Delete “{issue.identifier} – {issue.title}”?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                     Deleted issues are available in the “Recently deleted” view for 30 days, before
                     they are permanently deleted.
                  </AlertDialogDescription>
               </AlertDialogHeader>
               <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={remove}>
                     Delete
                  </AlertDialogAction>
               </AlertDialogFooter>
            </AlertDialogContent>
         </AlertDialog>

         {dialog === 'link' && <AddLinkDialog issue={issue} onClose={() => setDialog(null)} />}

         {/* Custom due date / reminder */}
         <Dialog
            open={dialog === 'due' || dialog === 'remind'}
            onOpenChange={(open) => !open && setDialog(null)}
         >
            <DialogContent className="sm:max-w-sm">
               <DialogHeader>
                  <DialogTitle>{dialog === 'due' ? 'Set due date' : 'Remind me'}</DialogTitle>
                  <DialogDescription>{`${issue.identifier} ${issue.title}`}</DialogDescription>
               </DialogHeader>
               <div className="flex justify-center">
                  <Calendar
                     mode="single"
                     selected={customDate}
                     onSelect={setCustomDate}
                     initialFocus
                  />
               </div>
               {dialog === 'remind' && (
                  <Input
                     type="time"
                     value={customTime}
                     onChange={(event) => setCustomTime(event.target.value)}
                  />
               )}
               <Button
                  disabled={!customDate}
                  onClick={() => {
                     if (!customDate) return;
                     if (dialog === 'due') setDueDate(customDate);
                     else {
                        const [hours, minutes] = customTime.split(':').map(Number);
                        remind(setMinutes(setHours(customDate, hours || 9), minutes || 0));
                     }
                     setDialog(null);
                  }}
               >
                  {dialog === 'due' ? 'Set due date' : 'Set reminder'}
               </Button>
            </DialogContent>
         </Dialog>

         {/* Pull request & description history */}
         <Dialog
            open={dialog === 'pr' || dialog === 'history'}
            onOpenChange={(open) => !open && setDialog(null)}
         >
            <DialogContent className="sm:max-w-md">
               <DialogHeader>
                  <DialogTitle>
                     {dialog === 'pr' ? 'Link a pull request' : 'Description history'}
                  </DialogTitle>
                  <DialogDescription>
                     {dialog === 'history'
                        ? `Previous versions of ${issue.identifier}`
                        : `Attach it to ${issue.identifier}`}
                  </DialogDescription>
               </DialogHeader>
               {dialog === 'history' ? (
                  <div className="flex flex-col gap-2">
                     {[
                        {
                           who: issue.assignee?.name ?? users[1].name,
                           when: '2 days ago',
                           text: issue.title,
                        },
                        { who: users[2].name, when: '1 week ago', text: `${issue.title} (draft)` },
                        { who: users[0].name, when: '3 weeks ago', text: 'Initial description' },
                     ].map((entry, index) => (
                        <div key={index} className="rounded-md border p-3 text-sm">
                           <div className="text-xs text-muted-foreground">
                              {entry.who} · {entry.when}
                           </div>
                           <div className="mt-1">{entry.text}</div>
                           {index > 0 && (
                              <Button
                                 size="xs"
                                 variant="ghost"
                                 className="mt-1 -ml-2"
                                 onClick={() => {
                                    toast.success('Version restored');
                                    setDialog(null);
                                 }}
                              >
                                 Restore this version
                              </Button>
                           )}
                        </div>
                     ))}
                  </div>
               ) : (
                  <form
                     className="flex flex-col gap-3"
                     onSubmit={(event) => {
                        event.preventDefault();
                        submitPr();
                     }}
                  >
                     <Input
                        autoFocus
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Pull request number, e.g. #1287"
                     />
                     <Button type="submit" disabled={!input.trim()}>
                        Add
                     </Button>
                  </form>
               )}
            </DialogContent>
         </Dialog>
      </>
   );
}
