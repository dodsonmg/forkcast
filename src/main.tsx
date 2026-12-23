import {createRoot} from 'react-dom/client'
import {SharedMeals} from './shared'
import {clearPrototypeMeals} from './model'
import './style.css'

const root=createRoot(document.getElementById('root')!)
const origin=import.meta.env.FORKCAST_ORIGIN
if(origin && location.origin!==origin){
 root.render(<p>Forkcast is configured for a different site. Check the frontend origin in FORKCAST_SITE.</p>)
}else{
 clearPrototypeMeals()
 root.render(<SharedMeals/>)
}
