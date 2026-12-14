import {updateScene,activeSceneIn} from './campaigns.mjs';

export const fieldNames={
  name:'Название',fullName:'Имя',title:'Заголовок',occupation:'Занятие',alignment:'Мировоззрение',
  appearance:'Внешность',personality:'Характер',secret:'Тайна',voice:'Голос',raceName:'Раса',gender:'Пол',
  keeper:'Хозяин',merchant:'Торговец',patrons:'Посетители',rumor:'Слух',event:'Событие',atmosphere:'Атмосфера',
  client:'Заказчик',clientVibe:'Манера',goal:'Цель',twist:'Поворот',location:'Место',urgency:'Срок',reward:'Награда',
  rumors:'Слухи',size:'Размер',architecture:'Архитектура',sight:'Обстановка',sound:'Звуки',smell:'Запах',
  feature:'Особенность',hazard:'Опасность',treasure:'Находка',complication:'Осложнение',tactics:'Тактика',
  description:'Описание',trigger:'Условие',dilemma:'Дилемма',consequences:'Последствия',countermeasures:'Меры',
  coins:'Монеты',gemsAndArt:'Ценности',magicItems:'Магические предметы',typeLabel:'Вид добычи'
};
const extra={raceName:['raceId','raceIcon'],gender:['genderKey'],fullName:['surname','surname_en','surname_ru'],
  voice:['voiceIdx','quoteIdx'],appearance:['appIdx'],personality:['traitIdx'],secret:['secretIdx'],keeper:['keeperIdx'],merchant:['mIdx']};

export function recalc(item){
  if(!item.coins) return item;
  const {cp=0,sp=0,ep=0,gp=0,pp=0}=item.coins;
  const coinTotalGp=Math.round(cp/100+sp/10+ep/2+Number(gp)+pp*10);
  const gemsTotalGp=(item.gemsAndArt||[]).reduce((sum,g)=>sum+g.value*g.count,0);
  return {...item,coinTotalGp,gemsTotalGp,totalValueGp:coinTotalGp+gemsTotalGp};
}

export function transplant(base,source,keys) {
  const next={...base};
  for(const key of keys) {
    if(!Object.hasOwn(fieldNames,key) || source[key]===undefined || base[key]===undefined) continue;
    for(const k of [key,key+'_ru',key+'_en',...(extra[key]||[])]) {
      if(source[k]!==undefined) next[k]=source[k];
    }
  }
  return recalc(next);
}

export function changeResult(w,kind,item,mode='generate'){
  const current=w.activeMaterials[kind];
  const tools=w.tools||{};
  const next=current && mode==='generate'?transplant(item,current,tools.locks?.[kind]||[]):item;
  const past=tools.history?.[kind]||[];
  const history=current && mode!=='edit'?[current,...past].slice(0,20):past;
  return {...w,activeMaterials:{...w.activeMaterials,[kind]:next},
    tools:{...tools,history:{...tools.history,[kind]:history}}};
}

export function bundle(kind,item) {
  const {related=[],...material}=item;
  return [{kind,material},...related];
}

export function attachBundle(w,entries) {
  const active=activeSceneIn(w);
  if(!active) return w;
  const rows=entries.map(e=>({...e,id:crypto.randomUUID()}));
  const linked=rows.map((entry,i)=>({...entry,links:i?[rows[0].id]:rows.slice(1).map(a=>a.id)}));
  return {...w,campaigns:updateScene(w.campaigns,active.campaign.id,active.scene.id,s=>({...s,attachments:[...s.attachments,...linked]}))};
}

export function saveBundle(w,kind,item){
  const materials={...w.materials};
  for(const entry of [{kind,material:item},...(item.related||[])]) {
    const list=materials[entry.kind];
    materials[entry.kind]=[entry.material,...list.filter(a=>a.id!==entry.material.id)];
  }
  return {...w,materials};
}
