import { Issue, issues } from './issues';
import { User } from './users';

export type ReleaseSection = 'features' | 'improvements' | 'fixes';

export interface ReleaseNote {
   scope: string;
   text: string;
   identifier: string;
   commit: string;
}

export interface Release {
   id: string;
   version: string;
   pipeline: string;
   releasedAt: string; // ISO date
   issueIdentifiers: string[];
   projects: string[];
   notes: Record<ReleaseSection, ReleaseNote[]>;
   contributors: User[];
}

export const releasePipeline = 'LNDev UI';

const hash = (value: string): number => {
   let result = 0;
   for (let i = 0; i < value.length; i++) result = (result * 31 + value.charCodeAt(i)) >>> 0;
   return result;
};

const commitOf = (identifier: string, salt = 0): string =>
   (hash(identifier) + salt * 2654435761).toString(16).padStart(8, '0').slice(-7);

const sectionOf = (issue: Issue): ReleaseSection => {
   const ids = issue.labels.map((label) => label.id);
   if (ids.includes('bug')) return 'fixes';
   if (ids.includes('feature')) return 'features';
   return 'improvements';
};

const scopeOf = (issue: Issue): string =>
   (issue.labels[0]?.name ?? 'core').toLowerCase().split(' ')[0];

/** Completed issues, oldest first, shipped across the releases below. */
const shipped = issues
   .filter((issue) => issue.status.category === 'completed')
   .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

const plan: { version: string; releasedAt: string; size: number }[] = [
   { version: '0.1.0', releasedAt: '2026-10-01', size: 0 },
   { version: '0.2.0', releasedAt: '2026-10-12', size: 0 }, // takes the remainder
   { version: '0.3.0', releasedAt: '2026-10-19', size: 10 },
   { version: '0.3.1', releasedAt: '2026-10-21', size: 6 },
   { version: '0.4.0', releasedAt: '2026-11-08', size: 12 },
   { version: '0.5.0', releasedAt: '2026-11-10', size: 5 },
];

const fixedSize = plan.reduce((sum, entry) => sum + entry.size, 0);
plan[1].size = Math.max(shipped.length - fixedSize, 0);

let cursor = 0;
const built: Release[] = plan.map(({ version, releasedAt, size }) => {
   const batch = shipped.slice(cursor, cursor + size);
   cursor += size;
   const notes: Record<ReleaseSection, ReleaseNote[]> = {
      features: [],
      improvements: [],
      fixes: [],
   };
   batch.forEach((issue) => {
      // Like a real changelog, an issue can land through several commits.
      const commits = hash(issue.identifier) % 3 === 0 ? 2 : 1;
      for (let i = 0; i < commits; i++) {
         notes[sectionOf(issue)].push({
            scope: scopeOf(issue),
            text: i === 0 ? issue.title : `${issue.title} (follow-up)`,
            identifier: issue.identifier,
            commit: commitOf(issue.identifier, i),
         });
      }
   });
   const projects = [
      ...new Set(batch.map((issue) => issue.project?.name).filter(Boolean) as string[]),
   ];
   const contributors = [
      ...new Map(
         batch
            .map((issue) => issue.assignee)
            .filter((user): user is User => Boolean(user))
            .map((user) => [user.id, user])
      ).values(),
   ];
   return {
      id: `v${version}`,
      version: `v${version}`,
      pipeline: releasePipeline,
      releasedAt,
      issueIdentifiers: batch.map((issue) => issue.identifier),
      projects,
      notes,
      contributors,
   };
});

/** Releases of the pipeline, newest first. */
export const releases: Release[] = built.reverse();

export function getReleaseById(id: string): Release | undefined {
   return releases.find((release) => release.id === id);
}

/* -------------------------------------------------------------------------- */
/*                     Pipelines (issue menu › Release)                       */
/* -------------------------------------------------------------------------- */

export interface PipelineRelease {
   id: string;
   name: string;
   date: string; // ISO date
   status: 'planned' | 'completed';
}

export interface ReleasePipeline {
   id: string;
   name: string;
   releases: PipelineRelease[];
}

const shortHash = (seed: string) => hash(seed).toString(16).padStart(8, '0').slice(-7);

/** Continuous-deployment pipelines get commit-hash releases, others semver. */
function pipelineReleases(
   name: string,
   kind: 'semver' | 'commit',
   start: string
): PipelineRelease[] {
   const base = new Date(`${start}T12:00:00Z`);
   return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(base);
      date.setUTCDate(base.getUTCDate() - index * (kind === 'commit' ? 1 : 9));
      return {
         id: `${name}-${index}`,
         name: kind === 'commit' ? shortHash(`${name}-${index}`) : `v1.${8 - index}.0`,
         date: date.toISOString().slice(0, 10),
         status: index === 0 && kind === 'semver' ? 'planned' : 'completed',
      };
   });
}

export const releasePipelines: ReleasePipeline[] = [
   {
      id: 'lndev-ui',
      name: releasePipeline,
      releases: [
         { id: 'v0.6.0', name: 'v0.6.0', date: '2026-12-29', status: 'planned' },
         ...releases.map<PipelineRelease>((release) => ({
            id: release.id,
            name: release.version,
            date: release.releasedAt,
            status: 'completed',
         })),
      ],
   },
   {
      id: 'docs-site',
      name: 'Docs site',
      releases: pipelineReleases('docs-site', 'commit', '2026-12-18'),
   },
   {
      id: 'playground',
      name: 'Playground',
      releases: pipelineReleases('playground', 'commit', '2026-12-17'),
   },
   { id: 'cli', name: 'CLI', releases: pipelineReleases('cli', 'semver', '2026-12-24') },
   { id: 'icons', name: 'Icons', releases: pipelineReleases('icons', 'semver', '2026-12-22') },
];
