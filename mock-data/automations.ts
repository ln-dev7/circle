import { User, users } from './users';

export type AutomationCategory =
   | 'featured'
   | 'engineering'
   | 'triage'
   | 'reporting'
   | 'security'
   | 'support';

export const automationCategories: { id: AutomationCategory; label: string }[] = [
   { id: 'featured', label: 'Featured' },
   { id: 'engineering', label: 'Engineering' },
   { id: 'triage', label: 'Triage' },
   { id: 'reporting', label: 'Reporting' },
   { id: 'security', label: 'Security' },
   { id: 'support', label: 'Support' },
];

/** Step kinds map to an icon in the UI (see automations.tsx). */
export type AutomationStepKind =
   | 'triage'
   | 'schedule-hourly'
   | 'schedule-daily'
   | 'schedule-weekly'
   | 'issue-updated'
   | 'issue-created'
   | 'coding-session'
   | 'assign'
   | 'slack'
   | 'priority'
   | 'notify'
   | 'label'
   | 'github'
   | 'comment';

export interface AutomationStep {
   kind: AutomationStepKind;
   label: string;
}

export interface AutomationTemplate {
   id: string;
   name: string;
   description: string;
   /** Emoji-free accent used by the card icon (Tailwind text color). */
   accent: string;
   icon:
      | 'bug'
      | 'bot'
      | 'chat'
      | 'calendar'
      | 'doc'
      | 'megaphone'
      | 'cube'
      | 'shield'
      | 'tag'
      | 'git'
      | 'clock'
      | 'inbox';
   categories: AutomationCategory[];
   trigger: AutomationStep;
   action: AutomationStep;
}

export const automationTemplates: AutomationTemplate[] = [
   {
      id: 'autofix-bugs',
      name: 'Autofix bugs',
      description:
         'Investigates new bug reports and starts a coding session when it finds a clear fix',
      accent: 'text-cyan-500',
      icon: 'bug',
      categories: ['featured', 'engineering'],
      trigger: { kind: 'triage', label: 'Triage' },
      action: { kind: 'coding-session', label: 'Start coding session' },
   },
   {
      id: 'triage-agent',
      name: 'Triage agent',
      description: 'Reviews incoming issues, adds context, and routes each one to the right owner.',
      accent: 'text-orange-500',
      icon: 'bot',
      categories: ['featured', 'triage'],
      trigger: { kind: 'triage', label: 'Triage' },
      action: { kind: 'assign', label: 'Assign owner' },
   },
   {
      id: 'slack-qa',
      name: 'Slack Q&A assistant',
      description: 'Answers product questions from the team in a selected Slack channel.',
      accent: 'text-blue-500',
      icon: 'chat',
      categories: ['featured', 'support'],
      trigger: { kind: 'schedule-hourly', label: 'Hourly' },
      action: { kind: 'slack', label: 'Reply in thread' },
   },
   {
      id: 'weekly-wrap',
      name: 'Weekly wrap',
      description:
         "Summarizes the week's accomplishments for a person or team and shares the highlights.",
      accent: 'text-foreground',
      icon: 'calendar',
      categories: ['featured', 'reporting'],
      trigger: { kind: 'schedule-weekly', label: 'Weekly' },
      action: { kind: 'slack', label: 'Share highlights' },
   },
   {
      id: 'feature-request-report',
      name: 'Feature request report',
      description:
         'Groups recent feature requests into a weekly report with themes and customer impact.',
      accent: 'text-sky-500',
      icon: 'doc',
      categories: ['featured', 'reporting', 'support'],
      trigger: { kind: 'schedule-weekly', label: 'Weekly' },
      action: { kind: 'slack', label: 'Share report' },
   },
   {
      id: 'priority-on-demand',
      name: 'Update issue priority based on demand',
      description:
         'Raises issue priority when duplicate reports or customer requests reach a chosen threshold.',
      accent: 'text-red-500',
      icon: 'megaphone',
      categories: ['featured', 'triage', 'support'],
      trigger: { kind: 'schedule-daily', label: 'Daily' },
      action: { kind: 'priority', label: 'Raise priority' },
   },
   {
      id: 'project-hygiene',
      name: 'Project hygiene',
      description: 'Reviews active projects for stale updates, missing details, and overdue work.',
      accent: 'text-green-500',
      icon: 'cube',
      categories: ['featured', 'reporting'],
      trigger: { kind: 'schedule-weekly', label: 'Weekly' },
      action: { kind: 'notify', label: 'Notify project leads' },
   },
   {
      id: 'security-alerts',
      name: 'Security alerts',
      description: 'Alerts a Slack channel and sets an SLA whenever a security issue is reported.',
      accent: 'text-rose-500',
      icon: 'shield',
      categories: ['featured', 'security'],
      trigger: { kind: 'issue-updated', label: 'Issue updated' },
      action: { kind: 'slack', label: 'Alert channel' },
   },
   {
      id: 'auto-label',
      name: 'Auto-label new issues',
      description: 'Reads every new issue and applies the labels that match its content and area.',
      accent: 'text-violet-500',
      icon: 'tag',
      categories: ['engineering', 'triage'],
      trigger: { kind: 'issue-created', label: 'Issue created' },
      action: { kind: 'label', label: 'Apply labels' },
   },
   {
      id: 'stale-prs',
      name: 'Stale pull requests',
      description:
         'Finds pull requests waiting for review for more than two days and pings reviewers.',
      accent: 'text-foreground',
      icon: 'git',
      categories: ['engineering'],
      trigger: { kind: 'schedule-daily', label: 'Daily' },
      action: { kind: 'github', label: 'Ping reviewers' },
   },
   {
      id: 'sla-watch',
      name: 'SLA breach watch',
      description:
         'Comments on urgent issues that are about to breach their SLA and escalates them.',
      accent: 'text-amber-500',
      icon: 'clock',
      categories: ['security', 'support'],
      trigger: { kind: 'schedule-hourly', label: 'Hourly' },
      action: { kind: 'comment', label: 'Escalate' },
   },
   {
      id: 'customer-digest',
      name: 'Customer request digest',
      description:
         'Collects the customer requests linked this week and drafts a reply for each account owner.',
      accent: 'text-indigo-500',
      icon: 'inbox',
      categories: ['support', 'reporting'],
      trigger: { kind: 'schedule-weekly', label: 'Weekly' },
      action: { kind: 'notify', label: 'Notify owners' },
   },
];

