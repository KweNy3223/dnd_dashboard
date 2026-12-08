import { emptyWorkspace, MATERIAL_KEYS, normalizeModules, parseScene, validMaterial, WORKSPACE_FORMAT } from './scene.mjs';

export const STORAGE_KEY = 'dnd_workspace';

export function readWorkspace(storage) {
  let workspace = emptyWorkspace();
  let loaded = false;
  let failed = false;
  const read = (key, decode) => {
    try {
      const saved = storage.getItem(key);
      if (saved !== null) decode(saved);
    } catch {
      failed = true;
    }
  };

  read(STORAGE_KEY, saved => {
    const decoded = parseScene(saved);
    if (decoded.format !== WORKSPACE_FORMAT) throw new Error('Invalid workspace');
    workspace = decoded;
    loaded = true;
  });
  if (loaded) return { workspace, failed };

  read('dnd_table_modules', saved => {
    workspace.modules = normalizeModules(JSON.parse(saved), true);
  });
  for (const [kind, name] of Object.entries(MATERIAL_KEYS)) {
    read(`dnd_saved_${kind}`, saved => {
      const items = JSON.parse(saved);
      if (!Array.isArray(items)) throw new Error('Invalid material list');
      workspace.materials[kind] = items.filter(item => validMaterial(kind, item));
      if (workspace.materials[kind].length !== items.length) failed = true;
    });
    read(`dnd_active_${name}`, saved => {
      const item = JSON.parse(saved);
      if (item === null) return;
      if (!validMaterial(kind, item)) throw new Error('Invalid material');
      workspace.activeMaterials[kind] = item;
    });
  }
  return { workspace, failed };
}

export function writeWorkspace(storage, workspace) {
  storage.setItem(STORAGE_KEY, JSON.stringify(workspace));
}
