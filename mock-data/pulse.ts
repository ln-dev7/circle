import type { ContentBlock } from './issue-details';
import { initiatives } from './initiatives';
import { issues } from './issues';
import { priorities } from './priorities';
import { Health, health as healthStates, projects } from './projects';
import { User, users } from './users';

export interface PulseSubject {
   kind: 'project' | 'initiative';
   id: string;
   name: string;
   health: Health;
}

export interface PulseChange {
   label: string;
   from?: string;
   to: string;
   /** Small icon hint for the value column. */
   kind?: 'priority' | 'user' | 'date' | 'progress';
}

export interface PulseComment {
   id: string;
   author: User;
   text: string;
   hoursAgo: number;
}

export interface PulseUpdate {
   id: string;
   subject: PulseSubject;
   author: User;
   hoursAgo: number;
   blocks: ContentBlock[];
   changes: PulseChange[];
   reactions: Record<string, number>;
   comments: PulseComment[];
   /** The current user follows / leads this subject ("For me" tab). */
   forYou: boolean;
}

const id = (index: number) => issues[index % issues.length].identifier;

const healthOf = (id: Health['id']) =>
   healthStates.find((entry) => entry.id === id) ?? healthStates[0];

/** Handcrafted updates set the health they report (the update is what changes it). */
const project = (index: number, reported: Health['id'] = 'on-track'): PulseSubject => {
   const entry = projects[index % projects.length];
   return { kind: 'project', id: entry.id, name: entry.name, health: healthOf(reported) };
};

const initiative = (index: number, reported: Health['id'] = 'on-track'): PulseSubject => {
   const entry = initiatives[index % initiatives.length];
   return { kind: 'initiative', id: entry.id, name: entry.name, health: healthOf(reported) };
};

const handcrafted: PulseUpdate[] = [
   {
      id: 'pulse-1',
      subject: project(0),
      author: users[3],
      hoursAgo: 3,
      blocks: [
         { type: 'paragraph', text: 'Everything is ready and in production since **v2.8.1**:' },
         {
            type: 'bullet-list',
            items: [
               `**QA passed**: 11 pairs out of 11, details in the comments of [[${id(4)}]].`,
               '**Announcement posted** in #lndev-ui with the design team mentioned.',
               `**Front ticket**: [[${id(12)}]] created in Triage for the docs team.`,
            ],
         },
      ],
      changes: [
         { label: 'Priority', from: 'No priority', to: 'Low', kind: 'priority' },
         { label: 'Lead', to: `${users[3].name} assigned`, kind: 'user' },
         { label: 'Target date', to: 'set to Q4 2026', kind: 'date' },
         { label: 'Progress since Dec 14', from: '0%', to: '100%', kind: 'progress' },
      ],
      reactions: { '🎉': 4, '👍': 2 },
      comments: [
         {
            id: 'c1',
            author: users[5],
            text: 'Great work, the migration notes are super clear.',
            hoursAgo: 2,
         },
      ],
      forYou: true,
   },
   {
      id: 'pulse-2',
      subject: project(3),
      author: users[7],
      hoursAgo: 22,
      blocks: [
         { type: 'heading', text: 'Conclusion: rendering gains on large tables' },
         {
            type: 'paragraph',
            text: 'Measured on staging (M2, 8 GB, throttled CPU ×4), data tables above 10k rows.',
         },
         {
            type: 'table',
            headers: ['What changes', 'Before', 'After', 'Gain'],
            rows: [
               ['First paint, 10k rows', '842 ms', '593 ms', '**−30 %**'],
               ['Scroll, 50k rows (p95 frame)', '~38 ms', '~19 ms', '**−50 %**'],
               ['Sort + filter, 100k rows', '~2 970 ms', '517 ms', '**−82 %**'],
            ],
         },
         { type: 'heading', text: 'Other sources', level: 2 },
         {
            type: 'table',
            headers: ['Dataset', 'Size', 'Before', 'After'],
            rows: [
               ['Analytics export, 3 columns', '972 KB', '~6 400 ms, crash', '**687 ms**'],
               ['CRM contacts, 14 columns', '896 KB', '~1 640 ms', '**615 ms**'],
            ],
         },
      ],
      changes: [{ label: 'Progress since Dec 9', from: '62%', to: '81%', kind: 'progress' }],
      reactions: { '🚀': 7, '👀': 3 },
      comments: [],
      forYou: false,
   },
   {
      id: 'pulse-3',
      subject: project(5),
      author: users[2],
      hoursAgo: 46,
      blocks: [
         {
            type: 'paragraph',
            text: 'After reviewing the PRD and the mockups for the ticket breakdown, a few points need a product decision. Document: **Theming v2: open questions**.',
         },
         { type: 'paragraph', text: '@jeremy, can you take a look? Two decisions are expected:' },
         {
            type: 'numbered-list',
            items: [
               'The accent shown on the preset cards does not match the generated palette: do we add it to the generator, or remove it from the copy?',
               'Search keywords for the 25 locales (about 4 200 entries): who writes and validates them, and do we need every locale at launch?',
            ],
         },
         {
            type: 'paragraph',
            text: `Meanwhile, development starts on everything that does not depend on it, behind the flag \`theming-v2-presets\` (off in production, already on in staging). [[${id(20)}]] is blocked; the tickets touched by the accent question ([[${id(21)}]], [[${id(22)}]]) are flagged “to re-evaluate”.`,
         },
      ],
      changes: [
         { label: 'Priority', from: 'No priority', to: 'High', kind: 'priority' },
         { label: 'Lead', to: `${users[2].name} assigned`, kind: 'user' },
         { label: 'Progress since Dec 3', from: '0%', to: '4%', kind: 'progress' },
      ],
      reactions: { '👍': 3 },
      comments: [{ id: 'c2', author: users[9], text: 'Taking it this afternoon.', hoursAgo: 40 }],
      forYou: true,
   },
   {
      id: 'pulse-4',
      subject: initiative(0, 'at-risk'),
      author: users[1],
      hoursAgo: 70,
      blocks: [
         {
            type: 'paragraph',
            text: 'Quarter check-in: 3 of 5 projects are on track, one is at risk because the docs search depends on the new index.',
         },
         {
            type: 'checklist',
            items: [
               { text: 'Token pipeline shipped', checked: true },
               { text: 'Playground sharing in beta', checked: true },
               { text: 'Docs search on the new index', checked: false },
            ],
         },
      ],
      changes: [{ label: 'Health', from: 'On Track', to: 'At Risk' }],
      reactions: { '👀': 5 },
      comments: [],
      forYou: true,
   },
];

