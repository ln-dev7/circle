'use client';

import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { workspaceAutomations } from '@/mock-data/automations';
import { useAutomationsStore } from '@/store/automations-store';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function Header({ automationId }: { automationId: string }) {
   const { orgId } = useParams<{ orgId: string }>();
   const { mine } = useAutomationsStore();
   const automation =
      mine.find((entry) => entry.id === automationId) ??
      workspaceAutomations.find((entry) => entry.id === automationId);

   return (
      <div className="w-full flex items-center justify-between border-b py-1.5 px-6 h-10">
         <div className="flex items-center gap-1.5 text-sm min-w-0">
            <SidebarTrigger />
            <Link
               href={`/${orgId}/automations`}
               className="text-muted-foreground hover:text-foreground"
            >
               Automations
            </Link>
            <ChevronRight className="size-3.5 text-muted-foreground" />
            <span className="font-medium truncate">{automation?.name ?? 'Automation'}</span>
         </div>
         <Button size="xs" variant="ghost" aria-label="More">
            <MoreHorizontal className="size-4" />
         </Button>
      </div>
   );
}
