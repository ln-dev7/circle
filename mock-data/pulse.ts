import { Project, projects } from './projects';
import { User, users } from './users';

export interface PulseUpdate {
   id: string;
   project: Project;
   author: User;
   daysAgo: number;
   body: string;
   reactions: number;
   comments: number;
   /** The current user follows / leads this project ("For you" tab). */
   forYou: boolean;
}

const bodies: Record<string, string[]> = {
   'on-track': [
      'Milestone shipped on schedule. Next up: polishing the docs and the migration guide before the release train.',
      'All blocking issues are closed. We are now in review and expect to wrap up by the target date.',
   ],
   'at-risk': [
      'Scope grew after the design review; we are trimming the nice-to-haves to protect the target date.',
      'Two dependencies slipped this week. Mitigation plan in the project doc, will re-assess on Friday.',
   ],
   'off-track': [
      'We will miss the target date: the API contract changed under us. Proposing a new date in the next update.',
   ],
   'no-update': ['Kick-off done, owners assigned. First real update after the first cycle.'],
};

/**
 * Pulse feed: the latest project updates across the workspace, derived
 * deterministically from the projects mock (health + last update age).
 */
export const pulseUpdates: PulseUpdate[] = projects
   .map((project, index) => {
      const options = bodies[project.health.id] ?? bodies['no-update'];
      return {
         id: `pulse-${project.id}`,
         project,
         author: project.lead ?? users[index % users.length],
         daysAgo: project.healthUpdatedAgoDays ?? (index % 9) + 1,
         body: options[index % options.length],
         reactions: (index * 7) % 11,
         comments: (index * 3) % 5,
         forYou: index % 2 === 0,
      };
   })
   .sort((a, b) => a.daysAgo - b.daysAgo);

/** Unread updates shown as the sidebar badge. */
export const pulseUnreadCount = pulseUpdates.filter((update) => update.daysAgo <= 7).length;
