import { parseScene } from './scene.mjs';
import { switchScene } from './campaigns.mjs';

export function preview(text, en) {
  const data = parseScene(text);
  const version = JSON.parse(text).version || 0;
  const scenes = data.campaigns?.flatMap(c => c.scenes) || [];
  const count = Object.values(data.materials || {}).flat().length;
  const summary = [
    en ? 'Backup v' + version : 'Резервная копия v' + version,
    version < 2 ? (en ? 'Existing campaigns will be kept' : 'Текущие кампании сохранятся') :
      (en ? 'Campaigns / scenes — ' : 'Кампании / сцены — ') + data.campaigns.length + ' / ' + scenes.length,
    (en ? 'Board modules — ' : 'Модули стола — ') + data.modules.length,
    (en ? 'Materials — ' : 'Материалы — ') + count,
    version === 0 ? (en ? 'Replace the standalone board?' : 'Заменить отдельный стол?') :
      version === 1 ? (en ? 'Replace board, materials and settings?' : 'Заменить стол, материалы и настройки?') :
      (en ? 'Replace the entire workspace?' : 'Заменить всё рабочее пространство?')
  ].join('\n');
  return { summary, merge: previous => {
    if (version >= 2) return data;
    const base = switchScene(previous, null);
    if (!version) return { ...base, modules: data.modules };
    return { ...base, modules: data.modules, materials: data.materials,
      activeMaterials: data.activeMaterials, preferences: {...base.preferences, ...data.preferences} };
  }};
}
