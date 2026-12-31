const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../city/ui/card-decks.js');
test('each physical deck contains sixteen separate card layers and a bottom anchor',()=>{
 for(const key of ['event','post']){
  const svg=C.stack(key,200,550,8);
  assert.equal((svg.match(/data-card-layer="/g)||[]).length,16);
  assert.match(svg,/data-card-bottom/);
  assert.match(svg,/data-card-top/);
 }
});
test('visible deck counts respect local and private online snapshots',()=>{
 const s={players:[{permits:['e-permit','p-pass']},{permits:[]}],card:{id:'e-grant',deck:'event'}};
 assert.equal(C.count(s,'event'),14);
 assert.equal(C.count(s,'post'),15);
 assert.equal(C.count({...s,decks:{event:['e-grant']}},'event'),1);
 assert.equal(C.count(null,'event'),16);
 assert.equal(C.count({...s,card:null},'event'),15);
});
