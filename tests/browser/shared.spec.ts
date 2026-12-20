import {test,expect} from '@playwright/test';
test('six independent participants, conflict, refresh, offline and deletion',async({browser,baseURL})=>{
 const contexts=await Promise.all(Array.from({length:6},()=>browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})));
 try{
 const pages=await Promise.all(contexts.map(c=>c.newPage()));const [a,b]=pages;
 await a.goto(baseURL!);await a.getByRole('button',{name:'Create meal'}).click();await a.getByLabel('Your name').fill('Alice');await a.getByRole('button',{name:'Create meal'}).click();await expect(a.getByText('Participants · 1')).toBeVisible();
 await a.getByText('Invitation link',{exact:true}).click();const link=await a.getByLabel('Invitation link').inputValue();
 for(let i=1;i<pages.length;i++){const p=pages[i];await p.goto(link);await p.getByLabel('Your name').fill('Friend '+i);await p.getByRole('button',{name:'Join meal'}).click();await expect(p.getByText('Friend '+i+' (you)',{exact:true})).toBeVisible();}
 await a.getByRole('button',{name:'Refresh meal'}).click();await expect(a.getByText('Participants · 6')).toBeVisible();
 await a.getByLabel('Meal name').fill('Shared test');await a.getByRole('button',{name:'Save details'}).click();await expect(a.getByText('Saved for everyone.')).toBeVisible();
 await b.getByLabel('Meal name').fill('Stale edit');await b.getByRole('button',{name:'Save details'}).click();await expect(b.getByText('Someone changed this meal. Refresh before saving again.')).toBeVisible();
 b.once('dialog',d=>d.accept());await b.getByRole('button',{name:'Refresh meal'}).click();await expect(b.getByLabel('Meal name')).toHaveValue('Shared test');
 await contexts[1].setOffline(true);await b.getByRole('button',{name:'Refresh meal'}).click();await expect(b.getByText('Connection or local storage error. Please retry.')).toBeVisible();await contexts[1].setOffline(false);
 await b.reload();await b.getByRole('button',{name:/Shared test/}).click();await expect(b.getByText('Friend 1 (you)',{exact:true})).toBeVisible();
 b.once('dialog',d=>d.accept());await b.getByRole('button',{name:'Close and delete meal'}).click();await expect(b.getByText('Meal closed for everyone.')).toBeVisible();
 await a.getByRole('button',{name:'Refresh meal'}).click();await expect(a.getByText('This meal has been closed or expired.')).toBeVisible();
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});
