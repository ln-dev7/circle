'use client';

import { thinkingSeconds } from '@/mock-data/agent-context';
import { useAgentChatStore } from '@/store/agent-chat-store';

/**
 * Simulated agent run, independent of any component (keeps going if the
 * panel closes): reveals the work steps one by one ("Thinking…"), then
 * streams the answer word by word, then records "Worked for N seconds".
 * A registry of timers per message makes Stop work from any surface.
 */
const timers = new Map<string, ReturnType<typeof setTimeout>[]>();

const schedule = (messageId: string, delay: number, fn: () => void) => {
   const handle = setTimeout(fn, delay);
   timers.set(messageId, [...(timers.get(messageId) ?? []), handle]);
};

export function isRunning(messageId: string) {
   return timers.has(messageId);
}

export function runAgent(
   chatId: string,
   messageId: string,
   reply: string,
   prompt: string,
   steps: string[] = []
) {
   const store = useAgentChatStore.getState();
   const stepDelay = 650;
   steps.forEach((_, index) => {
      schedule(messageId, stepDelay * (index + 1), () =>
         useAgentChatStore.getState().patchMessage(chatId, messageId, { stepsShown: index + 1 })
      );
   });
   const streamStart = stepDelay * (steps.length + 1);
   schedule(messageId, streamStart, () =>
      useAgentChatStore.getState().patchMessage(chatId, messageId, { phase: 'streaming' })
   );
   const words = reply.split(/(\s+)/);
   words.forEach((word, index) => {
      schedule(messageId, streamStart + 12 * index, () =>
         useAgentChatStore.getState().appendToMessage(chatId, messageId, word)
      );
   });
   schedule(messageId, streamStart + 12 * words.length + 60, () => {
      const state = useAgentChatStore.getState();
      state.patchMessage(chatId, messageId, { durationSec: thinkingSeconds(prompt) });
      state.finishMessage(chatId, messageId);
      timers.delete(messageId);
   });
   if (steps.length === 0) store.patchMessage(chatId, messageId, { phase: 'streaming' });
}

export function stopAgent(chatId: string, messageId: string) {
   (timers.get(messageId) ?? []).forEach(clearTimeout);
   timers.delete(messageId);
   const state = useAgentChatStore.getState();
   state.patchMessage(chatId, messageId, { stopped: true, durationSec: 1 });
   state.finishMessage(chatId, messageId);
}
