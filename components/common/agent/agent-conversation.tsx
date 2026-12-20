'use client';

import { InlineText } from '@/components/common/issues/details/content-blocks';
import { Button } from '@/components/ui/button';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { getAgentReply } from '@/mock-data/agent';
import { AgentScope, getScopedAnswer, suggestionsFor } from '@/mock-data/agent-context';
import { allDocuments } from '@/mock-data/documents';
import { projects } from '@/mock-data/projects';
import { AgentChatContext, AgentMessage, useAgentChatStore } from '@/store/agent-chat-store';
import { useIssuesStore } from '@/store/issues-store';
import {
   ArrowUp,
   Box,
   Check,
   ChevronRight,
   Copy,
   FileText,
   Maximize2,
   Mic,
   Paperclip,
   Plus,
   RotateCcw,
   Search,
   Square,
   ThumbsDown,
   ThumbsUp,
   X,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useWebSearch } from './web-search';
import { runAgent, stopAgent } from './agent-runner';
import { ReactionBar } from '@/components/common/reactions/reaction-bar';

/* -------------------------------------------------------------------------- */
/*                                  Rendering                                 */
/* -------------------------------------------------------------------------- */

/** Small boxes-and-arrows diagram for a `flow: A > B > C` line. */
function FlowDiagram({ steps }: { steps: string[] }) {
   return (
      <div className="my-2 flex flex-wrap items-center justify-center gap-2 rounded-lg border bg-container px-3 py-3">
         {steps.map((step, index) => (
            <Fragment key={index}>
               {index > 0 && <span className="text-muted-foreground">→</span>}
               <span className="rounded-md border px-2.5 py-1 font-mono text-[11px]">{step}</span>
            </Fragment>
         ))}
      </div>
   );
}

/** Markdown-ish renderer for agent answers (lists, quotes, flows, chips). */
export function AgentRichText({ content }: { content: string }) {
   const lines = content.split('\n');
   return (
      <div className="flex flex-col gap-1 text-sm leading-relaxed">
         {lines.map((line, index) => {
            const trimmed = line.trim();
            if (trimmed === '') return <span key={index} className="h-1" />;
            if (trimmed.startsWith('flow:')) {
               return (
                  <FlowDiagram
                     key={index}
                     steps={trimmed
                        .slice(5)
                        .split('>')
                        .map((step) => step.trim())
                        .filter(Boolean)}
                  />
               );
            }
            if (trimmed.startsWith('> ')) {
               return (
                  <blockquote key={index} className="border-l-2 border-muted-foreground/40 pl-3">
                     <InlineText text={trimmed.slice(2)} />
                  </blockquote>
               );
            }
            const numbered = trimmed.match(/^(\d+)\.\s(.*)$/);
            if (numbered) {
               return (
                  <span key={index} className="flex gap-2 pl-1">
                     <span className="w-4 shrink-0 text-muted-foreground">{numbered[1]}.</span>
                     <span>
                        <InlineText text={numbered[2]} />
                     </span>
                  </span>
               );
            }
            if (trimmed.startsWith('- ')) {
               return (
                  <span key={index} className="flex gap-2 pl-1">
                     <span className="mt-[9px] size-1 shrink-0 rounded-full bg-muted-foreground" />
                     <span>
                        <InlineText text={trimmed.slice(2)} />
                     </span>
                  </span>
               );
            }
            return (
               <p key={index}>
                  <InlineText text={trimmed} />
               </p>
            );
         })}
      </div>
   );
}

