'use client';

import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ListFilter, SlidersHorizontal } from 'lucide-react';

export default function Header() {
   return (
      <div className="w-full flex justify-between items-center border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-2">
            <SidebarTrigger />
            <span className="text-sm font-medium">Automations</span>
         </div>
         <div className="flex items-center gap-1">
            <Button size="xs" variant="ghost" aria-label="Filter">
               <ListFilter className="size-4" />
            </Button>
            <Button size="xs" variant="ghost" aria-label="Display options">
               <SlidersHorizontal className="size-4" />
            </Button>
         </div>
      </div>
   );
}
