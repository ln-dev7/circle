'use client';

import { INTEGRATION_LOGOS } from '@/components/common/settings/integration-logos';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
   Automation,
   AutomationCategory,
   automationCategories,
   automationCredits,
   AutomationStep,
   AutomationTemplate,
   automationTemplates,
   workspaceAutomations,
} from '@/mock-data/automations';
import { useAutomationsStore } from '@/store/automations-store';
import {
   ArrowRight,
   ArrowUp,
   BarChart3,
   Bell,
   Bot,
   Box,
   Bug,
   Calendar,
   CalendarDays,
   CircleDot,
   Clock,
   FileText,
   GitPullRequest,
   Inbox,
   LucideIcon,
   Megaphone,
   MessageCircle,
   MessageSquare,
   Paperclip,
   Plus,
   ShieldAlert,
   SquareTerminal,
   Tag,
   Trash2,
   UserRoundPlus,
   Workflow,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

const TABS = ['mine', 'all'] as const;

const CARD_ICONS: Record<AutomationTemplate['icon'], LucideIcon> = {
   bug: Bug,
   bot: Bot,
   chat: MessageCircle,
   calendar: Calendar,
   doc: FileText,
   megaphone: Megaphone,
   cube: Box,
   shield: ShieldAlert,
   tag: Tag,
   git: GitPullRequest,
   clock: Clock,
   inbox: Inbox,
};

const STEP_ICONS: Record<Exclude<AutomationStep['kind'], 'slack'>, LucideIcon> = {
   'triage': CircleDot,
   'schedule-hourly': Clock,
   'schedule-daily': CalendarDays,
   'schedule-weekly': CalendarDays,
   'issue-updated': Workflow,
   'issue-created': Plus,
   'coding-session': SquareTerminal,
   'assign': UserRoundPlus,
   'priority': BarChart3,
   'notify': Bell,
   'label': Tag,
   'github': GitPullRequest,
   'comment': MessageSquare,
};

export function StepIcon({ step }: { step: AutomationStep }) {
   if (step.kind === 'slack') {
      const Slack = INTEGRATION_LOGOS.slack;
      return <Slack className="size-3.5" />;
   }
   const Icon = STEP_ICONS[step.kind];
   return <Icon className="size-3.5 text-muted-foreground" />;
}

function Flow({ trigger, action }: { trigger: AutomationStep; action: AutomationStep }) {
   return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
         <span className="flex items-center gap-1.5">
            <StepIcon step={trigger} />
            {trigger.label}
         </span>
         <ArrowRight className="size-3" />
         <span className="flex items-center gap-1.5">
            <StepIcon step={action} />
            {action.label}
         </span>
      </div>
   );
}

function TemplateCard({ template }: { template: AutomationTemplate }) {
   const { createFromTemplate } = useAutomationsStore();
   const Icon = CARD_ICONS[template.icon];
   return (
      <button
         onClick={() => {
            createFromTemplate(template.id);
            toast.success(`“${template.name}” added to your automations`);
         }}
         className="group flex flex-col gap-2 rounded-xl border bg-container p-4 text-left shadow-xs hover:border-foreground/20 hover:bg-sidebar/40 transition-colors"
      >
         <Icon className={cn('size-4', template.accent)} />
         <span className="text-sm font-medium">{template.name}</span>
         <span className="text-xs text-muted-foreground leading-relaxed line-clamp-2 min-h-8">
            {template.description}
         </span>
         <Flow trigger={template.trigger} action={template.action} />
      </button>
   );
}

function AutomationRow({ automation, editable }: { automation: Automation; editable?: boolean }) {
   const { toggle, remove } = useAutomationsStore();
   const { orgId } = useParams<{ orgId: string }>();
   const template = automationTemplates.find((entry) => entry.id === automation.templateId);
   const Icon = template ? CARD_ICONS[template.icon] : Workflow;
   return (
      <div className="group flex items-center gap-3 px-6 py-3 border-b border-border/50 hover:bg-sidebar/50">
         <span className="inline-flex size-8 items-center justify-center rounded-lg border bg-container shrink-0">
            <Icon className={cn('size-4', template?.accent ?? 'text-muted-foreground')} />
         </span>
         <div className="flex flex-col gap-1 min-w-0 flex-1">
            <Link
               href={`/${orgId}/automation/${automation.id}`}
               className="text-sm font-medium truncate hover:underline"
            >
               {automation.name}
            </Link>
            <Flow trigger={automation.trigger} action={automation.action} />
         </div>
         <span className="hidden md:block w-28 text-xs text-muted-foreground">
            {automation.runs} runs
         </span>
         <span className="hidden md:block w-28 text-xs text-muted-foreground">
            {automation.lastRunDaysAgo === undefined
               ? 'Never ran'
               : automation.lastRunDaysAgo === 0
                 ? 'Ran today'
                 : `Ran ${automation.lastRunDaysAgo}d ago`}
         </span>
         <Avatar className="size-5 shrink-0">
            <AvatarImage src={automation.owner.avatarUrl} alt={automation.owner.name} />
            <AvatarFallback className="text-[9px]">{automation.owner.name[0]}</AvatarFallback>
         </Avatar>
         <Switch
            checked={automation.enabled}
            disabled={!editable}
            onCheckedChange={() => toggle(automation.id)}
            aria-label="Enable automation"
         />
         {editable && (
            <Button
               size="xs"
               variant="ghost"
               aria-label="Delete automation"
               className="opacity-0 group-hover:opacity-100"
               onClick={() => {
                  remove(automation.id);
                  toast.success('Automation deleted');
               }}
            >
               <Trash2 className="size-3.5" />
            </Button>
         )}
      </div>
   );
}

