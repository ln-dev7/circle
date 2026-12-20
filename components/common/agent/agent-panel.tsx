'use client';

import { Button } from '@/components/ui/button';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAgentChatStore } from '@/store/agent-chat-store';
import { useAgentPanelStore } from '@/store/agent-panel-store';
import { useRightPanelStore } from '@/store/right-panel-store';
import { useWorkbenchStore } from '@/store/workbench-store';
import {
   ArrowRight,
   ChevronDown,
   History,
   Maximize2,
   MessageSquare,
   Minus,
   Send,
   SquarePen,
   X,
} from 'lucide-react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AgentConversation } from './agent-conversation';
import { useAgentScope } from './use-agent-scope';

const ago = (timestamp: number, now: number) => {
   const minutes = Math.max(0, Math.round((now - timestamp) / 60000));
   if (minutes < 1) return 'just now';
   if (minutes < 60) return `${minutes}m ago`;
   return `${Math.round(minutes / 60)}h ago`;
};

function ChatSwitcher({
   chatId,
   onSelect,
}: {
   chatId: string | null;
   onSelect: (chatId: string | null) => void;
}) {
   const { chats } = useAgentChatStore();
   const chat = chats.find((entry) => entry.id === chatId);
   const [now, setNow] = useState(0);
   return (
      <DropdownMenu onOpenChange={(open) => open && setNow(Date.now())}>
         <DropdownMenuTrigger className="flex min-w-0 items-center gap-1.5 text-sm font-medium outline-none">
            <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{chat?.title ?? 'New chat'}</span>
            <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
         </DropdownMenuTrigger>
         <DropdownMenuContent align="start" className="w-72">
            <DropdownMenuItem onClick={() => onSelect(null)}>
               <SquarePen className="size-4" /> New chat
            </DropdownMenuItem>
            {chats.length > 0 && <DropdownMenuSeparator />}
            {chats.length > 0 && <DropdownMenuLabel>Recent</DropdownMenuLabel>}
            {chats.slice(0, 8).map((entry) => (
               <DropdownMenuItem key={entry.id} onClick={() => onSelect(entry.id)}>
                  <span className="truncate flex-1">{entry.title}</span>
                  <span className="text-xs text-muted-foreground">{ago(entry.createdAt, now)}</span>
               </DropdownMenuItem>
            ))}
         </DropdownMenuContent>
      </DropdownMenu>
   );
}

function useOpenInWorkbench() {
   const router = useRouter();
   const { orgId } = useParams<{ orgId: string }>();
   const { setActiveChat } = useAgentChatStore();
   const { openTab } = useWorkbenchStore();
   const { scope } = useAgentScope();
   return (chatId: string | null) => {
      setActiveChat(chatId);
      if (scope.kind === 'issue') openTab(scope.issue.identifier);
      router.push(`/${orgId ?? 'lndev-ui'}/workbench`);
   };
}

/**
 * Docked Agent panel (right side of issue pages and issue lists), opened by
 * the header "Agent" button: contextual conversation + "Open in workbench".
 */
export function AgentDockedPanel() {
   const { dockedChatId, setDockedChat, setDockedVisible } = useAgentPanelStore();
   // While docked, the floating launcher steps aside (Linear behaviour).
   useEffect(() => {
      setDockedVisible(true);
      return () => setDockedVisible(false);
   }, [setDockedVisible]);
   const { closePanel } = useRightPanelStore();
   const { scope, context } = useAgentScope();
   const openInWorkbench = useOpenInWorkbench();

   return (
      <div className="flex h-full w-full flex-col p-2">
         <div className="flex h-full flex-col rounded-lg border bg-container">
            <div className="flex h-11 items-center gap-2 border-b px-3">
               <ChatSwitcher chatId={dockedChatId} onSelect={setDockedChat} />
               <button
                  onClick={() => openInWorkbench(dockedChatId)}
                  className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
               >
                  Open in workbench <ArrowRight className="size-3" />
               </button>
               <Button size="xs" variant="ghost" aria-label="Close" onClick={closePanel}>
                  <X className="size-3.5" />
               </Button>
            </div>
            <AgentConversation
               chatId={dockedChatId}
               onChatChange={setDockedChat}
               scope={scope}
               context={context}
               className="flex-1"
            />
         </div>
      </div>
   );
}

/** Header button toggling the docked Agent panel. */
export function AgentHeaderButton({ className }: { className?: string }) {
   const { openPanel, togglePanel } = useRightPanelStore();
   return (
      <Button
         size="xs"
         variant={openPanel === 'agent' ? 'secondary' : 'outline'}
         className={cn('rounded-full', className)}
         onClick={() => togglePanel('agent')}
      >
         <Send className="size-3.5 -rotate-12" /> Agent
      </Button>
   );
}

