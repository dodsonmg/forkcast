import {createRoot} from 'react-dom/client'
import {SharedMeals} from './shared'
import {clearPrototypeMeals} from './model'
import './style.css'

clearPrototypeMeals()
createRoot(document.getElementById('root')!).render(<SharedMeals/>)
