import { DIRECTIONS, methods, techniques, type Method, type Technique } from './skills';
import { t } from './i18n';

// The see-all-strategies picker behind elicit's and brainstorm's menus
// (components/MethodPicker.tsx). It lays out the vendored BMAD catalogs and
// turns the user's ticks into one plain chat message the running skill reads,
// so nothing new reaches the agent: a pick is just the user's own words.

export const PICKERS = ['methods', 'techniques'] as const;
export type PickerKind = (typeof PICKERS)[number];
export type PickerItem = Method | Technique;

/** How many a user can tick: a round of elicit runs a few pushes, a
 * brainstorm batch runs three or four techniques. */
export const PICK_MAX: Record<PickerKind, number> = { methods: 3, techniques: 4 };

function groupBy<T>(items: T[], key: (x: T) => string): [string, T[]][] {
  const out = new Map<string, T[]>();
  for (const x of items) out.set(key(x), [...(out.get(key(x)) ?? []), x]);
  return [...out];
}

/** The whole catalog, one list to scroll: methods under their direction in
 * the skill's order, techniques under their category in catalog order. */
export function pickerGroups(kind: PickerKind): [string, PickerItem[]][] {
  if (kind === 'techniques') return groupBy<PickerItem>(techniques, (x) => (x as Technique).category);
  const order = Object.keys(DIRECTIONS);
  return groupBy<PickerItem>(methods, (m) => (m as Method).direction).sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
}

/** "speculative_future" → "Speculative future". */
export const categoryLabel = (c: string) => (c.charAt(0).toUpperCase() + c.slice(1)).replace(/_/g, ' ');

/** The chat message a pick sends. Catalog names stay as written so the skill
 * finds them with `show`. */
export function pickMessage(kind: PickerKind, names: string[]): string {
  return t(kind === 'methods' ? 'chat.picker.sendMethods' : 'chat.picker.sendTechniques', { list: names.join(', ') });
}
