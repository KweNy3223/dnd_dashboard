export const DEFAULT_LAYOUTS = {
  initiative: { x: 100, y: 100, width: 360, height: 450, minWidth: 310, minHeight: 200 },
  dice: { x: 50, y: 50, width: 320, height: 460, minWidth: 250, minHeight: 150 },
  notes: { x: 200, y: 200, width: 350, height: 350, minWidth: 250, minHeight: 150 },
  timer: { x: 150, y: 150, width: 300, height: 260, minWidth: 280, minHeight: 220 },
  effects: { x: 200, y: 200, width: 380, height: 300, minWidth: 320, minHeight: 200 },
  tasks: { x: 80, y: 80, width: 410, height: 428, minWidth: 305, minHeight: 275 },
  counters: { x: 120, y: 80, width: 390, height: 430, minWidth: 300, minHeight: 236 },
  bossTracker: { x: 300, y: 100, width: 380, height: 400, minWidth: 320, minHeight: 346 },
};

function fitSize(value, minimum, available) {
  return Math.min(available, Math.max(minimum, parseFloat(value)));
}

export function dragCardPosition(start, dx, dy, limits, grid) {
  const move = (position, delta, limit) => Math.max(0, Math.min(limit, position + Math.round(delta / grid) * grid));
  return { x: move(start.x, dx, limits.x), y: move(start.y, dy, limits.y) };
}

export function visibleLayout(type, saved, viewport, minimized) {
  const { x, y, width, height, minWidth, minHeight } = { ...DEFAULT_LAYOUTS[type], ...saved };
  if (!viewport.width || !viewport.height) return { x, y, width, height, minWidth, minHeight };
  const fittedWidth = fitSize(width, minWidth, viewport.width);
  const fittedHeight = fitSize(height, minHeight, viewport.height);
  return {
    x: Math.max(0, Math.min(x, viewport.width - fittedWidth)),
    y: Math.max(0, Math.min(y, viewport.height - (minimized ? 68 : fittedHeight))),
    width: fittedWidth,
    height: fittedHeight,
    minWidth: Math.min(minWidth, viewport.width),
    minHeight: Math.min(minHeight, viewport.height),
  };
}

// Only choose a starting position for the new window. Existing cards stay put.
export function initialLayout(type, modules, viewport) {
  const {x,y,width,height} = visibleLayout(type, undefined, viewport, false);
  const preferred = {x,y,width,height};
  const cards = modules.map(({type,data}) => {
    const rect = visibleLayout(type,data.layout,viewport,data.isMinimized);
    return data.isMinimized ? {...rect,height:68} : rect;
  });
  const gap = 12;
  const right = viewport.width - width;
  const bottom = viewport.height - height;
  const xs = new Set([x, gap]);
  const ys = new Set([y, gap]);
  // Include edges on both sides. A card may fit above or to the left of a manually placed one.
  for (const card of cards) {
    xs.add(card.x + card.width + gap).add(card.x - width - gap);
    ys.add(card.y + card.height + gap).add(card.y - height - gap);
    ys.add(card.y + 52);
  }

  xs.add(right-gap).add(0).add(right);
  ys.add(bottom-gap).add(0).add(bottom);

  // On crowded boards prefer leaving the header usable over covering the entire window.
  const controls = {x:viewport.width - 100, y:viewport.height - 220,width:100,height:220};
  const overlap = (left, top, rect, h = rect.height) =>
    Math.max(0, Math.min(left+width, rect.x+rect.width) - Math.max(left,rect.x)) *
    Math.max(0, Math.min(top+height, rect.y+h) - Math.max(top,rect.y));

  let best = preferred;
  let bestScore = Infinity;
  for (const top of ys) {
    if (top < 0 || top > bottom) continue;
    for (const left of xs) {
      if (left < 0 || left > right) continue;
      let score = overlap(left,top,controls) * 10;
      let clear = !score;
      for (const card of cards) {
        if (left+width+gap <= card.x || card.x+card.width+gap <= left ||
            top+height+gap <= card.y || card.y+card.height+gap <= top) continue;
        clear = false;
        score += overlap(left,top,card) + 10 * overlap(left,top,card,Math.min(52,card.height));
        if (score >= bestScore) break;
      }
      if (clear) return {x:left,y:top,width,height};
      if (score < bestScore) {
        best = {x:left,y:top,width,height};
        bestScore = score;
      }
    }
  }
  return best;
}

