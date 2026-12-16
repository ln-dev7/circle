import type { ContentBlock } from './issue-details';
import { issues } from './issues';
import { User, users } from './users';

export interface TeamDocument {
   id: string;
   name: string;
   icon: string;
   creator: User;
   createdAt: string; // ISO date
   updatedAt: string; // ISO date
   pinned?: boolean;
}

export interface DocumentFolder {
   id: string;
   name: string;
   icon: string;
   documents: TeamDocument[];
}

/**
 * Team documents grouped by folder (project or theme), Linear-style.
 * All content is fake data for the LNDev UI component library.
 */
export const documentFolders: DocumentFolder[] = [
   {
      id: 'team-documents',
      name: 'Team documents',
      icon: '📁',
      documents: [
         {
            id: 'doc-1',
            name: 'LNDev UI Team Calendar',
            icon: '📆',
            creator: users[0],
            createdAt: '2026-07-08',
            updatedAt: '2026-07-30',
            pinned: true,
         },
      ],
   },
   {
      id: 'design-tokens-v2',
      name: 'Design Tokens v2',
      icon: '🎨',
      documents: [
         {
            id: 'doc-2',
            name: 'PRD - Design Tokens v2 (OKLCH migration)',
            icon: '📄',
            creator: users[2],
            createdAt: '2026-06-15',
            updatedAt: '2026-07-22',
         },
         {
            id: 'doc-3',
            name: 'Spec: Token naming conventions',
            icon: '📐',
            creator: users[4],
            createdAt: '2026-06-18',
            updatedAt: '2026-06-30',
         },
      ],
   },
   {
      id: 'component-playground',
      name: 'Component Playground',
      icon: '🧪',
      documents: [
         {
            id: 'doc-4',
            name: 'PRD - Interactive component playground',
            icon: '📄',
            creator: users[6],
            createdAt: '2026-06-02',
            updatedAt: '2026-07-12',
         },
         {
            id: 'doc-5',
            name: 'Playground sharing via URL — technical notes',
            icon: '🔗',
            creator: users[8],
            createdAt: '2026-06-10',
            updatedAt: '2026-06-25',
         },
      ],
   },
   {
      id: 'data-table-virtualization',
      name: 'Data Table Virtualization',
      icon: '🗂️',
      documents: [
         {
            id: 'doc-6',
            name: 'PRD - Virtualized Data Table (10k+ rows)',
            icon: '📄',
            creator: users[4],
            createdAt: '2026-07-05',
            updatedAt: '2026-07-28',
         },
      ],
   },
   {
      id: 'accessibility-audit',
      name: 'Accessibility Audit Q3',
      icon: '♿',
      documents: [
         {
            id: 'doc-7',
            name: 'WCAG 2.2 AA audit checklist',
            icon: '✅',
            creator: users[10],
            createdAt: '2026-06-20',
            updatedAt: '2026-07-18',
         },
         {
            id: 'doc-8',
            name: 'Focus management guidelines',
            icon: '🎯',
            creator: users[10],
            createdAt: '2026-06-22',
            updatedAt: '2026-07-02',
         },
      ],
   },
   {
      id: 'docs-revamp',
      name: 'Docs Site Revamp',
      icon: '📚',
      documents: [
         {
            id: 'doc-9',
            name: 'PRD - Docs search & prop table indexing',
            icon: '📄',
            creator: users[14],
            createdAt: '2026-05-28',
            updatedAt: '2026-07-10',
         },
         {
            id: 'doc-10',
            name: 'Content style guide for component docs',
            icon: '✍️',
            creator: users[9],
            createdAt: '2026-05-30',
            updatedAt: '2026-06-14',
         },
      ],
   },
   {
      id: 'theming-engine',
      name: 'Theming Engine',
      icon: '🌗',
      documents: [
         {
            id: 'doc-11',
            name: 'PRD - AI-assisted theme generator',
            icon: '📄',
            creator: users[7],
            createdAt: '2026-07-09',
            updatedAt: '2026-07-25',
         },
         {
            id: 'doc-12',
            name: 'High-contrast preset exploration',
            icon: '🔆',
            creator: users[12],
            createdAt: '2026-07-11',
            updatedAt: '2026-07-20',
         },
      ],
   },
   {
      id: 'release-process',
      name: 'Release Process',
      icon: '🚀',
      documents: [
         {
            id: 'doc-13',
            name: 'v2.4 release checklist',
            icon: '📋',
            creator: users[5],
            createdAt: '2026-07-15',
            updatedAt: '2026-07-29',
         },
         {
            id: 'doc-14',
            name: 'Versioning & changelog conventions',
            icon: '🏷️',
            creator: users[16],
            createdAt: '2026-05-12',
            updatedAt: '2026-06-08',
         },
      ],
   },
   {
      id: 'cli-tooling',
      name: 'CLI & Tooling',
      icon: '🛠️',
      documents: [
         {
            id: 'doc-15',
            name: 'PRD - Scaffolding CLI with test files',
            icon: '📄',
            creator: users[8],
            createdAt: '2026-07-01',
            updatedAt: '2026-07-24',
         },
      ],
   },
   {
      id: 'quality',
      name: 'Quality & Testing',
      icon: '🧷',
      documents: [
         {
            id: 'doc-16',
            name: 'Visual regression strategy (Playwright)',
            icon: '📷',
            creator: users[18],
            createdAt: '2026-05-14',
            updatedAt: '2026-06-27',
         },
      ],
   },
];

