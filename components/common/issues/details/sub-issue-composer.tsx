'use client';

import { CyclePlayIcon } from '@/components/common/cycles/cycle-line';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { notifyIssueCreated, nextIssueIdentifier } from '@/lib/issue-toast';
import { cn } from '@/lib/utils';
import { getCurrentCycle, getUpcomingCycle } from '@/mock-data/cycles';
import { Issue } from '@/mock-data/issues';
import { LabelInterface, labels as allLabels } from '@/mock-data/labels';
import { priorities, Priority } from '@/mock-data/priorities';
import { projects, Project } from '@/mock-data/projects';
import { status as allStatus, Status } from '@/mock-data/status';
import { teams } from '@/mock-data/teams';
import { User, users } from '@/mock-data/users';
import { useIssuesStore } from '@/store/issues-store';
import { useSubIssuesStore } from '@/store/sub-issues-store';
import { addDays, format } from 'date-fns';
import {
   CalendarDays,
   Check,
   FileText,
   MoreHorizontal,
   Paperclip,
   Search,
   Tag,
   UserRound,
   X,
   Zap,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

/* --------------------------------- Helpers -------------------------------- */

function Chip({ children, className, ...props }: React.ComponentProps<'button'>) {
   return (
      <button
         type="button"
         {...props}
         className={cn(
            'inline-flex h-7 max-w-48 items-center gap-1.5 rounded-full border bg-container px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
            className
         )}
      >
         {children}
      </button>
   );
}

/** Searchable option list inside a popover (single or multi select). */
function OptionMenu<T>({
   trigger,
   options,
   isSelected,
   onSelect,
   getKey,
   renderOption,
   searchText,
   placeholder,
   keepOpen,
}: {
   trigger: React.ReactNode;
   options: T[];
   isSelected: (option: T) => boolean;
   onSelect: (option: T) => void;
   getKey: (option: T) => string;
   renderOption: (option: T) => React.ReactNode;
   searchText: (option: T) => string;
   placeholder: string;
   keepOpen?: boolean;
}) {
   const [open, setOpen] = useState(false);
   const [query, setQuery] = useState('');
   const filtered = options.filter((option) =>
      searchText(option).toLowerCase().includes(query.trim().toLowerCase())
   );
   return (
      <Popover
         open={open}
         onOpenChange={(value) => {
            setOpen(value);
            if (!value) setQuery('');
         }}
      >
         <PopoverTrigger asChild>{trigger}</PopoverTrigger>
         <PopoverContent align="start" className="w-60 p-1">
            <div className="flex items-center gap-2 border-b px-2 pb-1.5 pt-0.5">
               <Search className="size-3.5 text-muted-foreground" />
               <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={placeholder}
                  className="w-full bg-transparent text-sm outline-none"
               />
            </div>
            <div className="max-h-60 overflow-y-auto pt-1">
               {filtered.map((option) => (
                  <button
                     type="button"
                     key={getKey(option)}
                     onClick={() => {
                        onSelect(option);
                        if (!keepOpen) setOpen(false);
                     }}
                     className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                  >
                     {renderOption(option)}
                     {isSelected(option) && <Check className="ml-auto size-3.5" />}
                  </button>
               ))}
               {filtered.length === 0 && (
                  <p className="px-2 py-3 text-center text-xs text-muted-foreground">No results</p>
               )}
            </div>
         </PopoverContent>
      </Popover>
   );
}

const TEMPLATES = [
   {
      name: 'Bug report',
      description: 'Steps to reproduce:\n1. \n2. \n\nExpected:\n\nActual:\n',
      label: 'bug',
   },
   {
      name: 'Feature',
      description: 'Problem:\n\nProposal:\n\nAcceptance criteria:\n- ',
      label: 'feature',
   },
   { name: 'Task', description: 'What needs to be done:\n- \n\nDone when:\n- ', label: undefined },
];

type CycleChoice = 'none' | 'current' | 'upcoming';

/* --------------------------------- Composer ------------------------------- */

/**
 * Inline "Add sub-issues" composer (Linear): title + description, quick
 * suggestions (assignee / label guessed from the parent and similar
 * issues), property chips (team, status, priority, assignee, labels,
 * cycle, project & due date), templates, attachments, Cancel / Create.
 * Created issues are linked to the parent and the composer stays open for
 * the next one (Esc or Cancel closes it).
 */
export function SubIssueComposer({ parent, onClose }: { parent: Issue; onClose: () => void }) {
   const router = useRouter();
   const { orgId } = useParams<{ orgId: string }>();
   const { issues, addIssue } = useIssuesStore();
   const { addChild } = useSubIssuesStore();
   const titleRef = useRef<HTMLInputElement>(null);
   const fileRef = useRef<HTMLInputElement>(null);
   const team = teams[0];
   const current = getCurrentCycle();
   const upcoming = getUpcomingCycle();

   const defaults = useMemo(
      () => ({
         status: allStatus.find((entry) => entry.id === 'to-do') ?? parent.status,
         priority: priorities.find((entry) => entry.id === 'no-priority') ?? parent.priority,
         cycle: (parent.cycleId === upcoming.id
            ? 'upcoming'
            : parent.cycleId
              ? 'current'
              : 'none') as CycleChoice,
      }),
      [parent, upcoming.id]
   );

   const [title, setTitle] = useState('');
   const [description, setDescription] = useState('');
   const [status, setStatus] = useState<Status>(defaults.status);
   const [priority, setPriority] = useState<Priority>(defaults.priority);
   const [assignee, setAssignee] = useState<User | null>(null);
   const [labels, setLabels] = useState<LabelInterface[]>([]);
   const [cycle, setCycle] = useState<CycleChoice>(defaults.cycle);
   const [project, setProject] = useState<Project | undefined>(parent.project);
   const [dueDate, setDueDate] = useState<string | undefined>();
   const [attachments, setAttachments] = useState<string[]>([]);

   useEffect(() => titleRef.current?.focus(), []);

   // Quick suggestions: the parent's assignee (or the most frequent assignee
   // of issues sharing its labels) and the parent's first label.
   const suggestedAssignee = useMemo(() => {
      if (parent.assignee) return parent.assignee;
      const counts = new Map<string, { user: User; count: number }>();
      issues
         .filter((issue) =>
            issue.labels.some((label) => parent.labels.some((l) => l.id === label.id))
         )
         .forEach((issue) => {
            if (!issue.assignee) return;
            const entry = counts.get(issue.assignee.id) ?? { user: issue.assignee, count: 0 };
            entry.count += 1;
            counts.set(issue.assignee.id, entry);
         });
      return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.user ?? users[1];
   }, [issues, parent]);
   const suggestedLabel = parent.labels[0];
   const suggestions = [
      ...(assignee?.id !== suggestedAssignee.id ? ['assignee' as const] : []),
      ...(suggestedLabel && !labels.some((label) => label.id === suggestedLabel.id)
         ? ['label' as const]
         : []),
   ];

   const reset = () => {
      setTitle('');
      setDescription('');
      setStatus(defaults.status);
      setPriority(defaults.priority);
      setAssignee(null);
      setLabels([]);
      setCycle(defaults.cycle);
      setProject(parent.project);
      setDueDate(undefined);
      setAttachments([]);
      titleRef.current?.focus();
   };

   const create = () => {
      const name = title.trim();
      if (!name) {
         titleRef.current?.focus();
         return;
      }
      const identifier = nextIssueIdentifier(issues.map((issue) => issue.identifier));
      const issue: Issue = {
         ...parent,
         id: `${Date.now()}`,
         identifier,
         title: name,
         description: description.trim(),
         status,
         priority,
         assignee,
         labels,
         project,
         cycleId: cycle === 'current' ? current.id : cycle === 'upcoming' ? upcoming.id : '',
         createdAt: new Date().toISOString(),
         ...(dueDate ? { dueDate } : { dueDate: undefined }),
      };
      addIssue(issue);
      addChild(parent.identifier, identifier);
      notifyIssueCreated(
         issue,
         () => router.push(`/${orgId ?? 'lndev-ui'}/issue/${identifier}`),
         'Sub-issue created'
      );
      reset();
   };

   const cycleLabel =
      cycle === 'current' ? current.name : cycle === 'upcoming' ? upcoming.name : 'Cycle';

   return (
      <div
         className="mt-2 rounded-xl border bg-container shadow-md"
         onKeyDown={(event) => {
            if (event.key === 'Escape') {
               event.preventDefault();
               onClose();
            }
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
               event.preventDefault();
               create();
            }
         }}
      >
         <div className="flex items-center gap-2 px-4 pt-3">
            <OptionMenu
               trigger={
                  <button
                     type="button"
                     aria-label="Status"
                     className="shrink-0 rounded p-0.5 hover:bg-accent"
                  >
                     <status.icon />
                  </button>
               }
               options={allStatus}
               getKey={(option) => option.id}
               isSelected={(option) => option.id === status.id}
               onSelect={setStatus}
               searchText={(option) => option.name}
               placeholder="Change status…"
               renderOption={(option) => (
                  <>
                     <option.icon /> {option.name}
                  </>
               )}
            />
            <input
               ref={titleRef}
               value={title}
               onChange={(event) => setTitle(event.target.value)}
               onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey) {
                     event.preventDefault();
                     create();
                  }
               }}
               placeholder="Issue title"
               className="flex-1 bg-transparent text-base font-medium outline-none placeholder:text-muted-foreground"
            />
            <Popover>
               <PopoverTrigger asChild>
                  <button
                     type="button"
                     aria-label="Templates"
                     title="Use a template"
                     className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                     <FileText className="size-4" />
                  </button>
               </PopoverTrigger>
               <PopoverContent align="end" className="w-52 p-1">
                  <p className="px-2 py-1 text-xs text-muted-foreground">Templates</p>
                  {TEMPLATES.map((template) => (
                     <button
                        type="button"
                        key={template.name}
                        onClick={() => {
                           setDescription(template.description);
                           const label = allLabels.find((entry) => entry.id === template.label);
                           if (label && !labels.some((entry) => entry.id === label.id))
                              setLabels((list) => [...list, label]);
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                     >
                        <FileText className="size-3.5 text-muted-foreground" /> {template.name}
                     </button>
                  ))}
               </PopoverContent>
            </Popover>
         </div>

         <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add description…"
            rows={description ? Math.min(8, description.split('\n').length + 1) : 1}
            className="mt-1 w-full resize-none bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
         />

         {suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-4 pt-1">
               <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Zap className="size-3.5" /> Quick suggestions
               </span>
               {suggestions.includes('assignee') && (
                  <Chip
                     className="border-dashed"
                     onClick={() => setAssignee(suggestedAssignee)}
                     title="Assign"
                  >
                     <Avatar className="size-4">
                        <AvatarImage
                           src={suggestedAssignee.avatarUrl}
                           alt={suggestedAssignee.name}
                        />
                        <AvatarFallback className="text-[8px]">
                           {suggestedAssignee.name[0]}
                        </AvatarFallback>
                     </Avatar>
                     {suggestedAssignee.name}
                  </Chip>
               )}
               {suggestions.includes('label') && suggestedLabel && (
                  <Chip
                     className="border-dashed"
                     onClick={() => setLabels((list) => [...list, suggestedLabel])}
                  >
                     <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: suggestedLabel.color }}
                     />
                     {suggestedLabel.name}
                  </Chip>
               )}
            </div>
         )}

         {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-4 pt-2">
               {attachments.map((name) => (
                  <span
                     key={name}
                     className="flex items-center gap-1 rounded-md bg-accent/70 px-2 py-0.5 text-xs"
                  >
                     <Paperclip className="size-3" /> {name}
                     <button
                        type="button"
                        aria-label="Remove attachment"
                        onClick={() =>
                           setAttachments((list) => list.filter((entry) => entry !== name))
                        }
                     >
                        <X className="size-3" />
                     </button>
                  </span>
               ))}
            </div>
         )}

         <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3 pt-3">
            <Chip className="text-foreground" title={team.name}>
               <span>{team.icon}</span> {team.id}
            </Chip>
            <OptionMenu
               trigger={
                  <Chip className={cn(priority.id !== 'no-priority' && 'text-foreground')}>
                     <priority.icon /> {priority.id === 'no-priority' ? 'Priority' : priority.name}
                  </Chip>
               }
               options={priorities}
               getKey={(option) => option.id}
               isSelected={(option) => option.id === priority.id}
               onSelect={setPriority}
               searchText={(option) => option.name}
               placeholder="Set priority…"
               renderOption={(option) => (
                  <>
                     <option.icon /> {option.name}
                  </>
               )}
            />
            <OptionMenu
               trigger={
                  <Chip className={cn(assignee && 'text-foreground')}>
                     {assignee ? (
                        <Avatar className="size-4">
                           <AvatarImage src={assignee.avatarUrl} alt={assignee.name} />
                           <AvatarFallback className="text-[8px]">
                              {assignee.name[0]}
                           </AvatarFallback>
                        </Avatar>
                     ) : (
                        <UserRound className="size-3.5" />
                     )}
                     <span className="truncate">{assignee?.name ?? 'Assignee'}</span>
                  </Chip>
               }
               options={[null, ...users] as (User | null)[]}
               getKey={(option) => option?.id ?? 'none'}
               isSelected={(option) => (option?.id ?? null) === (assignee?.id ?? null)}
               onSelect={setAssignee}
               searchText={(option) => option?.name ?? 'No assignee'}
               placeholder="Assign to…"
               renderOption={(option) =>
                  option ? (
                     <>
                        <Avatar className="size-5">
                           <AvatarImage src={option.avatarUrl} alt={option.name} />
                           <AvatarFallback className="text-[9px]">{option.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className="truncate">{option.name}</span>
                     </>
                  ) : (
                     <>
                        <UserRound className="size-4 text-muted-foreground" /> No assignee
                     </>
                  )
               }
            />
            <OptionMenu
               keepOpen
               trigger={
                  <Chip className={cn(labels.length > 0 && 'text-foreground')}>
                     {labels.length > 0 ? (
                        <span className="flex -space-x-0.5">
                           {labels.slice(0, 3).map((label) => (
                              <span
                                 key={label.id}
                                 className="size-2 rounded-full ring-1 ring-container"
                                 style={{ backgroundColor: label.color }}
                              />
                           ))}
                        </span>
                     ) : (
                        <Tag className="size-3.5" />
                     )}
                     <span className="truncate">
                        {labels.length === 0
                           ? 'Labels'
                           : labels.length === 1
                             ? labels[0].name
                             : `${labels.length} labels`}
                     </span>
                  </Chip>
               }
               options={allLabels}
               getKey={(option) => option.id}
               isSelected={(option) => labels.some((label) => label.id === option.id)}
               onSelect={(option) =>
                  setLabels((list) =>
                     list.some((label) => label.id === option.id)
                        ? list.filter((label) => label.id !== option.id)
                        : [...list, option]
                  )
               }
               searchText={(option) => option.name}
               placeholder="Add labels…"
               renderOption={(option) => (
                  <>
                     <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: option.color }}
                     />
                     {option.name}
                  </>
               )}
            />
            <OptionMenu
               trigger={
                  <Chip className={cn(cycle !== 'none' && 'text-foreground')}>
                     <CyclePlayIcon className="size-3.5" /> {cycleLabel}
                  </Chip>
               }
               options={['current', 'upcoming', 'none'] as CycleChoice[]}
               getKey={(option) => option}
               isSelected={(option) => option === cycle}
               onSelect={setCycle}
               searchText={(option) =>
                  option === 'current'
                     ? current.name
                     : option === 'upcoming'
                       ? upcoming.name
                       : 'No cycle'
               }
               placeholder="Add to cycle…"
               renderOption={(option) => (
                  <>
                     <CyclePlayIcon className="size-3.5" />
                     {option === 'current'
                        ? `${current.name} · Current`
                        : option === 'upcoming'
                          ? `${upcoming.name} · Upcoming`
                          : 'No cycle'}
                  </>
               )}
            />
            {project && (
               <Chip
                  className="text-foreground"
                  onClick={() => setProject(undefined)}
                  title="Remove project"
               >
                  <project.icon className="size-3.5 shrink-0" />
                  <span className="truncate">{project.name}</span>
                  <X className="size-3 shrink-0" />
               </Chip>
            )}
            {dueDate && (
               <Chip
                  className="text-foreground"
                  onClick={() => setDueDate(undefined)}
                  title="Remove due date"
               >
                  <CalendarDays className="size-3.5" />{' '}
                  {format(new Date(`${dueDate}T12:00:00`), 'MMM d')}
                  <X className="size-3" />
               </Chip>
            )}
            <Popover>
               <PopoverTrigger asChild>
                  <Chip aria-label="More properties" className="px-2">
                     <MoreHorizontal className="size-3.5" />
                  </Chip>
               </PopoverTrigger>
               <PopoverContent align="start" className="w-60 p-1">
                  <p className="px-2 py-1 text-xs text-muted-foreground">Due date</p>
                  {(
                     [
                        ['Tomorrow', 1],
                        ['In one week', 7],
                        ['In two weeks', 14],
                     ] as const
                  ).map(([label, days]) => (
                     <button
                        type="button"
                        key={label}
                        onClick={() => setDueDate(format(addDays(new Date(), days), 'yyyy-MM-dd'))}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                     >
                        <CalendarDays className="size-3.5 text-muted-foreground" /> {label}
                     </button>
                  ))}
                  <p className="px-2 pb-1 pt-2 text-xs text-muted-foreground">Project</p>
                  <div className="max-h-48 overflow-y-auto">
                     {projects.map((entry) => (
                        <button
                           type="button"
                           key={entry.id}
                           onClick={() => setProject(entry)}
                           className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                        >
                           <entry.icon className="size-3.5 shrink-0 text-muted-foreground" />
                           <span className="truncate">{entry.name}</span>
                           {project?.id === entry.id && <Check className="ml-auto size-3.5" />}
                        </button>
                     ))}
                  </div>
               </PopoverContent>
            </Popover>

            <div className="ml-auto flex items-center gap-1">
               <button
                  type="button"
                  aria-label="Attach file"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
               >
                  <Paperclip className="size-4" />
               </button>
               <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                     const file = event.target.files?.[0];
                     if (file) setAttachments((list) => [...list, file.name]);
                     event.target.value = '';
                  }}
               />
               <Button size="sm" variant="ghost" onClick={onClose}>
                  Cancel
               </Button>
               <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  disabled={!title.trim()}
                  onClick={create}
               >
                  Create
               </Button>
            </div>
         </div>
      </div>
   );
}