export interface Automation {
   id: string;
   name: string;
   description: string;
   templateId?: string;
   owner: User;
   enabled: boolean;
   runs: number;
   lastRunDaysAgo?: number;
   trigger: AutomationStep;
   action: AutomationStep;
}

const fromTemplate = (
   templateId: string,
   owner: User,
   enabled: boolean,
   runs: number,
   lastRunDaysAgo?: number
): Automation => {
   const template = automationTemplates.find((entry) => entry.id === templateId)!;
   return {
      id: `ws-${templateId}`,
      name: template.name,
      description: template.description,
      templateId,
      owner,
      enabled,
      runs,
      lastRunDaysAgo,
      trigger: template.trigger,
      action: template.action,
   };
};

/** Automations created by other members of the workspace ("All" tab). */
export const workspaceAutomations: Automation[] = [
   fromTemplate('triage-agent', users[3], true, 412, 0),
   fromTemplate('weekly-wrap', users[5], true, 18, 3),
   fromTemplate('security-alerts', users[8], true, 7, 12),
   fromTemplate('stale-prs', users[2], false, 64, 21),
   fromTemplate('project-hygiene', users[6], true, 11, 5),
];

/** Free credits left on the workspace plan (header badge). */
export const automationCredits = 1020;

export interface AutomationRun {
   id: string;
   daysAgo: number;
   result: 'success' | 'skipped' | 'failed';
   summary: string;
   identifier?: string;
   durationSec: number;
}

const runSummaries: Record<AutomationRun['result'], string[]> = {
   success: ['Action completed', 'Posted the summary', 'Updated the issue', 'Routed to the owner'],
   skipped: ['Conditions not met', 'Nothing new since last run'],
   failed: ['Integration timed out', 'Missing permission on the channel'],
};

/** Deterministic run history of an automation (newest first). */
export function getAutomationRuns(automation: Automation, identifiers: string[]): AutomationRun[] {
   let seed = 0;
   for (let i = 0; i < automation.id.length; i++)
      seed = (seed * 31 + automation.id.charCodeAt(i)) >>> 0;
   const count = Math.min(automation.runs, 12);
   return Array.from({ length: count }, (_, index) => {
      const value = (seed + index * 2654435761) >>> 0;
      const result: AutomationRun['result'] =
         value % 10 === 0 ? 'failed' : value % 4 === 0 ? 'skipped' : 'success';
      const options = runSummaries[result];
      return {
         id: `${automation.id}-run-${index}`,
         daysAgo: (automation.lastRunDaysAgo ?? 0) + index * (1 + (value % 3)),
         result,
         summary: options[value % options.length],
         identifier:
            result === 'success' && identifiers.length > 0
               ? identifiers[value % identifiers.length]
               : undefined,
         durationSec: 4 + (value % 90),
      };
   });
}

/** Default agent instructions shown in the editor, per template. */
export function getAutomationInstructions(automation: Automation): string {
   return `When “${automation.trigger.label}” happens: ${automation.description.replace(/\.$/, '')}. Then ${automation.action.label.toLowerCase()}. Keep messages short and link every issue you mention.`;
}
