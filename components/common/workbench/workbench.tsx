'use client';

import { AgentMessageBody, useStreamReply } from '@/components/common/agent/agent-chat';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { projects } from '@/mock-data/projects';
import { useAgentChatStore } from '@/store/agent-chat-store';
import { useIssuesStore } from '@/store/issues-store';
import {
   ArrowUp,
   Box,
   ChevronDown,
   Cloud,
   CloudOff,
   Laptop,
   MessageSquare,
   Mic,
   MoreHorizontal,
   Plus,
   Search,
   SlidersHorizontal,
   Sparkles,
   SquarePen,
   SquareTerminal,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

type Mode = 'chat' | 'code';

const ENVIRONMENTS = [
   { id: 'none', label: 'No environment', icon: CloudOff },
   { id: 'cloud', label: 'Cloud sandbox', icon: Cloud },
   { id: 'local', label: 'This computer', icon: Laptop },
] as const;

const MODELS = ['Default model', 'Fast model', 'Reasoning model'] as const;

/** Spinning "orb" illustration of the empty states (pure CSS, no asset). */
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

function Composer({
   mode,
   value,
   onChange,
   onSubmit,
   compact,
}: {
   mode: Mode;
   value: string;
   onChange: (value: string) => void;
   onSubmit: () => void;
   compact?: boolean;
}) {
   const [environment, setEnvironment] = useState<(typeof ENVIRONMENTS)[number]>(ENVIRONMENTS[0]);
   const [model, setModel] = useState<(typeof MODELS)[number]>(MODELS[0]);
   const [projectId, setProjectId] = useState<string | null>(null);
   const project = projects.find((entry) => entry.id === projectId);

   return (
      <div className="w-full rounded-xl border bg-container shadow-xs focus-within:border-foreground/30">
         <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
               if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  onSubmit();
               }
            }}
            rows={compact ? 1 : 2}
            placeholder={
               compact
                  ? 'Reply…'
                  : mode === 'code'
                    ? 'What would you like to build?'
                    : 'Ask anything about your workspace…'
            }
            className="w-full resize-none bg-transparent px-4 pt-3 text-sm outline-none placeholder:text-muted-foreground"
         />
         <div className="flex items-center gap-1 px-2 pb-2">
            {!compact && (
               <>
                  <DropdownMenu>
                     <DropdownMenuTrigger asChild>
                        <Button size="xs" variant="ghost" className="text-muted-foreground">
                           <environment.icon className="size-3.5" />
                           <span className="hidden sm:inline">{environment.label}</span>
                           <ChevronDown className="size-3" />
                        </Button>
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
                     <DropdownMenuTrigger asChild>
                        <Button size="xs" variant="ghost" className="text-muted-foreground">
                           <Sparkles className="size-3.5" />
                           <span className="hidden sm:inline">{model}</span>
                           <ChevronDown className="size-3" />
                        </Button>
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
                     <DropdownMenuTrigger asChild>
                        <Button size="xs" variant="ghost" className="text-muted-foreground">
                           <Box className="size-3.5" />
                           <span className="hidden sm:inline truncate max-w-32">
                              {project?.name ?? 'Project'}
                           </span>
                           <ChevronDown className="size-3" />
                        </Button>
                     </DropdownMenuTrigger>
                     <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                        <DropdownMenuLabel>Project context</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setProjectId(null)}>
                           No project
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {projects.map((entry) => (
                           <DropdownMenuItem key={entry.id} onClick={() => setProjectId(entry.id)}>
                              <entry.icon className="size-4" /> {entry.name}
                           </DropdownMenuItem>
                        ))}
                     </DropdownMenuContent>
                  </DropdownMenu>
               </>
            )}
            <div className="ml-auto flex items-center gap-1">
               <Button size="xs" variant="ghost" aria-label="Attach">
                  <Plus className="size-3.5" />
               </Button>
               <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Dictate"
                  onClick={() => toast('Voice input is not available in this demo')}
               >
                  <Mic className="size-3.5" />
               </Button>
               <Button
                  size="xs"
                  variant={value.trim() ? 'default' : 'outline'}
                  className="rounded-full size-7 p-0"
                  onClick={onSubmit}
                  aria-label="Send"
               >
                  <ArrowUp className="size-3.5" />
               </Button>
            </div>
         </div>
      </div>
   );
}

