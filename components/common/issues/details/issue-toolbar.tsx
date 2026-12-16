'use client';

import { AgentHeaderButton } from '@/components/common/agent/agent-panel';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { branchNameFor } from '@/mock-data/agent-context';
import { Issue } from '@/mock-data/issues';
import { GitBranch, IdCard, Link2 } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { toast } from 'sonner';

const copy = async (label: string, text: string) => {
   try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard`, { description: text });
   } catch {
      toast.error('Could not access the clipboard');
   }
};

function Shortcut({ keys }: { keys: string[] }) {
   return (
      <span className="ml-2 inline-flex gap-0.5">
         {keys.map((key) => (
            <kbd key={key} className="rounded border bg-muted px-1 text-[10px]">
               {key}
            </kbd>
         ))}
      </span>
   );
}

/**
 * Issue page quick actions (top right): copy URL / ID / git branch name with
 * Linear's shortcuts (⌘⇧, / ⌘. / ⌘⇧.) and the Agent panel toggle.
 */
export function IssueToolbar({ issue, hideAgent }: { issue: Issue; hideAgent?: boolean }) {
   const url = () => `${window.location.origin}${window.location.pathname}`;
   const branch = branchNameFor(issue);

   const copyUrl = useCallback(() => copy('Issue URL', url()), []);
   const copyId = useCallback(() => copy('Issue ID', issue.identifier), [issue.identifier]);
   const copyBranch = useCallback(() => copy('Branch name', branch), [branch]);

   useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
         if (!(event.metaKey || event.ctrlKey)) return;
         if (event.key === '.' && event.shiftKey) {
            event.preventDefault();
            copyBranch();
         } else if (event.key === '.') {
            event.preventDefault();
            copyId();
         } else if (event.key === ',' && event.shiftKey) {
            event.preventDefault();
            copyUrl();
         }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
   }, [copyBranch, copyId, copyUrl]);

   const actions = [
      { label: 'Copy issue URL', icon: Link2, run: copyUrl, keys: ['⌘', '⇧', ','] },
      { label: 'Copy issue ID', icon: IdCard, run: copyId, keys: ['⌘', '.'] },
      { label: 'Copy branch name', icon: GitBranch, run: copyBranch, keys: ['⌘', '⇧', '.'] },
   ];

   return (
      <div className="flex items-center gap-1">
         {actions.map((action) => (
            <Tooltip key={action.label}>
               <TooltipTrigger asChild>
                  <Button
                     size="icon"
                     variant="outline"
                     className="size-7 rounded-full"
                     onClick={action.run}
                     aria-label={action.label}
                  >
                     <action.icon className="size-3.5" />
                  </Button>
               </TooltipTrigger>
               <TooltipContent side="bottom">
                  {action.label}
                  <Shortcut keys={action.keys} />
               </TooltipContent>
            </Tooltip>
         ))}
         {!hideAgent && <AgentHeaderButton />}
      </div>
   );
}
