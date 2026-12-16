import { formatDistanceToNowStrict, parseISO } from 'date-fns';

/** Compact Linear-style relative time: "5d ago", "7w ago", "2mo ago". */
export function shortTimeAgo(date: string): string {
   return formatDistanceToNowStrict(parseISO(date), { addSuffix: true })
      .replace(/ seconds?/, 's')
      .replace(/ minutes?/, 'min')
      .replace(/ hours?/, 'h')
      .replace(/ days?/, 'd')
      .replace(/ weeks?/, 'w')
      .replace(/ months?/, 'mo')
      .replace(/ years?/, 'y');
}