/**
 * Workbench: a workspace for turning ideas into work. Left rail with
 * conversations + issue suggestions, main pane with a Chat / Code hero
 * composer (environment, model, project context) or the active thread.
 * Conversations share the Agent page's store (mock replies, streamed).
 */
export default function Workbench() {
   const { chats, activeChatId, setActiveChat, startNewChat, sendMessage } = useAgentChatStore();
   const { issues } = useIssuesStore();
   const stream = useStreamReply();
   const [mode, setMode] = useState<Mode>('code');
   const [draft, setDraft] = useState('');
   const [query, setQuery] = useState('');
   const [searching, setSearching] = useState(false);
   const endRef = useRef<HTMLDivElement>(null);

   const activeChat = chats.find((chat) => chat.id === activeChatId);
   const suggestions = useMemo(
      () => issues.filter((issue) => issue.status.category === 'unstarted').slice(0, 5),
      [issues]
   );
   const visibleChats = chats.filter((chat) =>
      chat.title.toLowerCase().includes(query.trim().toLowerCase())
   );

   useEffect(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
   }, [activeChat?.messages]);

   const submit = () => {
      const input = draft.trim();
      if (!input) return;
      const { chatId, assistantMessageId, reply } = sendMessage(input);
      setDraft('');
      stream(chatId, assistantMessageId, reply);
   };

   return (
      <div className="flex h-full w-full">
         <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-sidebar/30">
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
                              {last?.streaming ? 'Thinking…' : (last?.content.split('\n')[0] ?? '')}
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
                           setDraft(`Work on ${issue.identifier}: ${issue.title}`);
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

         <div className="relative flex-1 min-w-0 flex flex-col">
            {activeChat ? (
               <>
                  <div className="flex items-center gap-2 border-b px-4 h-10 text-sm">
                     <MessageSquare className="size-3.5 text-muted-foreground" />
                     <span className="font-medium truncate">{activeChat.title}</span>
                     <Button size="xs" variant="ghost" aria-label="More">
                        <MoreHorizontal className="size-4" />
                     </Button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                     <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-8">
                        {activeChat.messages.map((message) =>
                           message.role === 'user' ? (
                              <div
                                 key={message.id}
                                 className="self-end max-w-[80%] rounded-2xl bg-accent px-4 py-2 text-sm"
                              >
                                 {message.content}
                              </div>
                           ) : (
                              <AgentMessageBody
                                 key={message.id}
                                 content={message.content}
                                 streaming={message.streaming}
                              />
                           )
                        )}
                        <div ref={endRef} />
                     </div>
                  </div>
                  <div className="mx-auto w-full max-w-2xl px-6 pb-5">
                     <Composer
                        mode={mode}
                        value={draft}
                        onChange={setDraft}
                        onSubmit={submit}
                        compact
                     />
                  </div>
               </>
            ) : (
               <div className="relative flex flex-1 items-center justify-center overflow-hidden px-6">
                  <Orb className="pointer-events-none absolute left-1/2 top-[22%] size-80 -translate-x-1/2 opacity-60" />
                  <div className="relative z-10 flex w-full max-w-2xl flex-col gap-2 pt-24">
                     <div className="flex items-center gap-1">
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
                                 'flex items-center gap-1.5 rounded-md px-2 py-1 text-sm transition-colors',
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
                              toast(
                                 'Local agents run on your machine — install the CLI to connect one'
                              )
                           }
                           className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-accent/50"
                        >
                           <Laptop className="size-3.5" /> Set up local agents
                        </button>
                        <Button size="xs" variant="ghost" aria-label="More modes">
                           <MoreHorizontal className="size-4" />
                        </Button>
                     </div>
                     <Composer mode={mode} value={draft} onChange={setDraft} onSubmit={submit} />
                  </div>
               </div>
            )}
         </div>
      </div>
   );
}
