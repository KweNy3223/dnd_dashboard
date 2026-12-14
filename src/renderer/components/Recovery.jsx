import React, {useState} from 'react';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';

export function SaveStatus() {
  const {status,flush,error} = useWorkspace();
  const en = useTranslation().language === 'en';
  const labels = en ? {dirty:'Unsaved',saving:'Saving…',saved:'Saved',failed:'Save failed · Retry'} :
    {dirty:'Есть изменения',saving:'Сохранение…',saved:'Сохранено',failed:'Ошибка · Повторить'};
  return <button className="save-status" disabled={status==='saved' || status==='saving'} onClick={()=>{
    if (error==='readFailed') location.hash='/settings';
    else flush();
  }} role="status">{error==='readFailed' ? (en?'Recovery':'Восстановление') : labels[status]}</button>;
}

export function Recovery() {
  const {importScene,recovering,setRecovering,error} = useWorkspace();
  const en = useTranslation().language === 'en';
  const [files,setFiles] = useState([]);
  const [message,setMessage] = useState('');
  const fail = () => setMessage(en?'Cannot read backup':'Не удалось прочитать копию');
  async function list() {
    try {
      const names = await window.dashboardFiles.backups();
      setFiles(names);
      setMessage(names.length ? '' : en?'No backups yet':'Копий пока нет');
    } catch {fail()}
  }
  React.useEffect(()=>{if(recovering) list()},[recovering]);
  async function restore(name) {
    try {
      const file = await window.dashboardFiles.backup(name);
      if (await importScene(file.text)) {
        setFiles([]);
        setMessage(en?'Restored':'Восстановлено');
      }
    } catch {fail()}
  }
  return <section className="recovery">
    {recovering && <div className="workspace-panel" role="alert">
      {en?'Recovery mode. Check the last saved workspace or choose a previous version below.':
        'Режим восстановления. Проверьте последнее сохранение или выберите предыдущую версию ниже.'}
      {error!=='readFailed' && <button className="sort-btn" onClick={()=>setRecovering(false)}>{en?'Keep current':'Оставить текущую'}</button>}
    </div>}
    <button className="sort-btn" onClick={list}>{en?'Previous versions':'Предыдущие версии'}</button>
    <span role="status">{message}</span>
    {files.map(name=><button className="sort-btn" key={name} onClick={()=>restore(name)}>
      {new Date(Number(name.split('-')[1])).toLocaleString()} · {en?'Preview':'Просмотр'}
    </button>)}
  </section>;
}
