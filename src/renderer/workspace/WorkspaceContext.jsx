import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { readWorkspace, writeWorkspace } from './storage.mjs';
import { parseScene } from './scene.mjs';

const WorkspaceContext = createContext(null);
const stored = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function resolve(value, previous) {
  return typeof value === 'function' ? value(previous) : value;
}

export function WorkspaceProvider({ children }) {
  const [initial] = useState(() => readWorkspace(stored));
  const current = useRef(initial.workspace);
  const preserveStorage = useRef(initial.failed);
  const [workspace, setWorkspace] = useState(initial.workspace);
  const [error, setError] = useState(initial.failed ? 'readFailed' : null);
  const [boardRevision, setBoardRevision] = useState(0);

  const updateWorkspace = useCallback((update, { restore = false, resetBoard = false } = {}) => {
    const next = update(current.current);
    if (next === current.current && !restore) return true;
    if (!preserveStorage.current || restore) {
      try {
        writeWorkspace(stored, next);
        preserveStorage.current = false;
        setError(null);
      } catch {
        setError('writeFailed');
        if (restore) return false;
      }
    }
    current.current = next;
    setWorkspace(next);
    if (resetBoard) setBoardRevision(previous => previous + 1);
    return true;
  }, []);

  function importScene(text) {
    const scene = parseScene(text);
    return updateWorkspace(previous => ({ ...previous, ...scene }), { restore: true, resetBoard: true });
  }

  const exportScene = () => JSON.stringify(current.current, null, 2);

  return (
    <WorkspaceContext.Provider value={{ workspace, updateWorkspace, importScene, exportScene, error, boardRevision }}>
      {children}
    </WorkspaceContext.Provider>
  );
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
  const [saved, setSaved] = useWorkspaceEntry('activeMaterials', kind);
  useEffect(() => {
    if (saved === null) setSaved(generate());
  }, [saved, setSaved, generate]);
  return [saved, setSaved];
}
