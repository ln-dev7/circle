import { getCycleById } from '@/mock-data/cycles';
import { ContentBlock, getIssueDetail } from '@/mock-data/issue-details';
import { Issue } from '@/mock-data/issues';

const strip = (text: string) => text.replace(/\[\[([A-Z]+-\d+)\]\]/g, '$1');

/** ContentBlock[] → Markdown (issue descriptions, documents, updates). */
export function blocksToMarkdown(blocks: ContentBlock[]): string {
   return blocks
      .map((block) => {
         switch (block.type) {
            case 'heading':
               return `${block.level === 2 ? '###' : '##'} ${block.text}`;
            case 'paragraph':
               return strip(block.text);
            case 'bullet-list':
               return block.items.map((item) => `- ${strip(item)}`).join('\n');
            case 'numbered-list':
               return block.items.map((item, index) => `${index + 1}. ${strip(item)}`).join('\n');
            case 'checklist':
               return block.items
                  .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`)
                  .join('\n');
            case 'code':
               return `\`\`\`${block.language}\n${block.code}\n\`\`\``;
            case 'quote':
               return `> ${block.text}${block.author ? `\n> — ${block.author}` : ''}`;
            case 'image':
               return `![${block.alt}](image)`;
            case 'video':
               return `[Video: ${block.title}]`;
            case 'issue-ref':
               return `- ${block.identifier}${block.note ? ` — ${block.note}` : ''}`;
            case 'table':
               return [
                  `| ${block.headers.join(' | ')} |`,
                  `| ${block.headers.map(() => '---').join(' | ')} |`,
                  ...block.rows.map((row) => `| ${row.map(strip).join(' | ')} |`),
               ].join('\n');
            case 'divider':
               return '---';
            default:
               return '';
         }
      })
      .filter(Boolean)
      .join('\n\n');
}

export function issueAsMarkdown(issue: Issue): string {
   return `# ${issue.identifier} ${issue.title}\n\n${blocksToMarkdown(getIssueDetail(issue).description)}`;
}

/** Title, properties, description, relations and comments. */
export function issueEverythingAsMarkdown(issue: Issue, url: string): string {
   const detail = getIssueDetail(issue);
   const cycle = issue.cycleId ? getCycleById(issue.cycleId) : undefined;
   const properties = [
      `- **Status:** ${issue.status.name}`,
      `- **Priority:** ${issue.priority.name}`,
      `- **Assignee:** ${issue.assignee?.name ?? 'Unassigned'}`,
      issue.labels.length
         ? `- **Labels:** ${issue.labels.map((label) => label.name).join(', ')}`
         : '',
      issue.project ? `- **Project:** ${issue.project.name}` : '',
      cycle ? `- **Cycle:** ${cycle.name}` : '',
      issue.dueDate ? `- **Due:** ${issue.dueDate}` : '',
      `- **URL:** ${url}`,
   ].filter(Boolean);
   const comments = detail.activity
      .filter((item) => item.kind === 'comment')
      .map((item) =>
         item.kind === 'comment'
            ? `**${item.actor.name}** (${item.timeAgo}):\n${blocksToMarkdown(item.body)}`
            : ''
      );
   const relations = [
      ...(detail.blockedByIds ?? []).map((id) => `- Blocked by ${id}`),
      ...(detail.relatedIds ?? []).map((id) => `- Related to ${id}`),
      ...(detail.subIssueIds ?? []).map((id) => `- Sub-issue ${id}`),
   ];
   return [
      `# ${issue.identifier} ${issue.title}`,
      properties.join('\n'),
      '## Description',
      blocksToMarkdown(detail.description),
      relations.length ? `## Relations\n\n${relations.join('\n')}` : '',
      comments.length ? `## Comments\n\n${comments.join('\n\n')}` : '',
   ]
      .filter(Boolean)
      .join('\n\n');
}

/** A ready-to-paste prompt for a coding agent. */
export function issueAsPrompt(issue: Issue, branch: string): string {
   return `Work on ${issue.identifier}: ${issue.title}

${blocksToMarkdown(getIssueDetail(issue).description)}

Instructions:
- Create the branch \`${branch}\`.
- Keep changes scoped to this issue and follow the existing code style.
- Add or update tests, then run type-check and lint.
- Open a pull request whose title starts with ${issue.identifier}.`;
}
