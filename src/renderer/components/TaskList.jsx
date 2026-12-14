import React, { useRef, useState } from 'react';
import { Check, CheckCheck, ListChecks, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import BoardModule from './BoardModule.jsx';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { parseTasks, shownTasks } from '../workspace/tasks.mjs';

function TaskRow({ task, patch, remove }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const priority = t(task.important ? 'checklist.unmark' : 'checklist.mark');
  const label = key => t('checklist.' + key);
  if (editing) return (
    <li tabIndex={-1} data-board-row={task.id}>
      <form className="task-edit" onSubmit={event => {
        event.preventDefault();
        if (!draft.trim()) return;
        patch({text:draft.trim()});
        setEditing(false);
      }}>
        <input autoFocus onFocus={event => event.target.select()} aria-label={label('edit')} value={draft} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') setEditing(false);
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}/>
        <button className="workspace-icon-button" type="submit" disabled={!draft.trim()}
          title={label('save')} aria-label={label('save')}><Check size={16}/></button>
        <button className="workspace-icon-button" type="button" onClick={() => setEditing(false)}
          title={label('cancel')} aria-label={label('cancel')}><X size={16}/></button>
      </form>
    </li>
  );
  return (
    <li tabIndex={-1} data-board-row={task.id} className="task-row" data-done={task.done} data-important={task.important}>
      <label>
        <input type="checkbox" checked={task.done} onChange={event => patch({done:event.target.checked})}/>
        <span>{task.text}</span>
      </label>
      <div className="task-actions">
        <button className="workspace-icon-button task-star" type="button" aria-pressed={task.important}
          title={priority} aria-label={priority} onClick={() => patch({important:!task.important})}>
          <Star size={15} fill={task.important ? 'currentColor' : 'none'}/>
        </button>
        <button className="workspace-icon-button task-pencil" type="button" title={label('edit')} aria-label={label('edit')}
          onClick={() => {setDraft(task.text); setEditing(true);}}><Pencil size={14}/></button>
        <button className="workspace-icon-button delete-btn" type="button" title={label('remove')}
          aria-label={label('remove')} onClick={remove}><Trash2 size={14}/></button>
      </div>
    </li>
  );
}

export default function TaskList({ tasks, changeItems, title, setTitle, onClose, isPinned, setIsPinned,
  isMinimized, setIsMinimized, reveal, ...windowProps }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('all');
  React.useLayoutEffect(() => {
    if (reveal) setFilter('all');
  },[reveal]);
  const entry = useRef(null);
  const list = useRef(null);
  const completed = tasks.filter(task => task.done).length;
  const rows = shownTasks(tasks,filter);
  const status = completed + ' / ' + tasks.length;
  const name = title || t('modules.tasks');
  const label = key => t('checklist.'+key);
  const pending = parseTasks(draft);

  function add(event) {
    event.preventDefault();
    if (!pending.length) return;
    const batch = pending.map(item => ({ ...item, id:crypto.randomUUID() }));
    changeItems(items => [...items,...batch]);
    setDraft('');
    setFilter('all');
    entry.current.focus();
    requestAnimationFrame(() => list.current?.querySelector('[data-board-row="' + batch[0].id + '"]')
      ?.scrollIntoView({block:'nearest'}));
  }

  return (
    <BoardModule className="ds-tasks" {...{isPinned,isMinimized}} {...windowProps}>
      <ModuleHeader icon={ListChecks} title={name} summary={tasks.length ? status + ' · ' + name : name}
        rename={{label:label('title'),value:title,save:setTitle}}
        {...{isPinned,setIsPinned,isMinimized,setIsMinimized,onClose}}/>
      <div className={'tracker-body task-body' + (isMinimized ? ' collapsed' : '')} inert={isMinimized || undefined}>
        <form className="task-add" onSubmit={add}>
          <textarea rows={draft.includes('\n') ? 3 : 1} ref={entry} value={draft} onChange={event => setDraft(event.target.value)}
            aria-label={label('entry')} placeholder={label('entry')} title={label('hint')}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) add(event);
            }}/>
          <button type="submit" className="ds-primary" title={label('add')} aria-label={label('add')} disabled={!pending.length}>
            <Plus size={17}/>{pending.length > 1 && pending.length}
          </button>
        </form>
        {tasks.length > 0 && <div className="task-filters">
          {['all','open','done','priority'].map(key =>
            <button type="button" key={key} data-filter={key} title={label(key)} aria-label={label(key)}
              aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {key === 'priority' ? <Star size={15}/> : label(key)}
            </button>
          )}
        </div>}
        <ul className="task-list" ref={list}>
          {rows.map(task => <TaskRow key={task.id} task={task}
            patch={patch => changeItems(items => items.map(item => item.id === task.id ? {...item,...patch} : item))}
            remove={() => changeItems(items => items.filter(item => item.id !== task.id),'taskRemoved')}/>)}
        </ul>
        {!rows.length && <div className="task-empty">
          <ListChecks size={28}/>
          {!tasks.length ? <><b>{label('empty')}</b><small>{label('hint')}</small></> :
            filter === 'open' && completed === tasks.length ? label('complete') : label('noMatch')}
        </div>}
        {tasks.length > 0 && <div className="task-progress">
          <progress value={completed} max={tasks.length} aria-label={label('progress')}/>
          <span aria-live="polite">{status}</span>
          <button type="button" disabled={!completed} title={label('clear')} aria-label={label('clear')}
            onClick={() => {changeItems(items => items.filter(task => !task.done),'tasksCleared');setFilter('all');}}>
            <CheckCheck size={16}/><span>{label('clear')}</span>
          </button>
        </div>}
      </div>
    </BoardModule>
  );
}
