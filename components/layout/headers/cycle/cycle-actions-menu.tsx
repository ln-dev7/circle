'use client';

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
   DropdownMenuCheckboxItem,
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
import { Textarea } from '@/components/ui/textarea';
import { Cycle } from '@/mock-data/cycles';
import { useIssuesStore } from '@/store/issues-store';
import {
   Bell,
   CalendarClock,
   CalendarPlus,
   Download,
   Link2,
   Monitor,
   MoreHorizontal,
   Pencil,
   Star,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

type NotifyLevel = 'all' | 'start-end' | 'off';

/**
 * Cycle "⋯" menu (Linear): edit name & description, change dates, copy URL,
 * open in desktop app, favorite, notification / calendar subscriptions and
 * a real CSV export of the cycle's issues.
 */
export function CycleActionsMenu({
   cycle,
   name,
   onRename,
   favorite,
   onToggleFavorite,
}: {
   cycle: Cycle;
   name: string;
   onRename: (name: string) => void;
   favorite: boolean;
   onToggleFavorite: () => void;
}) {
   const { issues } = useIssuesStore();
   const [editOpen, setEditOpen] = useState(false);
   const [draftName, setDraftName] = useState(name);
   const [description, setDescription] = useState('');
   const [notify, setNotify] = useState<NotifyLevel>('start-end');
   const [endDate, setEndDate] = useState(cycle.endDate);

   const shiftEnd = (days: number) => {
      const date = new Date(`${endDate}T12:00:00Z`);
      date.setUTCDate(date.getUTCDate() + days);
      const next = date.toISOString().slice(0, 10);
      setEndDate(next);
      toast.success(`${name} now ends on ${next}`, {
         description: days > 0 ? `Extended by ${days} days` : `Shortened by ${-days} days`,
      });
   };

   const exportCsv = () => {
      const rows = issues.filter((issue) => issue.cycleId === cycle.id);
      const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
      const csv = [
         ['ID', 'Title', 'Status', 'Priority', 'Assignee', 'Project', 'Labels', 'Created'].join(
            ','
         ),
         ...rows.map((issue) =>
            [
               issue.identifier,
               escape(issue.title),
               issue.status.name,
               issue.priority.name,
               issue.assignee?.name ?? '',
               escape(issue.project?.name ?? ''),
               escape(issue.labels.map((label) => label.name).join(', ')),
               issue.createdAt,
            ].join(',')
         ),
      ].join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${name.toLowerCase().replace(/\s+/g, '-')}-issues.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} issues as CSV`);
   };

   return (
      <>
         <DropdownMenu>
            <DropdownMenuTrigger
               className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
               aria-label="Cycle actions"
            >
               <MoreHorizontal className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
               <DropdownMenuItem
                  onClick={() => {
                     setDraftName(name);
                     setEditOpen(true);
                  }}
               >
                  <Pencil className="size-4" /> Edit cycle name and description…
               </DropdownMenuItem>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <CalendarClock className="size-4" /> Change cycle dates
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => shiftEnd(7)}>
                        Extend by 1 week
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => shiftEnd(3)}>
                        Extend by 3 days
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => shiftEnd(-3)}>
                        Shorten by 3 days
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSeparator />
               <DropdownMenuItem
                  onClick={async () => {
                     try {
                        await navigator.clipboard.writeText(window.location.href);
                        toast.success('Cycle URL copied to clipboard');
                     } catch {
                        toast.error('Could not access the clipboard');
                     }
                  }}
               >
                  <Link2 className="size-4" /> Copy URL
               </DropdownMenuItem>
               <DropdownMenuItem onClick={() => toast('Opening in the desktop app…')}>
                  <Monitor className="size-4" /> Open in desktop app
                  <DropdownMenuShortcut>Ctrl ⌘ ,</DropdownMenuShortcut>
               </DropdownMenuItem>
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
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <Bell className="size-4" /> Subscribe to cycle notifications
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     {(
                        [
                           ['all', 'All issue changes'],
                           ['start-end', 'Cycle start and end'],
                           ['off', 'Off'],
                        ] as const
                     ).map(([value, label]) => (
                        <DropdownMenuCheckboxItem
                           key={value}
                           checked={notify === value}
                           onCheckedChange={() => {
                              setNotify(value);
                              toast.success(`Cycle notifications: ${label.toLowerCase()}`);
                           }}
                        >
                           {label}
                        </DropdownMenuCheckboxItem>
                     ))}
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                     <CalendarPlus className="size-4" /> Subscribe to cycle calendar
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                     <DropdownMenuItem onClick={() => toast.success('Added to Google Calendar')}>
                        Google Calendar
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => toast.success('Added to Apple Calendar')}>
                        Apple Calendar
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={async () => {
                           try {
                              await navigator.clipboard.writeText(
                                 `https://circle.lndev.me/calendar/${cycle.teamId}/cycles.ics`
                              );
                              toast.success('iCal URL copied');
                           } catch {
                              toast.error('Could not access the clipboard');
                           }
                        }}
                     >
                        Copy iCal URL
                     </DropdownMenuItem>
                  </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSeparator />
               <DropdownMenuItem onClick={exportCsv}>
                  <Download className="size-4" /> Export issues as CSV
               </DropdownMenuItem>
            </DropdownMenuContent>
         </DropdownMenu>

         <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent className="sm:max-w-md">
               <DialogHeader>
                  <DialogTitle>Edit cycle</DialogTitle>
                  <DialogDescription>
                     Name and description shown to the whole team.
                  </DialogDescription>
               </DialogHeader>
               <form
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                     event.preventDefault();
                     if (!draftName.trim()) return;
                     onRename(draftName.trim());
                     setEditOpen(false);
                     toast.success('Cycle updated');
                  }}
               >
                  <Input
                     autoFocus
                     value={draftName}
                     onChange={(event) => setDraftName(event.target.value)}
                     placeholder="Cycle name"
                  />
                  <Textarea
                     value={description}
                     onChange={(event) => setDescription(event.target.value)}
                     placeholder="What is this cycle about?"
                     rows={3}
                  />
                  <Button type="submit">Save</Button>
               </form>
            </DialogContent>
         </Dialog>
      </>
   );
}
