'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { pulseUpdates } from '@/mock-data/pulse';
import { MessageSquare, SmilePlus, Zap } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';

const TABS = ['for-you', 'popular', 'recent'] as const;
const TAB_LABELS: Record<(typeof TABS)[number], string> = {
   'for-you': 'For you',
   'popular': 'Popular',
   'recent': 'Recent',
};

const agoLabel = (days: number) =>
   days === 0 ? 'today' : days < 7 ? `${days}d ago` : `${Math.round(days / 7)}w ago`;

/**
 * Pulse: a feed of the latest project updates (health, author, body),
 * filterable by For you / Popular / Recent with local reactions.
 */
export default function Pulse() {
   const { orgId } = useParams<{ orgId: string }>();
   const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('for-you'));
   const [reacted, setReacted] = useState<string[]>([]);

   const feed = useMemo(() => {
      if (tab === 'for-you') return pulseUpdates.filter((update) => update.forYou);
      if (tab === 'popular')
         return [...pulseUpdates].sort(
            (a, b) => b.reactions + b.comments - (a.reactions + a.comments)
         );
      return pulseUpdates;
   }, [tab]);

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
         </div>

         <div className="mx-auto flex max-w-2xl flex-col gap-3 px-6 py-6">
            {feed.length === 0 && (
               <div className="flex flex-col items-center gap-2 py-20 text-sm text-muted-foreground">
                  <Zap className="size-5" /> Nothing new in your pulse.
               </div>
            )}
            {feed.map((update) => {
               const liked = reacted.includes(update.id);
               return (
                  <article key={update.id} className="rounded-xl border bg-container p-4 shadow-xs">
                     <header className="flex items-center gap-2 text-sm">
                        <Avatar className="size-6">
                           <AvatarImage src={update.author.avatarUrl} alt={update.author.name} />
                           <AvatarFallback className="text-[9px]">
                              {update.author.name[0]}
                           </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{update.author.name}</span>
                        <span className="text-muted-foreground">posted an update ·</span>
                        <span className="text-muted-foreground">{agoLabel(update.daysAgo)}</span>
                     </header>
                     <Link
                        href={`/${orgId}/project/${update.project.id}/overview`}
                        className="mt-3 flex items-center gap-2 text-sm font-medium hover:underline"
                     >
                        <update.project.icon className="size-4 text-muted-foreground" />
                        {update.project.name}
                     </Link>
                     <span
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs"
                        style={{ color: update.project.health.color }}
                     >
                        <span
                           className="size-1.5 rounded-full"
                           style={{ backgroundColor: update.project.health.color }}
                        />
                        {update.project.health.name}
                     </span>
                     <p className="mt-3 text-sm leading-relaxed">{update.body}</p>
                     <footer className="mt-3 flex items-center gap-1">
                        <Button
                           size="xs"
                           variant="ghost"
                           className={cn(liked && 'text-foreground bg-accent')}
                           onClick={() =>
                              setReacted((list) =>
                                 liked
                                    ? list.filter((id) => id !== update.id)
                                    : [...list, update.id]
                              )
                           }
                        >
                           <SmilePlus className="size-3.5" />
                           {update.reactions + (liked ? 1 : 0)}
                        </Button>
                        <Button size="xs" variant="ghost" asChild>
                           <Link href={`/${orgId}/project/${update.project.id}/activity`}>
                              <MessageSquare className="size-3.5" />
                              {update.comments}
                           </Link>
                        </Button>
                     </footer>
                  </article>
               );
            })}
         </div>
      </div>
   );
}
