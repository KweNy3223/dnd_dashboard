import {MAX_TIMER_MS} from './timer.mjs';
import {defaultDie, validDie} from './dieStyle.mjs';
import { DEFAULT_SHORTCUTS, validShortcut } from './shortcuts.mjs';

export const LEGACY_MODULE_TYPES = {
  Инициатива: 'initiative',
  Кубики: 'dice',
  Заметки: 'notes',
  Таймер: 'timer',
  Эффекты: 'effects',
  Босс: 'bossTracker',
};

export const MODULE_TYPES = [...Object.values(LEGACY_MODULE_TYPES), 'counters', 'tasks'];

export const MATERIAL_KEYS = {
  npcs: 'npc',
  quests: 'quest',
  taverns: 'tavern',
  shops: 'shop',
  rooms: 'room',
  encounters: 'encounter',
  loots: 'loot',
};

export const FORMAT_VERSION = 2;
export const WORKSPACE_FORMAT = 'dnd-dashboard-workspace';

export class SceneError extends Error {
  constructor(code = 'invalidScene') {
    super(code);
    this.code = code;
  }
}

export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const isId = value => Number.isSafeInteger(value) || (typeof value === 'string' && value.length > 0);
const isString = value => typeof value === 'string';
const isNumeric = value => Number.isFinite(value) ||
  (isString(value) && (value === '' || (value.trim() !== '' && Number.isFinite(Number(value)))));
const isSize = value => (Number.isFinite(value) && value > 0) ||
  (isString(value) && /^\d+(\.\d+)?px$/.test(value) && parseFloat(value) > 0);
const optional = (value, check) => value === undefined || check(value);
const fields = (item, schema) => isRecord(item) &&
  Object.entries(schema).every(([key, check]) => optional(item[key], check));
const records = (items, check) => Array.isArray(items) && items.every(check);
const row = (item, schema) => fields(item, schema) && isId(item.id);

function validateModuleData(type, data) {
  if (!fields(data, {
    isPinned: value => typeof value === 'boolean',
    isMinimized: value => typeof value === 'boolean',
    layout: value => fields(value, { arranged: flag => typeof flag === 'boolean', x: Number.isFinite, y: Number.isFinite, width: isSize, height: isSize }),
  })) return false;
  switch (type) {
    case 'initiative':
      return optional(data.participants, items => records(items, item => row(item, {
        name: isString, init: isNumeric, ac: isNumeric, hp: isNumeric, maxHp: isNumeric, conditions: isString,
      }))) && optional(data.combat, combat => isRecord(combat) && isId(combat.activeId) &&
        Number.isSafeInteger(combat.round) && combat.round > 0 &&
        data.participants?.some(participant => participant.id === combat.activeId));
    case 'dice':
      return optional(data.history, items => records(items, item => row(item, { text: isString, time: isString }))) &&
        optional(data.latestRoll, item => item === null || (isRecord(item) && Number.isFinite(item.total) &&
          isString(item.details) && isString(item.dice) && typeof item.isCrit === 'boolean' && typeof item.isFail === 'boolean'));
    case 'notes':
      return optional(data.text, isString) && optional(data.title, isString);
    case 'timer':
      return optional(data.title,isString) &&
        optional(data.durationMs, n => Number.isSafeInteger(n) && n > 0 && n <= MAX_TIMER_MS) &&
        optional(data.timer, item => isRecord(item) && Number.isSafeInteger(item.remainingMs) && item.remainingMs >= 0 &&
        (item.deadline === null || (Number.isSafeInteger(item.deadline) && item.deadline >= 0)));
    case 'effects':
      return optional(data.effects, items => records(items, item => row(item, {
        name: isString, target: isString, targetId: isId, duration: isNumeric,
        expiresAtRound: value => Number.isSafeInteger(value) && value >= 1,
      })));
    case 'tasks':
      return optional(data.title, isString) && optional(data.tasks, items => records(items, item =>
        isRecord(item) && isId(item.id) && isString(item.text) && item.text.trim().length > 0 &&
        typeof item.done === 'boolean' && typeof item.important === 'boolean'
      ) && new Set(items.map(item => String(item.id))).size === items.length);
    case 'counters':
      if (!optional(data.title, isString)) return false;
      return optional(data.counters, items => records(items, item =>
        isRecord(item) && isId(item.id) && isString(item.name) &&
        Number.isSafeInteger(item.max) && item.max >= 1 && item.max <= 9999 &&
        Number.isSafeInteger(item.value) && item.value >= 0 && item.value <= item.max
      ) && new Set(items.map(item => String(item.id))).size === items.length);
    case 'bossTracker':
      return optional(data.participantId, isId) && optional(data.bossData, value => fields(value, {
        name: isString, currentHp: isNumeric, maxHp: isNumeric, legResistances: isNumeric, legActions: isNumeric,
      }));
    default:
      return true;
  }
}

