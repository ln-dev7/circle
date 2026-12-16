'use client';

import { useIssuesStore } from '@/store/issues-store';
import { Release, ReleaseNote, ReleaseSection } from '@/mock-data/releases';
import { MoreHorizontal, Rocket } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

const SECTION_TITLES: Record<ReleaseSection, string> = {
   features: 'Features',
   improvements: 'Improvements',
   fixes: 'Fixes',
};

export const formatReleaseDate = (iso: string) =>
   new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Inline issue chip: status icon + identifier + title, linking to the issue page. */
function IssueChip({ identifier }: { identifier: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const { issues } = useIssuesStore();
   const issue = issues.find((candidate) => candidate.identifier === identifier);
   if (!issue) return <span className="font-mono text-xs">{identifier}</span>;
   return (
      <Link
         href={`/${orgId}/issue/${identifier}`}
         className="inline-flex items-center gap-1.5 rounded-md bg-muted/60 px-1.5 py-0.5 align-middle text-[13px] hover:bg-muted max-w-full"
      >
         <issue.status.icon />
         <span className="text-muted-foreground shrink-0">{identifier}</span>
         <span className="truncate">{issue.title}</span>
      </Link>
   );
}

function NoteLine({ note }: { note: ReleaseNote }) {
   return (
      <li className="leading-7">
         <span className="font-medium">{note.scope}:</span> {note.text} (
         <IssueChip identifier={note.identifier} />) (
         <a
            href={`https://github.com/ln-dev7/circle/commit/${note.commit}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[13px] text-blue-600 dark:text-blue-400 hover:underline"
         >
            {note.commit}
         </a>
         )
      </li>
   );
}

/** Linear-style release notes: version, date, projects, Features / Improvements / Fixes. */
export function ReleaseNotes({ release, compact }: { release: Release; compact?: boolean }) {
   return (
      <section className="flex flex-col gap-1">
         <div className="flex items-start justify-between">
            <h2 className={compact ? 'text-xl font-semibold' : 'text-2xl font-semibold'}>
               {release.version}
            </h2>
            <button className="rounded p-1 text-muted-foreground hover:bg-accent" aria-label="More">
               <MoreHorizontal className="size-4" />
            </button>
         </div>
         <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
               {release.version}
            </span>
            <Rocket className="size-3.5 text-indigo-500" />
            Released {formatReleaseDate(release.releasedAt)}
         </div>

         {release.issueIdentifiers.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
               Initial release — no tracked issues.
            </p>
         ) : (
            <>
               {release.projects.length > 0 && (
                  <>
                     <h3 className="mt-6 mb-1 text-base font-semibold">Projects included</h3>
                     <ul className="list-disc pl-5 text-sm">
                        {release.projects.map((project) => (
                           <li key={project} className="leading-7">
                              {project}
                           </li>
                        ))}
                     </ul>
                  </>
               )}
               {(Object.keys(SECTION_TITLES) as ReleaseSection[]).map((section) => (
                  <div key={section}>
                     <h3 className="mt-6 mb-1 text-base font-semibold">
                        {SECTION_TITLES[section]}
                     </h3>
                     {release.notes[section].length === 0 ? (
                        <p className="text-sm italic text-muted-foreground">None.</p>
                     ) : (
                        <ul className="list-disc pl-5 text-sm">
                           {release.notes[section].map((note) => (
                              <NoteLine key={`${note.identifier}-${note.commit}`} note={note} />
                           ))}
                        </ul>
                     )}
                  </div>
               ))}
            </>
         )}
      </section>
   );
}
