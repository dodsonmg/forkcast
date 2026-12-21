const test=require('node:test');
const assert=require('node:assert/strict');
const {request,metrics}=require('./vision.cjs');
const f=require('./fixtures.json')[0];
test('only the known image and fixed instructions enter the request',()=>{
 const req=request(f);
 assert.equal(req.store,false);
 assert.equal(req.input[0].content.length,2);
 assert.ok(!req.input[0].content[0].text.includes(f.total));
 assert.throws(()=>request({...f,file:'images/usd-01.png'}));
});
test('text hits alone cannot satisfy paired items or the printed total',()=>{
 const sample={items:[['Tea','1.50'],['Tea','1.50'],['Soup','8.00']],total:'11.00'};
 const parsed={text:'Tea 1.50 Tea 1.50 Soup 8.00 Total 11.00',items:[
  {name:'Tea',line_price:'1.50'},{name:'Soup',line_price:'1.50'}],total:'8.00'};
 const report=metrics(sample,parsed);
 assert.equal(report.textHits,7);
 assert.equal(report.pairs,1);
 assert.equal(report.totalCorrect,false);
 assert.equal(report.unmatchedRows,1);
});
test('frozen public predictions reproduce all benchmark scores',()=>{
 const vision=require('./vision.json')
 const fixtures=require('./fixtures.json')
 assert.equal(Object.keys(vision).length,fixtures.length)
 for(const fixture of fixtures){
  const r=vision[fixture.id]
  assert.deepEqual(metrics(fixture,r.parsed),r.summary)
 }
})
