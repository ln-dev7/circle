import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ReactionsState {
   /** Emojis the current user reacted with, per target ("issue:LNUI-1:comment:a4"). */
   mine: Record<string, string[]>;
   /** Usage stats for the "Frequently used" row. */
   usage: Record<string, { count: number; last: number }>;
   /** Preferred skin tone (0 = default). */
   skinTone: number;
   toggle: (targetId: string, emoji: string) => void;
   setSkinTone: (tone: number) => void;
}

/**
 * Reactions of the current user across the app (issue descriptions and
 * comments, Pulse, project updates, reviews, Agent answers) plus picker
 * preferences. Persisted so reactions survive reloads.
 */
export const useReactionsStore = create<ReactionsState>()(
   persist(
      (set) => ({
         mine: {},
         usage: {},
         skinTone: 0,
         toggle: (targetId, emoji) =>
            set((state) => {
               const current = state.mine[targetId] ?? [];
               const removing = current.includes(emoji);
               const usage = removing
                  ? state.usage
                  : {
                       ...state.usage,
                       [emoji]: {
                          count: (state.usage[emoji]?.count ?? 0) + 1,
                          last: Date.now(),
                       },
                    };
               return {
                  mine: {
                     ...state.mine,
                     [targetId]: removing
                        ? current.filter((entry) => entry !== emoji)
                        : [...current, emoji],
                  },
                  usage,
               };
            }),
         setSkinTone: (skinTone) => set({ skinTone }),
      }),
      { name: 'reactions' }
   )
);
