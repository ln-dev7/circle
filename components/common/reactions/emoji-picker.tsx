'use client';

import { cn } from '@/lib/utils';
import {
   defaultFrequent,
   EmojiCategoryId,
   emojiCategories,
   emojiName,
   emojis,
   searchEmojis,
   shortcode,
   skinToneSwatches,
   withSkinTone,
} from '@/mock-data/emojis';
import { useReactionsStore } from '@/store/reactions-store';
import { Clock, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type SectionId = 'frequent' | 'results' | EmojiCategoryId;

interface Section {
   id: SectionId;
   label: string;
   items: string[];
}

const COLUMNS = 8;

/**
 * Emoji picker (Linear / Slack style): search by name or keyword, category
 * tabs that scroll to their section, "Frequently used" from your history,
 * skin-tone selector, hover preview with shortcode and full keyboard
 * navigation (arrows, Enter, Escape clears the search).
 */
export function EmojiPicker({
   onSelect,
   selected = [],
   autoFocus = true,
}: {
   onSelect: (emoji: string) => void;
   selected?: string[];
   autoFocus?: boolean;
}) {
   const { usage, skinTone, setSkinTone } = useReactionsStore();
   const [query, setQuery] = useState('');
   const [active, setActive] = useState(0);
   const [hovered, setHovered] = useState<string | null>(null);
   const [toneOpen, setToneOpen] = useState(false);
   const [visibleSection, setVisibleSection] = useState<SectionId>('frequent');
   const scrollRef = useRef<HTMLDivElement>(null);

   const frequent = useMemo(() => {
      const used = Object.entries(usage)
         .sort((a, b) => b[1].count - a[1].count || b[1].last - a[1].last)
         .map(([emoji]) => emoji);
      const merged = [...used, ...defaultFrequent.filter((emoji) => !used.includes(emoji))];
      return merged.slice(0, COLUMNS * 2);
   }, [usage]);

   const sections = useMemo<Section[]>(() => {
      if (query.trim()) {
         return [
            {
               id: 'results',
               label: 'Search results',
               items: searchEmojis(query).map((entry) => withSkinTone(entry.emoji, skinTone)),
            },
         ];
      }
      return [
         { id: 'frequent', label: 'Frequently used', items: frequent },
         ...emojiCategories.map((category) => ({
            id: category.id,
            label: category.label,
            items: emojis
               .filter((entry) => entry.category === category.id)
               .map((entry) => withSkinTone(entry.emoji, skinTone)),
         })),
      ];
   }, [query, frequent, skinTone]);

   const flat = useMemo(() => sections.flatMap((section) => section.items), [sections]);
   const current = flat[active];
   const preview = hovered ?? current;

   useEffect(() => setActive(0), [query]);

   // Keep the active emoji in view while navigating with the keyboard.
   useEffect(() => {
      scrollRef.current
         ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
         ?.scrollIntoView({ block: 'nearest' });
   }, [active]);

   const onScroll = () => {
      const container = scrollRef.current;
      if (!container) return;
      const top = container.getBoundingClientRect().top;
      let currentId: SectionId = sections[0]?.id ?? 'frequent';
      for (const section of sections) {
         const element = container.querySelector<HTMLElement>(`[data-section="${section.id}"]`);
         if (element && element.getBoundingClientRect().top - top <= 24) currentId = section.id;
      }
      setVisibleSection(currentId);
   };

   const jumpTo = (id: SectionId) => {
      setQuery('');
      requestAnimationFrame(() => {
         const element = scrollRef.current?.querySelector<HTMLElement>(`[data-section="${id}"]`);
         if (element && scrollRef.current) scrollRef.current.scrollTop = element.offsetTop - 4;
         setVisibleSection(id);
      });
   };

   const onKeyDown = (event: React.KeyboardEvent) => {
      if (flat.length === 0) return;
      const move = (delta: number) => {
         event.preventDefault();
         setHovered(null);
         setActive((index) => Math.min(flat.length - 1, Math.max(0, index + delta)));
      };
      if (event.key === 'ArrowRight') move(1);
      else if (event.key === 'ArrowLeft') move(-1);
      else if (event.key === 'ArrowDown') move(COLUMNS);
      else if (event.key === 'ArrowUp') move(-COLUMNS);
      else if (event.key === 'Enter' && current) {
         event.preventDefault();
         onSelect(current);
      } else if (event.key === 'Escape' && query) {
         event.preventDefault();
         event.stopPropagation();
         setQuery('');
      }
   };

   let index = -1;

   return (
      <div className="flex w-[320px] flex-col" onKeyDown={onKeyDown}>
         <div className="flex items-center gap-1.5 border-b p-2">
            <div className="flex flex-1 items-center gap-1.5 rounded-md border bg-background px-2 py-1">
               <Search className="size-3.5 shrink-0 text-muted-foreground" />
               <input
                  autoFocus={autoFocus}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search emoji…"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  aria-label="Search emoji"
               />
               {query && (
                  <button onClick={() => setQuery('')} aria-label="Clear search">
                     <X className="size-3.5 text-muted-foreground hover:text-foreground" />
                  </button>
               )}
            </div>
            <div className="relative">
               <button
                  onClick={() => setToneOpen((value) => !value)}
                  aria-label="Skin tone"
                  title="Skin tone"
                  className="flex size-7 items-center justify-center rounded-md border hover:bg-accent"
               >
                  <span
                     className="size-3.5 rounded-full border border-black/10"
                     style={{ backgroundColor: skinToneSwatches[skinTone] }}
                  />
               </button>
               {toneOpen && (
                  <div className="absolute right-0 top-full z-10 mt-1 flex gap-1 rounded-md border bg-popover p-1 shadow-md">
                     {skinToneSwatches.map((color, tone) => (
                        <button
                           key={color}
                           onClick={() => {
                              setSkinTone(tone);
                              setToneOpen(false);
                           }}
                           aria-label={`Skin tone ${tone}`}
                           className={cn(
                              'flex size-6 items-center justify-center rounded hover:bg-accent',
                              tone === skinTone && 'bg-accent'
                           )}
                        >
                           <span
                              className="size-3.5 rounded-full border border-black/10"
                              style={{ backgroundColor: color }}
                           />
                        </button>
                     ))}
                  </div>
               )}
            </div>
         </div>

         {!query && (
            <div className="flex items-center justify-between border-b px-1.5 py-1">
               <button
                  onClick={() => jumpTo('frequent')}
                  title="Frequently used"
                  className={cn(
                     'flex size-7 items-center justify-center rounded-md hover:bg-accent',
                     visibleSection === 'frequent' && 'bg-accent'
                  )}
               >
                  <Clock className="size-3.5 text-muted-foreground" />
               </button>
               {emojiCategories.map((category) => (
                  <button
                     key={category.id}
                     onClick={() => jumpTo(category.id)}
                     title={category.label}
                     className={cn(
                        'flex size-7 items-center justify-center rounded-md text-base grayscale-[0.6] hover:bg-accent hover:grayscale-0',
                        visibleSection === category.id && 'bg-accent grayscale-0'
                     )}
                  >
                     {category.icon}
                  </button>
               ))}
            </div>
         )}

         <div
            ref={scrollRef}
            onScroll={onScroll}
            className="relative h-64 overflow-y-auto px-2 pb-2"
            onMouseLeave={() => setHovered(null)}
         >
            {flat.length === 0 && (
               <div className="flex h-full flex-col items-center justify-center gap-1 text-sm text-muted-foreground">
                  <span className="text-2xl">🔍</span>
                  No emoji found
               </div>
            )}
            {sections.map((section) =>
               section.items.length === 0 ? null : (
                  <div key={section.id} data-section={section.id}>
                     <div className="sticky top-0 z-[1] bg-popover/95 py-1.5 text-[11px] font-medium text-muted-foreground backdrop-blur">
                        {section.label}
                     </div>
                     <div className="grid grid-cols-8 gap-0.5">
                        {section.items.map((emoji) => {
                           index += 1;
                           const itemIndex = index;
                           return (
                              <button
                                 key={`${section.id}-${emoji}`}
                                 data-index={itemIndex}
                                 onClick={() => onSelect(emoji)}
                                 onMouseEnter={() => {
                                    setHovered(emoji);
                                    setActive(itemIndex);
                                 }}
                                 aria-label={emojiName(emoji)}
                                 className={cn(
                                    'flex size-8 items-center justify-center rounded-md text-xl transition-transform hover:scale-110',
                                    itemIndex === active && 'bg-accent',
                                    selected.includes(emoji) && 'ring-1 ring-indigo-400/60'
                                 )}
                              >
                                 {emoji}
                              </button>
                           );
                        })}
                     </div>
                  </div>
               )
            )}
         </div>

         <div className="flex h-11 items-center gap-2 border-t px-3">
            {preview ? (
               <>
                  <span className="text-2xl leading-none">{preview}</span>
                  <div className="min-w-0">
                     <div className="truncate text-xs font-medium capitalize">
                        {emojiName(preview)}
                     </div>
                     <div className="truncate text-[11px] text-muted-foreground">
                        {shortcode(emojiName(preview))}
                     </div>
                  </div>
               </>
            ) : (
               <span className="text-xs text-muted-foreground">Pick an emoji…</span>
            )}
         </div>
      </div>
   );
}