export function AssistantMessage({
   chatId,
   message,
   onRetry,
}: {
   chatId: string;
   message: AgentMessage;
   onRetry?: () => void;
}) {
   const { patchMessage } = useAgentChatStore();
   const [open, setOpen] = useState(false);
   const steps = message.steps ?? [];
   const shown = steps.slice(0, message.stepsShown ?? steps.length);

   if (message.phase === 'thinking') {
      return (
         <div className="flex flex-col gap-1.5 text-sm">
            {shown.map((step) => (
               <span key={step} className="text-muted-foreground/80">
                  {step}
               </span>
            ))}
            <span className="animate-pulse text-muted-foreground">Thinking…</span>
         </div>
      );
   }

   return (
      <div className="group/message flex flex-col gap-2">
         {steps.length > 0 && !message.streaming && (
            <button
               onClick={() => setOpen((value) => !value)}
               className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
               {message.stopped ? 'Stopped' : `Worked for ${message.durationSec ?? 1} seconds`}
               <ChevronRight className={cn('size-3 transition-transform', open && 'rotate-90')} />
            </button>
         )}
         {open && (
            <div className="flex flex-col gap-1 border-l pl-3 text-xs text-muted-foreground">
               {steps.map((step) => (
                  <span key={step} className="flex items-center gap-1.5">
                     <Check className="size-3" /> {step}
                  </span>
               ))}
            </div>
         )}
         {message.content && <AgentRichText content={message.content} />}
         {message.streaming && message.phase === 'streaming' && (
            <span className="inline-block h-3 w-1.5 animate-pulse rounded-sm bg-foreground/60" />
         )}
         {!message.streaming && (
            <div className="flex items-center gap-0.5 text-muted-foreground opacity-60 transition-opacity group-hover/message:opacity-100">
               <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Copy"
                  onClick={async () => {
                     try {
                        await navigator.clipboard.writeText(message.content);
                        toast.success('Answer copied as Markdown');
                     } catch {
                        toast.error('Could not access the clipboard');
                     }
                  }}
               >
                  <Copy className="size-3.5" />
               </Button>
               <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Good answer"
                  className={cn(message.feedback === 'up' && 'text-foreground bg-accent')}
                  onClick={() => {
                     patchMessage(chatId, message.id, {
                        feedback: message.feedback === 'up' ? undefined : 'up',
                     });
                     toast.success('Thanks for the feedback');
                  }}
               >
                  <ThumbsUp className="size-3.5" />
               </Button>
               <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Bad answer"
                  className={cn(message.feedback === 'down' && 'text-foreground bg-accent')}
                  onClick={() => {
                     patchMessage(chatId, message.id, {
                        feedback: message.feedback === 'down' ? undefined : 'down',
                     });
                     toast('Feedback recorded — the agent will do better next time');
                  }}
               >
                  <ThumbsDown className="size-3.5" />
               </Button>
               {onRetry && (
                  <Button size="xs" variant="ghost" aria-label="Retry" onClick={onRetry}>
                     <RotateCcw className="size-3.5" />
                  </Button>
               )}
               <ReactionBar targetId={`agent:${chatId}:${message.id}`} className="ml-1" />
            </div>
         )}
      </div>
   );
}

/** Dotted triangle grid used by Agent empty states (pure SVG). */
export function AgentPattern({ className }: { className?: string }) {
   const cells = [];
   for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 13; col++) {
         const dx = col - 6;
         const dy = row - 6;
         const distance = Math.sqrt(dx * dx + dy * dy);
         const opacity = Math.max(0, 0.5 - distance * 0.06);
         cells.push(
            <path
               key={`${row}-${col}`}
               d={`M${col * 22 + 4} ${row * 20 + 4} l7 4 -7 4 z`}
               fill="none"
               stroke="currentColor"
               strokeWidth="0.8"
               opacity={row === 6 && col === 6 ? 1 : opacity}
            />
         );
      }
   }
   return (
      <svg viewBox="0 0 290 140" className={cn('text-muted-foreground', className)} aria-hidden>
         {cells}
      </svg>
   );
}

/* -------------------------------------------------------------------------- */
/*                                  Composer                                  */
/* -------------------------------------------------------------------------- */

interface MentionOption {
   key: string;
   label: string;
   hint: string;
   kind: 'issue' | 'project' | 'document';
   icon: React.ReactNode;
}

const DICTATION_SAMPLES = [
   'What should we prioritize this week?',
   'Summarize this for the team',
   'Find issues related to accessibility',
];

