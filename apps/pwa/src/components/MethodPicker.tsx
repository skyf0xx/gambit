import { useEffect, useState } from 'react';
import { Leaf, InkButton, TextAction, PencilWord } from './ui';
import { HandBox } from './paper/HandBox';
import { t } from '../lib/i18n';
import { track } from '../lib/analytics';
import type { IdeaLog } from '../lib/ideas';
import { PICK_MAX, categoryLabel, pickerGroups, pickMessage, type PickerItem, type PickerKind } from '../lib/picker';

// The whole catalog behind elicit's and brainstorm's menus, on a slip laid
// over the page (or a brainstorm's own ideas): one list to scroll, tick a few, send. The ticks go to the
// chat as the user's own message (lib/picker.ts), and the skill runs them.

function Row({ item, on, full, onToggle }: { item: PickerItem; on: boolean; full: boolean; onToggle: () => void }) {
  return (
    <li>
      <button type="button" role="checkbox" aria-checked={on} disabled={full && !on} onClick={onToggle}
        className={`anim-press flex w-full items-start gap-3 rounded-[3px] py-2.5 pr-1 text-left transition-colors duration-150 disabled:opacity-40 ${on ? 'bg-ink/[0.04]' : 'hover:bg-ink/[0.03]'}`}>
        <span className="flex w-8 shrink-0 justify-center pt-1"><HandBox seed={item.name} checked={on} /></span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[17px] leading-6 ${on ? 'font-medium text-ink' : 'text-ink'}`}>{item.name}</span>
          <span className="block text-[14px] leading-5 text-graphite">{item.description}</span>
          {on && 'form' in item && <span className="anim-rise mt-1 block"><PencilWord className="text-[16px] leading-5 text-graphite">{item.form}</PencilWord></span>}
        </span>
      </button>
    </li>
  );
}

export function MethodPicker({ kind, ideas, onSend, onClose }: { kind: PickerKind; ideas?: IdeaLog; onSend: (text: string) => void; onClose: () => void }) {
  const max = PICK_MAX[kind];
  const [picked, setPicked] = useState<PickerItem[]>([]);
  const full = picked.length >= max;

  useEffect(() => { track('picker_open', { catalog: kind }); }, [kind]);

  const toggle = (x: PickerItem) => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : p.length < max ? [...p, x] : p));
  const send = () => {
    track('picker_send', { catalog: kind, count: picked.length });
    onSend(pickMessage(kind, picked.map((x) => x.name)));
    onClose();
  };

  return (
    <Leaf wide title={t(`chat.picker.title.${kind}`)} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-[14px] leading-5 text-graphite">{t(`chat.picker.intro.${kind}`, { max })}</p>

        <div className="space-y-5">
          {pickerGroups(kind, ideas).map(([g, items], i) => (
            <section key={g} className="anim-rise" style={{ animationDelay: `${Math.min(i, 6) * 40}ms`, animationFillMode: 'backwards' }}>
              {g && (
                <h3 className="hand mb-1 text-[18px] text-graphite">
                  {kind === 'methods' ? t(`chat.picker.direction.${g}`) : categoryLabel(g)}
                </h3>
              )}
              <ul className="divide-y divide-rule">
                {items.map((x) => (
                  <Row key={x.name} item={x} on={picked.includes(x)} full={full} onToggle={() => toggle(x)} />
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="sticky -bottom-5 -mx-5 flex flex-wrap items-center gap-x-5 gap-y-2 slip border-t border-rule px-5 pt-3 pb-1">
          <PencilWord key={picked.length} className="anim-write text-[17px] text-graphite">{t('chat.picker.count', { n: picked.length, max })}</PencilWord>
          {picked.length > 0 && <TextAction className="text-[16px]! text-graphite!" onClick={() => setPicked([])}>{t('chat.picker.clear')}</TextAction>}
          <InkButton className="ml-auto" disabled={picked.length === 0} onClick={send}>{t(`chat.picker.send.${kind}`)}</InkButton>
        </div>
      </div>
    </Leaf>
  );
}