/**
 * Floating Agent widget: a status-bar style launcher at the bottom right
 * (Agent + history, ⌘J) opening a chat popover that knows the current page.
 */
export function AgentFloatingWidget() {
   const {
      floatingOpen,
      floatingExpanded,
      floatingChatId,
      setFloatingChat,
      setFloatingOpen,
      toggleFloating,
      toggleFloatingExpanded,
      dockedVisible,
   } = useAgentPanelStore();
   const { chats } = useAgentChatStore();
   const { scope, context } = useAgentScope();
   const openInWorkbench = useOpenInWorkbench();
   const pathname = usePathname();
   const [now, setNow] = useState(0);
   const hidden = /\/(agent|workbench)$/.test(pathname);

   useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
         if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
            event.preventDefault();
            // The docked panel already holds the conversation.
            if (useAgentPanelStore.getState().dockedVisible) return;
            toggleFloating();
         }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
   }, [toggleFloating]);

   if (hidden || dockedVisible) return null;

   return (
      <>
         {floatingOpen && (
            <div
               className={cn(
                  'fixed right-4 bottom-14 z-40 flex flex-col rounded-xl border bg-container shadow-2xl transition-all',
                  floatingExpanded
                     ? 'h-[80vh] w-[min(720px,calc(100vw-2rem))]'
                     : 'h-[540px] max-h-[75vh] w-[min(400px,calc(100vw-2rem))]'
               )}
            >
               <div className="flex h-11 items-center gap-1 border-b px-3">
                  <ChatSwitcher chatId={floatingChatId} onSelect={setFloatingChat} />
                  <div className="ml-auto flex items-center">
                     <Button
                        size="xs"
                        variant="ghost"
                        aria-label="Open in workbench"
                        onClick={() => {
                           setFloatingOpen(false);
                           openInWorkbench(floatingChatId);
                        }}
                     >
                        <ArrowRight className="size-3.5" />
                     </Button>
                     <Button
                        size="xs"
                        variant="ghost"
                        aria-label="Minimize"
                        onClick={() => setFloatingOpen(false)}
                     >
                        <Minus className="size-3.5" />
                     </Button>
                     <Button
                        size="xs"
                        variant="ghost"
                        aria-label="Expand"
                        onClick={toggleFloatingExpanded}
                     >
                        <Maximize2 className="size-3.5" />
                     </Button>
                     <Button
                        size="xs"
                        variant="ghost"
                        aria-label="Close"
                        onClick={() => {
                           setFloatingOpen(false);
                           setFloatingChat(null);
                        }}
                     >
                        <X className="size-3.5" />
                     </Button>
                  </div>
               </div>
               <AgentConversation
                  chatId={floatingChatId}
                  onChatChange={setFloatingChat}
                  scope={scope}
                  context={context}
                  onExpand={toggleFloatingExpanded}
                  className="flex-1"
               />
            </div>
         )}

         <div className="fixed right-4 bottom-3 z-40 hidden md:flex items-center gap-0.5 rounded-full border bg-container/90 p-0.5 shadow-sm backdrop-blur">
            <button
               onClick={toggleFloating}
               title="New chat ⌘J"
               className={cn(
                  'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs hover:bg-accent',
                  floatingOpen && 'bg-accent'
               )}
            >
               <Send className="size-3 -rotate-12" /> Agent
               <kbd className="ml-1 text-[10px] text-muted-foreground">⌘J</kbd>
            </button>
            <DropdownMenu onOpenChange={(open) => open && setNow(Date.now())}>
               <DropdownMenuTrigger
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
                  aria-label="Chat history"
               >
                  <History className="size-3.5" />
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end" side="top" className="w-72">
                  {chats.length === 0 ? (
                     <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                        No history
                     </div>
                  ) : (
                     chats.slice(0, 10).map((chat) => (
                        <DropdownMenuItem
                           key={chat.id}
                           onClick={() => {
                              setFloatingChat(chat.id);
                              setFloatingOpen(true);
                           }}
                        >
                           <span className="truncate flex-1">{chat.title}</span>
                           <span className="text-xs text-muted-foreground">
                              {ago(chat.createdAt, now)}
                           </span>
                        </DropdownMenuItem>
                     ))
                  )}
               </DropdownMenuContent>
            </DropdownMenu>
         </div>
      </>
   );
}
