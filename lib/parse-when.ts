import {
   addDays,
   addHours,
   addMinutes,
   addMonths,
   addWeeks,
   nextDay,
   setHours,
   setMinutes,
   startOfDay,
} from 'date-fns';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Tiny natural-language date parser for the "Try: 24h, 7 days, Feb 9" /
 * "Try: 4 pm, 2 days, in 5 weeks…" menu fields. Returns null when the text
 * is not understood. `withTime` keeps hours (reminders); otherwise the
 * result is a day (due dates).
 */
export function parseWhen(input: string, now = new Date(), withTime = false): Date | null {
   const text = input
      .trim()
      .toLowerCase()
      .replace(/^in\s+/, '');
   if (!text) return null;

   if (text === 'today') return withTime ? setMinutes(setHours(now, 17), 0) : startOfDay(now);
   if (text === 'tomorrow' || text === 'tmr')
      return withTime ? setMinutes(setHours(addDays(now, 1), 9), 0) : startOfDay(addDays(now, 1));
   if (text === 'next week') return startOfDay(addWeeks(now, 1));
   if (text === 'next month') return startOfDay(addMonths(now, 1));

   // "24h", "2 hours", "30 min", "7 days", "3w", "5 weeks", "2 months"
   const relative = text.match(
      /^(\d+)\s*(m|min|mins|minutes?|h|hrs?|hours?|d|days?|w|wks?|weeks?|mo|months?)$/
   );
   if (relative) {
      const amount = Number(relative[1]);
      const unit = relative[2];
      if (/^m(in|ins|inutes?)?$/.test(unit) && unit !== 'mo') return addMinutes(now, amount);
      if (/^h/.test(unit)) return addHours(now, amount);
      if (/^d/.test(unit))
         return withTime ? addDays(now, amount) : startOfDay(addDays(now, amount));
      if (/^w/.test(unit))
         return withTime ? addWeeks(now, amount) : startOfDay(addWeeks(now, amount));
      return withTime ? addMonths(now, amount) : startOfDay(addMonths(now, amount));
   }

   // "4 pm", "4pm", "16:00", "9:30 am" → today, or tomorrow if already past.
   const time = text.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
   if (time && (time[2] || time[3])) {
      let hours = Number(time[1]) % 24;
      if (time[3] === 'pm' && hours < 12) hours += 12;
      if (time[3] === 'am' && hours === 12) hours = 0;
      let date = setMinutes(setHours(now, hours), Number(time[2] ?? 0));
      if (date <= now) date = addDays(date, 1);
      return date;
   }

   // "feb 9", "9 feb", "february 9"
   const monthFirst = text.match(/^([a-z]{3,9})\s+(\d{1,2})$/);
   const dayFirst = text.match(/^(\d{1,2})\s+([a-z]{3,9})$/);
   const match = monthFirst
      ? { month: monthFirst[1], day: Number(monthFirst[2]) }
      : dayFirst
        ? { month: dayFirst[2], day: Number(dayFirst[1]) }
        : null;
   if (match) {
      const month = MONTHS.indexOf(match.month.slice(0, 3));
      if (month !== -1 && match.day >= 1 && match.day <= 31) {
         let date = new Date(now.getFullYear(), month, match.day, withTime ? 9 : 0, 0);
         if (date < startOfDay(now))
            date = new Date(now.getFullYear() + 1, month, match.day, withTime ? 9 : 0, 0);
         return date;
      }
   }

   // "monday", "fri"
   const dayIndex = DAYS.findIndex((day) => day.startsWith(text) && text.length >= 3);
   if (dayIndex !== -1) {
      const date = nextDay(now, dayIndex as 0 | 1 | 2 | 3 | 4 | 5 | 6);
      return withTime ? setMinutes(setHours(date, 9), 0) : startOfDay(date);
   }
   return null;
}
