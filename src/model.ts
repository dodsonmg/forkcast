export type Tool = 'Dates'|'Places'|'Split';
export type Choice = 'Yes'|'Maybe'|'No';
export type Meal = {id:string; name:string; date:string; place:string; options:string[]; votes:Record<string,Choice>; restaurants:string[]; ranking:string[]; demo:boolean};
export const key='forkcast.meals.v1';
export function newMeal(demo=false):Meal {
 const date=new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'});
 return {id:crypto.randomUUID(),name:demo?'Friday Dinner Club':'New Meal — '+date,date:'',place:'',options:demo?['2027-01-15','2027-01-16','2027-01-17']:[],votes:{},restaurants:demo?['Riverside Bistro','Market Table','Lucca Trattoria']:[],ranking:[],demo};
}
export function move<T>(items:T[],index:number,delta:number):T[]{const next=[...items];const target=index+delta;if(index<0||index>=next.length||target<0||target>=next.length)return next;[next[index],next[target]]=[next[target],next[index]];return next;}
export function loadMeals():Meal[]{try{const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data:[]}catch{return []}}

// Calendar dates are date-only, not local-midnight timestamps.
export function formatDate(value:string):string{if(!value)return '';const date=new Date(value+'T00:00:00Z');if(Number.isNaN(date.getTime()))return value;return new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date)}
export function removeRestaurant(meal:Meal,name:string):Pick<Meal,'restaurants'|'ranking'|'place'>{return {restaurants:meal.restaurants.filter(x=>x!==name),ranking:meal.ranking.filter(x=>x!==name),place:meal.place===name?'':meal.place}}
