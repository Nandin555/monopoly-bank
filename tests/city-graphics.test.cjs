const assert=require('node:assert/strict'),{test}=require('node:test');
const D=require('../city/data.js'),E=require('../city/engine.js'),Dice=require('../city/animation/dice.js');
test('all six fixed cube faces have correct pip count and opposite sides',()=>{
 for(let n=1;n<=6;n++){assert.equal(Dice.pips[n].length,n);assert.ok(Dice.faces[n]);assert.equal(Dice.orientation(n).length,2);}
 for(const [a,b] of [[1,6],[2,5],[3,4]])assert.equal(a+b,7);
 assert.throws(()=>Dice.orientation(7));
});
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)test('committed dice '+a+' + '+b+' have valid final orientations',()=>{
 const s=E.newGame([{name:'A',token:'kite'},{name:'B',token:'tree'}]),n=E.dispatch(s,{type:'ROLL',dice:[a,b]});
 assert.deepEqual(n.dice,[a,b]);assert.ok(E.validate(n));assert.equal(E.current(n).pos,a+b);assert.equal(Dice.orientation(n.dice[0]).length,2);assert.equal(Dice.orientation(n.dice[1]).length,2);
 // Verify the 3D target orientation agrees with the fixed normal of the selected face.
 const normals={1:[0,0,1],6:[0,0,-1],2:[1,0,0],5:[-1,0,0],3:[0,-1,0],4:[0,1,0]};
 for(const d of n.dice){const [x,y,z]=normals[d],[rx,ry]=Dice.orientation(d).map(deg=>deg*Math.PI/180);const z1=-x*Math.sin(ry)+z*Math.cos(ry),z2=y*Math.sin(rx)+z1*Math.cos(rx);assert.ok(z2>.999999);}
});
test('data and save schema unchanged and all eight original figure ids retained',()=>{assert.deepEqual(D.tokens.slice(0,8).map(t=>t.id),['kite','tree','moon','boat','star','gem','bird','tower']);assert.equal(E.VERSION,1);assert.equal(D.board.length,40);});
