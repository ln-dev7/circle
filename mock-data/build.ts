import type { Issue } from './issues';
import type { FileDiff } from './reviews';

export type BuildAgentKind = 'cloud' | 'local';

export interface BuildAgent {
   id: string;
   name: string;
   kind: BuildAgentKind;
   /** Two-letter avatar + color for agents without a logo. */
   initials: string;
   color: string;
   needsSetup?: boolean;
}

/** Cloud coding agents available to Build (Circle Code is the default). */
export const cloudAgents: BuildAgent[] = [
   {
      id: 'circle-code',
      name: 'Circle Code',
      kind: 'cloud',
      initials: 'CC',
      color: '#5e6ad2',
      needsSetup: true,
   },
   { id: 'cyrus', name: 'Cyrus', kind: 'cloud', initials: 'CY', color: '#26b5ce' },
   { id: 'lndev-factory', name: 'LNDev Factory', kind: 'cloud', initials: 'LF', color: '#c9a227' },
];

export const buildSteps = (agent: BuildAgent): string[] => [
   'Queued',
   agent.kind === 'local' ? `Connecting to ${agent.name}` : 'Starting cloud environment',
   'Cloning ln-dev7/circle',
   'Reading the issue and related code',
   'Planning changes',
   'Editing files',
   'Running type-check and tests',
   'Opening pull request',
];

const hash = (value: string) => {
   let result = 0;
   for (let i = 0; i < value.length; i++) result = (result * 31 + value.charCodeAt(i)) >>> 0;
   return result;
};

/** A run fails deterministically for some issue/agent pairs (tests step). */
export const buildWillFail = (identifier: string, agentId: string, attempt: number) =>
   attempt === 1 && hash(identifier + agentId) % 4 === 0;

const slug = (value: string) =>
   value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);

export interface BuildPullRequest {
   number: number;
   title: string;
   branch: string;
   additions: number;
   deletions: number;
   files: FileDiff[];
}

/** The pull request a successful build "opens", derived from the issue. */
export function buildPullRequest(issue: Issue, agentId: string): BuildPullRequest {
   const seed = hash(issue.identifier + agentId);
   const scope = (issue.labels[0]?.name ?? 'core').toLowerCase().split(' ')[0];
   const kind = issue.labels.some((label) => label.id === 'bug') ? 'fix' : 'feat';
   const name = slug(issue.title) || 'change';
   const component = name.split('-').slice(0, 2).join('-') || 'component';
   const files: FileDiff[] = [
      {
         name: `${component}.tsx`,
         path: `components/ui/${component}.tsx`,
         additions: 18 + (seed % 30),
         deletions: 4 + (seed % 9),
         lines: [
            { type: 'skip', count: 12 },
            {
               type: 'context',
               number: 13,
               text: `export function ${component.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())}(props: Props) {`,
            },
            { type: 'del', text: '   const value = props.value ?? defaultValue;' },
            {
               type: 'add',
               number: 14,
               text: '   const value = useControllableState(props.value, props.defaultValue);',
            },
            { type: 'add', number: 15, text: `   // ${issue.identifier}: ${issue.title}` },
            { type: 'context', number: 16, text: '   return (' },
            { type: 'del', text: '      <div className={cn(styles.root)}>' },
            {
               type: 'add',
               number: 17,
               text: "      <div className={cn(styles.root, props.className)} data-state={value ? 'on' : 'off'}>",
            },
            { type: 'context', number: 18, text: '         {props.children}' },
            { type: 'skip', count: 40 },
         ],
      },
      {
         name: `${component}.test.tsx`,
         path: `components/ui/__tests__/${component}.test.tsx`,
         additions: 24 + (seed % 12),
         deletions: 0,
         lines: [
            {
               type: 'add',
               number: 1,
               text: "import { render, screen } from '@testing-library/react';",
            },
            { type: 'add', number: 2, text: `describe('${issue.identifier}', () => {` },
            { type: 'add', number: 3, text: "   it('keeps the controlled value in sync', () => {" },
            { type: 'add', number: 4, text: '      render(<Component value />);' },
            {
               type: 'add',
               number: 5,
               text: "      expect(screen.getByRole('switch')).toBeChecked();",
            },
            { type: 'add', number: 6, text: '   });' },
            { type: 'add', number: 7, text: '});' },
         ],
      },
   ];
   return {
      number: 1200 + (seed % 700),
      title: `${kind}(${scope}): ${issue.title.charAt(0).toLowerCase()}${issue.title.slice(1)}`,
      branch: `leonel/${issue.identifier.toLowerCase()}-${slug(issue.title)}`,
      additions: files.reduce((sum, file) => sum + file.additions, 0),
      deletions: files.reduce((sum, file) => sum + file.deletions, 0),
      files,
   };
}
