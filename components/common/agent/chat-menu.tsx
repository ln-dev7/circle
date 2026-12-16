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
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuShortcut,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useAgentChatStore } from '@/store/agent-chat-store';
import { Copy, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

/** Chat "⋯" menu (Linear): Rename… (⇧R), Copy as Markdown, Delete (⌘⌫). */
export function ChatMenu({ chatId }: { chatId: string }) {
   const { chats, renameChat, deleteChat } = useAgentChatStore();
   const chat = chats.find((entry) => entry.id === chatId);
   const [renaming, setRenaming] = useState(false);
   const [title, setTitle] = useState('');
   const [confirming, setConfirming] = useState(false);
   if (!chat) return null;
   return (
      <>
         <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
               <AlertDialogHeader>
                  <AlertDialogTitle>Delete chat?</AlertDialogTitle>
                  <AlertDialogDescription>
                     You won&apos;t be able to find or resume this chat after deleting it.
                  </AlertDialogDescription>
               </AlertDialogHeader>
               <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                     className="bg-red-500 hover:bg-red-600"
                     onClick={() => {
                        deleteChat(chat.id);
                        toast.success('Chat deleted');
                     }}
                  >
                     Delete
                  </AlertDialogAction>
               </AlertDialogFooter>
            </AlertDialogContent>
         </AlertDialog>
         <Dialog open={renaming} onOpenChange={setRenaming}>
            <DialogContent className="sm:max-w-sm">
               <DialogHeader>
                  <DialogTitle>Rename chat</DialogTitle>
               </DialogHeader>
               <form
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                     event.preventDefault();
                     if (!title.trim()) return;
                     renameChat(chat.id, title.trim());
                     setRenaming(false);
                     toast.success('Chat renamed');
                  }}
               >
                  <Input
                     autoFocus
                     value={title}
                     onChange={(event) => setTitle(event.target.value)}
                  />
                  <Button type="submit">Save</Button>
               </form>
            </DialogContent>
         </Dialog>
         <DropdownMenu>
            <DropdownMenuTrigger
               className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground outline-none"
               aria-label="Chat actions"
            >
               <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
               <DropdownMenuItem
                  onClick={() => {
                     setTitle(chat.title);
                     setRenaming(true);
                  }}
               >
                  <Pencil className="size-4" /> Rename…
                  <DropdownMenuShortcut>⇧R</DropdownMenuShortcut>
               </DropdownMenuItem>
               <DropdownMenuItem
                  onClick={async () => {
                     const markdown = chat.messages
                        .map((message) =>
                           message.role === 'user' ? `**You:** ${message.content}` : message.content
                        )
                        .join('\n\n');
                     try {
                        await navigator.clipboard.writeText(`# ${chat.title}\n\n${markdown}`);
                        toast.success('Chat copied as Markdown');
                     } catch {
                        toast.error('Could not access the clipboard');
                     }
                  }}
               >
                  <Copy className="size-4" /> Copy as Markdown
               </DropdownMenuItem>
               <DropdownMenuSeparator />
               <DropdownMenuItem
                  className="text-red-500 focus:text-red-500"
                  onClick={() => setConfirming(true)}
               >
                  <Trash2 className="size-4" /> Delete
                  <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
               </DropdownMenuItem>
            </DropdownMenuContent>
         </DropdownMenu>
      </>
   );
}