/**
 * Automations page: "Ask Linear to build the automation" composer, a
 * category-filtered template gallery (one click = a new automation) and
 * the list of the user's / workspace automations.
 */
export default function Automations() {
   const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('mine'));
   const [category, setCategory] = useState<AutomationCategory>('featured');
   const [prompt, setPrompt] = useState('');
   const { mine, createFromPrompt } = useAutomationsStore();

   const submit = () => {
      if (!prompt.trim()) return;
      createFromPrompt(prompt);
      setPrompt('');
      toast.success('Automation drafted — review its steps before enabling it');
   };

   const templates = automationTemplates.filter((template) =>
      template.categories.includes(category)
   );

   return (
      <div className="w-full h-full overflow-y-auto">
         <div className="flex items-center gap-1.5 px-4 pt-3">
            {TABS.map((candidate) => (
               <button
                  key={candidate}
                  onClick={() => setTab(candidate)}
                  className={cn(
                     'px-2.5 py-1 rounded-full border text-xs font-medium transition-colors',
                     tab === candidate
                        ? 'bg-accent border-transparent'
                        : 'text-muted-foreground hover:bg-accent/50'
                  )}
               >
                  {candidate === 'mine' ? 'My automations' : 'All'}
               </button>
            ))}
         </div>

         {tab === 'all' ? (
            <div className="mt-3 border-t">
               {[...mine, ...workspaceAutomations].map((automation) => (
                  <AutomationRow
                     key={automation.id}
                     automation={automation}
                     editable={automation.id.startsWith('my-')}
                  />
               ))}
            </div>
         ) : (
            <>
               {mine.length > 0 && (
                  <div className="mt-3 border-t">
                     {mine.map((automation) => (
                        <AutomationRow key={automation.id} automation={automation} editable />
                     ))}
                  </div>
               )}
               <div className="mx-auto max-w-3xl px-6 py-14">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                     <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                           <h2 className="text-base font-medium">Create a new automation</h2>
                           <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-xs text-blue-600 dark:text-blue-400">
                              ${automationCredits.toLocaleString('en-US')} free credits remaining
                           </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                           Automate manual work for your team and keep your process moving
                        </p>
                     </div>
                     <Button
                        size="xs"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => {
                           createFromPrompt('Untitled automation');
                           toast.success('Blank automation created');
                        }}
                     >
                        Start fresh
                     </Button>
                  </div>

                  <div className="mt-6 rounded-xl border bg-container shadow-xs focus-within:border-foreground/30">
                     <textarea
                        value={prompt}
                        onChange={(event) => setPrompt(event.target.value)}
                        onKeyDown={(event) => {
                           if (event.key === 'Enter' && !event.shiftKey) {
                              event.preventDefault();
                              submit();
                           }
                        }}
                        rows={3}
                        placeholder="Ask Circle to build the automation for you"
                        className="w-full resize-none bg-transparent px-4 pt-3 text-sm outline-none placeholder:text-muted-foreground"
                     />
                     <div className="flex items-center justify-end gap-1 px-2 pb-2">
                        <Button size="xs" variant="ghost" aria-label="Attach">
                           <Paperclip className="size-3.5" />
                        </Button>
                        <Button
                           size="xs"
                           variant={prompt.trim() ? 'default' : 'outline'}
                           className="rounded-full size-7 p-0"
                           onClick={submit}
                           aria-label="Create automation"
                        >
                           <ArrowUp className="size-3.5" />
                        </Button>
                     </div>
                  </div>

                  <div className="mt-8 flex items-center gap-1 overflow-x-auto">
                     {automationCategories.map((entry) => (
                        <button
                           key={entry.id}
                           onClick={() => setCategory(entry.id)}
                           className={cn(
                              'px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap',
                              category === entry.id
                                 ? 'bg-accent'
                                 : 'text-muted-foreground hover:bg-accent/50'
                           )}
                        >
                           {entry.label}
                        </button>
                     ))}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                     {templates.map((template) => (
                        <TemplateCard key={template.id} template={template} />
                     ))}
                  </div>
               </div>
            </>
         )}
      </div>
   );
}