export function AgentComposer({
   onSend,
   onStop,
   running,
   placeholder = 'Ask Circle',
   contextChips,
   onRemoveContext,
   onAddMention,
   onExpand,
   autoFocus,
}: {
   onSend: (text: string) => void;
   onStop?: () => void;
   running?: boolean;
   placeholder?: string;
   contextChips?: { key: string; label: string }[];
   onRemoveContext?: (key: string) => void;
   onAddMention?: (option: { key: string; label: string; kind: MentionOption['kind'] }) => void;
   onExpand?: () => void;
   autoFocus?: boolean;
}) {
   const { issues } = useIssuesStore();
   const [value, setValue] = useState('');
   const webSearch = useWebSearch(setValue);
   const [listening, setListening] = useState(false);
   const [mentionIndex, setMentionIndex] = useState(0);
   const textareaRef = useRef<HTMLTextAreaElement>(null);

   const mentionQuery = useMemo(() => {
      const match = value.match(/@([\w\-À-ÿ]*)$/);
      return match ? match[1].toLowerCase() : null;
   }, [value]);

   const mentionOptions = useMemo<MentionOption[]>(() => {
      if (mentionQuery === null) return [];
      const issueOptions = issues
         .filter(
            (issue) =>
               issue.identifier.toLowerCase().includes(mentionQuery) ||
               issue.title.toLowerCase().includes(mentionQuery)
         )
         .slice(0, 5)
         .map<MentionOption>((issue) => ({
            key: issue.identifier,
            label: issue.title,
            hint: issue.identifier,
            kind: 'issue',
            icon: <issue.status.icon />,
         }));
      const projectOptions = projects
         .filter((project) => project.name.toLowerCase().includes(mentionQuery))
         .slice(0, 2)
         .map<MentionOption>((project) => ({
            key: `project:${project.id}`,
            label: project.name,
            hint: 'Project',
            kind: 'project',
            icon: <Box className="size-3.5 text-muted-foreground" />,
         }));
      const docOptions = allDocuments
         .filter((doc) => doc.name.toLowerCase().includes(mentionQuery))
         .slice(0, 2)
         .map<MentionOption>((doc) => ({
            key: `doc:${doc.id}`,
            label: doc.name,
            hint: 'Document',
            kind: 'document',
            icon: <FileText className="size-3.5 text-muted-foreground" />,
         }));
      return [...issueOptions, ...projectOptions, ...docOptions];
   }, [mentionQuery, issues]);

   useEffect(() => setMentionIndex(0), [mentionQuery]);

   const pickMention = (option: MentionOption) => {
      setValue((current) =>
         current.replace(/@([\w\-À-ÿ]*)$/, option.kind === 'issue' ? `${option.key} ` : '')
      );
      onAddMention?.({
         key: option.key,
         label: option.kind === 'issue' ? `${option.key} ${option.label}` : option.label,
         kind: option.kind,
      });
      textareaRef.current?.focus();
   };

   const submit = () => {
      const text = value.trim();
      if (!text || running) return;
      onSend(text);
      setValue('');
   };

   const dictate = () => {
      if (listening) return;
      setListening(true);
      const sample = DICTATION_SAMPLES[value.length % DICTATION_SAMPLES.length];
      let index = 0;
      const timer = setInterval(() => {
         index += 1;
         setValue(sample.slice(0, index));
         if (index >= sample.length) {
            clearInterval(timer);
            setListening(false);
         }
      }, 35);
   };

   return (
      <div className="relative w-full rounded-xl border bg-container shadow-xs focus-within:border-foreground/30">
         {mentionOptions.length > 0 && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 max-h-64 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg z-20">
               {mentionOptions.map((option, index) => (
                  <button
                     key={option.key}
                     onMouseDown={(event) => {
                        event.preventDefault();
                        pickMention(option);
                     }}
                     className={cn(
                        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm',
                        index === mentionIndex ? 'bg-accent' : 'hover:bg-accent/50'
                     )}
                  >
                     {option.icon}
                     <span className="truncate flex-1">{option.label}</span>
                     <span className="text-xs text-muted-foreground shrink-0">{option.hint}</span>
                  </button>
               ))}
            </div>
         )}
         {contextChips && contextChips.length > 0 && (
            <div className="flex flex-wrap gap-1 px-2 pt-2">
               {contextChips.map((chip) => (
                  <span
                     key={chip.key}
                     className="flex max-w-full items-center gap-1 rounded-md bg-accent/70 px-1.5 py-0.5 text-xs"
                  >
                     <span className="truncate max-w-56">{chip.label}</span>
                     {onRemoveContext && (
                        <button
                           onClick={() => onRemoveContext(chip.key)}
                           aria-label="Remove context"
                           className="text-muted-foreground hover:text-foreground"
                        >
                           <X className="size-3" />
                        </button>
                     )}
                  </span>
               ))}
            </div>
         )}
         <textarea
            ref={textareaRef}
            autoFocus={autoFocus}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
               if (mentionOptions.length > 0) {
                  if (event.key === 'ArrowDown') {
                     event.preventDefault();
                     setMentionIndex((index) => Math.min(index + 1, mentionOptions.length - 1));
                     return;
                  }
                  if (event.key === 'ArrowUp') {
                     event.preventDefault();
                     setMentionIndex((index) => Math.max(index - 1, 0));
                     return;
                  }
                  if (event.key === 'Enter' || event.key === 'Tab') {
                     event.preventDefault();
                     pickMention(mentionOptions[mentionIndex]);
                     return;
                  }
               }
               if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submit();
               }
            }}
            rows={2}
            placeholder={listening ? 'Listening…' : placeholder}
            className="w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none placeholder:text-muted-foreground"
         />
         <div className="flex items-center gap-1 px-2 pb-2">
            <span className="text-[11px] text-muted-foreground">@ to mention</span>
            <div className="ml-auto flex items-center gap-0.5">
               {onExpand && (
                  <Button size="xs" variant="ghost" aria-label="Expand" onClick={onExpand}>
                     <Maximize2 className="size-3.5" />
                  </Button>
               )}
               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                     <Button size="xs" variant="ghost" aria-label="Add context">
                        <Plus className="size-3.5" />
                     </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                     align="end"
                     side="top"
                     onCloseAutoFocus={webSearch.onCloseAutoFocus}
                  >
                     {webSearch.menuItem}
                     <DropdownMenuItem
                        onClick={() => {
                           setValue((current) => `${current}@`);
                           textareaRef.current?.focus();
                        }}
                     >
                        <Search className="size-4" /> Mention issue, project or doc
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => toast.success('screenshot.png attached')}>
                        <Paperclip className="size-4" /> Attach a file
                     </DropdownMenuItem>
                  </DropdownMenuContent>
               </DropdownMenu>
               {webSearch.dialog}
               <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Dictate"
                  className={cn(listening && 'text-red-500')}
                  onClick={dictate}
               >
                  <Mic className="size-3.5" />
               </Button>
               {running ? (
                  <Button
                     size="xs"
                     variant="outline"
                     className="rounded-full size-7 p-0"
                     onClick={onStop}
                     aria-label="Stop"
                  >
                     <Square className="size-3 fill-current" />
                  </Button>
               ) : (
                  <Button
                     size="xs"
                     variant={value.trim() ? 'default' : 'outline'}
                     className="rounded-full size-7 p-0"
                     onClick={submit}
                     aria-label="Send"
                  >
                     <ArrowUp className="size-3.5" />
                  </Button>
               )}
            </div>
         </div>
      </div>
   );
}

