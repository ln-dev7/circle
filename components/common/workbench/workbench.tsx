'use client';

import { AgentConversation } from '@/components/common/agent/agent-conversation';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuShortcut,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AgentScope } from '@/mock-data/agent-context';
import { projects } from '@/mock-data/projects';
import { useAgentChatStore } from '@/store/agent-chat-store';
import { useBuildStore } from '@/store/build-store';
import { useIssuesStore } from '@/store/issues-store';
import { useWorkbenchStore } from '@/store/workbench-store';
import {
   Box,
   ChevronDown,
   Cloud,
   CloudOff,
   Copy,
   Laptop,
   MessageSquare,
   MoreHorizontal,
   PanelRight,
   Pencil,
   Search,
   SlidersHorizontal,
   Sparkles,
   SquarePen,
   SquareTerminal,
   Trash2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { WorkbenchIssuePanel } from './workbench-issue-panel';

type Mode = 'chat' | 'code';

const ENVIRONMENTS = [
   { id: 'none', label: 'No environment', icon: CloudOff },
   { id: 'cloud', label: 'Cloud sandbox', icon: Cloud },
   { id: 'local', label: 'This computer', icon: Laptop },
] as const;

const MODELS = ['Default model', 'Fast model', 'Reasoning model'] as const;

/** Spinning "orb" illustration of the empty rail (pure CSS, no asset). */
function Orb({ className }: { className?: string }) {
   return (
      <div
         aria-hidden
         className={cn(
            'rounded-full border border-dashed border-muted-foreground/30 [background:repeating-radial-gradient(circle,transparent_0_6px,color-mix(in_oklch,var(--muted-foreground)_12%,transparent)_6px_7px)]',
            className
         )}
      />
   );
}

function ChatMenu({ chatId }: { chatId: string }) {
   const { chats, renameChat, deleteChat } = useAgentChatStore();
   const chat = chats.find((entry) => entry.id === chatId);
   const [renaming, setRenaming] = useState(false);
   const [title, setTitle] = useState('');
   if (!chat) return null;
   return (
      <>
         <Dialog open={renaming} onOpenChange={setRenaming}>
            <DialogContent className="sm:max-w-sm">
               <DialogHeader>
                  <DialogTitle>Rename chat</DialogTitle>
               </DialogHeader>
               <form
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                     event.preventDefault();
                     if (!title.trim()) return;
                     renameChat(chat.id, title.trim());
                     setRenaming(false);
                     toast.success('Chat renamed');
                  }}
               >
                  <Input
                     autoFocus
                     value={title}
                     onChange={(event) => setTitle(event.target.value)}
                  />
                  <Button type="submit">Save</Button>
               </form>
            </DialogContent>
         </Dialog>
         <DropdownMenu>
            <DropdownMenuTrigger
               className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
               aria-label="Chat actions"
            >
               <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
               <DropdownMenuItem
                  onClick={() => {
                     setTitle(chat.title);
                     setRenaming(true);
                  }}
               >
                  <Pencil className="size-4" /> Rename…
                  <DropdownMenuShortcut>⇧R</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={async () => {
                     const markdown = chat.messages
                        .map((message) =>
                           message.role === 'user' ? `**You:** ${message.content}` : message.content
                        )
                        .join('\n\n');
                     try {
                        await navigator.clipboard.writeText(`# ${chat.title}\n\n${markdown}`);
                        toast.success('Chat copied as Markdown');
                     } catch {
                        toast.error('Could not access the clipboard');
                     }
                  }}
               >
                  <Copy className="size-4" /> Copy as Markdown
               </DropdownMenuItem>
               <DropdownMenuSeparator />
               <DropdownMenuItem
                  className="text-red-500 focus:text-red-500"
                  onClick={() => {
                     deleteChat(chat.id);
                     toast.success('Chat deleted');
                  }}
               >
                  <Trash2 className="size-4" /> Delete
                  <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
               </DropdownMenuItem>
            </DropdownMenuContent>
         </DropdownMenu>
      </>
   );
}

/**
 * Workbench: conversations rail + issue suggestions on the left, the Agent
 * thread in the middle (Chat / Code modes with environment, model and
 * project pickers) and issues opened as tabs on the right. In Code mode with
 * an environment, prompting on an open issue starts a simulated build.
 */
