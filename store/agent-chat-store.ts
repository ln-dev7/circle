import { create } from 'zustand';
import { chatTitleFrom, getAgentReply } from '@/mock-data/agent';

export interface AgentMessage {
   id: string;
   role: 'user' | 'assistant';
   content: string;
   /** True while the assistant reply is still being "typed". */
   streaming?: boolean;
   /** Work steps shown while thinking ("Looked at issue"…). */
   steps?: string[];
   /** How many steps are revealed so far (thinking simulation). */
   stepsShown?: number;
   /** thinking → streaming → done (Agent side panels / workbench). */
   phase?: 'thinking' | 'streaming' | 'done';
   /** "Worked for N seconds". */
   durationSec?: number;
   feedback?: 'up' | 'down';
   stopped?: boolean;
}

/** What a chat is about (issue page, list of issues…), shown as a chip. */
export interface AgentChatContext {
   kind: 'issue' | 'issues';
   label: string;
   /** Issue identifier for `issue`, a scope key for `issues`. */
   ref: string;
}

export interface AgentChat {
   id: string;
   title: string;
   messages: AgentMessage[];
   context?: AgentChatContext;
   createdAt: number;
}

export interface SendMessageOptions {
   /** Precomputed reply (contextual answers); defaults to the canned engine. */
   reply?: string;
   /** Append to this chat instead of the active one (side panels). */
   chatId?: string | null;
   /** Make the chat the active one (Agent page / Workbench). Default true. */
   activate?: boolean;
   /** Work steps revealed before the answer streams in. */
   steps?: string[];
   context?: AgentChatContext;
}

interface AgentChatState {
   chats: AgentChat[];
   activeChatId: string | null;
   setActiveChat: (chatId: string | null) => void;
   startNewChat: () => void;
   /** Sends a user message; returns the ids needed to stream the reply. */
   sendMessage: (
      input: string,
      options?: SendMessageOptions
   ) => { chatId: string; assistantMessageId: string; reply: string };
   deleteChat: (chatId: string) => void;
   renameChat: (chatId: string, title: string) => void;
   patchMessage: (chatId: string, messageId: string, patch: Partial<AgentMessage>) => void;
   appendToMessage: (chatId: string, messageId: string, chunk: string) => void;
   finishMessage: (chatId: string, messageId: string) => void;
}

let nextId = 1;
const uid = (prefix: string) => `${prefix}-${nextId++}`;

const mapMessage = (
   chats: AgentChat[],
   chatId: string,
   messageId: string,
   update: (message: AgentMessage) => AgentMessage
) =>
   chats.map((chat) =>
      chat.id === chatId
         ? {
              ...chat,
              messages: chat.messages.map((message) =>
                 message.id === messageId ? update(message) : message
              ),
           }
         : chat
   );

/**
 * Fully client-side mock of the Circle Agent chat: conversations live in
 * memory, replies come from deterministic answers (mock-data/agent and
 * mock-data/agent-context) and are streamed by the chat components. The
 * Agent page, the Workbench and the Agent side panels share this store.
 */
export const useAgentChatStore = create<AgentChatState>((set, get) => ({
   chats: [],
   activeChatId: null,

   setActiveChat: (chatId) => set({ activeChatId: chatId }),

   startNewChat: () => set({ activeChatId: null }),

   sendMessage: (input, options = {}) => {
      const state = get();
      const reply = options.reply ?? getAgentReply(input);
      const activate = options.activate ?? true;
      const assistantMessageId = uid('msg');
      const userMessage: AgentMessage = { id: uid('msg'), role: 'user', content: input };
      const assistantMessage: AgentMessage = {
         id: assistantMessageId,
         role: 'assistant',
         content: '',
         streaming: true,
         ...(options.steps
            ? { steps: options.steps, stepsShown: 0, phase: 'thinking' as const }
            : {}),
      };

      const targetId = options.chatId !== undefined ? options.chatId : state.activeChatId;
      const target = state.chats.find((chat) => chat.id === targetId);
      if (target) {
         set({
            chats: state.chats.map((chat) =>
               chat.id === target.id
                  ? { ...chat, messages: [...chat.messages, userMessage, assistantMessage] }
                  : chat
            ),
            ...(activate ? { activeChatId: target.id } : {}),
         });
         return { chatId: target.id, assistantMessageId, reply };
      }

      const chat: AgentChat = {
         id: uid('chat'),
         title: chatTitleFrom(input),
         messages: [userMessage, assistantMessage],
         context: options.context,
         createdAt: Date.now(),
      };
      set({
         chats: [chat, ...state.chats],
         ...(activate ? { activeChatId: chat.id } : {}),
      });
      return { chatId: chat.id, assistantMessageId, reply };
   },

   deleteChat: (chatId) =>
      set((state) => ({
         chats: state.chats.filter((chat) => chat.id !== chatId),
         activeChatId: state.activeChatId === chatId ? null : state.activeChatId,
      })),

   renameChat: (chatId, title) =>
      set((state) => ({
         chats: state.chats.map((chat) => (chat.id === chatId ? { ...chat, title } : chat)),
      })),

   patchMessage: (chatId, messageId, patch) =>
      set((state) => ({
         chats: mapMessage(state.chats, chatId, messageId, (message) => ({ ...message, ...patch })),
      })),

   appendToMessage: (chatId, messageId, chunk) =>
      set((state) => ({
         chats: mapMessage(state.chats, chatId, messageId, (message) => ({
            ...message,
            content: message.content + chunk,
         })),
      })),

   finishMessage: (chatId, messageId) =>
      set((state) => ({
         chats: mapMessage(state.chats, chatId, messageId, (message) => ({
            ...message,
            streaming: false,
            phase: message.phase ? 'done' : message.phase,
         })),
      })),
}));
