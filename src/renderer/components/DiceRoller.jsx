import React,{useState,useEffect,useRef} from 'react';
import {Dices,Triangle,Square,Diamond,Pentagon,Hexagon,Octagon,Minus,Plus,Clock3,Trash2} from 'lucide-react';
import BoardModule from './BoardModule.jsx';
import ModuleHeader from './ModuleHeader.jsx';
import {Emblem} from './BoardArt.jsx';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {DICE_SIDES,diceResult} from '../workspace/dice.mjs';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import {dieSound} from '../workspace/diceAudio.js';
import {defaultDie} from '../workspace/dieStyle.mjs';
import {animateQuickDie} from './quickDiceAnimation.js';

const faces=[Triangle,Square,Diamond,Pentagon,Hexagon,Octagon,Dices];

export default function DiceRoller({onClose,history,setHistory,latestRoll,recordRoll,isPinned,setIsPinned,isMinimized,setIsMinimized,snapToGrid,front,onActivate,layout,setLayout}){
  const {t,language}=useTranslation();
  const en=language==='en';
  const {preferences}=useWorkspace().workspace;
  const [quantity,setQuantity]=useState(1);
  const [modifier,setModifier]=useState(0);
  const [sides,setSides]=useState(20);
  const [log,showLog]=useState(false);
  const [flight,animate]=useState(null);
  const canvas=useRef(null),origin=useRef(null);
  useEffect(()=>{
    if(!flight)return;
    if(isMinimized){animate(null);return;}
    return animateQuickDie(canvas.current,{...flight,origin:origin.current},()=>animate(null));
  },[flight,isMinimized]);

  function roll(){
    if(flight)return;
    const result=diceResult(sides,quantity,modifier);
    recordRoll(result);
    const settings=preferences.die || defaultDie;
    const sound=dieSound(settings, quantity);
    const {total,isCrit,isFail}=result.latestRoll;
    if(quantity===1 && settings.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      animate({sides,settings,sound,value:total-modifier,outcome:isCrit?'critical':isFail?'failure':undefined});
    }else sound?.();
  }
  function stepper(key,value,set,min){
    const label=t('modules.dice.'+key);
    return <div>{label}<div className="ds-step">
      <button aria-label={label+' −'} disabled={value<=min} onClick={()=>set(value-1)}><Minus size={14}/></button>
      <strong>{key==='modifier' && value>0?'+':''}{value}</strong>
      <button aria-label={label+' +'} onClick={()=>set(value+1)}><Plus size={14}/></button>
    </div></div>;
  }
  const formula=quantity+'d'+sides+(modifier?(modifier>0?' + ':' − ')+Math.abs(modifier):'');
  return <BoardModule className="ds-dice" {...{layout,setLayout,snapToGrid,isPinned,isMinimized,front,onActivate}}>
    <ModuleHeader icon={Dices} title={t('modules.dice.title')}
        summary={latestRoll?.details}
        {...{isPinned, isMinimized, setIsPinned, setIsMinimized, onClose}}><button disabled={!!flight} aria-pressed={log} title={en?'Roll history':'История бросков'} onClick={()=>showLog(!log)}><Clock3 size={16}/></button></ModuleHeader>
    <div className={'ds-roll-body tracker-body'+(isMinimized?' collapsed':'')} inert={isMinimized||undefined}>
      {log ? <>
        <div className="ds-history">{history.length===0 && (en?'No rolls yet':'Бросков пока нет')}
          {history.map(row=><div key={row.id}><span>{row.text}</span><small>{row.time}</small></div>)}
        </div>
        <button className="ds-control" onClick={()=>setHistory([])}><Trash2 size={16}/>{t('modules.dice.clearHistory')}</button>
        <button className="ds-primary" onClick={()=>showLog(false)}>{t('modules.dice.title')}</button>
      </>:<>
        <div className="ds-pool">{DICE_SIDES.map((n,i)=>{
          const Icon=faces[i];
          return <button key={n} disabled={!!flight} aria-pressed={sides===n} onClick={()=>setSides(n)}><Icon size={17}/>d{n}</button>;
        })}</div>
        <div className="ds-orbit" data-outcome={latestRoll?.isCrit?'crit':latestRoll?.isFail?'fail':''}>
          <div className="ds-origin" ref={origin}>{!flight&&<Emblem value={latestRoll?String(latestRoll.total):'–'}/>}</div>
          {flight&&<canvas ref={canvas}/>}
        </div>
        <div className="ds-last" role="status" title={latestRoll?.details}>{flight?'…':latestRoll?.details||t('modules.dice.prompt')}</div>
        <div className="ds-steppers">{stepper('quantity',quantity,setQuantity,1)}{stepper('modifier',modifier,setModifier,-Infinity)}</div>
        <button className="ds-primary" disabled={!!flight} onClick={roll}><Dices size={18}/>{t('quickDice.roll',{dice:formula})}</button>
      </>}
    </div>
  </BoardModule>;
}
