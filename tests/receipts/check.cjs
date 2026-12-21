const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {createWorker,PSM}=require('tesseract.js');
const {langPath}=require('@tesseract.js-data/eng');
const fixtures=require('./fixtures.json');
const record=process.argv.includes('--record');
const prior=record?{}:require('./baseline.json');
const score=require('./score.cjs');
const hash=data=>createHash('sha256').update(data).digest('hex');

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
