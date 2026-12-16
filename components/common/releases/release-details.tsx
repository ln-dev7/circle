'use client';

import { IssueRefRow } from '@/components/common/issues/details/content-blocks';
import { ReleaseNotes, formatReleaseDate } from '@/components/common/releases/release-notes';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getReleaseById } from '@/mock-data/releases';
import { Rocket } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

function Property({ label, children }: { label: string; children: React.ReactNode }) {
   return (
      <div className="grid grid-cols-[110px_1fr] items-center gap-2 text-sm min-h-7">
         <span className="text-muted-foreground">{label}</span>
         <span className="min-w-0">{children}</span>
      </div>
   );
}

/** Release page: release notes on the left, properties + shipped issues on the right. */
export default function ReleaseDetails({ releaseId }: { releaseId: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const release = getReleaseById(releaseId);

   if (!release) {
      return (
         <div className="h-full flex flex-col items-center justify-center gap-3">
            <p className="text-sm text-muted-foreground">This release does not exist.</p>
            <Button size="sm" variant="secondary" asChild>
               <Link href={`/${orgId}/releases`}>Back to releases</Link>
            </Button>
         </div>
      );
   }

   return (
      <div className="flex h-full">
         <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-6 py-10">
               <ReleaseNotes release={release} />
            </div>
         </div>
         <aside className="hidden lg:flex w-[340px] shrink-0 flex-col gap-5 border-l p-5 overflow-y-auto">
            <div className="flex flex-col gap-1">
               <span className="text-xs font-medium text-muted-foreground mb-1">Properties</span>
               <Property label="Status">
                  <span className="flex items-center gap-1.5">
                     <Rocket className="size-3.5 text-indigo-500" /> Released
                  </span>
               </Property>
               <Property label="Pipeline">{release.pipeline}</Property>
               <Property label="Version">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                     {release.version}
                  </span>
               </Property>
               <Property label="Release date">{formatReleaseDate(release.releasedAt)}</Property>
               <Property label="Contributors">
                  {release.contributors.length === 0 ? (
                     <span className="text-muted-foreground">—</span>
                  ) : (
                     <span className="flex -space-x-1.5">
                        {release.contributors.slice(0, 8).map((user) => (
                           <Avatar key={user.id} className="size-5 border-2 border-container">
                              <AvatarImage src={user.avatarUrl} alt={user.name} />
                              <AvatarFallback className="text-[8px]">{user.name[0]}</AvatarFallback>
                           </Avatar>
                        ))}
                     </span>
                  )}
               </Property>
            </div>
            <div className="flex flex-col gap-1">
               <span className="text-xs font-medium text-muted-foreground mb-1">
                  Issues · {release.issueIdentifiers.length}
               </span>
               {release.issueIdentifiers.length === 0 ? (
                  <span className="text-sm text-muted-foreground">No issues in this release.</span>
               ) : (
                  release.issueIdentifiers.map((identifier) => (
                     <IssueRefRow key={identifier} identifier={identifier} />
                  ))
               )}
            </div>
         </aside>
      </div>
   );
}
