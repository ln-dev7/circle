'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { emojiName, shortcode } from '@/mock-data/emojis';
import { users } from '@/mock-data/users';
import { useReactionsStore } from '@/store/reactions-store';
import { SmilePlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmojiPicker } from './emoji-picker';

export type ReactionCounts = Record<string, number> | { emoji: string; count: number }[];

const toRecord = (base?: ReactionCounts): Record<string, number> =>
   !base
      ? {}
      : Array.isArray(base)
        ? Object.fromEntries(base.map((entry) => [entry.emoji, entry.count]))
        : base;

const hash = (value: string) => {
   let result = 0;
   for (let i = 0; i < value.length; i++) result = (result * 31 + value.charCodeAt(i)) >>> 0;
   return result;
};

/** Deterministic mock reactors for a base count (never the current user). */
function reactorsFor(targetId: string, emoji: string, count: number): string[] {
   const pool = users.slice(1);
   const start = hash(targetId + emoji) % pool.length;
   return Array.from(
      { length: Math.min(count, pool.length) },
      (_, i) => pool[(start + i) % pool.length].name
   );
}

function describeReactors(names: string[], mine: boolean, emoji: string): string {
   const people = mine ? ['You', ...names] : names;
   const label =
      people.length <= 3
         ? people.join(people.length === 2 ? ' and ' : ', ').replace(/, ([^,]*)$/, ' and $1')
         : `${people.slice(0, 2).join(', ')} and ${people.length - 2} others`;
   return `${label} reacted with ${shortcode(emojiName(emoji))}`;
}

/** Emoji picker in a popover, opened from any trigger. */
export function EmojiPickerPopover({
   onSelect,
   selected,
   children,
   align = 'start',
   side = 'top',
}: {
   onSelect: (emoji: string) => void;
   selected?: string[];
   children: React.ReactNode;
   align?: 'start' | 'center' | 'end';
   side?: 'top' | 'bottom' | 'left' | 'right';
}) {
   const [open, setOpen] = useState(false);
   return (
      <Popover open={open} onOpenChange={setOpen}>
         <PopoverTrigger asChild>{children}</PopoverTrigger>
         <PopoverContent align={align} side={side} className="w-auto p-0 overflow-hidden">
            <EmojiPicker
               selected={selected}
               onSelect={(emoji) => {
                  onSelect(emoji);
                  setOpen(false);
               }}
            />
         </PopoverContent>
      </Popover>
   );
}

/**
 * Reactions row for any target: existing reactions as pills (click toggles
 * yours, tooltip lists who reacted) and a button opening the emoji picker.
 * `targetId` must be unique app-wide (e.g. "issue:LNUI-703:comment:a4").
 */
export function ReactionBar({
   targetId,
   base,
   size = 'sm',
   className,
   addLabel,
   side = 'top',
}: {
   targetId: string;
   base?: ReactionCounts;
   size?: 'sm' | 'md';
   className?: string;
   /** Optional text next to the add button (shown when there is no reaction yet). */
   addLabel?: string;
   side?: 'top' | 'bottom';
}) {
   const { mine: allMine, toggle } = useReactionsStore();
   // Persisted reactions are applied after mount to keep hydration stable.
   const [mounted, setMounted] = useState(false);
   useEffect(() => setMounted(true), []);
   const mine = mounted ? (allMine[targetId] ?? []) : [];
   const baseCounts = toRecord(base);

   const emojisShown = [
      ...Object.keys(baseCounts).filter((emoji) => baseCounts[emoji] > 0),
      ...mine.filter((emoji) => !(emoji in baseCounts)),
   ];

   const pill = size === 'md' ? 'px-2 py-0.5 text-sm' : 'px-1.5 py-px text-xs';

   return (
      <div className={cn('flex flex-wrap items-center gap-1', className)}>
         {emojisShown.map((emoji) => {
            const reacted = mine.includes(emoji);
            const count = (baseCounts[emoji] ?? 0) + (reacted ? 1 : 0);
            return (
               <Tooltip key={emoji}>
                  <TooltipTrigger asChild>
                     <button
                        onClick={() => toggle(targetId, emoji)}
                        aria-pressed={reacted}
                        className={cn(
                           'inline-flex items-center gap-1 rounded-full border transition-colors',
                           pill,
                           reacted
                              ? 'border-indigo-400/60 bg-indigo-500/10 text-foreground'
                              : 'border-border/60 bg-accent/40 hover:bg-accent'
                        )}
                     >
                        <span className="leading-none">{emoji}</span>
                        <span className="tabular-nums">{count}</span>
                     </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-64 text-center">
                     <div className="text-lg leading-none mb-1">{emoji}</div>
                     {describeReactors(
                        reactorsFor(targetId, emoji, baseCounts[emoji] ?? 0),
                        reacted,
                        emoji
                     )}
                  </TooltipContent>
               </Tooltip>
            );
         })}
         <EmojiPickerPopover
            selected={mine}
            onSelect={(emoji) => toggle(targetId, emoji)}
            side={side}
         >
            <button
               aria-label="Add reaction"
               className={cn(
                  'inline-flex items-center gap-1 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground',
                  emojisShown.length > 0 ? 'p-1' : addLabel ? 'px-1.5 py-1 text-xs' : 'p-1'
               )}
            >
               <SmilePlus className={size === 'md' ? 'size-4' : 'size-3.5'} />
               {emojisShown.length === 0 && addLabel && <span>{addLabel}</span>}
            </button>
         </EmojiPickerPopover>
      </div>
   );
}
