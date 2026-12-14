import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, HeartPulse, Minus, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { COMBAT_LIMITS, combatNumber, previewHealth } from '../workspace/combat.mjs';

export function healthShortcut(event, open) {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  if (event.key !== '-' && event.key !== '+') return;
  event.preventDefault();
  open(event.key === '-' ? 'damage' : 'heal');
}

const actions = {damage:Minus, heal:Plus, set:SlidersHorizontal};

export default function HealthDialog({targets, initial, mode:initialMode, onApply, onClose}) {
  const { t } = useTranslation();
  const label = key => t('health.' + key);
  const dialog = useRef(null);
  const input = useRef(null);
  const [index, setIndex] = useState(() => Math.max(0,targets.findIndex(p => p.id === initial)));
  const target = targets[index];
  const hp = combatNumber('hp',target.hp);
  const max = combatNumber('maxHp',target.maxHp);
  const [mode, setMode] = useState(hp === '' ? 'set' : initialMode || 'damage');
  const [amount, setAmount] = useState('');
  const [maximum, setMaximum] = useState(max);
  const next = previewHealth(target,mode,amount,maximum);
  const changed = next && (next.hp !== hp || next.maxHp !== max);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    input.current.focus();
    return () => node.close();
  }, []);

  function selectTarget(event) {
    const i = Number(event.target.value);
    const value = combatNumber('hp',targets[i].hp);
    setIndex(i);
    setMaximum(combatNumber('maxHp',targets[i].maxHp));
    setMode(value === '' ? 'set' : mode);
    setAmount(mode === 'set' ? String(value) : '');
    input.current.focus();
  }

  function switchMode(key) {
    if (mode === key) return;
    if (key === 'set') setAmount(String(hp));
    else if (mode === 'set') setAmount('');
    setMode(key);
    input.current.focus();
    requestAnimationFrame(() => input.current?.select());
  }

  function submit(event) {
    event.preventDefault();
    if (changed) onApply(target.id,next);
  }

  return (
    <dialog ref={dialog} className="health-dialog" data-mode={mode} aria-labelledby="health-heading"
      onCancel={event => {event.preventDefault(); onClose();}}>
      <form onSubmit={submit} onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.target.tagName !== 'INPUT') return;
        if (event.key === 'Enter') submit(event);
        else if (hp !== '') healthShortcut(event,switchMode);
      }}>
        <header>
          <HeartPulse size={20}/>
          <h2 id="health-heading">{label('title')}</h2>
          <button type="button" className="workspace-icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18}/></button>
        </header>
        {targets.length > 1
          ? <select aria-label={label('target')} value={index} onChange={selectTarget}>
              {targets.map((p,i) => <option key={p.id} value={i}>{p.name || t('combat.unnamed')} · #{i+1}</option>)}
            </select>
          : <strong className="health-target">{target.name || t('combat.unnamed')}</strong>}
        <div className="health-modes">
          {Object.entries(actions).map(([key,Icon]) => (
            <button type="button" key={key} data-action={key} aria-pressed={key === mode}
              disabled={hp === '' && key !== 'set'} onClick={() => switchMode(key)}>
              <Icon size={16}/>{label(key)}
            </button>
          ))}
        </div>
        <div className="health-entry">
          <label>{mode === 'set' ? t('combat.currentHp') : label('value')}
            <input ref={input} type="number" min={0} max={COMBAT_LIMITS.hp[1]} step={1}
              value={amount} placeholder="0" onChange={event => setAmount(event.target.value)}/>
          </label>
          {mode === 'set' ? <label>{label('maximum')}
            <input type="number" min={0} max={COMBAT_LIMITS.maxHp[1]} step={1}
              placeholder={label('unknown')} value={maximum} onChange={event => setMaximum(event.target.value)}/>
          </label> :
            [1,5,10].map(n => <button key={n} type="button" className="ds-control" onClick={() => {
              setAmount(String(Math.min(COMBAT_LIMITS.hp[1], Math.max(0,Number(amount)) + n)));
              input.current.focus();
            }}>+{n}</button>)}
        </div>
        <div className="health-preview" aria-live="polite">
          <div>{label('before')}<strong>{hp === '' ? '—' : hp}{max !== '' && <small> / {max}</small>}</strong></div>
          <ArrowRight size={20}/>
          <div>{label('after')}<strong>{next?.hp ?? '—'}{next && next.maxHp !== '' && <small> / {next.maxHp}</small>}</strong></div>
        </div>
        <footer>
          <button className="ds-control" type="button" onClick={onClose}>{t('common.cancel')}</button>
          <button className="ds-primary" type="submit" disabled={!changed}>
            {label('apply')}{!!next?.delta && ' · ' + (next.delta > 0 ? '+' : '') + next.delta + ' ' + t('modules.initiative.hp')}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
