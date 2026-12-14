import { useState } from 'react';
import { useWorkspace } from './WorkspaceContext.jsx';
import { SceneError } from './scene.mjs';

export function useWorkspaceFiles() {
  const { importScene, exportScene } = useWorkspace();
  const [fileError, setFileError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setFileError(null);
    setBusy(true);
    try {
      const result = await window.dashboardFiles.openScene();
      if (result?.error) setFileError(result.error);
      return result?.text !== undefined && await importScene(result.text);
    } catch (error) {
      setFileError(error instanceof SceneError ? error.code : 'fileReadFailed');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setFileError(null);
    setBusy(true);
    try {
      const result = await window.dashboardFiles.saveScene(exportScene());
      if (result?.error) setFileError(result.error);
      return result?.saved === true;
    } catch {
      setFileError('fileWriteFailed');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { load, save, busy, fileError, setFileError };
}
