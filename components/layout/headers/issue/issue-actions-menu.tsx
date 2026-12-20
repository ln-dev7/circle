'use client';

import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AddLinkDialog } from '@/components/common/issues/issue-links';
import { Button } from '@/components/ui/button';
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuShortcut,
   DropdownMenuSub,
   DropdownMenuSubContent,
   DropdownMenuSubTrigger,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { branchNameFor } from '@/mock-data/agent-context';
import { automationTemplates } from '@/mock-data/automations';
import { Issue } from '@/mock-data/issues';
import { status as allStatus } from '@/mock-data/status';
import { users } from '@/mock-data/users';
import { useIssuesStore } from '@/store/issues-store';
import { addDays, format } from 'date-fns';
import {
   AlarmClock,
   Bell,
   BellOff,
   CalendarDays,
   Copy,
   CopyPlus,
   ExternalLink,
   FileText,
   Flag,
   GitPullRequestArrow,
   History,
   Link2,
   ListPlus,
   MoreHorizontal,
   Play,
   Repeat,
   Star,
   Trash2,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

const copyText = async (label: string, text: string) => {
   try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard`);
   } catch {
      toast.error('Could not access the clipboard');
   }
};

function nextIdentifier(issues: Issue[]): string {
   const max = issues.reduce((highest, issue) => {
      const number = Number(issue.identifier.split('-')[1]);
      return Number.isFinite(number) && number > highest ? number : highest;
   }, 0);
   return `LNUI-${max + 1}`;
}

type DialogKind = 'link' | 'pr' | 'history' | null;

/**
 * Issue "⋯" menu, Linear's full list: due date, links / PR / document,
 * create related, mark as, copy, convert, make a copy, open in, favorite,
 * subscribe, remind me, run automation, description history and delete
 * (with confirmation + undo). Every entry acts on the mock store.
 */
export function IssueActionsMenu({
   issue,
   favorite,
   onToggleFavorite,
}: {
   issue: Issue;
   favorite: boolean;
   onToggleFavorite: () => void;
}) {
   const router = useRouter();
   const { orgId } = useParams<{ orgId: string }>();
   const { issues, addIssue, deleteIssue, updateIssue, updateIssueStatus } = useIssuesStore();
   const [subscribed, setSubscribed] = useState(true);
   const [confirmDelete, setConfirmDelete] = useState(false);
   const [dialog, setDialog] = useState<DialogKind>(null);
   const [input, setInput] = useState('');

   const createIssue = (title: string, extra: Partial<Issue> = {}) => {
      const identifier = nextIdentifier(issues);
      const todo = allStatus.find((entry) => entry.id === 'to-do') ?? issue.status;
      addIssue({
         ...issue,
         links: undefined,
         id: `${Date.now()}`,
         identifier,
         title,
         status: todo,
         createdAt: new Date().toISOString(),
         ...extra,
      });
      return identifier;
   };

   const setStatus = (id: string) => {
      const target = allStatus.find((entry) => entry.id === id);
      if (!target) return;
      updateIssueStatus(issue.id, target);
      toast.success(`${issue.identifier} marked as ${target.name}`);
   };

   const setDueDate = (date: Date | null) => {
      updateIssue(issue.id, { dueDate: date ? format(date, 'yyyy-MM-dd') : undefined });
      toast.success(date ? `Due date set to ${format(date, 'MMM d')}` : 'Due date removed');
   };

   const remove = () => {
      const snapshot = issue;
      deleteIssue(issue.id);
      router.push(`/${orgId}/team/CORE/all`);
      toast(`${snapshot.identifier} deleted`, {
         description: 'Available in “Recently deleted” for 30 days',
         action: { label: 'Undo', onClick: () => addIssue(snapshot) },
      });
   };

   const submitDialog = () => {
      if (dialog === 'pr') toast.success(`Pull request #${input.replace('#', '')} linked`);
      setDialog(null);
      setInput('');
   };

   const today = new Date();
   const history = [
      { who: issue.assignee?.name ?? users[1].name, when: '2 days ago', text: issue.title },
      { who: users[2].name, when: '1 week ago', text: `${issue.title} (draft)` },
      { who: users[0].name, when: '3 weeks ago', text: 'Initial description' },
   ];

   return (
      <>
         <DropdownMenu>
            <DropdownMenuTrigger
               className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
               aria-label="Issue actions"
            >
               <MoreHorizontal className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <CalendarDays className="size-4" /> Due date
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => setDueDate(today)}>Today</DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setDueDate(addDays(today, 1))}>
                        Tomorrow
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setDueDate(addDays(today, 7))}>
                        In one week
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setDueDate(addDays(today, 14))}>
                        In two weeks
                     </DropdownMenuItem>
                     {issue.dueDate && (
                        <>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem onClick={() => setDueDate(null)}>
                              Remove due date
                           </DropdownMenuItem>
                        </>
                     )}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuItem onClick={() => setDialog('link')}>
                  <Link2 className="size-4" /> Add link…
                  <DropdownMenuShortcut>Ctrl L</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem onClick={() => setDialog('pr')}>
                  <GitPullRequestArrow className="size-4" /> Add pull request…
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={() => {
                     router.push(`/${orgId}/documents`);
                     toast.success(`Document created for ${issue.identifier}`);
                  }}
               >
                  <FileText className="size-4" /> Add document
               </DropdownMenuItem>
               <DropdownMenuSeparator />
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <ListPlus className="size-4" /> Create related
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     {[
                        ['Sub-issue', `Sub-issue of ${issue.identifier}`],
                        ['Related issue', `Related to ${issue.identifier}`],
                        ['Blocking issue', `Blocks ${issue.identifier}`],
                     ].map(([label, title]) => (
                        <DropdownMenuItem
                           key={label}
                           onClick={() => {
                              const id = createIssue(title);
                              toast.success(`${id} created`, {
                                 action: {
                                    label: 'Open',
                                    onClick: () => router.push(`/${orgId}/issue/${id}`),
                                 },
                              });
                           }}
                        >
                           {label}
                        </DropdownMenuItem>
                     ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <Flag className="size-4" /> Mark as
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => setStatus('done')}>Done</DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setStatus('canceled')}>
                        Canceled
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => setStatus('duplicate')}>
                        Duplicate
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSeparator />
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <Copy className="size-4" /> Copy
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => copyText('Issue ID', issue.identifier)}>
                        Copy ID <DropdownMenuShortcut>⌘.</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => copyText('Issue URL', window.location.href)}>
                        Copy URL <DropdownMenuShortcut>⌘⇧,</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => copyText('Branch name', branchNameFor(issue))}
                     >
                        Copy git branch name <DropdownMenuShortcut>⌘⇧.</DropdownMenuShortcut>
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => copyText('Title', `${issue.identifier} ${issue.title}`)}
                     >
                        Copy ID and title
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <Repeat className="size-4" /> Convert to
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem
                        onClick={() => toast.success(`${issue.identifier} converted to a project`)}
                     >
                        Project
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => toast.success(`${issue.identifier} converted to a document`)}
                     >
                        Document
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuItem
                  onClick={() => {
                     const id = createIssue(`${issue.title} (copy)`, {
                        status: issue.status,
                        links: issue.links,
                     });
                     router.push(`/${orgId}/issue/${id}`);
                     toast.success(`Copied as ${id}`);
                  }}
               >
                  <CopyPlus className="size-4" /> Make a copy…
               </DropdownMenuItem>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <ExternalLink className="size-4" /> Open in
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => window.open(window.location.href, '_blank')}>
                        New tab
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => toast('Opening in the desktop app…')}>
                        Desktop app
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSeparator />
               <DropdownMenuItem
                  onClick={() => {
                     onToggleFavorite();
                     toast.success(favorite ? 'Removed from favorites' : 'Added to favorites');
                  }}
               >
                  <Star className="size-4" /> {favorite ? 'Unfavorite' : 'Favorite'}
                  <DropdownMenuShortcut>⌥F</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={() => {
                     setSubscribed((value) => !value);
                     toast.success(subscribed ? 'Unsubscribed' : 'Subscribed to updates');
                  }}
               >
                  {subscribed ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                  {subscribed ? 'Unsubscribe' : 'Subscribe'}
                  <DropdownMenuShortcut>⇧S</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <AlarmClock className="size-4" /> Remind me
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     {['In one hour', 'Tomorrow morning', 'Next week'].map((label) => (
                        <DropdownMenuItem
                           key={label}
                           onClick={() =>
                              toast.success(`Reminder set — ${label.toLowerCase()}`, {
                                 description: `You'll get an inbox notification for ${issue.identifier}`,
                              })
                           }
                        >
                           {label}
                        </DropdownMenuItem>
                     ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSeparator />
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <Play className="size-4" /> Run automation…
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-56">
                     {automationTemplates.slice(0, 6).map((template) => (
                        <DropdownMenuItem
                           key={template.id}
                           onClick={() => {
                              toast(`Running “${template.name}”…`);
                              setTimeout(
                                 () =>
                                    toast.success(`“${template.name}” done on ${issue.identifier}`),
                                 2000
                              );
                           }}
                        >
                           {template.name}
                        </DropdownMenuItem>
                     ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuItem onClick={() => setDialog('history')}>
                  <History className="size-4" /> Show description history
               </DropdownMenuItem>
               <DropdownMenuSeparator />
               <DropdownMenuItem
                  className="text-red-500 focus:text-red-500"
                  onClick={() => setConfirmDelete(true)}
               >
                  <Trash2 className="size-4" /> Delete
                  <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
               </DropdownMenuItem>
            </DropdownMenuContent>
         </DropdownMenu>

         <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
               <AlertDialogHeader>
                  <AlertDialogTitle>
                     Delete “{issue.identifier} – {issue.title}”?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                     Deleted issues are available in the “Recently deleted” view for 30 days, before
                     they are permanently deleted.
                  </AlertDialogDescription>
               </AlertDialogHeader>
               <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={remove}>
                     Delete
                  </AlertDialogAction>
               </AlertDialogFooter>
            </AlertDialogContent>
         </AlertDialog>

         {dialog === 'link' && <AddLinkDialog issue={issue} onClose={() => setDialog(null)} />}
         <Dialog
            open={dialog === 'pr' || dialog === 'history'}
            onOpenChange={(open) => !open && setDialog(null)}
         >
            <DialogContent className="sm:max-w-md">
               <DialogHeader>
                  <DialogTitle>
                     {dialog === 'pr' ? 'Link a pull request' : 'Description history'}
                  </DialogTitle>
                  <DialogDescription>
                     {dialog === 'history'
                        ? `Previous versions of ${issue.identifier}`
                        : `Attach it to ${issue.identifier}`}
                  </DialogDescription>
               </DialogHeader>
               {dialog === 'history' ? (
                  <div className="flex flex-col gap-2">
                     {history.map((entry, index) => (
                        <div key={index} className="rounded-md border p-3 text-sm">
                           <div className="text-xs text-muted-foreground">
                              {entry.who} · {entry.when}
                           </div>
                           <div className="mt-1">{entry.text}</div>
                           {index > 0 && (
                              <Button
                                 size="xs"
                                 variant="ghost"
                                 className="mt-1 -ml-2"
                                 onClick={() => {
                                    toast.success('Version restored');
                                    setDialog(null);
                                 }}
                              >
                                 Restore this version
                              </Button>
                           )}
                        </div>
                     ))}
                  </div>
               ) : (
                  <form
                     className="flex flex-col gap-3"
                     onSubmit={(event) => {
                        event.preventDefault();
                        submitDialog();
                     }}
                  >
                     <Input
                        autoFocus
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Pull request number, e.g. #1287"
                     />
                     <Button type="submit" disabled={!input.trim()}>
                        Add
                     </Button>
                  </form>
               )}
            </DialogContent>
         </Dialog>
      </>
   );
}