export function normalizeModules(modules, legacy = false) {
  if (!Array.isArray(modules)) throw new SceneError();
  const ids = new Set();
  return modules.map(item => {
    if (!isRecord(item) || !isId(item.id) || ids.has(String(item.id))) throw new SceneError();
    const type = legacy && Object.hasOwn(LEGACY_MODULE_TYPES, item.name)
      ? LEGACY_MODULE_TYPES[item.name] : item.type;
    if (!MODULE_TYPES.includes(type) || !validateModuleData(type, item.data)) {
      throw new SceneError();
    }
    ids.add(String(item.id));
    const { name, ...module } = item;
    return { ...module, type };
  });
}

const isObjectList = value => records(value, isRecord);
const localized = (item, keys, check = value => value === null || isString(value)) =>
  fields(item, Object.fromEntries(keys.flatMap(key =>
    [key, key + '_en', key + '_ru'].map(field => [field, check]))));
const atmosphere = value => isString(value) || fields(value, { visual: isString, smell: isString, sound: isString });
const isMenu = value => fields(value, {
  food: item => fields(item, { dishes: isObjectList, signature: isRecord }),
  drinks: item => fields(item, { items: isObjectList, signature: isRecord }),
});
export function validMaterial(kind, item) {
  if (item?.related!==undefined && !records(item.related, r=>isRecord(r) && Object.hasOwn(MATERIAL_KEYS,r.kind) &&
    r.material?.related===undefined && validMaterial(r.kind,r.material))) return false;
  if (!isRecord(item) || !isId(item.id)) return false;
  const nameField = {
    npcs: 'fullName', taverns: 'name', shops: 'name', quests: 'title',
    rooms: 'title', encounters: 'title', loots: 'typeLabel',
  }[kind];
  if (!localized(item, [nameField]) ||
      ![nameField, nameField + '_ru', nameField + '_en'].some(key => isString(item[key]))) return false;
  switch (kind) {
    case 'npcs':
      return localized(item, ['raceName', 'gender', 'occupation', 'alignment', 'appearance', 'personality', 'secret']) &&
        fields(item, { raceIcon: isString, voice: value => localized(value, ['pitch', 'manner', 'quote', 'actingTip']) });
    case 'taverns':
      return isRecord(item.concept) && isRecord(item.region) && fields(item, {
        menu: isMenu, menu_ru: isMenu, menu_en: isMenu,
        rooms: isObjectList, rooms_ru: isObjectList, rooms_en: isObjectList,
      }) && localized(item, ['patrons', 'rumor', 'event']) &&
        localized(item, ['keeper'], isRecord) && localized(item, ['atmosphere'], atmosphere);
    case 'shops':
      return isRecord(item.type) && fields(item, { allGoods: isObjectList, goods: isObjectList, showcase: isObjectList }) &&
        localized(item, ['merchant', 'secretLot', 'security'], isRecord) && localized(item, ['rumor']) &&
        localized(item, ['atmosphere'], atmosphere);
    case 'quests':
      return localized(item, ['client', 'clientVibe', 'goal', 'twist', 'location', 'urgency', 'reward']) &&
        fields(item, { rumors: value => records(value, entry => localized(entry, ['text', 'label'])) });
    case 'rooms':
      return localized(item, ['themeLabel', 'size', 'architecture', 'sight', 'sound', 'smell', 'feature', 'hazard', 'treasure']);
    case 'encounters':
      return ['combat', 'event', 'hazard'].includes(item.type) &&
        fields(item, { roster: isObjectList, checks: isObjectList }) &&
        localized(item, ['typeLabel', 'biomeLabel', 'difficulty', 'hazardLevel']);
    case 'loots':
      return isRecord(item.coins) && Number.isFinite(item.coinTotalGp) &&
        fields(item, { gemsAndArt: isObjectList, magicItems: isObjectList }) && localized(item, ['tierLabel']);
    default:
      return true;
  }
}

function normalizeMaterials(value, active = false) {
  if (!isRecord(value) || Object.keys(value).some(key => !Object.hasOwn(MATERIAL_KEYS, key))) throw new SceneError();
  return Object.fromEntries(Object.keys(MATERIAL_KEYS).map(kind => {
    const items = Object.hasOwn(value, kind) ? value[kind] : active ? null : [];
    if (active ? items !== null && !validMaterial(kind, items) : !records(items, item => validMaterial(kind, item))) {
      throw new SceneError();
    }
    return [kind, items];
  }));
}

