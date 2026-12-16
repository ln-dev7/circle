'use client';

import { CyclePlayIcon } from '@/components/common/cycles/cycle-line';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { getCurrentCycle, getUpcomingCycle } from '@/mock-data/cycles';
import { teams } from '@/mock-data/teams';
import { Check, ChevronDown, ChevronRight, Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CycleActionsMenu } from './cycle-actions-menu';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CycleView } from '@/components/common/issues/cycle-issues';

export default function HeaderNav({ cycleView }: { cycleView: CycleView }) {
   const { orgId, teamId } = useParams<{ orgId: string; teamId: string }>();
   const team = teams.find((t) => t.id === teamId) ?? teams[0];
   const cycle = cycleView === 'active' ? getCurrentCycle() : getUpcomingCycle();
   const [name, setName] = useState(cycle.name);
   const [favorite, setFavorite] = useState(false);

   return (
      <div className="w-full flex justify-between items-center border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger />
            <Link
               href={`/${orgId}/team/${team.id}/overview`}
               className="flex items-center gap-1.5 min-w-0 hover:opacity-80"
            >
               <div className="inline-flex size-5 bg-muted/50 items-center justify-center rounded shrink-0 text-xs">
                  {team.icon}
               </div>
               <span className="text-sm font-medium truncate">{team.name}</span>
            </Link>
            <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />
            <Link
               href={`/${orgId}/team/${team.id}/cycles`}
               className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
               Cycles
            </Link>
            <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />
            <DropdownMenu>
               <DropdownMenuTrigger className="flex items-center gap-1.5 min-w-0 rounded px-1 -mx-1 hover:bg-accent outline-none">
                  <CyclePlayIcon className="size-3.5" />
                  <span className="text-sm font-medium truncate">{name}</span>
                  <ChevronDown className="size-3 text-muted-foreground" />
               </DropdownMenuTrigger>
               <DropdownMenuContent align="start" className="w-56">
                  {(
                     [
                        ['active', getCurrentCycle(), 'Current'],
                        ['upcoming', getUpcomingCycle(), 'Upcoming'],
                     ] as const
                  ).map(([view, entry, label]) => (
                     <DropdownMenuItem key={view} asChild>
                        <Link href={`/${orgId}/team/${team.id}/cycle/${view}`}>
                           <CyclePlayIcon className="size-3.5" />
                           <span className="flex-1">{entry.name}</span>
                           <span className="text-xs text-muted-foreground">{label}</span>
                           {view === cycleView && <Check className="size-3.5" />}
                        </Link>
                     </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                     <Link href={`/${orgId}/team/${team.id}/cycles`}>All cycles</Link>
                  </DropdownMenuItem>
               </DropdownMenuContent>
            </DropdownMenu>
            <button
               onClick={() => {
                  setFavorite((value) => !value);
                  toast.success(favorite ? 'Removed from favorites' : 'Added to favorites');
               }}
               aria-label="Favorite"
               className="rounded p-1 hover:bg-accent shrink-0"
            >
               <Star
                  className={cn(
                     'size-3.5',
                     favorite ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                  )}
               />
            </button>
            <CycleActionsMenu
               cycle={cycle}
               name={name}
               onRename={setName}
               favorite={favorite}
               onToggleFavorite={() => setFavorite((value) => !value)}
            />
         </div>
      </div>
   );
}
