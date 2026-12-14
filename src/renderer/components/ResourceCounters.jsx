import React, { useRef, useState } from 'react';
import { Layers, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import BoardModule from './BoardModule.jsx';
import ModuleHeader from './ModuleHeader.jsx';

const presets = { custom: 5, slots: 4, charges: 7, luck: 1, supply: 10 };

function Amount({ value, min, max, label, onCommit }) {
  const [draft, setDraft] = useState(null);
  return <input type="number" aria-label={label} title={label} min={min} max={max}
    value={draft ?? value} onFocus={event => event.target.select()}
    onChange={event => setDraft(event.target.value)}
    onKeyDown={event => {
      if (event.key === 'Enter') event.currentTarget.blur();
      if (event.key === 'Escape') setDraft(null);
    }}
    onBlur={() => {
      if (draft && Number.isInteger(Number(draft))) {
        const next = Math.max(min, Math.min(Number(draft), max));
        if (next !== value) onCommit(next);
      }
      setDraft(null);
    }}/>
}

function ResourceScale({ name, value, max, onChange }) {
  const { t } = useTranslation();
  const segmented = max <= 12;
  const [preview,setPreview] = useState(null);
  const position = event => {
    const { left,width } = event.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - left) / width));
    if (!segmented) return Math.round(fraction * max);
    const segment = Math.min(max, Math.floor(fraction * max) + 1);
    return segment === value ? segment - 1 : segment;
  };

  return <div className="resource-scale" role="slider" tabIndex={0} aria-label={name}
    aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}
    title={t('resources.amount') + ' · ' + (preview ?? value) + ' / ' + max}
    onPointerMove={event => {
      if (event.pointerType === 'mouse') setPreview(position(event));
    }}
    onPointerLeave={() => setPreview(null)}
    onClick={event => {
      const next = position(event);
      setPreview(null);
      if (next !== value) onChange(next);
    }}
    onKeyDown={event => {
      const keys = {Home:0,End:max,ArrowLeft:value-1,ArrowDown:value-1,ArrowRight:value+1,ArrowUp:value+1};
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      const next = Math.max(0,Math.min(max,keys[event.key]));
      setPreview(null);
      if (next !== value) onChange(next);
    }}>
    {segmented ? Array.from({length:max},(_,i) =>
      <i key={i} data-filled={i<value} data-preview={preview !== null && (i<value)!==(i<preview)}/>) :
      <i><b style={{width:100*value/max+'%'}}/>{preview !== null && <em style={{left:100*preview/max+'%'}}/>}</i>}
  </div>;
}

export default function ResourceCounters({ counters, changeItems: changeCounters, title: groupTitle, setTitle, onClose, isPinned, setIsPinned,
  isMinimized, setIsMinimized, ...windowProps }) {
  const { t } = useTranslation();
  const [preset, setPreset] = useState('custom');
  const list = useRef(null);
  const title = groupTitle || t('modules.counters');
  const summary = counters.map(c => (c.name || t('resources.custom')) + ' ' + c.value + '/' + c.max).join(' · ');

  function add() {
    const max = presets[preset];
    const id = crypto.randomUUID();
    const name = preset === 'custom' ? '' : t('resources.' + preset);
    changeCounters(items => [...items, {id,name,max,value:max}]);
    requestAnimationFrame(() => {
      const field = list.current?.lastElementChild?.querySelector('.resource-name');
      field?.scrollIntoView({block:'nearest'});
      if (!name) field?.focus({preventScroll:true});
    });
  }

  return <BoardModule className="ds-counters" {...{isPinned,isMinimized}} {...windowProps}>
    <ModuleHeader icon={Layers} title={title} summary={[groupTitle,summary].filter(Boolean).join(' · ')}
      rename={{label:t('resources.title'),value:groupTitle,save:setTitle}}
      {...{isPinned,setIsPinned,isMinimized,setIsMinimized,onClose}}/>
    <div className={'tracker-body resource-body' + (isMinimized ? ' collapsed' : '')} inert={isMinimized || undefined}>
      <div className="resource-add">
        <select value={preset} aria-label={t('resources.empty')} onChange={event => setPreset(event.target.value)}>
          {Object.keys(presets).map(key => <option key={key} value={key}>{t('resources.'+key)}</option>)}
        </select>
        <button type="button" className="ds-control" onClick={add}><Plus size={16}/>{t('resources.add')}</button>
      </div>
      {!counters.length && <div className="resource-empty"><Layers size={26}/>{t('resources.empty')}</div>}
      <div className="resource-list" ref={list}>
        {counters.map(({id,name,value,max}) => {
          const update = patch => changeCounters(items => items.map(c => c.id === id ? {...c,...patch(c)} : c));
          const label = key => t('resources.'+key) + (name ? ' · ' + name : '');
          return <div key={id} tabIndex={-1} data-board-row={id} className="resource-row" data-empty={value === 0}>
            <div className="resource-top">
              <input className="resource-name" maxLength={70} value={name} title={name}
                placeholder={t('resources.name')} aria-label={t('resources.name')}
                onChange={event => {const text = event.target.value; update(() => ({name:text}));}}/>
              <button type="button" className="workspace-icon-button delete-btn" title={label('remove')} aria-label={label('remove')}
                onClick={() => changeCounters(items => items.filter(c => c.id !== id), 'counterRemoved')}><Trash2 size={15}/></button>
            </div>
            <div className="resource-controls">
              <button type="button" className="workspace-icon-button" disabled={!value} aria-label={label('less')} title={label('less')}
                onClick={() => update(c => ({value:Math.max(0,c.value-1)}))}><Minus size={16}/></button>
              <ResourceScale name={label('current')} value={value} max={max}
                onChange={amount => update(() => ({value:amount}))}/>
              <button type="button" className="workspace-icon-button" disabled={value===max} aria-label={label('more')} title={label('more')}
                onClick={() => update(c => ({value:Math.min(c.max,c.value+1)}))}><Plus size={16}/></button>
              <Amount value={value} min={0} max={max} label={label('current')} onCommit={n => update(() => ({value:n}))}/>
              <span>/</span>
              <Amount value={max} min={1} max={9999} label={label('max')} onCommit={n => update(c => ({max:n,value:Math.min(c.value,n)}))}/>
            </div>
          </div>;
        })}
      </div>
      {counters.length > 0 && <button type="button" className="ds-control resource-refill"
        disabled={counters.every(c => c.value === c.max)}
        onClick={() => changeCounters(items => items.map(c => ({...c,value:c.max})), 'refilled')}>
        <RotateCcw size={15}/>{t('resources.refill')}
      </button>}
    </div>
  </BoardModule>;
}
