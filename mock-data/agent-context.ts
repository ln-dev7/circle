import { getIssueDetail } from './issue-details';
import { Issue } from './issues';

/**
 * Contextual Agent engine (mock, deterministic). Given what the user is
 * looking at — one issue, or a list of issues — it builds a plausible
 * answer from the real mock data plus the "work steps" Circle Agent shows
 * while thinking ("Looked at issue", "Searched the backlog"…).
 *
 * Reply syntax understood by the chat renderer:
 *  - `**bold**`, `code`, `- ` bullets, `1. ` numbered items
 *  - `[[LNUI-123]]` inline issue chips
 *  - a line `flow: Step A > Step B > Step C` drawn as a small diagram
 */

export interface AgentAnswer {
   reply: string;
   steps: string[];
}

export type AgentScope =
   | { kind: 'issue'; issue: Issue }
   | { kind: 'issues'; label: string; issues: Issue[] }
   | { kind: 'none' };

const has = (input: string, ...words: string[]) => words.some((word) => input.includes(word));

const hash = (value: string) => {
   let result = 0;
   for (let i = 0; i < value.length; i++) result = (result * 31 + value.charCodeAt(i)) >>> 0;
   return result;
};

export const branchNameFor = (issue: Issue, user = 'leonel') =>
   `${user}/${issue.identifier.toLowerCase()}-${issue.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)}`;

