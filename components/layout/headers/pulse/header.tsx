'use client';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { PulseFrequency, usePulseStore } from '@/store/pulse-store';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function Header() {
   const { frequency, setFrequency, confirmFrequency, markAllRead } = usePulseStore();
   return (
      <div className="w-full flex items-center justify-between gap-2 border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-2">
            <SidebarTrigger />
            <span className="text-sm font-medium">Pulse</span>
         </div>
         <Popover>
            <PopoverTrigger asChild>
               <Button size="xs" variant="ghost" aria-label="Pulse notifications">
                  <Bell className="size-4" />
               </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2 flex flex-col gap-1">
               <span className="px-1 pb-1 text-xs text-muted-foreground">Inbox summary</span>
               {(['never', 'daily', 'weekly'] as PulseFrequency[]).map((value) => (
                  <button
                     key={value}
                     onClick={() => {
                        setFrequency(value);
                        confirmFrequency();
                        toast.success(`Pulse summary: ${value}`);
                     }}
                     className={cn(
                        'rounded-md px-2 py-1 text-left text-sm capitalize hover:bg-accent/50',
                        frequency === value && 'bg-accent'
                     )}
                  >
                     {value}
                  </button>
               ))}
               <div className="my-1 h-px bg-border" />
               <button
                  onClick={() => {
                     markAllRead();
                     toast.success('All Pulse updates marked as read');
                  }}
                  className="flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent/50"
               >
                  <CheckCheck className="size-4" /> Mark all as read
               </button>
            </PopoverContent>
         </Popover>
      </div>
   );
}
