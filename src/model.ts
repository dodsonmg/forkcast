export type Choice = 'Yes'|'Maybe'|'No';
// Calendar dates are date-only, not local-midnight timestamps.
export function formatDate(value:string):string{if(!value)return '';const date=new Date(value+'T00:00:00Z');if(Number.isNaN(date.getTime()))return value;return new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date)}

// Retire only the v0.1 prototype store, including its example meals.
export function clearPrototypeMeals(){
 try{localStorage.removeItem('forkcast.meals.v1')}
 catch{/* Allow startup when the browser blocks storage. */}
}
