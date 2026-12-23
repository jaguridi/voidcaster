import React from 'react';
import { useGame } from '../../engine/GameContext';
import { eventScene, npcArt } from '../../art/artPaths';
import { blockedReason, describeOutcome, visibleOptions, type OutcomePart } from '../../data/eventText';
import { ArtImage } from '../common/ArtImage';
import { Scene } from '../common/Scene';
import { RunBar } from './RunBar';

const Parts: React.FC<{ parts: OutcomePart[] }> = ({ parts }) => (
  <>{parts.map(p => <em key={p.text} className={p.tone} data-tip={p.tip}>{p.text}</em>)}</>
);

/** Narrative encounter: full painted scene, prose on one side, consequences stated up front. */
export const StoryEventModal: React.FC = () => {
  const { currentEvent: event, eventOutcome, resolveEventChoice, closeEventModal, credits, playerHp, storyFlags, currentSectorId, selectedClass } = useGame();
  if (!event) return null;
  const run = { hp: playerHp, credits, classId: selectedClass?.id };
  const options = visibleOptions(event, storyFlags, selectedClass?.id);
  return (
    <main className="screen event" aria-label={event.title}>
      <Scene sources={eventScene(event.image)} sector={currentSectorId} shade="right" />
      <RunBar title={event.location} />
      <article className="event-text frame">
        <h1>{event.title}</h1>
        {event.speakerName && (
          <header className="speaker" style={{ '--c': event.speakerColor ?? 'var(--bone-2)' } as React.CSSProperties}>
            <div><ArtImage sources={npcArt(event.speakerAvatarId ?? 'ai_core')} alt="" lazy={false} /></div>
            <p><b>{event.speakerName}</b><span>{event.speakerTitle}</span></p>
          </header>
        )}
        {eventOutcome ? (
          <div className="event-outcome" key="out" aria-live="polite">
            <p className="prose">{eventOutcome}</p>
            <button className="btn" autoFocus onClick={closeEventModal}>Seguir adelante</button>
          </div>
        ) : (
          <div key="ask">
            <p className="prose">{event.description}</p>
            {event.speakerQuote && <p className="prose quote">«{event.speakerQuote.replace(/^["«]|["»]$/g, '')}»</p>}
            <div className="choices">{options.map((o, i) => {
              const blocked = blockedReason(o, run);
              const chance = o.successRate !== undefined && o.successRate < 1 ? Math.round(o.successRate * 100) : null;
              const won = describeOutcome(o.successOutcome);
              return (
                <button key={o.id} className="choice rise" style={{ '--i': i + 1 } as React.CSSProperties} disabled={!!blocked} onClick={() => resolveEventChoice(o)}>
                  <span>{o.check?.type === 'CLASS' && <b className="only">{selectedClass?.name}</b>}{o.text.replace(/^\[([^\]]+)\]\s*/, '$1: ')}</span>
                  <small>
                    {blocked && <em className="no">{blocked}</em>}
                    {chance !== null && <i>{chance} %</i>}
                    {won.length > 0 ? <Parts parts={won} /> : chance === null && <em className="flat">Sin efecto</em>}
                    {chance !== null && o.failureOutcome && <><i>{100 - chance} %</i><Parts parts={describeOutcome(o.failureOutcome)} /></>}
                  </small>
                </button>
              );
            })}</div>
          </div>
        )}
      </article>
    </main>
  );
};
