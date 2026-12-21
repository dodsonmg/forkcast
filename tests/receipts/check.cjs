const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {createWorker,PSM}=require('tesseract.js');
const {langPath}=require('@tesseract.js-data/eng');
const fixtures=require('./fixtures.json');
const record=process.argv.includes('--record');
const prior=record?{}:require('./baseline.json');
const norm=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const hash=data=>createHash('sha256').update(data).digest('hex');

// Check presence, not semantic extraction. One occurrence per repeated item.
function score(f,text){
 const numbers=text.match(/-?\d+(?:[.,]\d+)*/g)||[];
 let names=' '+norm(text)+' ';
 const fields={};
 function amount(key,expected){
  const value=expected.replace(/[^\d.,-]+/g,'').replace(/^\./,'');
  const index=numbers.indexOf(value);
  fields[key]={expected,found:index>=0};
  if(index>=0)numbers.splice(index,1);
 }
 amount('Total',f.total);
 f.items.forEach(([name,price],i)=>{
  const needle=' '+norm(name)+' ';
  fields['Item '+(i+1)]={expected:name,found:names.includes(needle)};
  names=names.replace(needle,' ');
  amount('Price '+(i+1),price);
 });
 for(const [key,price] of f.charges||[])amount(key,price);
 return fields;
}
async function main(){
 const worker=await createWorker('eng',1,{langPath,cacheMethod:'none'});
 const results={};
 let failures=0;
 try{
  await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK});
  for(const f of fixtures){
   const image=fs.readFileSync(f.file);
   const {data:{text}}=await worker.recognize(image);
   const fields=score(f,text);
   const entry={image:hash(image),reference:hash(JSON.stringify(f)),text,fields};
   results[f.id]=entry;
   const found=Object.values(fields).filter(v=>v.found).length;
   console.log(f.id,found+'/'+Object.keys(fields).length,fields.Total.found?'total seen':'total missed');
   if(record)continue;
   const old=prior[f.id];
   if(!old||old.image!==entry.image||old.reference!==entry.reference){console.error(f.id,'changed input'); failures++;continue}
   for(const [key,{found}] of Object.entries(old.fields)){
    if(found&&!fields[key]?.found){console.error(f.id,'lost',key);failures++}
   }
   if(text!==old.text)console.log(f.id,'raw OCR changed');
  }
 }finally{await worker.terminate()}
 if(record)fs.writeFileSync('baseline.json',JSON.stringify(results,null,2)+'\n');
 else if(failures||Object.keys(prior).length!==fixtures.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
