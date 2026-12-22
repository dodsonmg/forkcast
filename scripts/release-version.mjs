import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

function parts(version){
 if(typeof version!=='string'||!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))
  throw Error('Expected a stable major.minor.patch version')
 return version.split('.').map(BigInt)
}
export function increased(before,after){
 const a=parts(before),b=parts(after)
 for(let i=0;i<3;i++)if(b[i]!==a[i])return b[i]>a[i]
 return false
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const ref=process.argv[2]
 if(!/^[a-f0-9]{40}$/.test(ref))throw Error('Missing release base')
 const previous=JSON.parse(execFileSync('git',['show',ref+':package.json'],{encoding:'utf8'})).version
 const version=JSON.parse(readFileSync('package.json','utf8')).version
 if(!increased(previous,version))throw Error('Increment package.json before releasing. Previous version '+previous)
 console.log('Release version '+version)
}
