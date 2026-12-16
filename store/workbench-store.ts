import { create } from 'zustand';

interface WorkbenchState {
   /** Issues opened as tabs on the right of the Workbench (identifiers). */
   tabs: string[];
   activeTab: string | null;
   panelOpen: boolean;
   openTab: (identifier: string) => void;
   closeTab: (identifier: string) => void;
   setActiveTab: (identifier: string) => void;
   setPanelOpen: (open: boolean) => void;
}

/** Workbench split view: issue tabs next to the conversation. */
export const useWorkbenchStore = create<WorkbenchState>((set) => ({
   tabs: [],
   activeTab: null,
   panelOpen: true,
   openTab: (identifier) =>
      set((state) => ({
         tabs: state.tabs.includes(identifier) ? state.tabs : [...state.tabs, identifier],
         activeTab: identifier,
         panelOpen: true,
      })),
   closeTab: (identifier) =>
      set((state) => {
         const tabs = state.tabs.filter((entry) => entry !== identifier);
         return {
            tabs,
            activeTab:
               state.activeTab === identifier ? (tabs[tabs.length - 1] ?? null) : state.activeTab,
         };
      }),
   setActiveTab: (activeTab) => set({ activeTab, panelOpen: true }),
   setPanelOpen: (panelOpen) => set({ panelOpen }),
}));
