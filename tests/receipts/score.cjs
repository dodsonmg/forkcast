const norm=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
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
module.exports=score;
