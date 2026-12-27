import { useState } from 'react';
import type { Reply } from '../lib/tools';
import type { IdeaLog } from '../lib/ideas';
import { Md } from './Md';
import { TextAction } from './ui';
import { MethodPicker } from './MethodPicker';
import { t } from '../lib/i18n';

// What a turn shows by default: the model's `reply` call (lib/tools.ts) —
// one sentence, then the bottom line, set apart and labelled by kind.
// Everything else the model wrote or did sits collapsed under it.

/** `onPick` is set only on the latest reply, so old options can't be tapped.
 * A reply with a `picker` adds "See all strategies", which opens the whole catalog
 * behind that menu and sends the user's ticks the same way a tap does; with
 * `ideas` it opens the brainstorm's own list, once there is one. */
export function ReplyView({ reply, ideas, onPick }: { reply: Reply; ideas?: IdeaLog; onPick?: (option: string) => void }) {
  const [browsing, setBrowsing] = useState(false);
  const options = reply.options ?? [];
  const browse = onPick && reply.picker && (reply.picker !== 'ideas' || !!ideas?.ideas.length);
  return (
    <div className="space-y-4">
      <p className="text-[17px] leading-[27px] text-ink">{reply.say}</p>
      <div className={`border-l-[3px] pl-4 ${reply.kind === 'fyi' ? 'border-graphite/40' : 'border-ink'}`}>
        <p className="hand text-[16px] leading-5 text-graphite">{t(`chat.kind.${reply.kind}`)}</p>
        <p className="text-[17px] leading-[27px] font-semibold text-ink">{reply.bottomLine}</p>
        {onPick && options.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-x-5">
            {options.map((o) => (
              <TextAction key={o} className="underline" onClick={() => onPick(o)}>{o}</TextAction>
            ))}
          </div>
        )}
        {/* Its own line, a size down: a way into the whole catalog, not one more answer. */}
        {browse && (
          <TextAction className="text-[15px]! text-graphite! underline decoration-graphite/40 hover:text-ink! hover:decoration-ink/60" onClick={() => setBrowsing(true)}>
            {t(reply.picker === 'ideas' ? 'chat.picker.browseIdeas' : 'chat.picker.browse')}
          </TextAction>
        )}
      </div>
      {browsing && browse && <MethodPicker kind={reply.picker!} ideas={ideas} onSend={onPick} onClose={() => setBrowsing(false)} />}
    </div>
  );
}

/** The model's working: its text outside the reply and the tools it ran.
 * Closed by default, its toggle centred between the two sides of the
 * conversation; opened, it reads left-aligned at full width. */
export function Reasoning({ text, tools }: { text: string; tools: string[] }) {
  if (!text.trim() && tools.length === 0) return null;
  return (
    <details className="group">
      <summary className="hand flex min-h-[44px] cursor-pointer list-none items-center justify-center text-[16px] text-graphite hover:text-ink [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">{t('chat.showReasoning')}</span>
        <span className="hidden group-open:inline">{t('chat.hideReasoning')}</span>
      </summary>
      <div className="space-y-2 border-l border-rule pl-4">
        {text.trim() && <Md text={text} />}
        {tools.length > 0 && <p className="hand text-[16px]">{tools.join(' · ')}</p>}
      </div>
    </details>
  );
}
