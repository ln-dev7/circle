import { toast } from 'sonner';

/**
 * Linear-style "Issue created" toast: the new issue's id + title and a
 * "View issue" action that opens it.
 */
export function notifyIssueCreated(
   issue: { identifier: string; title: string },
   openIssue: () => void,
   title = 'Issue created'
) {
   toast.success(title, {
      description: `${issue.identifier} – ${issue.title}`,
      action: { label: 'View issue', onClick: openIssue },
   });
}

/** Next free LNUI-<n> identifier (max existing number + 1). */
export function nextIssueIdentifier(identifiers: string[]): string {
   const max = identifiers.reduce((highest, identifier) => {
      const number = Number(identifier.split('-')[1]);
      return Number.isFinite(number) && number > highest ? number : highest;
   }, 0);
   return `LNUI-${max + 1}`;
}
