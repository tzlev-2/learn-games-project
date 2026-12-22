import { typingRows, spelling } from 'learning-evaluators';
import { learningEvents, sameStream, type Pin } from 'learning-platform';
import { collect, type Client, type ResponseTask } from './api';
import {
  letterSummary,
  letterEvents,
  choices,
  type Choice,
  type LetterSession
} from './letter-contracts';
import { events, metrics, summary, type Summary, type Metrics, type Learner } from './contracts';

export interface Session {
  id: string;
  info: Summary;
  scores: Metrics;
  title?: string;
}

export function access(learner: Learner) {
  const has = (p: Learner['permissions'][number]) => learner.permissions.includes(p);
  const summary = has('learning.summary.read');
  const events = summary && has('learning.events.read');
  return {
    summary,
    events,
    typing: events && has('learning.typing.read'),
    content: has('content.read'),
    edit: has('content.read') && has('content.publish')
  };
}

export type ReportRow = Session | LetterSession;

export function totals(sessions: ReportRow[]): Metrics {
  return sessions
    .filter((row) => 'scores' in row)
    .reduce<Metrics>(
      (result, { scores }) => ({
        started: result.started + scores.started,
        completed: result.completed + scores.completed,
        hints: result.hints + scores.hints,
        errors: result.errors + scores.errors,
        ...(result.correctedWords !== undefined &&
          scores.correctedWords !== undefined && {
            correctedWords: result.correctedWords + scores.correctedWords
          })
      }),
      { started: 0, completed: 0, hints: 0, errors: 0, correctedWords: 0 }
    );
}

/** סיכומי פעילות בלבד. קריאת התוכן תלויה בהרשאה נפרדת. */
export async function report(
  client: Client,
  root: string,
  learner: Learner
): ResponseTask<ReportRow[]> {
  const rights = access(learner);
  if (!rights.summary) return { ok: false, reason: 'denied' };
  const refs = await client.list(root + '/sessions');
  if (!refs.ok) return refs;
  const rows = await collect(refs.value, (ref) =>
    client.request(root + '/sessions/' + encodeURIComponent(ref.id) + '/summary', summary)
  );
  if (!rows.ok) return rows;
  const sessions: ReportRow[] = [];
  const materials = new Map<string, Pin>();
  for (const [index, info] of rows.value.entries()) {
    if (info.gameId === 'find-letter-game' && info.skillId === 'letter-recognition') {
      if (!letterSummary.allows(info)) return { ok: false, reason: 'invalidResponse' };
      sessions.push({ id: refs.value[index].id, info });
      continue;
    }
    if (info.gameId !== 'wordys-game' || info.skillId !== 'spelling') continue;
    if (!metrics.allows(info.metrics)) return { ok: false, reason: 'invalidResponse' };
    if (info.content && rights.content) materials.set(JSON.stringify(info.content), info.content);
    sessions.push({
      id: refs.value[index].id,
      info,
      scores: { ...info.metrics, correctedWords: info.correctedWords }
    });
  }
  const titles = new Map<string, string>();
  await collect([...materials.values()], async (ref) => {
    const data = await client.read(root, ref);
    if (data.ok) titles.set(JSON.stringify(ref), data.value.title);
    return data;
  });
  for (const row of sessions)
    if ('scores' in row) row.title = titles.get(JSON.stringify(row.info.content));
  return { ok: true, value: sessions.sort((a, b) => b.info.updatedAt - a.info.updatedAt) };
}

export interface Timeline {
  activity: ReturnType<typeof learningEvents>;
  edits: ReturnType<typeof typingRows>;
  redacted: boolean;
}

export async function timeline(
  client: Client,
  root: string,
  learner: Learner,
  session: Session
): ResponseTask<Timeline> {
  const rights = access(learner);
  if (!rights.events) return { ok: false, reason: 'denied' };
  const result = await client.request(
    root + '/sessions/' + encodeURIComponent(session.id) + '/events',
    events
  );
  if (!result.ok) return result;
  const { gameId, skillId, content, redacted } = result.value;
  if (
    gameId !== session.info.gameId ||
    skillId !== session.info.skillId ||
    content?.id !== session.info.content?.id ||
    content?.revision !== session.info.content?.revision
  )
    return { ok: false, reason: 'invalidResponse' };
  const rows = learningEvents(session.id, result.value.events);
  if (!rows.every(spelling.accepts)) return { ok: false, reason: 'invalidResponse' };
  const visible = rights.typing && !redacted;
  return {
    ok: true,
    value: {
      activity: rows.filter((e) => e.type !== 'word.edit'),
      edits: visible ? typingRows(rows) : [],
      redacted: !visible
    }
  };
}

/** הפירוט נשלף רק אחרי פתיחה מפורשת ובהרשאת אירועים. */
export async function letterTimeline(
  client: Client,
  root: string,
  learner: Learner,
  session: LetterSession
): ResponseTask<Choice[]> {
  if (!access(learner).events) return { ok: false, reason: 'denied' };
  const result = await client.request(
    root + '/sessions/' + encodeURIComponent(session.id) + '/events',
    letterEvents
  );
  if (!result.ok) return result;
  if (!sameStream(session.info, result.value)) return { ok: false, reason: 'invalidResponse' };
  const rows = choices(session, result.value.events);
  return rows ? { ok: true, value: rows } : { ok: false, reason: 'invalidResponse' };
}
