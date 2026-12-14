export const defaultDie = {body:'#253557',edge:'#8ab7fa',ink:'#ffffff',duration:1800,muted:true,volume:35,animate:true};
export function validDie(d) {
  return !!d && ['body','edge','ink'].every(key=>typeof d[key]==='string' && /^#[a-f0-9]{6}$/i.test(d[key])) &&
    Number.isFinite(d.duration) && d.duration>=600 && d.duration<=3200 &&
    (d.muted === undefined || typeof d.muted === 'boolean') &&
    Number.isFinite(d.volume) && d.volume>=0 && d.volume<=100 && typeof d.animate==='boolean';
}


export const diePresets = [
  ['Sapphire', 'Сапфир', '#253557', '#8ab7fa', '#ffffff'],
  ['Ember', 'Пламя', '#661c22', '#ff9659', '#fff4d5'],
  ['Jade', 'Нефрит', '#0b453e', '#5adab4', '#eafff5'],
  ['Amethyst', 'Аметист', '#40215d', '#cb99ff', '#fff5ff'],
  ['Obsidian', 'Обсидиан', '#211e25', '#e7bf80', '#ffe8ad'],
  ['Ivory', 'Кость', '#dabd8f', '#fff2d6', '#302016'],
].map(([en, ru, body, edge, ink]) => ({en, ru, colors:{body, edge, ink}}));
