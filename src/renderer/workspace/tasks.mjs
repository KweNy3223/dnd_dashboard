// Accept plain lines and pasted Markdown checklists. Keep punctuation inside a task.
export function parseTasks(text) {
  return text.split(/\r?\n/).flatMap(line => {
    const body = line.trim().replace(/^(?:[-*+•]|\d+[.)])\s+/, '');
    const mark = body.match(/^\[([ xX])\]\s*/);
    const label = body.slice(mark?.[0].length || 0).trim();
    if (!label) return [];
    return [{text:label, done:mark?.[1]?.toLowerCase() === 'x', important:false}];
  });
}

export function shownTasks(tasks, filter) {
  const priority = task => task.done ? 2 : task.important ? 0 : 1;
  return tasks.filter(task => {
    if (filter === 'priority') return task.important && !task.done;
    if (filter === 'done') return task.done;
    if (filter === 'open') return !task.done;
    return true;
  }).sort((a,b) => priority(a) - priority(b));
}
