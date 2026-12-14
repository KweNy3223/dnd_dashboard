import React from 'react';
import {dieSound} from '../workspace/diceAudio.js';
import {RotateCcw, Volume2} from 'lucide-react';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {useWorkspaceEntry} from '../workspace/WorkspaceContext.jsx';
import {defaultDie, diePresets} from '../workspace/dieStyle.mjs';

export default function DieOptions({disabled = false}) {
  const en = useTranslation().language === 'en';
  const [settings = defaultDie, save] = useWorkspaceEntry('preferences', 'die');
  const [failed, setFailed] = React.useState(false);
  const update = patch => {
    setFailed(false);
    save({...settings, ...patch});
  };
  async function preview() {
    const play = dieSound(settings);
    if (play) setFailed(!await play());
  }
  const reset = en ? 'Reset colors' : 'Сбросить цвета';
  return (
    <fieldset className="die-options" disabled={disabled} aria-label={en?'Dice settings':'Настройки кубиков'}>
      <div className="die-presets">
        {diePresets.map(({en:name,ru,colors}) => (
          <button type="button" key={name}
            aria-pressed={Object.keys(colors).every(key=>settings[key] === colors[key])}
            onClick={()=>update(colors)}>
            <span aria-hidden="true" className="quick-dice-face" style={{
              '--die-body':colors.body, '--die-edge':colors.edge, '--die-ink':colors.ink
            }}>20</span>
            {en ? name : ru}
          </button>
        ))}
      </div>
      <div className="die-colors">
        {['body','edge','ink'].map((key,i)=><label key={key}>
          <input type="color" value={settings[key]} onChange={e=>update({[key]:e.target.value})}/>
          {(en?['Body','Edges','Numbers']:['Корпус','Грани','Цифры'])[i]}</label>)}
        <button type="button" onClick={()=>update(diePresets[0].colors)} title={reset} aria-label={reset}>
          <RotateCcw size={15}/>
        </button>
      </div>
      <label><input type="checkbox" checked={settings.animate} onChange={e=>update({animate:e.target.checked})}/>
        {en?'Animate':'Анимация'}</label>
      <label>{en?'Time':'Время'} <input type="range" min="600" max="3200" step="100" disabled={!settings.animate}
        value={settings.duration} onChange={e=>update({duration:+e.target.value})}/> {(settings.duration/1000).toFixed(1)} {en?'s':'с'}</label>
      <label><input type="checkbox" checked={!settings.muted && settings.volume>0}
        onChange={e=>update({muted:!e.target.checked, volume:settings.volume || defaultDie.volume})}/>
        {en?'Dice sound':'Звук броска'}</label>
      <label>{en?'Volume':'Громкость'} <input type="range" min="0" max="100" value={settings.volume}
        onChange={e=>update({volume:+e.target.value, muted:false})}/> {settings.volume}%</label>
      <button type="button" className="die-preview" disabled={settings.muted || !settings.volume} onClick={preview}>
        <Volume2 size={15}/>{en?'Test sound':'Проверить звук'}
      </button>
      {failed && <span role="alert">{en?'Could not play the recording':'Не удалось воспроизвести запись'}</span>}
    </fieldset>
  );
}