export function getAllDocuments(): TeamDocument[] {
   return documentFolders.flatMap((folder) => folder.documents);
}

/* -------------------------------------------------------------------------- */
/*                       Workspace documents (Documents page)                 */
/* -------------------------------------------------------------------------- */

export interface WorkspaceDocument extends TeamDocument {
   folderId: string;
   folderName: string;
   folderIcon: string;
   /** Mock ownership: created by the current user (users[0]). */
   mine: boolean;
   /** Mock sharing: someone shared this doc with the current user. */
   sharedWithMe: boolean;
}

/** Every document of every folder, flattened with its folder metadata. */
export const allDocuments: WorkspaceDocument[] = documentFolders.flatMap((folder, folderIndex) =>
   folder.documents.map((doc, docIndex) => {
      const seed = folderIndex * 7 + docIndex;
      return {
         ...doc,
         folderId: folder.id,
         folderName: folder.name,
         folderIcon: folder.icon,
         mine: doc.creator.id === users[0].id || seed % 3 === 0,
         sharedWithMe: doc.creator.id !== users[0].id && seed % 3 === 1,
      };
   })
);

export function getDocumentById(id: string): WorkspaceDocument | undefined {
   return allDocuments.find((doc) => doc.id === id);
}

const hashString = (value: string): number => {
   let hash = 0;
   for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
   return hash;
};

export interface DocumentContent {
   /** Highlighted callouts rendered above the body (archive notes, context…). */
   callouts: string[];
   blocks: ContentBlock[];
}

const handcraftedContent: Record<string, DocumentContent> = {
   'doc-2': {
      callouts: [
         '**Archive (Jul 22, 2026)**: original scoping document, kept as is to remember why the first choices were made. Decisions taken since: OKLCH everywhere, `color-mix()` for states, a single `tokens.json` source of truth.',
         'Leads: Design System team. Only settled decision at the time: **OKLCH**. Everything else was still open.',
      ],
      blocks: [
         { type: 'heading', text: '1. State of the project' },
         {
            type: 'bullet-list',
            items: [
               'Status: `Planned` — we keep it that way while the foundations are laid.',
               'Dates: start Jun 15, target end of Q3. The summary aims at a release mid-September.',
               'No status update yet.',
            ],
         },
         { type: 'heading', text: 'Milestones', level: 2 },
         {
            type: 'numbered-list',
            items: [
               '**Token audit** (Jun 15 → Jun 30): inventory every hard-coded color in the library.',
               '**OKLCH migration** (Jul 1 → Aug 15): convert palettes, contrast checks on every pair.',
               '**Theme builder** (Aug 15 → Sep 10): expose the new scales in the playground.',
            ],
         },
         { type: 'heading', text: 'Calendar watch points', level: 2 },
         {
            type: 'bullet-list',
            items: [
               'The design review ends the same day as milestone 1.',
               'Milestone 2 depends on the playground project shipping its URL sharing.',
               'The target date and the planned release do not match yet.',
            ],
         },
         { type: 'divider' },
         { type: 'heading', text: '2. Technical choices' },
         {
            type: 'paragraph',
            text: 'Colors are stored as `oklch(L C H)` triplets and states are derived with `color-mix(in oklch, …)` so hover / active never drift from the base hue.',
         },
         {
            type: 'code',
            language: 'css',
            code: ':root {\n   --accent: oklch(0.62 0.19 259);\n   --accent-hover: color-mix(in oklch, var(--accent), white 8%);\n}',
         },
         {
            type: 'quote',
            text: 'Perceptual uniformity first, compatibility shims second.',
            author: 'Design System team',
         },
      ],
   },
};

/**
 * Body of a document. A few docs are handcrafted; every other one gets a
 * deterministic, plausible structure built from its name and folder.
 */
export function getDocumentContent(doc: WorkspaceDocument): DocumentContent {
   const crafted = handcraftedContent[doc.id];
   if (crafted) return crafted;

   const hash = hashString(doc.id + doc.name);
   const ref = issues[hash % issues.length];
   const ref2 = issues[(hash >> 3) % issues.length];
   return {
      callouts: [
         `Document of the **${doc.folderName}** folder. Written by ${doc.creator.name}; comments are welcome inline.`,
      ],
      blocks: [
         { type: 'heading', text: 'Context' },
         {
            type: 'paragraph',
            text: `This document gathers what we know about **${doc.name}**, the open questions and the next decisions the team has to take.`,
         },
         { type: 'heading', text: 'Goals', level: 2 },
         {
            type: 'bullet-list',
            items: [
               'Agree on the scope before the next cycle starts.',
               'List the risks and who owns each of them.',
               'Keep the related issues linked so progress stays visible.',
            ],
         },
         { type: 'heading', text: 'Open questions', level: 2 },
         {
            type: 'checklist',
            items: [
               { text: 'Who reviews the final version?', checked: hash % 2 === 0 },
               { text: 'Do we need a migration guide?', checked: false },
               {
                  text: 'Is the timeline compatible with the release train?',
                  checked: hash % 3 === 0,
               },
            ],
         },
         { type: 'divider' },
         { type: 'heading', text: 'Related issues' },
         { type: 'issue-ref', identifier: ref.identifier },
         { type: 'issue-ref', identifier: ref2.identifier },
         { type: 'heading', text: 'Next steps' },
         {
            type: 'numbered-list',
            items: [
               'Share the draft in the team channel.',
               'Collect feedback for one week.',
               'Turn the agreed items into issues.',
            ],
         },
      ],
   };
}