const generatedBodies: Record<string, string[]> = {
   'on-track': [
      'Milestone shipped on schedule. Next up: polishing the docs and the migration guide before the release train.',
      'All blocking issues are closed. We are now in review and expect to wrap up by the target date.',
   ],
   'at-risk': [
      'Scope grew after the design review; we are trimming the nice-to-haves to protect the target date.',
      'Two dependencies slipped this week. Mitigation plan in the project doc, will re-assess on Friday.',
   ],
   'off-track': [
      'We will miss the target date: the API contract changed under us. Proposing a new date in the next update.',
   ],
   'no-update': ['Kick-off done, owners assigned. First real update after the first cycle.'],
};

const generated: PulseUpdate[] = projects.slice(6, 18).map((entry, index) => {
   const reported = entry.health.id === 'no-update' ? 'on-track' : entry.health.id;
   const options = generatedBodies[reported] ?? generatedBodies['on-track'];
   return {
      id: `pulse-g${index}`,
      subject: {
         kind: 'project',
         id: entry.id,
         name: entry.name,
         health: entry.health.id === 'no-update' ? healthOf('on-track') : entry.health,
      },
      author: entry.lead ?? users[index % users.length],
      hoursAgo: 80 + index * 19,
      blocks: [
         { type: 'paragraph', text: options[index % options.length] },
         ...(index % 3 === 0
            ? ([{ type: 'issue-ref', identifier: id(40 + index) }] as ContentBlock[])
            : []),
      ],
      changes:
         index % 2 === 0
            ? [
                 {
                    label: `Progress since last update`,
                    from: `${(index * 7) % 60}%`,
                    to: `${((index * 7) % 60) + 12}%`,
                    kind: 'progress' as const,
                 },
              ]
            : [
                 {
                    label: 'Priority',
                    from: priorities[3].name,
                    to: priorities[2].name,
                    kind: 'priority' as const,
                 },
              ],
      reactions: (index % 2 === 0 ? { '👍': (index % 4) + 1 } : {}) as Record<string, number>,
      comments: [],
      forYou: index % 2 === 0,
   };
});

/** Pulse feed: latest project / initiative updates, newest first. */
export const pulseUpdates: PulseUpdate[] = [...handcrafted, ...generated].sort(
   (a, b) => a.hoursAgo - b.hoursAgo
);

/** Unread updates shown as the sidebar badge (last 7 days). */
export const pulseUnreadCount = pulseUpdates.filter((update) => update.hoursAgo <= 24 * 7).length;

export const subjectHref = (orgId: string, subject: PulseSubject) =>
   subject.kind === 'project'
      ? `/${orgId}/project/${subject.id}/overview`
      : `/${orgId}/initiative/${subject.id}`;

/** First paragraph of an update, for previews (Home). */
export const pulsePreview = (update: PulseUpdate) => {
   const paragraph = update.blocks.find((block) => block.type === 'paragraph');
   return paragraph && paragraph.type === 'paragraph'
      ? paragraph.text.replace(/\*\*|`|\[\[|\]\]/g, '')
      : '';
};
