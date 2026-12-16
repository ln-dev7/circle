import { create } from 'zustand';
import { Automation, automationTemplates } from '@/mock-data/automations';
import { users } from '@/mock-data/users';

interface AutomationsState {
   mine: Automation[];
   createFromTemplate: (templateId: string) => Automation | undefined;
   createFromPrompt: (prompt: string) => Automation;
   toggle: (id: string) => void;
   remove: (id: string) => void;
}

let nextId = 1;

/** The current user's automations (in-memory, created from templates or a prompt). */
export const useAutomationsStore = create<AutomationsState>((set) => ({
   mine: [],
   createFromTemplate: (templateId) => {
      const template = automationTemplates.find((entry) => entry.id === templateId);
      if (!template) return undefined;
      const automation: Automation = {
         id: `my-${nextId++}`,
         name: template.name,
         description: template.description,
         templateId,
         owner: users[0],
         enabled: true,
         runs: 0,
         trigger: template.trigger,
         action: template.action,
      };
      set((state) => ({ mine: [automation, ...state.mine] }));
      return automation;
   },
   createFromPrompt: (prompt) => {
      const name = prompt.trim().replace(/\s+/g, ' ');
      const automation: Automation = {
         id: `my-${nextId++}`,
         name: name.length > 48 ? `${name.slice(0, 48)}…` : name,
         description: name,
         owner: users[0],
         enabled: true,
         runs: 0,
         trigger: { kind: 'issue-created', label: 'Issue created' },
         action: { kind: 'comment', label: 'Run agent' },
      };
      set((state) => ({ mine: [automation, ...state.mine] }));
      return automation;
   },
   toggle: (id) =>
      set((state) => ({
         mine: state.mine.map((entry) =>
            entry.id === id ? { ...entry, enabled: !entry.enabled } : entry
         ),
      })),
   remove: (id) => set((state) => ({ mine: state.mine.filter((entry) => entry.id !== id) })),
}));