/* -------------------------------------------------------------------------- */
/*                                Conversation                                */
/* -------------------------------------------------------------------------- */

/**
 * A full contextual Agent conversation: empty state with suggestions,
 * thread (thinking steps → streamed answer → "Worked for N seconds"),
 * composer with context chips, @mentions, dictation and Stop.
 */
export function AgentConversation({
   chatId,
   onChatChange,
   scope,
   context,
   activate = false,
   onExpand,
   placeholder,
   className,
   toolbar,
   onAsk,
   emptyTitle = 'Try Circle Agent',
}: {
   chatId: string | null;
   onChatChange: (chatId: string) => void;
   scope: AgentScope;
   context?: AgentChatContext;
   /** Make new chats the active chat of the Agent page / Workbench. */
   activate?: boolean;
   onExpand?: () => void;
   placeholder?: string;
   className?: string;
   /** Rendered right above the composer (Workbench modes and pickers). */
   toolbar?: React.ReactNode;
   /** Called after each user prompt (e.g. Workbench Code mode starts a build). */
   onAsk?: (text: string) => void;
   emptyTitle?: string;
}) {
   const { chats, sendMessage } = useAgentChatStore();
   const { issues } = useIssuesStore();
   const chat = chats.find((entry) => entry.id === chatId);
   const [mentions, setMentions] = useState<{ key: string; label: string; kind: string }[]>([]);
   const [contextRemoved, setContextRemoved] = useState(false);
   const endRef = useRef<HTMLDivElement>(null);

   useEffect(() => setContextRemoved(false), [context?.ref]);
   useEffect(() => {
      endRef.current?.scrollIntoView({ block: 'end' });
   }, [chat?.messages]);

   const running = chat?.messages.some((message) => message.streaming) ?? false;
   const last = chat?.messages[chat.messages.length - 1];

   const effectiveScope = (): AgentScope => {
      const mentionedIssue = mentions.find((mention) => mention.kind === 'issue');
      if (mentionedIssue) {
         const issue = issues.find((entry) => entry.identifier === mentionedIssue.key);
         if (issue) return { kind: 'issue', issue };
      }
      return contextRemoved ? { kind: 'none' } : scope;
   };

   const ask = (text: string) => {
      const answer = getScopedAnswer(text, effectiveScope(), issues);
      const steps = answer?.steps ?? ['Searched the workspace'];
      const reply = answer?.reply ?? getAgentReply(text);
      const result = sendMessage(text, {
         chatId,
         activate,
         reply,
         steps,
         context: contextRemoved ? undefined : context,
      });
      if (result.chatId !== chatId) onChatChange(result.chatId);
      runAgent(result.chatId, result.assistantMessageId, reply, text, steps);
      onAsk?.(text);
   };

   const chips = [
      ...(context && !contextRemoved ? [{ key: 'context', label: context.label }] : []),
      ...mentions.map((mention) => ({ key: mention.key, label: mention.label })),
   ];

   return (
      <div className={cn('flex h-full min-h-0 flex-col', className)}>
         <div className="flex-1 min-h-0 overflow-y-auto px-4">
            {!chat || chat.messages.length === 0 ? (
               <div className="flex h-full flex-col items-center justify-center gap-1 py-6 text-center">
                  <AgentPattern className="w-56" />
                  <p className="mt-1 text-sm font-medium">{emptyTitle}</p>
                  <p className="text-xs text-muted-foreground">
                     Ask anything or tell Circle what you need
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                     {suggestionsFor(contextRemoved ? { kind: 'none' } : scope).map(
                        (suggestion) => (
                           <button
                              key={suggestion}
                              onClick={() => ask(suggestion)}
                              className="rounded-full border bg-container px-2.5 py-1 text-xs hover:bg-accent/60"
                           >
                              {suggestion}
                           </button>
                        )
                     )}
                  </div>
               </div>
            ) : (
               <div className="flex flex-col gap-5 py-4">
                  {chat.messages.map((message, index) =>
                     message.role === 'user' ? (
                        <div
                           key={message.id}
                           className="self-end max-w-[85%] rounded-2xl bg-accent px-3 py-1.5 text-sm"
                        >
                           {message.content}
                        </div>
                     ) : (
                        <AssistantMessage
                           key={message.id}
                           chatId={chat.id}
                           message={message}
                           onRetry={
                              index === chat.messages.length - 1
                                 ? () => ask(chat.messages[index - 1]?.content ?? '')
                                 : undefined
                           }
                        />
                     )
                  )}
                  <div ref={endRef} />
               </div>
            )}
         </div>
         <div className="p-3 pt-1">
            {toolbar}
            <AgentComposer
               onSend={ask}
               running={running}
               onStop={() => chat && last && stopAgent(chat.id, last.id)}
               placeholder={placeholder ?? 'Ask Circle'}
               contextChips={chips}
               onRemoveContext={(key) =>
                  key === 'context'
                     ? setContextRemoved(true)
                     : setMentions((list) => list.filter((mention) => mention.key !== key))
               }
               onAddMention={(option) =>
                  setMentions((list) =>
                     list.some((mention) => mention.key === option.key) ? list : [...list, option]
                  )
               }
               onExpand={onExpand}
            />
         </div>
      </div>
   );
}