function similarIssues(issue: Issue, all: Issue[], limit = 4): Issue[] {
   const labelIds = new Set(issue.labels.map((label) => label.id));
   return all
      .filter((candidate) => candidate.id !== issue.id)
      .map((candidate) => {
         let score = 0;
         candidate.labels.forEach((label) => labelIds.has(label.id) && (score += 2));
         if (issue.project && candidate.project?.id === issue.project.id) score += 3;
         const words = issue.title
            .toLowerCase()
            .split(/\W+/)
            .filter((word) => word.length > 4);
         words.forEach((word) => candidate.title.toLowerCase().includes(word) && (score += 2));
         return { candidate, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.candidate);
}

function describe(issue: Issue): string {
   const parts = [
      `**Status** ${issue.status.name}`,
      `**Priority** ${issue.priority.name}`,
      `**Assignee** ${issue.assignee?.name ?? 'unassigned'}`,
   ];
   if (issue.project) parts.push(`**Project** ${issue.project.name}`);
   if (issue.labels.length) parts.push(`**Labels** ${issue.labels.map((l) => l.name).join(', ')}`);
   return parts.join(' · ');
}

function firstParagraph(issue: Issue): string {
   const detail = getIssueDetail(issue);
   const paragraph = detail.description.find((block) => block.type === 'paragraph');
   return paragraph && paragraph.type === 'paragraph'
      ? paragraph.text
      : `The issue asks to “${issue.title.toLowerCase()}”.`;
}

function issueAnswer(input: string, issue: Issue, all: Issue[]): AgentAnswer {
   const detail = getIssueDetail(issue);
   const headings = detail.description
      .filter((block) => block.type === 'heading')
      .map((block) => (block.type === 'heading' ? block.text : ''));
   const related = [
      ...(detail.relatedIds ?? []),
      ...similarIssues(issue, all).map((candidate) => candidate.identifier),
   ].filter((id, index, list) => list.indexOf(id) === index);

   if (has(input, 'plan', 'implement', 'fix', 'build', 'code', 'étape', 'impl')) {
      const steps =
         headings.length >= 2 ? headings.slice(0, 3) : ['Scope', 'Implement', 'Validate'];
      return {
         steps: ['Looked at issue', 'Read the description', 'Searched related code paths'],
         reply: `I read [[${issue.identifier}]] and its description. Here is a plan in ${steps.length} steps:

1. **${steps[0]}** — confirm the expected behavior and the edge cases listed in the issue.
2. **${steps[1] ?? 'Implement'}** — make the change behind the existing component API, keep it tree-shakable.
3. **${steps[2] ?? 'Validate'}** — add tests, check both themes and run the visual regression suite.

flow: ${steps.join(' > ')}

Suggested branch: \`${branchNameFor(issue)}\`. Use **Build** to hand it to Circle Code.`,
      };
   }

   if (has(input, 'relat', 'similar', 'duplicate', 'doublon', 'lié')) {
      return {
         steps: [
            'Looked at issue',
            'Searched the backlog',
            `Compared ${Math.min(all.length, 291)} issues`,
         ],
         reply:
            related.length === 0
               ? `I couldn't find issues close to [[${issue.identifier}]] — it looks unique in the backlog.`
               : `Issues close to [[${issue.identifier}]]:

${related
   .slice(0, 5)
   .map((id) => `- [[${id}]]`)
   .join('\n')}

None of them is an exact duplicate. Want me to link them as **related**?`,
      };
   }

   if (has(input, 'who', 'assign', 'owner', 'qui', 'responsable')) {
      const counts = new Map<string, { name: string; count: number }>();
      similarIssues(issue, all, 20).forEach((candidate) => {
         if (!candidate.assignee) return;
         const entry = counts.get(candidate.assignee.id) ?? {
            name: candidate.assignee.name,
            count: 0,
         };
         entry.count += 1;
         counts.set(candidate.assignee.id, entry);
      });
      const ranked = [...counts.values()].sort((a, b) => b.count - a.count);
      const best = ranked[0];
      return {
         steps: ['Looked at issue', 'Analyzed past assignments', 'Checked current workload'],
         reply: best
            ? `**${best.name}** is the best fit: they handled ${best.count} similar issues${
                 ranked[1] ? `, ahead of ${ranked[1].name} (${ranked[1].count})` : ''
              }.

Current assignee: ${issue.assignee?.name ?? 'nobody'}. Want me to reassign [[${issue.identifier}]]?`
            : `No clear owner from history. ${issue.assignee ? `Keep **${issue.assignee.name}**.` : 'Assign it during the next triage.'}`,
      };
   }

   if (has(input, 'risk', 'block', 'late', 'retard', 'risque')) {
      const blockers = detail.blockedByIds ?? [];
      return {
         steps: ['Looked at issue', 'Checked relations', 'Checked due date'],
         reply: `**Risk assessment for [[${issue.identifier}]]**

- ${blockers.length ? `Blocked by ${blockers.map((id) => `[[${id}]]`).join(', ')}` : 'No blocking relation.'}
- Priority **${issue.priority.name}**${issue.dueDate ? `, due ${issue.dueDate}` : ', no due date'}.
- ${issue.status.category === 'started' ? 'Work has started.' : 'Work has not started yet.'}

${blockers.length ? 'Unblock the dependency first or split the issue.' : 'Nothing alarming — keep it in the current cycle.'}`,
      };
   }

   if (has(input, 'update', 'comment', 'draft', 'rédige', 'status')) {
      return {
         steps: ['Looked at issue', 'Read the activity'],
         reply: `Draft status update for [[${issue.identifier}]]:

> ${issue.status.category === 'completed' ? 'Done and shipped' : issue.status.category === 'started' ? 'In progress' : 'Not started yet'} — ${issue.title}. ${issue.assignee ? `${issue.assignee.name} owns it.` : 'Needs an owner.'} Next step: ${headings[0] ?? 'review the scope'}.

Want me to post it as a comment?`,
      };
   }

   return {
      steps: ['Looked at issue'],
      reply: `[[${issue.identifier}]] — ${firstParagraph(issue)}

${describe(issue)}

${headings.length ? `The description covers: ${headings.slice(0, 4).join(', ')}.` : ''}
Ask me for a plan, related issues, an owner or a status update.`,
   };
}

function listAnswer(input: string, label: string, issues: Issue[]): AgentAnswer {
   const byCategory = (category: string) =>
      issues.filter((issue) => issue.status.category === category);
   const urgent = issues.filter(
      (issue) => issue.priority.id === 'urgent' && issue.status.category !== 'completed'
   );
   const blocked = issues.filter((issue) => issue.status.id === 'blocked');

   if (has(input, 'risk', 'block', 'late', 'risque', 'retard')) {
      return {
         steps: [`Looked at ${issues.length} issues`, 'Checked blocked & urgent work'],
         reply: `**What's at risk in ${label}**

- **${blocked.length} blocked** ${blocked
            .slice(0, 3)
            .map((issue) => `[[${issue.identifier}]]`)
            .join(' ')}
- **${urgent.length} urgent** not done ${urgent
            .slice(0, 3)
            .map((issue) => `[[${issue.identifier}]]`)
            .join(' ')}
- ${byCategory('unstarted').length} issues still in Todo

Start with the blocked items: each one stalls the work behind it.`,
      };
   }

   if (has(input, 'workload', 'assignee', 'who', 'charge', 'qui')) {
      const counts = new Map<string, number>();
      issues.forEach((issue) => {
         if (issue.status.category === 'completed' || issue.status.category === 'canceled') return;
         const name = issue.assignee?.name ?? 'Unassigned';
         counts.set(name, (counts.get(name) ?? 0) + 1);
      });
      const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
      return {
         steps: [`Looked at ${issues.length} issues`, 'Grouped open work by assignee'],
         reply: `**Open work by assignee — ${label}**

${ranked.map(([name, count]) => `- **${name}** — ${count} open`).join('\n')}

${ranked[0] ? `${ranked[0][0]} carries the most; consider moving 2–3 issues.` : ''}`,
      };
   }

   if (has(input, 'priorit', 'next', 'focus', 'suivant')) {
      const next = issues
         .filter(
            (issue) => issue.status.category === 'unstarted' || issue.status.category === 'backlog'
         )
         .sort((a, b) => {
            const order = ['urgent', 'high', 'medium', 'low', 'no-priority'];
            return order.indexOf(a.priority.id) - order.indexOf(b.priority.id);
         })
         .slice(0, 5);
      return {
         steps: [`Looked at ${issues.length} issues`, 'Ranked by priority and age'],
         reply: `**Pick these up next**

${next.map((issue, index) => `${index + 1}. [[${issue.identifier}]] — ${issue.priority.name}`).join('\n')}`,
      };
   }

   const done = byCategory('completed').length;
   return {
      steps: [`Looked at ${issues.length} issues`],
      reply: `**${label} — ${issues.length} issues**

- ${done} completed (${issues.length ? Math.round((done / issues.length) * 100) : 0}%)
- ${byCategory('started').length} in progress · ${byCategory('unstarted').length} todo · ${byCategory('backlog').length} backlog
- ${urgent.length} urgent open · ${blocked.length} blocked

flow: Backlog > Todo > In Progress > Done

Ask me what's at risk, the workload by assignee or what to prioritize.`,
   };
}

export function getScopedAnswer(
   input: string,
   scope: AgentScope,
   all: Issue[]
): AgentAnswer | null {
   const normalized = input.toLowerCase();
   if (scope.kind === 'issue') return issueAnswer(normalized, scope.issue, all);
   if (scope.kind === 'issues') return listAnswer(normalized, scope.label, scope.issues);
   return null;
}

export function suggestionsFor(scope: AgentScope): string[] {
   if (scope.kind === 'issue')
      return [
         'Summarize this issue',
         'Draft an implementation plan',
         'Find related issues',
         'Who should own this?',
      ];
   if (scope.kind === 'issues')
      return [
         'Summarize these issues',
         "What's at risk?",
         'Workload by assignee',
         'What should we prioritize?',
      ];
   return ['Create a new project', 'Research a topic', 'Set up new team'];
}

/** Deterministic "thinking" duration in seconds for a prompt. */
export const thinkingSeconds = (input: string) => 3 + (hash(input) % 7);
