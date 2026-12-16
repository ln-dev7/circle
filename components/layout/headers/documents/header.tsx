'use client';

import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { MoreHorizontal, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function Header() {
   return (
      <div className="w-full flex justify-between items-center border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-2">
            <SidebarTrigger />
            <span className="text-sm font-medium">Documents</span>
            <Button size="xs" variant="ghost" aria-label="More">
               <MoreHorizontal className="size-4" />
            </Button>
         </div>
         <Button
            size="xs"
            variant="ghost"
            onClick={() => toast.success('Untitled document created')}
         >
            <Plus className="size-4" />
            <span className="hidden sm:inline">New document</span>
         </Button>
      </div>
   );
}
