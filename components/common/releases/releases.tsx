'use client';

import { ReleaseNotes, formatReleaseDate } from '@/components/common/releases/release-notes';
import { cn } from '@/lib/utils';
import { releases } from '@/mock-data/releases';
import { FileText, Rocket } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useState } from 'react';
import { formatDistanceToNowStrict, parseISO } from 'date-fns';

const TABS = ['releases', 'changelog'] as const;

/**
 * Releases page of a pipeline: the releases table (version, issues, notes,
 * date) and a Changelog tab that stacks every release's notes.
 */
export default function Releases() {
   const { orgId } = useParams<{ orgId: string }>();
   const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('releases'));
   const [now, setNow] = useState<Date | null>(null);
   useEffect(() => setNow(new Date()), []);

   const ago = (iso: string) =>
      now
         ? formatDistanceToNowStrict(parseISO(iso), { addSuffix: true })
              .replace(/ weeks?/, 'w')
              .replace(/ months?/, 'mo')
              .replace(/ days?/, 'd')
         : formatReleaseDate(iso);

   return (
      <div className="w-full h-full overflow-y-auto">
         <div className="flex items-center gap-1.5 px-4 pt-3 pb-2">
            {TABS.map((candidate) => (
               <button
                  key={candidate}
                  onClick={() => setTab(candidate)}
                  className={cn(
                     'px-2.5 py-1 rounded-full border text-xs font-medium capitalize transition-colors',
                     tab === candidate
                        ? 'bg-accent border-transparent'
                        : 'text-muted-foreground hover:bg-accent/50'
                  )}
               >
                  {candidate}
               </button>
            ))}
         </div>

         {tab === 'releases' ? (
            <div className="pb-6">
               <div className="hidden md:grid grid-cols-[1fr_1.4fr_140px_110px] gap-3 px-8 py-2 text-xs text-muted-foreground">
                  <span>Release</span>
                  <span>Issues</span>
                  <span>Release notes</span>
                  <span>Release date</span>
               </div>
               {releases.map((release) => (
                  <Link
                     key={release.id}
                     href={`/${orgId}/release/${release.id}`}
                     className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1.4fr_140px_110px] items-center gap-3 mx-2 px-6 h-12 rounded-md hover:bg-sidebar/50 text-sm"
                  >
                     <span className="flex items-center gap-2 min-w-0">
                        <Rocket className="size-4 text-indigo-500 shrink-0" />
                        <span className="font-mono font-medium">{release.version}</span>
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                           {release.version}
                        </span>
                     </span>
                     <span className="hidden md:block">
                        {release.issueIdentifiers.length > 0 ? (
                           <span className="rounded-full border px-2 py-0.5 text-xs">
                              {release.issueIdentifiers.length} issues
                           </span>
                        ) : (
                           <span className="text-muted-foreground">-</span>
                        )}
                     </span>
                     <span className="hidden md:flex items-center gap-1.5">
                        <FileText className="size-3.5 text-muted-foreground" /> Release notes
                     </span>
                     <span className="text-xs text-muted-foreground">
                        {ago(release.releasedAt)}
                     </span>
                  </Link>
               ))}
            </div>
         ) : (
            <div className="mx-auto max-w-3xl px-6 py-8 flex flex-col gap-14">
               {releases.map((release) => (
                  <ReleaseNotes key={release.id} release={release} compact />
               ))}
            </div>
         )}
      </div>
   );
}
