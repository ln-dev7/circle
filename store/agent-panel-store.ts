import { create } from 'zustand';

interface AgentPanelState {
   /** Chat shown in the docked right panel (issue pages, issue lists). */
   dockedChatId: string | null;
   /** Floating Agent widget (status bar button, ⌘J). */
   floatingOpen: boolean;
   floatingExpanded: boolean;
   floatingChatId: string | null;
   /** True while a docked Agent panel is on screen (hides the floating launcher). */
   dockedVisible: boolean;
   setDockedVisible: (visible: boolean) => void;
   setDockedChat: (chatId: string | null) => void;
   setFloatingChat: (chatId: string | null) => void;
   setFloatingOpen: (open: boolean) => void;
   toggleFloating: () => void;
   toggleFloatingExpanded: () => void;
}

/** UI state of the contextual Agent surfaces (not the conversations). */
export const useAgentPanelStore = create<AgentPanelState>((set) => ({
   dockedChatId: null,
   floatingOpen: false,
   floatingExpanded: false,
   floatingChatId: null,
   dockedVisible: false,
   setDockedVisible: (dockedVisible) =>
      set(dockedVisible ? { dockedVisible, floatingOpen: false } : { dockedVisible }),
   setDockedChat: (dockedChatId) => set({ dockedChatId }),
   setFloatingChat: (floatingChatId) => set({ floatingChatId }),
   setFloatingOpen: (floatingOpen) => set({ floatingOpen }),
   toggleFloating: () => set((state) => ({ floatingOpen: !state.floatingOpen })),
   toggleFloatingExpanded: () => set((state) => ({ floatingExpanded: !state.floatingExpanded })),
}));
