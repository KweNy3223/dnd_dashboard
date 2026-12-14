const { app, BrowserWindow } = require('electron');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const fs = require('node:fs');

const profile = mkdtempSync(join(tmpdir(), 'dnd-startup-'));
app.setPath('userData', profile);
app.on('window-all-closed', event => event.preventDefault());
app.on('quit', () => {
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
});

app.whenReady().then(async () => {
  const { registerWorkspaceFiles } = await import('../src/main/workspaceFiles.mjs');
  const { pathToFileURL } = require('node:url');
  const renderer = pathToFileURL(join(__dirname, '../out/renderer/index.html')).href;

  const assert = require('node:assert/strict');
  const win = new BrowserWindow({ width:1280,height:880, show:false, webPreferences:{
    offscreen:true, preload:join(__dirname,'../out/preload/index.js'), backgroundThrottling:false
  }});
  registerWorkspaceFiles(win,renderer);
  win.webContents.on('console-message',(_,d)=>{if(d.level==='error')console.error(d.message)});
  const run = script=>win.webContents.executeJavaScript(script,true);
  const sleep = ms=>new Promise(r=>setTimeout(r,ms));
  await win.loadURL(renderer);
  await sleep(600);
  assert.ok(await run("!!document.querySelector('.main-board')"));
  const click=async selector=>{
    await run('document.querySelector('+JSON.stringify(selector)+').click()');
    await sleep(130);
  };
  const checkClassic = async () => {
    assert.equal(await run("getComputedStyle(document.querySelector('.app-container')).backgroundColor"), 'rgb(30, 31, 34)');
    assert.equal(await run("getComputedStyle(document.querySelector('.top-navbar')).backgroundColor"), 'rgb(17, 18, 20)');
    assert.equal(await run("document.querySelectorAll('.navbar-center .nav-tab').length"), 5);
  };
  const checkTrialLogo = async (width, height) => {
    await run("location.hash='/trials'");
    await sleep(250);
    const size = await run(`(() => {
      const logo = document.querySelector('.trials-nav-bar > div:first-child > :is(img, svg)');
      const rect = logo.getBoundingClientRect();
      return [rect.width, rect.height];
    })()`);
    assert.deepEqual(size, [width, height]);
    await run("location.hash='/settings'");
    await sleep(200);
  };
  await checkClassic();
  let audibleRolls = 0;
  win.webContents.on('audio-state-changed', event => {
    if (event.audible) audibleRolls++;
  });
  await click('.quick-dice-trigger');
  await click('[data-die="6"]');
  await sleep(2100);
  assert.equal(audibleRolls, 0, 'Dice should be silent by default');
  await click('.die-mute');
  await sleep(600);
  await win.loadURL(renderer);
  await sleep(600);
  await checkClassic();
  await click('.top-navbar .sidebar-toggle-btn');
  await sleep(220);
  assert.equal(await run("getComputedStyle(document.querySelector('.top-navbar')).webkitAppRegion"), 'no-drag');
  const closeRect = await run("document.querySelector('.sidebar-close-btn').getBoundingClientRect().toJSON()");
  for (const type of ['mouseDown','mouseUp']) {
    win.webContents.sendInputEvent({type,button:'left',clickCount:1,
      x:Math.round(closeRect.x+closeRect.width/2),y:Math.round(closeRect.y+closeRect.height/2)});
  }
  await sleep(300);
  assert.ok(await run("!document.querySelector('.app-sidebar.open')"));
  await click('.nav-tab[href="#/settings"]');
  await click('.ds-swatches button:last-child');
  assert.ok(await run("!!document.querySelector('[data-style=fantasy] .ds-rail')"));
  assert.equal(await run("getComputedStyle(document.querySelector('.ds-shell')).display"), 'grid');
  await run("location.hash='/'");
  await sleep(250);
  const checkAddButton = async open => {
    const metrics = await run(`(() => {
      const button = document.querySelector('.fab-button');
      const box = button.getBoundingClientRect();
      const icon = button.querySelector('svg').getBoundingClientRect();
      return [button.getAttribute('aria-expanded'), box.width, box.height,
        Math.abs(icon.left + icon.right - box.left - box.right),
        Math.abs(icon.top + icon.bottom - box.top - box.bottom)];
    })()`);
    assert.deepEqual(metrics.slice(0, 3), [String(open), 56, 56]);
    assert.ok(metrics[3] < 1 && metrics[4] < 1, 'Module icon must stay centered');
  };
  await checkAddButton(false);
  await click('.fab-button');
  await sleep(220);
  await checkAddButton(true);
  assert.equal(await run("document.activeElement.dataset.module"), 'initiative');
  await click('.fab-button');
  await checkTrialLogo(26, 28);
  await click('.ds-swatches button:first-child');
  await checkTrialLogo(22, 22);
  await checkClassic();
  await click('.nav-tab[href="#/"]');
  console.log('classic palette and navigation after theme switch OK');
  assert.equal(await run("document.querySelectorAll('.module-card,.trash-btn').length"),0);
  await run("document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',altKey:true,bubbles:true}))");
  await sleep(220);
  assert.equal(await run("document.querySelectorAll('.fab-menu button').length"),8);
  assert.equal(await run("document.activeElement.dataset.module"),'initiative');
  await run("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))");
  assert.equal(await run("document.activeElement.dataset.module"),'tasks');
  await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
  await sleep(100);
  assert.equal(await run("document.querySelector('.fab-button').getAttribute('aria-expanded')"),'false');
  await click('.fab-button');
  await click('.fab-menu [data-module=counters]');
  await click('.resource-add button');
  const remaining = () => run("document.querySelector('.resource-controls [role=slider]').getAttribute('aria-valuenow')");
  await click('.resource-controls button');
  assert.equal(await remaining(),'4');
  await click('.resource-refill');
  assert.equal(await remaining(),'5');
  assert.ok(await run("!!document.querySelector('.table-toast-action-btn')"));
  await click('.table-toast-action-btn');
  assert.equal(await remaining(),'4');
  await run("document.querySelector('.resource-scale').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}))");
  await sleep(120);
  assert.equal(await remaining(),'0');
  await run("document.querySelector('.resource-scale').dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))");
  await sleep(120);
  assert.equal(await remaining(),'5');
  await click('.ds-counters .tracker-header .delete-btn');
  await click('.table-toast-close-btn');
  console.log('counters and undo OK');
  for(const n of [1,2]){
    await click('.fab-button');
    await click('.fab-menu button:nth-child('+n+')');
  }
  assert.ok(await run("!!document.querySelector('.table-actions .trash-btn')"));
  for (const width of [1280,1024,1440]) {
    win.setSize(width,880);
    await sleep(350);
    const cards=await run("Array.from(document.querySelectorAll('.module-card'),el=>el.getBoundingClientRect().toJSON())");
    assert.equal(cards.length,2);
    for(const [index,a] of cards.entries()){
      assert.ok(a.left>=0 && a.right<=width);
      for(const b of cards.slice(index+1)) {
        assert.ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top);
      }
    }
  }
  const header=await run("document.querySelector('.ds-initiative .tracker-header').getBoundingClientRect().toJSON()");
  const pointer=(type,dx)=>win.webContents.sendInputEvent({type,button:'left',clickCount:1,
    x:Math.round(header.left+60+dx),y:Math.round(header.top+20)});
  pointer('mouseDown',0);
  pointer('mouseMove',56);
  pointer('mouseUp',56);
  await sleep(300);
  const x=()=>run("document.querySelector('.ds-initiative .tracker-header').getBoundingClientRect().left");
  assert.ok(await x()>header.left+30);
  await click('.ds-initiative .tracker-header button[aria-pressed]');
  const pinnedX=await x();
  pointer('mouseDown',56);
  pointer('mouseMove',100);
  pointer('mouseUp',100);
  await sleep(200);
  assert.equal(await x(),pinnedX);
  await click('.ds-initiative .tracker-header button[aria-pressed]');
  await click('.ds-initiative .sort-btn');
  assert.ok(await run("document.activeElement.matches('.ds-person input')"));
  await click('.ds-initiative .combat-participant:last-child .delete-btn');
  await run("document.querySelector('.ds-initiative .tracker-header h3').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))");
  await sleep(180);
  assert.ok(await run("!!document.querySelector('.ds-initiative.minimized')"));
  await click('.ds-initiative .tracker-header button[aria-expanded]');
  await click('.ds-dice .ds-primary');
  await sleep(2200);
  assert.ok(audibleRolls > 0, 'No audible output from dice module');
  audibleRolls = 0;
  await click('.ds-dice .tracker-header button[aria-expanded]');
  assert.ok(await run("document.querySelector('.ds-dice.minimized h3').textContent.includes('20')"));
  await run("document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK',ctrlKey:true,bubbles:true}))");
  await sleep(220);
  for (const key of ['ArrowDown','Enter']) {
    await run("document.querySelector('.quick-search input').dispatchEvent(new KeyboardEvent('keydown',{key:'"+key+"',bubbles:true,cancelable:true}))");
    await sleep(180);
  }
  assert.ok(await run("!!document.querySelector('.ds-dice.is-active:not(.minimized)')"));
  await click('.ds-dice .tracker-header .delete-btn');
  assert.equal(await run("document.querySelectorAll('.ds-dice').length"),0);
  await click('.table-toast-action-btn');
  await click('.ds-dice .tracker-header > button');
  assert.equal(await run("document.querySelectorAll('.ds-history > div').length"),1);
  for(let i=0;i<2;i++) await click('.module-card .tracker-header .delete-btn');
  await click('.table-toast-close-btn');
  win.setSize(1280,880);
  console.log('floating menu, drag, pin and dice history OK');
  await run("document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',altKey:true,bubbles:true,composed:true}))");
  await sleep(2200);
  assert.ok(await run("!!document.querySelector('[data-die=\"20\"][data-result]')"));
  assert.ok(audibleRolls > 0, 'No audible output from quick dice');
  await run("document.querySelector('.die-toolbar button').click()");
  await sleep(120);
  await click('.die-options input[type=checkbox]');
  await click('.die-presets button:nth-child(3)');
  audibleRolls = 0;
  await click('.die-preview');
  await sleep(1200);
  assert.ok(audibleRolls > 0, 'No audible output from preview');
  audibleRolls = 0;
  await click('.die-mute');
  assert.equal(await run("document.querySelector('.die-options input[type=range]:not(:disabled)').value"), '35');
  for (const n of [4,6,8,10,12,20,100]) {
    await run("document.querySelector('[data-die=\""+n+"\"]').click()");
    await sleep(60);
    assert.ok(await run("!!document.querySelector('[data-result]') && !document.querySelector('.quick-dice-roll-canvas')"));
  }
  await sleep(350);
  assert.ok(await run("document.querySelector('.die-options') && document.querySelectorAll('[data-die]')[6].offsetTop === document.querySelectorAll('[data-die]')[0].offsetTop"));
  require('fs').writeFileSync(join(require('os').tmpdir(),'dashboard-dice-test.png'),(await win.webContents.capturePage({x:0,y:win.getContentSize()[1]-410,width:510,height:410})).toPNG());
  assert.equal(audibleRolls, 0, 'Muted dice produced audio');
  console.log('dice, preview and mute audio output OK');
  await run("document.querySelector('#quick-dice-panel').hidePopover();location.hash='/settings'");
  await sleep(300);
  assert.ok(await run("!!document.querySelector('.recovery')"));
  assert.ok(await run("(async()=>!!(await window.dashboardFiles.readWorkspace()).file.text)()"));
  await run("location.hash='/campaigns'");
  await sleep(220);
  for (const name of ['Campaign','Scene']) {
    await run(`(()=>{
      const input=[...document.querySelectorAll('form.workspace-form-row input')][${name==='Campaign'?0:1}];
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'${name}');
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.form.requestSubmit();
    })()`);
    await sleep(180);
  }
  assert.ok(await run("!!document.querySelector('.scene-drag')"));
  await run("document.querySelectorAll('.adventure button')[1].click()");
  await sleep(750);
  assert.equal(await run("(async()=>JSON.parse((await window.dashboardFiles.readWorkspace()).file.text).campaigns.length)()"),2);
  console.log('storage, settings, Alt+D, campaigns OK');
  await run("document.querySelector('.scene-drag').closest('.workspace-panel').querySelector('select[aria-label]:nth-last-child(2) + button')?.click()");
  await sleep(220);
  await run("location.hash='/generators/tavern'");
  await sleep(500);
  await click('[data-tool=links]');
  await click('[data-owner]');
  await click('[data-quest]');
  await click('[data-save-group]');
  await click('[data-to-scene]');
  await click('[data-tool=fields]');
  await click('.gen-field button');
  await click('[data-tool=events]');
  await click('.generation-tools .workspace-form button');
  await sleep(800);
  const read=()=>run("(async()=>JSON.parse((await window.dashboardFiles.readWorkspace()).file.text))()");
  const w=await read();
  console.log('saved',w.materials.taverns.length,w.activeScene,await run("document.querySelector('.workspace-error')?.innerText"));
  assert.equal(w.materials.taverns[0].related.length,2);
  assert.equal(w.tools.locks.taverns[0],'name');
  assert.equal(w.campaigns[0].scenes[0].attachments.length,3);
  console.log('linked generation OK');
  await click('[data-tool=fields]');
  await click('.gen-buttons-group:not([hidden]) button.gen-main-btn');
  for(const route of ['npc','tavern','shops','quests','encounters','dungeon','loot']){
    await run("location.hash='/generators/"+route+"'");
    await sleep(220);
    await click('[data-tool=fields]');
    assert.ok(await run("!!document.querySelector('.gen-field')"));
    await click('.gen-field button:not(:disabled):last-child');
    await click('[data-tool=links]');
    const action=await run("document.querySelector('.generation-tools > .workspace-form-row:nth-child(2) button')?.textContent");
    if (action) await click('.generation-tools > .workspace-form-row:nth-child(2) button');
  }
  await sleep(800);
  const updated=await read();
  assert.ok(updated.tools.history.loots.length);
  assert.ok(updated.tools.history.encounters.length);
  console.log('all generators OK');
  await win.loadURL(renderer+'#/settings');
  await sleep(500);
  assert.equal((await read()).campaigns.length,2);
  const savedDie = (await read()).preferences.die;
  assert.equal(savedDie.animate,false);
  assert.equal(savedDie.muted,true);
  assert.equal(savedDie.body,'#0b453e');
  assert.ok(await run("document.querySelector('.dice-preferences .die-presets button:nth-child(3)').ariaPressed === 'true'"));
  await click('.recovery button');
  await run("window.confirm=msg=>{window.preview=msg;return false};void 0");
  await click('.recovery button:nth-of-type(2)');
  assert.ok(await run('window.preview.includes("v2")'));
  assert.equal((await read()).campaigns.length,2);
  await run("window.confirm=()=>true;void 0");
  await click('.recovery button:nth-of-type(2)');
  await sleep(350);
  assert.equal((await read()).campaigns.length,0);
  fs.writeFileSync(join(profile,'workspace.json'),Buffer.from([255,254,1]));
  await win.loadURL(renderer);
  await sleep(600);
  assert.ok(await run("!!document.querySelector('.recovery [role=alert]')"));
  await run("window.confirm=()=>true;void 0");
  await click('.recovery > button:nth-of-type(2)');
  await sleep(400);
  assert.equal((await read()).campaigns.length,2);
  assert.ok(fs.readdirSync(profile).some(n=>n.startsWith('damaged-')));
  console.log('reload, cancel, restore and recovery OK');
  await click('.settings-page .toggle-switch input');
  await run("const languageSelect=document.querySelector('.settings-page select');languageSelect.value='en';languageSelect.dispatchEvent(new Event('change',{bubbles:true}));void 0");
  await sleep(220);
  assert.ok(await run("!!document.querySelector('[data-theme=light]') && document.querySelector('.recovery').innerText.includes('Previous versions')"));
  await run("location.hash='/'");
  await sleep(250);
  const input=async (selector,value)=>{
    await run(`(()=>{
      const elem=document.querySelector(${JSON.stringify(selector)});
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(elem,${JSON.stringify(value)});
      elem.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await sleep(110);
  };
  await click('.fab-button');
  await click('.fab-menu [data-module=tasks]');
  await run("(()=>{const el=document.querySelector('.task-add textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,'- [ ] Bridge\\n- [x] Watch\\n- [ ] Castle');el.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await sleep(120);
  await click('.task-add button');
  assert.equal(await run("document.querySelectorAll('.task-row').length"),3);
  await click('.task-row:nth-child(2) .task-star');
  assert.equal(await run("document.querySelector('.task-row label span').textContent"),'Castle');
  await click('.task-progress button');
  assert.equal(await run("document.querySelectorAll('.task-row').length"),2);
  await click('.table-toast-action-btn');
  await click('[data-filter=done]');
  assert.equal(await run("document.querySelector('.task-row label span').textContent"),'Watch');
  await click('.ds-tasks .tracker-header button[aria-expanded]');
  await run("document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK',ctrlKey:true,bubbles:true}))");
  await sleep(220);
  await input('.quick-search input','Bridge');
  await click('.quick-search-result');
  await sleep(220);
  assert.ok(await run("document.activeElement.matches('.task-row') && document.activeElement.innerText.includes('Bridge')"));
  await click('.ds-tasks .tracker-header .delete-btn');
  await click('.table-toast-close-btn');
  console.log('tasks, priority, batch paste, undo and filtered search OK');
  await click('.fab-button');
  await click('.fab-menu [data-module=timer]');
  await click('.timer-time');
  await input('.timer-editor input','1:70');
  assert.ok(await run("document.querySelector('.timer-editor button[type=submit]').disabled"));
  await input('.timer-editor input','1:35');
  await click('.timer-editor button[type=submit]');
  await click('.ds-time .timer-presets button:last-child');
  await click('.timer-reset');
  assert.equal(await run("document.querySelector('.timer-time').textContent"),'01:35');
  await click('.ds-time .tracker-header .delete-btn');
  await click('.table-toast-close-btn');
  console.log('timer validation and reset OK');
  for (const number of [1,5,6]){
    await click('.fab-button');
    await click('.fab-menu button:nth-child('+number+')');
  }
  await input('.combat-participant input','Test');
  await click('.boss-participants summary');
  await click('.boss-participants li button');
  await input('.boss-hp-inputs input:last-of-type','40');
  await input('.boss-hp-inputs input:first-of-type','30');
  assert.equal(await run("document.querySelector('.hp-cell [role=meter]').getAttribute('aria-valuenow')"),'30');
  await input('.hp-cell input','15');
  assert.equal(await run("document.querySelector('.boss-hp-inputs input').value"),'15');
  await click('.boss-card .health-trigger');
  await input('.health-entry input','7');
  assert.equal(await run("document.querySelector('.health-preview div:last-child strong').innerText.trim()"),'8 / 40');
  await click('.health-dialog .ds-primary');
  assert.equal(await run("document.querySelector('.hp-cell input').value"),'8');
  await click('.table-toast-action-btn');
  assert.equal(await run("document.querySelector('.hp-cell input').value"),'15');
  await click('.ds-initiative .health-trigger');
  await click('.health-modes [data-action=heal]');
  await input('.health-entry input','100');
  await click('.health-dialog .ds-primary');
  assert.equal(await run("document.querySelector('.boss-hp-inputs input').value"),'40');
  await input('.combat-effect-fields input[list]','Test · #1');
  await input('.combat-participant input','Renamed');
  assert.equal(await run("document.querySelector('.combat-effect-fields input[list]').value"),'Renamed · #1');
  console.log('English, light theme, HP and effects OK');
  const closed = new Promise(resolve=>win.once('closed',resolve));
  win.close();
  await closed;
  assert.ok(fs.readFileSync(join(profile,"workspace.json"),"utf8").includes("Renamed · #1"));
  assert.ok(!fs.existsSync(join(profile,'workspace-open.lock')));
  console.log('close flush OK');
  app.quit();
}).catch(e=>{console.error(e); app.exit(1)});
setTimeout(()=>app.exit(2),75000);
