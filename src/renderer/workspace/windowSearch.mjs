import { matchTerms } from './shortcuts.mjs';

function searchableRows(type, data) {
  switch (type) {
    case 'tasks': return (data.tasks || []).map(task => ({ id:task.id, text:task.text }));
    case 'initiative': return (data.participants || []).map((p, index) => ({
      id:p.id, text:[p.name, p.conditions].filter(Boolean).join(' · '), suffix:'#' + (index + 1)
    }));
    case 'effects': return (data.effects || []).map(e => ({
      id:e.id, text:[e.name,e.target].filter(Boolean).join(' · ')
    }));
    case 'counters': return (data.counters || []).map(c => ({
      id:c.id, text:[c.name, c.value + '/' + c.max].filter(Boolean).join(' · ')
    }));
    default: return [];
  }
}

// A title match opens the whole window. More specific queries jump to individual rows.
export function windowMatches(query, module, kind, roster = []) {
  const {type,data} = module;
  const title = ['notes','tasks','counters','timer'].includes(type) ? data.title : '';
  const terms = query.trim().split(/\s+/).filter(term => term && !matchTerms(term, kind, title));
  const rows = searchableRows(type, data);
  if (terms.length && rows.length) {
    return rows.filter(row => matchTerms(terms.join(' '),row.text)).map(row => ({
      rowId:row.id, text:[row.text, row.suffix, title].filter(Boolean).join(' · ')
    }));
  }
  let detail = '';
  if (type === 'notes') {
    const text = data.text || '';
    if (!matchTerms(query,kind,title,text)) return [];
    detail = text.trim().split('\n').find(line => !terms.length || terms.some(term => matchTerms(term,line))) || '';
  } else {
    if (type === 'bossTracker') {
      detail = roster.find(p => p.id === data.participantId)?.name || data.bossData?.name;
    } else if (type === 'dice') {
      detail = data.latestRoll?.details;
    } else {
      detail = rows.map(row => row.text).filter(Boolean).slice(0,4).join(' · ');
    }
    if (!matchTerms(query,kind,title,detail)) return [];
  }
  return [{text:[title,detail].filter(Boolean).join(' · ')}];
}
