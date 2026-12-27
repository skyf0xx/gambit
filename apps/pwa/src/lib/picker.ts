import { DIRECTIONS, methods, techniques, type Method, type Technique } from './skills';
import type { Idea, IdeaLog } from './ideas';
import { PICKS_MAX } from './ideas';
import { t } from './i18n';

// The see-all-strategies picker behind elicit's and brainstorm's menus
// (components/MethodPicker.tsx). It lays out the vendored BMAD catalogs and
// turns the user's ticks into one plain chat message the running skill reads,
// so nothing new reaches the agent: a pick is just the user's own words. The
// same slip shows a brainstorm's own ideas (lib/ideas.ts), to tick a short list.

export const PICKERS = ['methods', 'techniques', 'ideas'] as const;
export type PickerKind = (typeof PICKERS)[number];
/** An idea as a row: its text is its name. */
export interface IdeaItem { name: string; description: string; by: Idea['by'] }
export type PickerItem = Method | Technique | IdeaItem;

/** How many a user can tick: a round of elicit runs a few pushes, a
 * brainstorm three or four techniques, and a short list holds three ideas. */
export const PICK_MAX: Record<PickerKind, number> = { methods: 3, techniques: 4, ideas: PICKS_MAX };

function groupBy<T>(items: T[], key: (x: T) => string): [string, T[]][] {
  const out = new Map<string, T[]>();
  for (const x of items) out.set(key(x), [...(out.get(key(x)) ?? []), x]);
  return [...out];
}

/** The whole catalog, one list to scroll: methods under their direction in
 * the skill's order, techniques under their category in catalog order,
 * ideas under the technique they came from. */
export function pickerGroups(kind: PickerKind, log?: IdeaLog): [string, PickerItem[]][] {
  if (kind === 'ideas') {
    return groupBy(log?.ideas ?? [], (i) => i.technique ?? '')
      .map(([g, xs]) => [g, xs.map((i) => ({ name: i.text, description: t(`chat.picker.by.${i.by}`), by: i.by }))]);
  }
  if (kind === 'techniques') return groupBy<PickerItem>(techniques, (x) => (x as Technique).category);
  const order = Object.keys(DIRECTIONS);
  return groupBy<PickerItem>(methods, (m) => (m as Method).direction).sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
}

/** "speculative_future" → "Speculative future". */
export const categoryLabel = (c: string) => (c.charAt(0).toUpperCase() + c.slice(1)).replace(/_/g, ' ');

/** The chat message a pick sends. Catalog names stay as written so the skill
 * finds them with `show`. */
export function pickMessage(kind: PickerKind, names: string[]): string {
  if (kind === 'ideas') return t('chat.picker.sendIdeas', { list: names.map((n) => `“${n}”`).join(', ') });
  return t(kind === 'methods' ? 'chat.picker.sendMethods' : 'chat.picker.sendTechniques', { list: names.join(', ') });
}
