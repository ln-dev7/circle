'use client';

import { ContentBlocks } from '@/components/common/issues/details/content-blocks';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { priorities } from '@/mock-data/priorities';
import { PulseChange, pulseUpdates, PulseUpdate, subjectHref } from '@/mock-data/pulse';
import { users } from '@/mock-data/users';
import { PulseFrequency, usePulseStore } from '@/store/pulse-store';
import {
   ArrowRight,
   Bell,
   BellOff,
   EyeOff,
   Layers,
   Link2,
   MessageSquare,
   MoreHorizontal,
   SmilePlus,
   TrendingDown,
   TrendingUp,
   Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const TABS = ['for-me', 'popular', 'recent'] as const;
const TAB_LABELS: Record<(typeof TABS)[number], string> = {
   'for-me': 'For me',
   'popular': 'Popular',
   'recent': 'Recent',
};
const EMOJIS = ['👍', '❤️', '🎉', '🚀', '👀', '🙏'];

const timeLabel = (hours: number) =>
   hours < 1
      ? 'just now'
      : hours < 24
        ? `${hours} hour${hours === 1 ? '' : 's'} ago`
        : `${Math.round(hours / 24)} day${Math.round(hours / 24) === 1 ? '' : 's'} ago`;

const sectionOf = (hours: number) =>
   hours < 24 ? 'Today' : hours < 48 ? 'Yesterday' : hours < 24 * 7 ? 'This week' : 'Earlier';

/* ---------------------------------------------------------------------------- */

function HealthLabel({ update }: { update: PulseUpdate }) {
   const health = update.subject.health;
   const Icon = health.id === 'off-track' ? TrendingDown : TrendingUp;
   return (
      <span className="flex items-center gap-1.5" style={{ color: health.color }}>
         <span
            className="inline-flex size-4 items-center justify-center rounded-full"
            style={{ backgroundColor: `${health.color}22` }}
         >
            <Icon className="size-2.5" />
         </span>
         {update.subject.kind === 'project' ? 'Project' : 'Initiative'} {health.name.toLowerCase()}
      </span>
   );
}

function ChangeValue({ value, change }: { value: string; change: PulseChange }) {
   if (change.kind === 'priority') {
      const priority = priorities.find((entry) => entry.name === value);
      return (
         <span className="flex items-center gap-1.5">
            {priority && <priority.icon />}
            {value}
         </span>
      );
   }
   if (change.kind === 'user') {
      const user = users.find((entry) => value.startsWith(entry.name));
      return (
         <span className="flex items-center gap-1.5">
            {user && (
               <Avatar className="size-4">
                  <AvatarImage src={user.avatarUrl} alt={user.name} />
                  <AvatarFallback className="text-[8px]">{user.name[0]}</AvatarFallback>
               </Avatar>
            )}
            {user ? (
               <>
                  {user.name}
                  <span className="text-muted-foreground">{value.slice(user.name.length)}</span>
               </>
            ) : (
               value
            )}
         </span>
      );
   }
   return <span>{value}</span>;
}

function Changes({ changes }: { changes: PulseChange[] }) {
   if (changes.length === 0) return null;
   return (
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-l-2 pl-4 text-xs">
         {changes.map((change) => (
            <Fragment key={change.label}>
               <span className="text-muted-foreground">{change.label}</span>
               <span className="flex items-center gap-2">
                  {change.from && (
                     <>
                        <ChangeValue value={change.from} change={change} />
                        <ArrowRight className="size-3 text-muted-foreground" />
                     </>
                  )}
                  <ChangeValue value={change.to} change={change} />
               </span>
            </Fragment>
         ))}
      </div>
   );
}

function UpdatePost({ update, orgId }: { update: PulseUpdate; orgId: string }) {
   const {
      myReactions,
      toggleReaction,
      comments,
      addComment,
      hide,
      unhide,
      unsubscribed,
      toggleSubscription,
   } = usePulseStore();
   const [threadOpen, setThreadOpen] = useState(false);
   const [draft, setDraft] = useState('');
   const mine = myReactions[update.id] ?? [];
   const allComments = [...update.comments, ...(comments[update.id] ?? [])];
   const reactions = Object.entries(
      EMOJIS.reduce<Record<string, number>>((acc, emoji) => {
         const count = (update.reactions[emoji] ?? 0) + (mine.includes(emoji) ? 1 : 0);
         if (count > 0) acc[emoji] = count;
         return acc;
      }, {})
   );
   const subscribed = !unsubscribed.includes(update.subject.id);
   const href = subjectHref(orgId, update.subject);

   return (
      <article className="group/post py-6">
         <div className="flex items-start gap-3">
            <Link href={href} className="flex-1 text-lg font-semibold leading-snug hover:underline">
               {update.subject.name}
            </Link>
            <DropdownMenu>
               <DropdownMenuTrigger
                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
                  aria-label="Update actions"
               >
                  <MoreHorizontal className="size-4" />
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuItem asChild>
                     <Link href={href}>
                        <ArrowRight className="size-4" /> Go to {update.subject.kind}
                     </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                     onClick={async () => {
                        try {
                           await navigator.clipboard.writeText(
                              `${window.location.origin}${href}#${update.id}`
                           );
                           toast.success('Update link copied');
                        } catch {
                           toast.error('Could not access the clipboard');
                        }
                     }}
                  >
                     <Link2 className="size-4" /> Copy link to update
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                     onClick={() => {
                        toggleSubscription(update.subject.id);
                        toast.success(
                           subscribed
                              ? `Unsubscribed from ${update.subject.name}`
                              : `Subscribed to ${update.subject.name}`
                        );
                     }}
                  >
                     {subscribed ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                     {subscribed
                        ? `Unsubscribe from ${update.subject.kind}`
                        : `Subscribe to ${update.subject.kind}`}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                     onClick={() => {
                        hide(update.id);
                        toast('Update hidden from your Pulse', {
                           action: { label: 'Undo', onClick: () => unhide(update.id) },
                        });
                     }}
                  >
                     <EyeOff className="size-4" /> Hide this update
                  </DropdownMenuItem>
               </DropdownMenuContent>
            </DropdownMenu>
         </div>

         <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <HealthLabel update={update} />
            <span className="flex items-center gap-1.5 text-muted-foreground">
               <Avatar className="size-4">
                  <AvatarImage src={update.author.avatarUrl} alt={update.author.name} />
                  <AvatarFallback className="text-[8px]">{update.author.name[0]}</AvatarFallback>
               </Avatar>
               {update.author.name}
            </span>
            <span className="text-muted-foreground">{timeLabel(update.hoursAgo)}</span>
         </div>

         <div className="mt-3 text-[15px]">
            <ContentBlocks blocks={update.blocks} />
         </div>

         <Changes changes={update.changes} />

         <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <Button
               size="xs"
               variant="outline"
               className={cn('rounded-full', threadOpen && 'bg-accent')}
               onClick={() => setThreadOpen((value) => !value)}
               aria-label="Comments"
            >
               <MessageSquare className="size-3.5" />
               {allComments.length > 0 && allComments.length}
            </Button>
            {reactions.map(([emoji, count]) => (
               <button
                  key={emoji}
                  onClick={() => toggleReaction(update.id, emoji)}
                  className={cn(
                     'flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors',
                     mine.includes(emoji)
                        ? 'border-indigo-400/60 bg-indigo-500/10'
                        : 'hover:bg-accent/60'
                  )}
               >
                  {emoji} <span className="tabular-nums">{count}</span>
               </button>
            ))}
            <Popover>
               <PopoverTrigger
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Add reaction"
               >
                  <SmilePlus className="size-4" />
               </PopoverTrigger>
               <PopoverContent align="start" className="w-auto p-1.5 flex gap-1">
                  {EMOJIS.map((emoji) => (
                     <button
                        key={emoji}
                        onClick={() => toggleReaction(update.id, emoji)}
                        className={cn(
                           'rounded-md px-1.5 py-1 text-lg hover:bg-accent',
                           mine.includes(emoji) && 'bg-accent'
                        )}
                     >
                        {emoji}
                     </button>
                  ))}
               </PopoverContent>
            </Popover>
         </div>

         {threadOpen && (
            <div className="mt-3 flex flex-col gap-3 rounded-lg border bg-container p-3">
               {allComments.map((comment) => (
                  <div key={comment.id} className="flex gap-2 text-sm">
                     <Avatar className="size-5">
                        <AvatarImage src={comment.author.avatarUrl} alt={comment.author.name} />
                        <AvatarFallback className="text-[8px]">
                           {comment.author.name[0]}
                        </AvatarFallback>
                     </Avatar>
                     <div>
                        <span className="font-medium">{comment.author.name}</span>{' '}
                        <span className="text-xs text-muted-foreground">
                           {timeLabel(comment.hoursAgo)}
                        </span>
                        <p>{comment.text}</p>
                     </div>
                  </div>
               ))}
               <form
                  className="flex items-center gap-2"
                  onSubmit={(event) => {
                     event.preventDefault();
                     if (!draft.trim()) return;
                     addComment(update.id, {
                        id: `${update.id}-${Date.now()}`,
                        author: users[0],
                        text: draft.trim(),
                        hoursAgo: 0,
                     });
                     setDraft('');
                     toast.success('Comment posted');
                  }}
               >
                  <input
                     autoFocus
                     value={draft}
                     onChange={(event) => setDraft(event.target.value)}
                     placeholder="Leave a reply…"
                     className="flex-1 rounded-md border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-foreground/30"
                  />
                  <Button size="sm" type="submit" disabled={!draft.trim()}>
                     Reply
                  </Button>
               </form>
            </div>
         )}
      </article>
   );
}

function FrequencyCard() {
   const { frequency, frequencyConfirmed, setFrequency, confirmFrequency, editFrequency } =
      usePulseStore();
   const labels: Record<PulseFrequency, string> = {
      never: 'Never',
      daily: 'Daily',
      weekly: 'Weekly',
   };

   if (frequencyConfirmed) {
      return (
         <p className="text-center text-xs text-muted-foreground">
            {frequency === 'never'
               ? 'Pulse summaries are off.'
               : `A ${frequency} summary of Pulse is delivered to your Inbox.`}{' '}
            <button onClick={editFrequency} className="underline hover:text-foreground">
               Change
            </button>
         </p>
      );
   }

   return (
      <div className="mx-auto flex w-full max-w-xl items-center gap-4 rounded-xl border bg-container px-4 py-3 shadow-xs">
         <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Choose your summary notification frequency</p>
            <p className="text-xs text-muted-foreground">
               Summary of Pulse updates delivered straight to your Inbox
            </p>
         </div>
         <Select value={frequency} onValueChange={(value) => setFrequency(value as PulseFrequency)}>
            <SelectTrigger className="h-8 w-28 text-sm">
               <SelectValue />
            </SelectTrigger>
            <SelectContent>
               {(Object.keys(labels) as PulseFrequency[]).map((value) => (
                  <SelectItem key={value} value={value}>
                     {labels[value]}
                  </SelectItem>
               ))}
            </SelectContent>
         </Select>
         <Button
            size="sm"
            className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white"
            onClick={() => {
               confirmFrequency();
               toast.success(
                  frequency === 'never'
                     ? 'Pulse summaries turned off'
                     : `You'll get a ${frequency} Pulse summary in your Inbox`
               );
            }}
         >
            Confirm
         </Button>
      </div>
   );
}

/**
 * Pulse: "Welcome to Pulse" hero, summary frequency card and the feed of
 * project / initiative updates (For me / Popular / Recent), grouped by
 * period, with rich bodies, property changes, comments and reactions.
 */
export default function Pulse() {
   const { orgId } = useParams<{ orgId: string }>();
   const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('for-me'));
   const { hiddenIds, unsubscribed, showProjects, showInitiatives, toggleShow } = usePulseStore();
   const [mounted, setMounted] = useState(false);
   useEffect(() => setMounted(true), []);

   const feed = useMemo(() => {
      let list = pulseUpdates.filter(
         (update) =>
            !hiddenIds.includes(update.id) &&
            (update.subject.kind === 'project' ? showProjects : showInitiatives)
      );
      if (tab === 'for-me')
         list = list.filter((update) => update.forYou && !unsubscribed.includes(update.subject.id));
      if (tab === 'popular')
         list = [...list].sort((a, b) => {
            const score = (update: PulseUpdate) =>
               Object.values(update.reactions).reduce((sum, count) => sum + count, 0) +
               update.comments.length * 2;
            return score(b) - score(a);
         });
      return list;
   }, [tab, hiddenIds, unsubscribed, showProjects, showInitiatives]);

   return (
      <div className="w-full h-full overflow-y-auto">
         <div className="flex items-center gap-1.5 px-4 pt-3">
            {TABS.map((candidate) => (
               <button
                  key={candidate}
                  onClick={() => setTab(candidate)}
                  className={cn(
                     'px-2.5 py-1 rounded-full border text-xs font-medium transition-colors',
                     tab === candidate
                        ? 'bg-accent border-transparent'
                        : 'text-muted-foreground hover:bg-accent/50'
                  )}
               >
                  {TAB_LABELS[candidate]}
               </button>
            ))}
            <Popover>
               <PopoverTrigger
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Update types"
               >
                  <Layers className="size-3.5" />
               </PopoverTrigger>
               <PopoverContent align="start" className="w-56 p-2 flex flex-col gap-1">
                  <span className="px-1 pb-1 text-xs text-muted-foreground">Show updates from</span>
                  {(
                     [
                        ['projects', 'Projects', showProjects],
                        ['initiatives', 'Initiatives', showInitiatives],
                     ] as const
                  ).map(([kind, label, checked]) => (
                     <label
                        key={kind}
                        className="flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-accent/50 cursor-pointer"
                     >
                        <Checkbox checked={checked} onCheckedChange={() => toggleShow(kind)} />
                        {label}
                     </label>
                  ))}
               </PopoverContent>
            </Popover>
         </div>

         <div className="mx-auto max-w-3xl px-6 pb-16">
            <div className="relative flex flex-col items-center gap-1.5 pt-12 pb-8 text-center">
               <div className="pointer-events-none absolute inset-x-10 top-4 h-40 rounded-full bg-gradient-to-b from-muted/80 to-transparent blur-2xl" />
               <Zap className="relative size-7 text-muted-foreground" />
               <h1 className="relative text-xl font-semibold">Welcome to Pulse</h1>
               <p className="relative max-w-sm text-sm text-muted-foreground">
                  Your feed to keep up with your company&apos;s product work, tailored to your needs
                  and interests.
               </p>
            </div>

            {mounted && <FrequencyCard />}

            {mounted && feed.length === 0 && (
               <p className="py-16 text-center text-sm text-muted-foreground">
                  Nothing here yet — follow projects to fill your Pulse.
               </p>
            )}

            {!mounted && (
               <div className="mt-8 flex flex-col gap-8" aria-hidden>
                  {[0, 1, 2].map((index) => (
                     <div key={index} className="flex flex-col gap-3">
                        <div className="h-5 w-2/3 rounded bg-muted animate-pulse" />
                        <div className="h-3 w-1/3 rounded bg-muted animate-pulse" />
                        <div className="h-16 w-full rounded bg-muted/70 animate-pulse" />
                     </div>
                  ))}
               </div>
            )}

            {/* The feed renders after mount: it is large and fully client-driven
                (preferences, reactions, comments), which keeps hydration stable. */}
            <div className="mt-8">
               {mounted &&
                  feed.map((update, index) => {
                     const section = sectionOf(update.hoursAgo);
                     const showHeader =
                        tab !== 'popular' &&
                        (index === 0 || sectionOf(feed[index - 1].hoursAgo) !== section);
                     return (
                        <Fragment key={update.id}>
                           {showHeader && (
                              <div className="flex items-center gap-3 pt-4 text-sm text-muted-foreground">
                                 {section}
                                 <span className="h-px flex-1 bg-border" />
                              </div>
                           )}
                           <UpdatePost update={update} orgId={orgId} />
                        </Fragment>
                     );
                  })}
            </div>
         </div>
      </div>
   );
}
