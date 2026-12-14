import {Settings2, Volume2, VolumeX} from 'lucide-react';
import DieOptions from './DieOptions.jsx';
import {dieSound,setDiceVolume} from '../workspace/diceAudio.js';
import {defaultDie} from '../workspace/dieStyle.mjs';
import {useWorkspaceEntry} from '../workspace/WorkspaceContext.jsx';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { DICE_SIDES, rollDice } from '../workspace/dice.mjs';
import { animateQuickDie } from './quickDiceAnimation.js';
import './QuickDice.css';

function handleDiceKeyDown(event) {
  // Trials listen for Space on window. Keep native button activation here.
  if (event.code === 'Space' || event.key === 'Enter') event.stopPropagation();
}

export default function QuickDice() {
  const { t,language } = useTranslation();
  const en=language==='en';
  const [settings=defaultDie,setSettings]=useWorkspaceEntry('preferences','die');
  const [custom,setCustom]=useState(false);
  useEffect(() => setDiceVolume(settings), [settings]);
  const silent = settings.muted || !settings.volume;
  const audioLabel = silent ? (en?'Enable dice sound':'Включить звук кубиков') : (en?'Mute dice':'Выключить звук кубиков');
  const [results, setResults] = useState({});
  const [activeRoll, setActiveRoll] = useState(null);
  const [lastRoll, setLastRoll] = useState(null);
  const pendingRoll = useRef(null);
  const firstDie = useRef(null);
  const animationCanvas = useRef(null);

  const finishRoll = useCallback(roll => {
    if (!roll || pendingRoll.current !== roll) return;
    pendingRoll.current = null;
    setActiveRoll(null);
    setResults(previous => ({ ...previous, [roll.sides]: roll.value }));
    setLastRoll({ dice: `d${roll.sides}`, value: roll.value, outcome: roll.outcome });
  }, []);

  useEffect(() => {
    if (!activeRoll) return;
    const finish = () => finishRoll(activeRoll);
    return animateQuickDie(animationCanvas.current, activeRoll, finish);
  }, [activeRoll, finishRoll]);

  function roll(sides, origin) {
    if (pendingRoll.current) return;

    const { total, isCrit, isFail } = rollDice(sides, 1, 0);
    const animate = settings.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const outcome = isCrit ? 'critical' : isFail ? 'failure' : undefined;
    const sound=dieSound(settings);
    const nextRoll = { sides, value: total, origin, animate, outcome,settings,sound };
    pendingRoll.current = nextRoll;
    setLastRoll(null);
    if (!animate) {
      sound?.();
      finishRoll(nextRoll);
    } else setActiveRoll(nextRoll);
  }

  return (
    <div className="quick-dice" onKeyDown={handleDiceKeyDown}>
      <button type="button" className="quick-dice-trigger" popoverTarget="quick-dice-panel"
        aria-label={t('quickDice.title')} title={t('quickDice.title')}>
        <span className="quick-dice-icon" aria-hidden="true" />
      </button>
      <section id="quick-dice-panel" popover="auto" className="quick-dice-panel" data-motion={settings.animate}
        style={{'--die-body':settings.body,'--die-edge':settings.edge,'--die-ink':settings.ink}}
        aria-label={t('quickDice.title')}
        onToggle={event => {
          if (event.newState === 'open') firstDie.current.focus();
          else finishRoll(pendingRoll.current);
        }}>
        <div className="die-toolbar">
          <strong>{t('quickDice.title')}</strong>
          <span>{lastRoll && lastRoll.dice+'  ·  '+lastRoll.value}</span>
          <button type="button" aria-expanded={custom} aria-label={en?'Customize':'Настроить'} disabled={!!activeRoll}
            onClick={()=>setCustom(!custom)}><Settings2 size={17}/></button>
          <button type="button" className="die-mute" aria-label={audioLabel} title={audioLabel}
            onClick={()=>setSettings({...settings, muted:!silent, volume:settings.volume || defaultDie.volume})}>
            {silent ? <VolumeX size={17}/> : <Volume2 size={17}/>}
          </button>
        </div>
        {custom && <DieOptions disabled={!!activeRoll}/>}
        <div className="quick-dice-grid">
          {DICE_SIDES.map((sides, index) => {
            const dice = `d${sides}`;
            const value = results[sides];
            const inFlight = activeRoll?.animate && activeRoll.sides === sides;
            const isLastResult = lastRoll?.dice === dice;
            return (
              <button key={sides} ref={index === 0 ? firstDie : null} type="button"
                className="quick-dice-button" data-die={sides}
                data-in-flight={inFlight || undefined} data-result={isLastResult || undefined}
                data-outcome={isLastResult ? lastRoll.outcome : undefined}
                aria-disabled={Boolean(activeRoll) || undefined}
                aria-label={t(value === undefined ? 'quickDice.roll' : 'quickDice.rollAgain', { dice, value })}
                onClick={event => roll(sides, event.currentTarget.firstElementChild)}>
                <span className="quick-dice-face" aria-hidden="true">{value ?? '—'}</span>
                <span aria-hidden="true">{dice}</span>
              </button>
            );
          })}
        </div>
        {activeRoll?.animate && <canvas ref={animationCanvas} className="quick-dice-roll-canvas" aria-hidden="true" />}
        <span className="quick-dice-status" role="status">
          {lastRoll && t('quickDice.result', lastRoll)}
        </span>
      </section>
    </div>
  );
}
