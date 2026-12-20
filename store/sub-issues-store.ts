import { create } from 'zustand';

interface SubIssuesState {
   /** Sub-issues created in the app: parent identifier → child identifiers. */
   children: Record<string, string[]>;
   addChild: (parent: string, child: string) => void;
}

/** In-memory parent → sub-issue links (like the issues store, not persisted). */
export const useSubIssuesStore = create<SubIssuesState>((set) => ({
   children: {},
   addChild: (parent, child) =>
      set((state) => ({
         children: {
            ...state.children,
            [parent]: [...(state.children[parent] ?? []), child],
         },
      })),
}));
