import React, { useEffect, useState } from 'react';
import { Check, Hourglass, Pause, Play, RotateCcw, X } from 'lucide-react';
import BoardModule from './BoardModule.jsx';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { adjustTimer, DEFAULT_TIMER, formatDuration, parseDuration, timeRemaining, toggleTimer } from '../workspace/timer.mjs';

export default function TimerModule({ onClose, timer = DEFAULT_TIMER, setTimer, title, setTitle,
  durationMs = DEFAULT_TIMER.remainingMs, setDuration, isPinned, setIsPinned, isMinimized,
  setIsMinimized, ...windowProps }) {
  const { t } = useTranslation();
  const [, setNow] = useState(Date.now);
  const [draft,setDraft] = useState(null);
  const running = timer.deadline !== null;
  const remaining = timeRemaining(timer, Date.now());
  const display = formatDuration(remaining);
  const label = key => t('countdown.' + key);
  const next = draft === null ? null : parseDuration(draft);

  useEffect(() => {
    if (!running) return;
    setDraft(null);
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [running]);

  return (
    <BoardModule className="ds-time" {...{isPinned,isMinimized}} {...windowProps}>
      <ModuleHeader icon={Hourglass} title={title || t('modules.timer.title')}
        rename={{label:label('name'),value:title,save:setTitle}}
        summary={[display,title].filter(Boolean).join(' · ')}
        {...{isPinned,isMinimized,setIsPinned,setIsMinimized,onClose}}/>
      <div className={'tracker-body timer-body' + (isMinimized ? ' collapsed' : '')}
        inert={isMinimized || undefined} data-urgent={remaining <= 10000}>
        {draft !== null && !running ? (
          <form className="timer-editor" onSubmit={event => {
            event.preventDefault();
            if (next) {setDuration(next); setDraft(null);}
          }}>
            <label>{label('minutes')}
              <input autoFocus value={draft} aria-invalid={!next} onFocus={event => event.target.select()}
                onChange={event => setDraft(event.target.value)} placeholder="05:00"
                onKeyDown={event => {
                  if (event.key === 'Escape') setDraft(null);
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.currentTarget.form.requestSubmit();
                  }
                }}/>
            </label>
            <div className="timer-presets">
              {[30,60,180,300,600].map(seconds => {
                const value = formatDuration(seconds * 1000);
                return <button type="button" className="ds-control" key={seconds}
                  aria-pressed={next === seconds * 1000} onClick={() => setDraft(value)}>{value}</button>;
              })}
            </div>
            <small>{!next ? label('invalid') : formatDuration(next)}</small>
            <div className="timer-buttons">
              <button type="button" className="ds-control" onClick={() => setDraft(null)}><X size={15}/>{t('common.cancel')}</button>
              <button type="submit" className="ds-primary" disabled={!next}><Check size={15}/>{t('checklist.save')}</button>
            </div>
          </form>
        ) : <>
          <button type="button" className="timer-time" aria-disabled={running}
            title={label(running ? 'pause' : 'set')} onClick={() => {if (!running) setDraft(display);}}>
            {display}
          </button>
          <progress aria-label={label('progress')} max={Math.max(remaining,durationMs)} value={remaining}/>
          <div className="timer-buttons">
            <button type="button" className="ds-primary timer-toggle"
              onClick={() => setTimer(toggleTimer(timer, Date.now(), durationMs))}>
              {running ? <><Pause size={15}/>{t('common.pause')}</> : <><Play size={15}/>{t('common.start')}</>}
            </button>
            <button type="button" className="ds-control timer-reset"
              title={t('countdown.reset',{time:formatDuration(durationMs)})}
              onClick={() => setTimer({remainingMs:durationMs,deadline:null})}>
              <RotateCcw size={15}/>{t('common.reset')}
            </button>
          </div>
          <div className="timer-presets">
            {[[-60,'minusMinute'],[-10,'minusTen'],[10,'plusTen'],[60,'plusMinute']].map(([n,key]) =>
              <button type="button" className="ds-control" key={n}
                onClick={() => setTimer(adjustTimer(timer,n*1000,Date.now()))}>{t('modules.timer.'+key)}</button>)}
          </div>
        </>}
      </div>
    </BoardModule>
  );
}