const GAP = 12;
const COLLAPSED = 68;
const ACTIONS = 104;

function intersects(a, b) {
  return a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP &&
    a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;
}

// Keep the original module order (initiative and effects can be linked by order).
// Only the visual slots are sorted, so tall windows can share a row.
export function arrangeModules(modules, viewport, {classic = true, scene = false} = {}) {
  const top = scene ? 48 : GAP;
  const available = Math.max(320, viewport.width - ACTIONS - GAP);
  const existing = boardExtent(modules, viewport, classic);
  const pinned = [];
  const cards = [];
  for (const item of modules) {
    const {type, data} = item;
    if (data.isPinned) {
      const box = visibleLayout(type, data.layout, data.layout?.arranged ? existing : viewport, data.isMinimized);
      pinned.push({...box, height:data.isMinimized ? COLLAPSED : box.height});
    } else {
      const defaults = DEFAULT_LAYOUTS[type];
      cards.push({item, minWidth:defaults.minWidth,
        minHeight:data.isMinimized ? COLLAPSED : Math.max(defaults.minHeight, type === 'dice' ? 320 : 0),
        preferred:data.isMinimized ? COLLAPSED : defaults.height});
    }
  }
  if (!cards.length) return modules;
  pinned.sort((a,b)=>a.y-b.y);
  cards.sort((a,b) => b.minHeight - a.minHeight || b.preferred - a.preferred);
  const minimum = cards.reduce((size,card) => Math.max(size,card.minWidth), 0);
  const limit = Math.min(cards.length, Math.floor((available + GAP) / (minimum + GAP)));
  let best;
  for (let columns = 1; columns <= limit; columns++) {
    const width = Math.min(540, Math.floor((available + GAP) / columns) - GAP);
    const rows = [];
    for (let i=0; i<cards.length; i+=columns) {
      const row = cards.slice(i,i+columns);
      rows.push({row, min:row[0].minHeight, preferred:Math.max(...row.map(c=>c.preferred))});
    }
    const room = viewport.height - top - GAP * rows.length - (classic ? 72 : 0);
    const base = rows.reduce((sum,r)=>sum+r.min,0);
    const extra = rows.reduce((sum,r)=>sum+r.preferred-r.min,0);
    // Once scrolling is necessary, keep the controls usable instead of squeezing every row.
    const ratio = room < base ? 0.8 : Math.min(1, (room-base) / (extra || 1));
    const slots = new Map();
    const bottoms = Array(columns).fill(top);
    for (const {row,min,preferred} of rows) {
      const height = min + Math.floor((preferred-min)*ratio);
      row.forEach(({item}, column) => {
        const box = {x:GAP+column*(width+GAP),y:bottoms[column],width,
          height:item.data.isMinimized ? COLLAPSED : height};
        for (const block of pinned) {
          if (intersects(box,block)) box.y = block.y + block.height + GAP;
        }
        bottoms[column] = box.y + box.height + GAP;
        if (item.data.isMinimized) box.height = visibleLayout(item.type,item.data.layout,viewport,true).height;
        slots.set(item.id, {...box, arranged:true});
      });
    }
    const overflow = Math.max(0, Math.max(...bottoms) + (classic ? 72 : 0) - viewport.height);
    const score = overflow*10 + Math.abs(width-400) + (1-ratio)*180;
    if (!best || score < best.score) best = {slots, score};
  }
  return modules.map(item => best.slots.has(item.id)
    ? {...item, data:{...item.data, layout:best.slots.get(item.id)}} : item);
}

// Keep outlying slots reachable instead of clamping them onto the last visible row.
export function boardExtent(modules, viewport, classic) {
  let {width, height} = viewport;
  for (const {data} of modules) {
    const box = data.layout;
    if (!box?.arranged) continue;
    width = Math.max(width, box.x + parseFloat(box.width) + ACTIONS - 16);
    height = Math.max(height, box.y + (data.isMinimized ? COLLAPSED : parseFloat(box.height)) + GAP + (classic ? 72 : 0));
  }
  return {width,height};
}
