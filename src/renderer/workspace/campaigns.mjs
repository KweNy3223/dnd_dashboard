import { DEFAULT_LAYOUTS } from './boardLayout.mjs';

export function updateCampaign(campaigns, id, update) {
  return campaigns.map(campaign => campaign.id === id ? update(campaign) : campaign);
}

export function updateScene(campaigns, campaignId, sceneId, update) {
  return updateCampaign(campaigns, campaignId, campaign => ({
    ...campaign,
    scenes: campaign.scenes.map(scene => scene.id === sceneId ? update(scene) : scene),
  }));
}

export function activeSceneIn(workspace) {
  if (!workspace.activeScene) return undefined;
  const { campaignId, sceneId } = workspace.activeScene;
  const campaign = workspace.campaigns.find(item => item.id === campaignId);
  const scene = campaign?.scenes.find(item => item.id === sceneId);
  return scene ? { campaign, scene } : undefined;
}

export function switchScene(workspace, target) {
  if (target?.campaignId === workspace.activeScene?.campaignId && target?.sceneId === workspace.activeScene?.sceneId) {
    return workspace;
  }
  const active = activeSceneIn(workspace);
  const destination = target ? activeSceneIn({ ...workspace, activeScene: target }) : undefined;
  if (target && !destination) return workspace;
  const campaigns = active
    ? updateScene(workspace.campaigns, active.campaign.id, active.scene.id, scene => ({ ...scene, modules: workspace.modules }))
    : workspace.campaigns;

  return {
    ...workspace,
    campaigns,
    activeScene: target,
    modules: destination?.scene.modules ?? workspace.standaloneModules,
    standaloneModules: active ? workspace.standaloneModules : workspace.modules,
  };
}

export function captureLayout(modules) {
  return modules.map(({ type, data }) => {
    const { x, y, width, height } = { ...DEFAULT_LAYOUTS[type], ...data.layout };
    return {
      type,
      data: { layout: data.layout ? { x, y, width, height, ...(data.layout.arranged ? {arranged:true} : {}) } : undefined, isPinned: Boolean(data.isPinned), isMinimized: Boolean(data.isMinimized) },
    };
  });
}

export function applyLayout(modules, slots, createModule) {
  const unmatched = [...modules];
  const arranged = slots.map(slot => {
    const index = unmatched.findIndex(module => module.type === slot.type);
    if (index < 0) {
      const module = createModule(slot.type);
      return { ...module, data: { ...module.data, ...slot.data, layout: slot.data.layout } };
    }
    const [module] = unmatched.splice(index, 1);
    return { ...module, data: { ...module.data, ...slot.data, layout: slot.data.layout } };
  });
  return [...arranged, ...unmatched];
}

export const MATERIAL_ROUTES = {
  npcs: '/generators/npc',
  quests: '/generators/quests',
  taverns: '/generators/tavern',
  shops: '/generators/shops',
  rooms: '/generators/dungeon',
  encounters: '/generators/encounters',
  loots: '/generators/loot',
};

export function materialTitle(kind, material, language) {
  const field = {
    npcs: 'fullName', taverns: 'name', shops: 'name', loots: 'typeLabel',
  }[kind] || 'title';
  return [material[field + '_' + language], material[field], material[field + '_en'], material[field + '_ru']]
    .find(value => typeof value === 'string' && value.trim()) || String(material.id);
}
