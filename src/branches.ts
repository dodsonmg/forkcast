// Keep one readable poll label for old clients, manual entry and shared summaries.
export const separator=' · '
export const labelLimit=100
export function branchParts(label:string,linked:boolean){
 const i=linked?label.indexOf(separator):-1
 return i<0?{name:label,branch:''}:{name:label.slice(0,i),branch:label.slice(i+separator.length)}
}
export function branchLabel(name:string,branch:string){
 return branch.trimStart()?name+separator+branch.trimStart():name
}
export function normalizedLabel(label:string){
 return label.trim().replace(/\s+/g,' ').toLowerCase()
}
