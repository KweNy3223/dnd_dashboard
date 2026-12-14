import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Compass, Dices, FileText, Hourglass, Layers, ListChecks, LayoutDashboard, Search, Skull, Sparkles, StickyNote, Swords, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { useWorkspace } from '../workspace/WorkspaceContext.jsx';
import { materialTitle } from '../workspace/campaigns.mjs';
import { matchTerms, SECTION_ROUTES } from '../workspace/shortcuts.mjs';
import { windowMatches } from '../workspace/windowSearch.mjs';
import { MODULE_TYPES } from '../workspace/scene.mjs';

const moduleIcons = { initiative: Swords, dice: Dices, notes: StickyNote, timer: Hourglass, effects: Sparkles, bossTracker: Skull, counters: Layers, tasks: ListChecks };
const initialTools = ['/', 'initiative', 'dice', 'notes', 'timer', '/generators'];

export default function QuickSearch({ onClose, onSection, onModule, onWindow, onMaterial }) {
  const { t, language } = useTranslation();
  const { workspace } = useWorkspace();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const dialog = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    input.current.focus();
    return () => node.close();
  }, []);

  const roster = workspace.modules.find(m => m.type === 'initiative')?.data.participants;
  const windows = workspace.modules.flatMap((module, index) => {
    const {id,type,data} = module;
    const kind = t('modules.' + type);
    const label = [kind, data.isMinimized && t('search.minimized')].filter(Boolean).join(' · ');
    return windowMatches(query,module,kind,roster).map(({text,rowId},hit) => ({
      id:'window:'+index+':'+hit, Icon:moduleIcons[type], title:text || kind+' #'+(index+1), label,
      run:()=>onWindow(id,rowId)
    }));
  });

  const tools = [
    ...Object.entries(SECTION_ROUTES).map(([id, path]) => ({
      id: path, Icon: id === 'table' ? LayoutDashboard : Compass, title: t('shortcuts.actions.' + id), run: () => onSection(path),
    })),
    ...MODULE_TYPES.map(type => ({
      id: type, Icon: moduleIcons[type], label: t('search.create'), title: t('modules.' + type), run: () => onModule(type),
    })),
  ].filter(item => matchTerms(query, item.title));

  const materials = Object.entries(workspace.materials).flatMap(([kind, entries]) => entries.flatMap(material => {
    const title = materialTitle(kind, material, language);
    const label = t('materials.' + kind);
    const searchable = [title, label, materialTitle(kind, material, 'en'), materialTitle(kind, material, 'ru')];
    if (!matchTerms(query, ...searchable)) return [];
    return [{ id: kind + ':' + material.id, Icon: FileText, title, label, run: () => onMaterial(kind, material) }];
  }));
  const isFiltering = Boolean(query.trim());
  const shownTools = isFiltering ? tools : initialTools.map(id => tools.find(item => item.id === id));
  const shownMaterials = isFiltering ? materials : materials.slice(0, 3);
  const rows = [...windows, ...shownTools, ...shownMaterials];
  const current = rows[selected] || rows[0];

  function move(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && current) {
      event.preventDefault();
      choose(current);
      return;
    }
    if (!rows.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = (rows.indexOf(current) + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    setSelected(next);
    dialog.current.querySelectorAll('.quick-search-result')[next]?.scrollIntoView({block:'nearest'});
  }

  function choose(action) {
    onClose();
    action.run();
  }

  function results(items, label) {
    return items.length > 0 && (
      <section>
        <h3>{label}</h3>
        <ul>
          {items.map(({ Icon, ...item }) => (
            <li key={item.id}>
              <button type="button" className="quick-search-result" title={item.title} aria-current={current?.id===item.id ? 'true' : undefined}
                onClick={() => choose(item)}>
                <Icon size={16} aria-hidden="true" />
                <span className="quick-search-title">{item.title}</span>
                {item.label && <span className="quick-search-kind">{item.label}</span>}
                <ArrowUpRight size={14} className="quick-search-arrow" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <dialog ref={dialog} className="quick-search" aria-label={t('shortcuts.actions.search')}
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <form className="quick-search-form" onSubmit={event => { event.preventDefault(); if (current) choose(current); }}>
        <Search size={20} aria-hidden="true" />
        <input ref={input} type="search" aria-label={t('shortcuts.actions.search')}
          placeholder={t('search.placeholder')} value={query} onKeyDown={move} onChange={event => {
            setQuery(event.target.value);
            setSelected(0);
            dialog.current.querySelector('.quick-search-results').scrollTop = 0;
          }} />
        <button type="button" className="workspace-icon-button" aria-label={t('common.close')} onClick={onClose}><X size={18} /></button>
      </form>
      <div className="quick-search-results">
        {results(windows, t('search.windows'))}
        {results(shownTools, t('search.tools'))}
        {results(shownMaterials, t('search.materials'))}
        {!current && <p className="workspace-muted" role="status">{t('search.empty')}</p>}
      </div>
    </dialog>
  );
}
