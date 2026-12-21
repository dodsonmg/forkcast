const fs=require('node:fs');
const baseline=require('./baseline.json');
const vision=require('./vision.json');
const rapid=require('./rapid.json');
const score=require('./score.cjs');
for(const [id,base] of Object.entries(baseline)){
 if(rapid[id]?.image!==base.image)throw Error('Stale RapidOCR image: '+id);
}
const data=require('./fixtures.json').map(f=>({
 ...f,...baseline[f.id],
 vision:{...vision[f.id],text:vision[f.id].parsed.text,fields:score(f,vision[f.id].parsed.text)},
 rapid:{text:rapid[f.id].text,fields:score(f,rapid[f.id].text)},
 src:'data:image/'+(f.file.endsWith('jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(f.file).toString('base64')
}));
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',fs.readFileSync('review.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
