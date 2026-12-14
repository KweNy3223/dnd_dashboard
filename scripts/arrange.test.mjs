import test from 'node:test';
import assert from 'node:assert/strict';
import {arrangeModules, boardExtent, DEFAULT_LAYOUTS, visibleLayout} from '../src/renderer/workspace/boardLayout.mjs';
import {captureLayout} from '../src/renderer/workspace/campaigns.mjs';
import {emptyWorkspace, parseScene} from '../src/renderer/workspace/scene.mjs';

const types = Object.keys(DEFAULT_LAYOUTS);
const cards = count => Array.from({length:count}, (_, id) => ({
  id, type:types[id % types.length], data:{isMinimized:id % 9 === 8},
}));

function checkSlots(list, viewport, classic) {
  const extent = boardExtent(list, viewport, classic);
  const boxes = list.map(({type,data}) => {
    const box = visibleLayout(type,data.layout,data.layout?.arranged ? extent : viewport,data.isMinimized);
    if (data.isMinimized) box.height = 68;
    assert.ok(box.width >= DEFAULT_LAYOUTS[type].minWidth);
    assert.ok(box.x >= 0 && box.x + box.width <= extent.width);
    assert.ok(box.y >= 0 && box.y + box.height <= extent.height);
    return box;
  });
  for (const [i,a] of boxes.entries()) {
    for (const b of boxes.slice(i+1)) {
      assert.ok(a.x+a.width <= b.x || b.x+b.width <= a.x ||
        a.y+a.height <= b.y || b.y+b.height <= a.y);
    }
  }
}

test('arrangement keeps every module accessible and preserves data and ordering', () => {
  for (const classic of [true,false]) {
    for (const [width,height] of [[810,620],[1280,818],[1920,1018]]) {
      const viewport = {width,height};
      for (const count of [1,2,5,8,11,26]) {
        const original = cards(count);
        const arranged = arrangeModules(original,viewport,{classic,scene:true});
        checkSlots(arranged,viewport,classic);
        assert.deepEqual(arranged.map(m=>m.id),original.map(m=>m.id));
        assert.deepEqual(original,cards(count));
        assert.deepEqual(arrangeModules(arranged,viewport,{classic,scene:true}),arranged);
      }
    }
  }
});

test('pinned card remains fixed and saved slots preserve overflow rows', () => {
  const viewport = {width:1024,height:638};
  const list = cards(12);
  list[0].data = {isPinned:true,layout:{x:60,y:120,width:390,height:320}};
  const arranged = arrangeModules(list,viewport);
  assert.equal(arranged[0],list[0]);
  checkSlots(arranged,viewport,true);
  assert.ok(boardExtent(arranged,viewport,true).height > viewport.height);
  const loaded = parseScene(JSON.stringify({...emptyWorkspace(),modules:arranged}));
  checkSlots(loaded.modules,viewport,true);
  assert.equal(captureLayout(loaded.modules).at(-1).data.layout.arranged,true);
});
