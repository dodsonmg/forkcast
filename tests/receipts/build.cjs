const fs=require('node:fs');
const baseline=require('./baseline.json');
const data=require('./fixtures.json').map(f=>({
 ...f,...baseline[f.id],src:'data:image/'+(f.file.endsWith('jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(f.file).toString('base64')
}));
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',fs.readFileSync('review.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
