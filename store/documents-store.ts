import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { documentFolders } from '@/mock-data/documents';

interface DocumentsState {
   /** Documents pinned at the top of the Documents page. */
   pinnedIds: string[];
   /** Documents starred from the document page header. */
   favoriteIds: string[];
   /** The "Pinned documents" card can be dismissed. */
   pinnedCardDismissed: boolean;
   togglePinned: (id: string) => void;
   toggleFavorite: (id: string) => void;
   dismissPinnedCard: () => void;
}

const defaultPinned = documentFolders
   .flatMap((folder) => folder.documents)
   .filter((doc) => doc.pinned)
   .map((doc) => doc.id);

/** Pins / favorites for documents, persisted so they survive reloads. */
export const useDocumentsStore = create<DocumentsState>()(
   persist(
      (set) => ({
         pinnedIds: defaultPinned,
         favoriteIds: [],
         pinnedCardDismissed: false,
         togglePinned: (id) =>
            set((state) => ({
               pinnedIds: state.pinnedIds.includes(id)
                  ? state.pinnedIds.filter((entry) => entry !== id)
                  : [...state.pinnedIds, id],
            })),
         toggleFavorite: (id) =>
            set((state) => ({
               favoriteIds: state.favoriteIds.includes(id)
                  ? state.favoriteIds.filter((entry) => entry !== id)
                  : [...state.favoriteIds, id],
            })),
         dismissPinnedCard: () => set({ pinnedCardDismissed: true }),
      }),
      { name: 'documents-prefs' }
   )
);
