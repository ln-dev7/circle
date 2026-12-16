import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PulseComment } from '@/mock-data/pulse';

export type PulseFrequency = 'never' | 'daily' | 'weekly';

interface PulseState {
   frequency: PulseFrequency;
   frequencyConfirmed: boolean;
   showProjects: boolean;
   showInitiatives: boolean;
   hiddenIds: string[];
   unsubscribed: string[];
   readAll: boolean;
   /** Comments posted from the feed: updateId → comments. */
   comments: Record<string, PulseComment[]>;
   setFrequency: (frequency: PulseFrequency) => void;
   confirmFrequency: () => void;
   editFrequency: () => void;
   toggleShow: (kind: 'projects' | 'initiatives') => void;
   hide: (id: string) => void;
   unhide: (id: string) => void;
   toggleSubscription: (subjectId: string) => void;
   markAllRead: () => void;
   addComment: (updateId: string, comment: PulseComment) => void;
}

/** Pulse preferences and the user's interactions with the feed. */
export const usePulseStore = create<PulseState>()(
   persist(
      (set) => ({
         frequency: 'never',
         frequencyConfirmed: false,
         showProjects: true,
         showInitiatives: true,
         hiddenIds: [],
         unsubscribed: [],
         readAll: false,
         comments: {},
         setFrequency: (frequency) => set({ frequency }),
         confirmFrequency: () => set({ frequencyConfirmed: true }),
         editFrequency: () => set({ frequencyConfirmed: false }),
         toggleShow: (kind) =>
            set((state) =>
               kind === 'projects'
                  ? { showProjects: !state.showProjects }
                  : { showInitiatives: !state.showInitiatives }
            ),
         hide: (id) => set((state) => ({ hiddenIds: [...state.hiddenIds, id] })),
         unhide: (id) =>
            set((state) => ({ hiddenIds: state.hiddenIds.filter((entry) => entry !== id) })),
         toggleSubscription: (subjectId) =>
            set((state) => ({
               unsubscribed: state.unsubscribed.includes(subjectId)
                  ? state.unsubscribed.filter((entry) => entry !== subjectId)
                  : [...state.unsubscribed, subjectId],
            })),
         markAllRead: () => set({ readAll: true }),
         addComment: (updateId, comment) =>
            set((state) => ({
               comments: {
                  ...state.comments,
                  [updateId]: [...(state.comments[updateId] ?? []), comment],
               },
            })),
      }),
      { name: 'pulse-prefs' }
   )
);
