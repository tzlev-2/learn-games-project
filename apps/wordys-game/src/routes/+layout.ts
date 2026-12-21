import { version } from '../../package.json';

// גרסת המשחק ידועה בבנייה. פתיחה בלי רשת אינה צריכה לבקש אותה משרת.
export const load = () => ({ version });
