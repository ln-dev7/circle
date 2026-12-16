import { create } from 'zustand';
import {
   BuildAgent,
   BuildPullRequest,
   buildPullRequest,
   buildSteps,
   buildWillFail,
   cloudAgents,
} from '@/mock-data/build';
import { Issue } from '@/mock-data/issues';
import { toast } from 'sonner';

export type BuildStatus = 'running' | 'succeeded' | 'failed' | 'stopped' | 'merged';

export interface BuildSession {
   id: string;
   issueIdentifier: string;
   agentId: string;
   status: BuildStatus;
   steps: string[];
   stepIndex: number;
   attempt: number;
   startedAt: number;
   finishedAt?: number;
   log: string[];
   pr?: BuildPullRequest;
}

interface BuildState {
   agents: BuildAgent[];
   selectedAgentId: string;
   sessions: BuildSession[];
   autoBuild: Record<string, boolean>;
   selectAgent: (agentId: string) => void;
   completeSetup: (agentId: string) => void;
   addLocalAgent: (name: string) => BuildAgent;
   toggleAutoBuild: (identifier: string) => void;
   startBuild: (issue: Issue, agentId?: string) => BuildSession;
   stopBuild: (sessionId: string) => void;
   markMerged: (sessionId: string) => void;
}

const timers = new Map<string, ReturnType<typeof setTimeout>[]>();
let nextId = 1;
const STEP_MS = 1100;

/**
 * Build simulation (mock): a session walks through realistic steps
 * (environment, clone, plan, edit, tests, PR), writes a log, may fail on
 * tests for some issue/agent pairs (retry succeeds) and ends with a pull
 * request whose diff is derived from the issue.
 */
export const useBuildStore = create<BuildState>((set, get) => ({
   agents: cloudAgents,
   selectedAgentId: 'circle-code',
   sessions: [],
   autoBuild: {},

   selectAgent: (selectedAgentId) => set({ selectedAgentId }),

   completeSetup: (agentId) =>
      set((state) => ({
         agents: state.agents.map((agent) =>
            agent.id === agentId ? { ...agent, needsSetup: false } : agent
         ),
      })),

   addLocalAgent: (name) => {
      const agent: BuildAgent = {
         id: `local-${nextId++}`,
         name,
         kind: 'local',
         initials: name
            .split(/\s+/)
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
         color: '#4cb782',
      };
      set((state) => ({ agents: [...state.agents, agent], selectedAgentId: agent.id }));
      return agent;
   },

   toggleAutoBuild: (identifier) =>
      set((state) => ({
         autoBuild: { ...state.autoBuild, [identifier]: !state.autoBuild[identifier] },
      })),

   startBuild: (issue, agentId) => {
      const state = get();
      const agent =
         state.agents.find((entry) => entry.id === (agentId ?? state.selectedAgentId)) ??
         state.agents[0];
      const attempt =
         state.sessions.filter(
            (session) =>
               session.issueIdentifier === issue.identifier && session.agentId === agent.id
         ).length + 1;
      const steps = buildSteps(agent);
      const session: BuildSession = {
         id: `build-${nextId++}`,
         issueIdentifier: issue.identifier,
         agentId: agent.id,
         status: 'running',
         steps,
         stepIndex: 0,
         attempt,
         startedAt: Date.now(),
         log: [`${agent.name} picked up ${issue.identifier}`],
      };
      set({ sessions: [session, ...state.sessions] });

      const update = (patch: (current: BuildSession) => Partial<BuildSession>) =>
         set((current) => ({
            sessions: current.sessions.map((entry) =>
               entry.id === session.id ? { ...entry, ...patch(entry) } : entry
            ),
         }));
      const failAt = buildWillFail(issue.identifier, agent.id, attempt)
         ? steps.indexOf('Running type-check and tests')
         : -1;
      const handles: ReturnType<typeof setTimeout>[] = [];

      steps.forEach((step, index) => {
         if (index === 0) return;
         handles.push(
            setTimeout(() => {
               if (failAt !== -1 && index > failAt) return;
               update((current) => ({
                  stepIndex: index,
                  log: [...current.log, step],
               }));
               if (index === failAt) {
                  handles.push(
                     setTimeout(() => {
                        update((current) => ({
                           status: 'failed',
                           finishedAt: Date.now(),
                           log: [
                              ...current.log,
                              '✗ 2 tests failed in __tests__ — snapshot mismatch',
                              'Retry the build: the agent will update the snapshots.',
                           ],
                        }));
                        toast.error(`Build failed on ${issue.identifier}`, {
                           description: `${agent.name}: 2 tests failed — retry to fix the snapshots`,
                        });
                        timers.delete(session.id);
                     }, STEP_MS)
                  );
               }
            }, STEP_MS * index)
         );
      });
      if (failAt === -1) {
         handles.push(
            setTimeout(() => {
               const pr = buildPullRequest(issue, agent.id);
               update((current) => ({
                  status: 'succeeded',
                  finishedAt: Date.now(),
                  pr,
                  log: [...current.log, `✓ Opened pull request #${pr.number} on ${pr.branch}`],
               }));
               toast.success(`#${pr.number} opened by ${agent.name}`, { description: pr.title });
               timers.delete(session.id);
            }, STEP_MS * steps.length)
         );
      }
      timers.set(session.id, handles);
      return session;
   },

   stopBuild: (sessionId) => {
      (timers.get(sessionId) ?? []).forEach(clearTimeout);
      timers.delete(sessionId);
      set((state) => ({
         sessions: state.sessions.map((session) =>
            session.id === sessionId
               ? {
                    ...session,
                    status: 'stopped',
                    finishedAt: Date.now(),
                    log: [...session.log, 'Stopped by leonel'],
                 }
               : session
         ),
      }));
   },

   markMerged: (sessionId) =>
      set((state) => ({
         sessions: state.sessions.map((session) =>
            session.id === sessionId
               ? { ...session, status: 'merged', log: [...session.log, '✓ Merged into main'] }
               : session
         ),
      })),
}));
