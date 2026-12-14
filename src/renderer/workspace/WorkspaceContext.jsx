import {changeResult} from './generation.mjs';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { preview } from './restore.mjs';
import { readWorkspace } from './storage.mjs';
import { emptyWorkspace, parseScene, WORKSPACE_FORMAT } from './scene.mjs';

const WorkspaceContext = createContext(null);
const stored = {
  getItem: key => window.localStorage.getItem(key),
};

function resolve(value, previous) {
  return typeof value === 'function' ? value(previous) : value;
}

export function WorkspaceProvider({ children }) {
  const api = window.dashboardFiles;
  const en = useTranslation().language === 'en';
  const [workspace,setWorkspace] = useState(null);
  const [recovering,setRecovering] = useState(false);
  const [status,setStatus] = useState('saved');
  const [error,setError] = useState(null);
  const [boardRevision,setBoardRevision] = useState(0);
  const state = useRef({current:null,dirty:false,blocked:false}).current;
  const flush = useCallback(async () => {
    clearTimeout(state.timer);
    if (state.pending) await state.pending;
    if (state.blocked) return false;
    if (!state.dirty) return true;
    if (state.pending) return state.pending;
    state.pending = (async () => {
      while (state.dirty) {
        const value = state.current;
        setStatus('saving');
        const result = await api.writeWorkspace(value, false).catch(() => null);
        if (!result?.saved) {
          setError(result?.error || 'writeFailed');
          setStatus('failed');
          return false;
        }
        state.dirty = state.current !== value;
      }
      setError(null);
      setStatus('saved');
      return true;
    })().finally(() => { state.pending = null; });
    return state.pending;
  }, [api,state]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const result = await api.readWorkspace().catch(() => ({file:{error:true}}));
      if (cancelled) return;
      try {
        if (result.file) {
          state.current = parseScene(result.file.text);
          if (state.current.format !== WORKSPACE_FORMAT) throw Error();
        } else {
          const legacy = readWorkspace(stored);
          state.current = legacy.workspace;
          if (legacy.failed) throw Error();
          state.dirty = true;
          flush();
        }
      } catch {
        state.blocked = true;
        state.current = state.current?.format ? state.current : emptyWorkspace();
        setError('readFailed');
      }
      setWorkspace(state.current);
      if (state.blocked || result.interrupted) {
        setStatus(state.blocked ? 'failed' : 'saved');
        location.hash = '/settings';
        setRecovering(true);
      }
    }
    init();
    return () => {cancelled = true};
  }, [api,state,flush]);

  useEffect(() => api.onCloseRequest(async () => {
    if (state.restoring) return api.closeResponse(false);
    const ok = await flush();
    api.closeResponse(ok || !state.dirty || window.confirm(en ?
      'Changes could not be saved. Close and lose them?' : 'Изменения не сохранены. Закрыть и потерять их?'));
  }),[api,en,flush,state]);

  const updateWorkspace = useCallback((update, {resetBoard = false} = {}) => {
    if (state.restoring) return false;
    const next = update(state.current);
    if (next === state.current) return true;
    state.current = next;
    state.dirty = true;
    setWorkspace(next);
    if (!state.blocked) {
      setStatus('dirty');
      clearTimeout(state.timer);
      state.timer = setTimeout(flush, 450);
    }
    if (resetBoard) setBoardRevision(prev => prev+1);
    return true;
  }, [state,flush]);

  async function importScene(text) {
    const {summary, merge} = preview(text,en);
    if (state.restoring || !window.confirm(summary)) return false;
    state.restoring = true;
    try {
      if (!state.blocked && !(await flush())) return false;
      if (state.blocked && state.dirty && !window.confirm(en?'Discard unsaved recovery edits?':'Отменить несохранённые изменения режима восстановления?')) return false;
      const next = merge(state.current);
      setStatus('saving');
      const result = await api.writeWorkspace(next,true).catch(() => null);
      if (!result?.saved) {
        setStatus('failed');
        setError(state.blocked?'readFailed':result?.error || 'writeFailed');
        return false;
      }
      setRecovering(false);
      state.current = next;
      state.dirty = state.blocked = false;
      setWorkspace(next);
      setError(null);
      setStatus('saved');
      setBoardRevision(prev => prev+1);
      return true;
    } finally {state.restoring = false;}
  }
  const exportScene = () => JSON.stringify(state.current);
  if (!workspace) return null;
  return <WorkspaceContext.Provider value={{workspace,updateWorkspace,importScene,exportScene,error,boardRevision,status,flush,recovering,setRecovering}}>
    {children}
  </WorkspaceContext.Provider>;
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function useWorkspaceField(field) {
  const { workspace, updateWorkspace } = useWorkspace();
  const setField = useCallback(next => updateWorkspace(previous => ({
    ...previous, [field]: resolve(next, previous[field]),
  })), [field, updateWorkspace]);
  return [workspace[field], setField];
}

export function useWorkspaceEntry(field, key) {
  const { workspace, updateWorkspace } = useWorkspace();
  const setEntry = useCallback(next => updateWorkspace(previous => {
    const value = resolve(next, previous[field][key]);
    if (previous[field][key] === value) return previous;
    return { ...previous, [field]: { ...previous[field], [key]: value } };
  }), [field, key, updateWorkspace]);
  return [workspace[field][key], setEntry];
}

export function useActiveMaterial(kind, generate) {
  const {workspace,updateWorkspace}=useWorkspace();
  const saved=workspace.activeMaterials[kind];
  const setSaved=useCallback((item,mode)=>updateWorkspace(w=>changeResult(w,kind,item,mode)),[kind,updateWorkspace]);
  useEffect(() => {
    if (saved === null) setSaved(generate());
  }, [saved, setSaved, generate]);
  return [saved, setSaved];
}