export default function Workbench() {
   const { chats, activeChatId, setActiveChat, startNewChat } = useAgentChatStore();
   const { issues } = useIssuesStore();
   const { startBuild, agents, selectedAgentId } = useBuildStore();
   const { tabs, activeTab, panelOpen, openTab, setPanelOpen } = useWorkbenchStore();
   const searchParams = useSearchParams();
   const [mode, setMode] = useState<Mode>('code');
   const [environment, setEnvironment] = useState<(typeof ENVIRONMENTS)[number]>(ENVIRONMENTS[0]);
   const [model, setModel] = useState<(typeof MODELS)[number]>(MODELS[0]);
   const [projectId, setProjectId] = useState<string | null>(null);
   const [query, setQuery] = useState('');
   const [searching, setSearching] = useState(false);

   const activeChat = chats.find((chat) => chat.id === activeChatId);
   const activeIssue = issues.find((issue) => issue.identifier === activeTab);
   const project =
      projects.find((entry) => entry.id === projectId) ?? (activeIssue?.project || undefined);
   const suggestions = useMemo(
      () => issues.filter((issue) => issue.status.category === 'unstarted').slice(0, 5),
      [issues]
   );
   const visibleChats = chats.filter((chat) =>
      chat.title.toLowerCase().includes(query.trim().toLowerCase())
   );

   // /workbench?issue=LNUI-123 opens the issue as a tab.
   useEffect(() => {
      const identifier = searchParams.get('issue');
      if (identifier) openTab(identifier);
   }, [searchParams, openTab]);

   const scope: AgentScope = activeIssue ? { kind: 'issue', issue: activeIssue } : { kind: 'none' };
   const showPanel = panelOpen && tabs.length > 0;

   const toolbar = (
      <div className="mb-1.5 flex flex-wrap items-center gap-1">
         {(
            [
               ['chat', 'Chat', MessageSquare],
               ['code', 'Code', SquareTerminal],
            ] as const
         ).map(([id, label, Icon]) => (
            <button
               key={id}
               onClick={() => setMode(id)}
               className={cn(
                  'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors',
                  mode === id
                     ? 'bg-container border shadow-xs'
                     : 'text-muted-foreground hover:bg-accent/50'
               )}
            >
               <Icon className="size-3.5" /> {label}
            </button>
         ))}
         <button
            onClick={() =>
               toast('Local agents run on your machine — set one up from an issue’s Build menu')
            }
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent/50"
         >
            <Laptop className="size-3.5" /> Set up local agents
         </button>
         <span className="mx-1 h-4 w-px bg-border" />
         <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-accent/50 outline-none">
               <environment.icon className="size-3.5" /> {environment.label}
               <ChevronDown className="size-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
               {ENVIRONMENTS.map((entry) => (
                  <DropdownMenuItem key={entry.id} onClick={() => setEnvironment(entry)}>
                     <entry.icon className="size-4" /> {entry.label}
                  </DropdownMenuItem>
               ))}
            </DropdownMenuContent>
         </DropdownMenu>
         <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-accent/50 outline-none">
               <Sparkles className="size-3.5" /> {model}
               <ChevronDown className="size-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
               {MODELS.map((entry) => (
                  <DropdownMenuItem key={entry} onClick={() => setModel(entry)}>
                     {entry}
                  </DropdownMenuItem>
               ))}
            </DropdownMenuContent>
         </DropdownMenu>
         <DropdownMenu>
            <DropdownMenuTrigger className="flex max-w-48 items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-accent/50 outline-none">
               <Box className="size-3.5 shrink-0" />
               <span className="truncate">{project?.name ?? 'Project'}</span>
               <ChevronDown className="size-3 shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
               <DropdownMenuLabel>Project context</DropdownMenuLabel>
               <DropdownMenuItem onClick={() => setProjectId(null)}>No project</DropdownMenuItem>
               <DropdownMenuSeparator />
               {projects.map((entry) => (
                  <DropdownMenuItem key={entry.id} onClick={() => setProjectId(entry.id)}>
                     <entry.icon className="size-4" /> {entry.name}
                  </DropdownMenuItem>
               ))}
            </DropdownMenuContent>
         </DropdownMenu>
      </div>
   );

   return (
      <div className="flex h-full w-full">
         <aside className="hidden md:flex w-60 shrink-0 flex-col border-r bg-sidebar/30">
            <div className="flex items-center justify-between px-3 h-10">
               <span className="text-xs font-medium text-muted-foreground">Conversations</span>
               <div className="flex items-center">
                  <Button size="xs" variant="ghost" aria-label="Display options">
                     <SlidersHorizontal className="size-3.5" />
                  </Button>
                  <Button
                     size="xs"
                     variant="ghost"
                     aria-label="Search conversations"
                     onClick={() => setSearching((value) => !value)}
                  >
                     <Search className="size-3.5" />
                  </Button>
                  <Button
                     size="xs"
                     variant="ghost"
                     aria-label="New conversation"
                     onClick={startNewChat}
                  >
                     <SquarePen className="size-3.5" />
                  </Button>
               </div>
            </div>
            {searching && (
               <div className="px-3 pb-2">
                  <input
                     autoFocus
                     value={query}
                     onChange={(event) => setQuery(event.target.value)}
                     placeholder="Search conversations…"
                     className="w-full rounded-md border bg-container px-2 py-1 text-xs outline-none"
                  />
               </div>
            )}

            <div className="flex-1 overflow-y-auto px-2">
               {chats.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 pb-10">
                     <Orb className="size-16" />
                     <span className="text-xs text-muted-foreground">Turn ideas into work</span>
                  </div>
               ) : (
                  visibleChats.map((chat) => {
                     const last = chat.messages[chat.messages.length - 1];
                     return (
                        <button
                           key={chat.id}
                           onClick={() => setActiveChat(chat.id)}
                           className={cn(
                              'w-full flex flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors',
                              chat.id === activeChatId ? 'bg-accent' : 'hover:bg-accent/50'
                           )}
                        >
                           <span className="w-full truncate text-sm font-medium">{chat.title}</span>
                           <span className="w-full truncate text-xs text-muted-foreground">
                              {last?.streaming
                                 ? 'Thinking…'
                                 : (last?.content.split('\n')[0].replace(/\*\*|\[\[|\]\]/g, '') ??
                                   '')}
                           </span>
                        </button>
                     );
                  })
               )}
            </div>

            <Collapsible defaultOpen className="group/suggestions border-t px-2 py-2">
               <CollapsibleTrigger className="flex items-center gap-1 px-1 py-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                  Suggestions
                  <ChevronDown className="size-3 transition-transform group-data-[state=closed]/suggestions:-rotate-90" />
               </CollapsibleTrigger>
               <CollapsibleContent className="flex flex-col">
                  {suggestions.map((issue) => (
                     <button
                        key={issue.id}
                        onClick={() => {
                           startNewChat();
                           setMode('code');
                           openTab(issue.identifier);
                        }}
                        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs hover:bg-accent/50"
                        title={issue.title}
                     >
                        <issue.status.icon />
                        <span className="truncate">{issue.title}</span>
                     </button>
                  ))}
               </CollapsibleContent>
            </Collapsible>
         </aside>

         <div className="flex min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
               <div className="flex h-10 items-center gap-2 border-b px-4 text-sm">
                  <MessageSquare className="size-3.5 text-muted-foreground" />
                  <span className="font-medium truncate">{activeChat?.title ?? 'New chat'}</span>
                  {activeChat && <ChatMenu chatId={activeChat.id} />}
                  {tabs.length > 0 && !panelOpen && (
                     <Button
                        size="xs"
                        variant="ghost"
                        className="ml-auto"
                        onClick={() => setPanelOpen(true)}
                        aria-label="Show issue panel"
                     >
                        <PanelRight className="size-4" />
                     </Button>
                  )}
               </div>
               <AgentConversation
                  chatId={activeChatId}
                  onChatChange={setActiveChat}
                  scope={scope}
                  context={
                     activeIssue
                        ? {
                             kind: 'issue',
                             label: `${activeIssue.identifier} ${activeIssue.title}`,
                             ref: activeIssue.identifier,
                          }
                        : undefined
                  }
                  activate
                  className="flex-1"
                  emptyTitle={
                     mode === 'code' ? 'What would you like to build?' : 'Try Circle Agent'
                  }
                  placeholder={
                     mode === 'code'
                        ? 'What would you like to build?'
                        : 'Ask anything about your workspace…'
                  }
                  toolbar={toolbar}
                  onAsk={() => {
                     if (mode !== 'code' || !activeIssue || environment.id === 'none') return;
                     startBuild(activeIssue);
                     const agent = agents.find((entry) => entry.id === selectedAgentId);
                     toast(`${agent?.name ?? 'Agent'} is building ${activeIssue.identifier}`, {
                        description: `${environment.label} · ${model}`,
                     });
                  }}
               />
            </div>
            {showPanel && (
               <div className="hidden lg:flex w-[46%] max-w-[640px] shrink-0 flex-col border-l">
                  <WorkbenchIssuePanel />
               </div>
            )}
         </div>
      </div>
   );
}