export function emptyWorkspace() {
  return {
    format: WORKSPACE_FORMAT,
    version: FORMAT_VERSION,
    modules: [],
    materials: normalizeMaterials({}),
    activeMaterials: normalizeMaterials({}, true),
    preferences: { isDarkTheme: true, snapToGrid: false },
    campaigns: [],
    activeScene: null,
    standaloneModules: [],
    layouts: [],
    shortcuts: { ...DEFAULT_SHORTCUTS },
  };
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseScene(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new SceneError('invalidJson');
  }
  if (Array.isArray(value)) return { modules: normalizeModules(value, true) };
  if (!isRecord(value) || value.format !== WORKSPACE_FORMAT || !Number.isInteger(value.version)) throw new SceneError();
  if (![1, FORMAT_VERSION].includes(value.version)) throw new SceneError('unsupportedVersion');
  const defaults = emptyWorkspace();
  if (!fields(value.preferences, {
    isDarkTheme: item => typeof item === 'boolean',
    interfaceStyle: item => ['classic','fantasy'].includes(item),
    die: validDie,
    snapToGrid: item => typeof item === 'boolean',
  })) throw new SceneError();
  const workspace = {
    ...defaults,
    modules: normalizeModules(value.modules),
    materials: normalizeMaterials(value.materials),
    activeMaterials: normalizeMaterials(value.activeMaterials ?? {}, true),
    preferences: {
      isDarkTheme: value.preferences.isDarkTheme ?? defaults.preferences.isDarkTheme,
      ...(value.preferences.interfaceStyle ? {interfaceStyle:value.preferences.interfaceStyle} : {}),
      ...(value.preferences.die ? {die:{muted:defaultDie.muted, ...value.preferences.die}} : {}),
      snapToGrid: value.preferences.snapToGrid ?? defaults.preferences.snapToGrid,
    },
  };
  if (value.version === 1) return workspace;
  if(value.tools!==undefined) {
    const tools=value.tools;
    const byKind=(groups,check)=>isRecord(groups) && Object.entries(groups).every(([kind,list])=>
      Object.hasOwn(MATERIAL_KEYS,kind) && records(list,x=>check(kind,x)));
    if(!fields(tools,{
      locks:groups=>byKind(groups,(_,x)=>isString(x)),
      history:groups=>byKind(groups,validMaterial),
      favorites:groups=>byKind(groups,validMaterial),
      tables:items=>records(items,item=>isRecord(item) && isId(item.id) && isString(item.name) &&
        records(item.rows,isString) && item.rows.length>0)
    })) throw new SceneError();
    workspace.tools=tools;
  }
  const shortcuts = value.shortcuts ?? {};
  if (!isRecord(shortcuts) || Object.entries(shortcuts).some(([key, shortcut]) =>
    !Object.hasOwn(DEFAULT_SHORTCUTS, key) || !validShortcut(shortcut))) throw new SceneError();
  const bindings = { ...DEFAULT_SHORTCUTS, ...shortcuts };
  // A workspace from before the menu shortcut may already use Alt+M.
  if (!Object.hasOwn(shortcuts, 'addModule') && Object.values(shortcuts).includes(bindings.addModule)) {
    bindings.addModule = null;
  }
  const assigned = Object.values(bindings).filter(Boolean);
  if (new Set(assigned).size !== assigned.length) throw new SceneError();
  return { ...workspace, ...normalizeCampaignData(value), shortcuts: bindings };
}

function collection(value, check) {
  if (!records(value, check) || new Set(value.map(item => String(item.id))).size !== value.length) throw new SceneError();
  return value;
}

function normalizeCampaignData(value) {
  const named = item => row(item, { name: isString }) && Boolean(item.name?.trim());
  const positive = n => Number.isSafeInteger(n) && n>0;
  const campaignValid=c=>named(c) && fields(c,{
    day:positive, calendarName:isString,
    heroes:items=>records(items,h=>named(h) && isString(h.details)),
    timeline:items=>records(items,e=>isRecord(e) && isId(e.id) && positive(e.day) && isString(e.text))
  });
  const campaigns = collection(value.campaigns, campaignValid).map(campaign => ({
    ...campaign,
    scenes: collection(campaign.scenes, s=>named(s) && fields(s,{folder:isString,chapter:isString})).map(scene => ({
      ...scene,
      modules: normalizeModules(scene.modules),
      attachments: collection(scene.attachments, attachment => {
        if (!fields(attachment,{title:isString,links:ids=>records(ids,isId),status:s=>['new','active','done','failed'].includes(s)}) || !isId(attachment.id)) return false;
        if (attachment.kind === 'notes') return isString(attachment.text);
        return Object.hasOwn(MATERIAL_KEYS, attachment.kind) && validMaterial(attachment.kind, attachment.material);
      }),
    })),
    journal: collection(campaign.journal, entry => row(entry, {
      date: validDate,
      summary: isString,
      events: isString,
    }) && isString(entry.date) && isString(entry.summary) && isString(entry.events)),
  }));
  const activeScene = value.activeScene;
  if (activeScene !== null && (!isRecord(activeScene) ||
      !campaigns.find(campaign => campaign.id === activeScene.campaignId)?.scenes.some(scene => scene.id === activeScene.sceneId))) {
    throw new SceneError();
  }
  const layouts = collection(value.layouts, item => named(item) && typeof item.snapToGrid === 'boolean' &&
    records(item.slots, slot => isRecord(slot) && MODULE_TYPES.includes(slot.type) &&
      validateModuleData(slot.type, slot.data)));

  return { campaigns, activeScene, layouts, standaloneModules: normalizeModules(value.standaloneModules) };
}
