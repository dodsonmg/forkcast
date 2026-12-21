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
 const day=(offset:number)=>new Date(Date.now()+86400000*offset).toISOString().slice(0,10);
 const [first,second,manual]=[day(7),day(8),day(9)];
 const button=(p:typeof a,name:string)=>p.getByRole('button',{name,exact:true});
 const card=(p:typeof a,date:string)=>p.getByRole('article',{name:date});
 const add=async(p:typeof a,date:string)=>{
  await p.getByLabel('Suggest a date').fill(date);
  await button(p,'Add date').click();
  await expect(card(p,date)).toBeVisible();
 };
 const refresh=async(p:typeof a)=>{
  await button(p,'Refresh meal').click();
  await expect(p.getByText('Meal refreshed.')).toBeVisible();
  await expect(p.getByLabel('Suggest a date')).toBeVisible();
 };
 await a.getByLabel('Confirmed restaurant').fill('Garden');
 await a.getByLabel('Confirmed date').fill(manual);
 await button(a,'Save details').click();
 await expect(a.getByText('Saved for everyone.')).toBeVisible();
 await Promise.all(pages.map(p=>button(p,'Dates').click()));
 const dateResult=a.getByRole('status',{name:'Date results'});
 const label=(value:string)=>new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(value));
 await expect(dateResult).toContainText('No votes yet');
 await add(a,first);
 await add(b,second);
 await Promise.all(pages.map(refresh));
 await b.getByLabel('Suggest a date').fill(first);
 await expect(button(b,'Add date')).toBeDisabled();
 const vote=async(p:typeof a,date:string,choice:string)=>{
  const row=card(p,date);
  const control=row.getByRole('button',{name:new RegExp('^'+choice+' ')});
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed','true');
 };
 await Promise.all(pages.map((p,i)=>vote(p,i%2?second:first,['Yes','Maybe','No'][Math.floor(i/2)])));
 await refresh(a);
 await expect(a.getByText('Leading',{exact:true})).toHaveCount(2);
 await expect(dateResult).toContainText('Tie · '+label(first)+' / '+label(second));
 await expect(dateResult).toContainText('6 voters');
 const row=card(a,first);
 for(const name of ['Yes 1','Maybe 1','No 1'])await expect(row.getByRole('button',{name})).toBeVisible();
 await row.getByText('See votes').click();
 for(const text of ['Yes · Alice','Maybe · Friend 2','No · Friend 4'])await expect(row.getByText(text)).toBeVisible();
 expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await contexts[0].setOffline(true);
 await row.getByRole('button',{name:'No 1'}).click();
 await expect(row.getByText(/Save unconfirmed/)).toBeVisible();
 await expect(row.getByRole('button',{name:'Yes 1'})).toHaveAttribute('aria-pressed','true');
 await contexts[0].setOffline(false);
 await vote(a,first,'No');
 await expect(row.getByRole('button',{name:'No 2'})).toBeVisible();
 await expect(a.getByText('Leading',{exact:true})).toHaveCount(1);
 await expect(dateResult).toContainText('Leading · '+label(second));
 await expect(dateResult).not.toContainText(label(first));
 await a.reload();
 await a.getByRole('button',{name:/Shared test/}).click();
 await expect(a.getByLabel('Confirmed date')).toHaveValue(manual);
 await button(a,'Dates').click();
 await expect(row.getByRole('button',{name:'No 2'})).toHaveAttribute('aria-pressed','true');
 await card(b,second).getByRole('button',{name:'Confirm date'}).click();
 await expect(card(b,second).getByRole('button',{name:'Unconfirm date',exact:true})).toBeVisible();
 await refresh(a);
 await button(a,'Overview').click();
 await expect(a.getByLabel('Confirmed date')).toHaveValue(second);
 await expect(a.getByLabel('Confirmed restaurant')).toHaveValue('Garden');
 const withinLabel=async(p:typeof a)=>expect(await p.locator('input[type=date]').evaluate(input=>{
  const box=input.getBoundingClientRect(),label=input.closest('label')!.getBoundingClientRect();
  return box.left>=label.left-1&&box.right<=label.right+1;
 })).toBe(true);
 await withinLabel(a);
 b.once('dialog',d=>d.accept());
 await card(b,second).getByRole('button',{name:'Unconfirm date'}).click();
 await expect(card(b,second).getByRole('button',{name:'Confirm date',exact:true})).toBeVisible();
 await button(a,'Refresh meal').click();
 await expect(a.getByLabel('Confirmed date')).toHaveValue('');
 await expect(a.getByLabel('Confirmed restaurant')).toHaveValue('Garden');
 await button(a,'Dates').click();
 await withinLabel(a);
 await expect(row.getByRole('button',{name:'No 2'})).toBeVisible();
 for(const n of [10,11,12])await add(a,day(n));
 const height=await a.getByRole('article').evaluateAll(cards=>cards[4].getBoundingClientRect().bottom-cards[0].getBoundingClientRect().top);
 console.log("Five collapsed date cards at 390px width",height,"px");
 expect(height).toBeLessThanOrEqual(620);
 await button(a,'Split').click();
 await expect(a.getByRole('heading',{name:'Split a check'})).toBeVisible();
 // Independent partial rankings across all six existing identities.
 await Promise.all(pages.map(p=>button(p,'Places').click()));
 const suggest=async(p:typeof a,name:string)=>{
  await p.getByLabel('Suggest a restaurant').fill(name);
  await button(p,'Add').click();
  await expect(button(p,name+' ＋ Rank')).toBeVisible();
 };
 await suggest(a,'Orchard');
 await suggest(b,'Bistro');
 await suggest(a,'Terrace');
 const reloadPlaces=async(p:typeof a)=>{
  await button(p,'Refresh meal').click();
  await expect(p.getByText('Meal refreshed.')).toBeVisible();
  await expect(button(p,'My Ranking')).toBeVisible();
 };
 await Promise.all(pages.map(reloadPlaces));
 const choose=async(p:typeof a,name:string)=>{
  await button(p,name+' ＋ Rank').click();
  await expect(button(p,'Unrank '+name)).toBeVisible();
 };
 await Promise.all(pages.map((p,i)=>choose(p,i<3?'Orchard':i<5?'Bistro':'Terrace')));
 const last=pages[5];
 await choose(last,'Bistro');
 await button(last,'Move Bistro up').click();
 await expect(last.getByText('1. Bistro',{exact:true})).toBeVisible();
 await button(last,'Move Bistro down').click();
 await expect(last.getByText('2. Bistro',{exact:true})).toBeVisible();
 await reloadPlaces(a);
 await button(a,'Results').click();
 await expect(a.getByText('Tie · Bistro / Orchard')).toBeVisible();
 await expect(a.getByText('Round 2')).toBeVisible();
 await contexts[5].setOffline(true);
 await button(last,'Unrank Bistro').click();
 await expect(last.getByText('Connection or local storage error. Please retry.')).toBeVisible();
 await expect(button(last,'Unrank Bistro')).toBeVisible();
 await contexts[5].setOffline(false);
 await button(last,'Unrank Bistro').click();
 await expect(button(last,'Bistro ＋ Rank')).toBeVisible();
 await reloadPlaces(a);
 await expect(a.getByText('Leading · Orchard',{exact:true})).toBeVisible();
 await expect(a.getByText(/5 active · 1 exhausted/)).toBeVisible();
 await button(a,'Bistro Confirm').click();
 await expect(button(a,'Bistro Unconfirm')).toBeVisible();
 await b.reload();
 await b.getByRole('button',{name:/Shared test/}).click();
 await expect(b.getByLabel('Confirmed restaurant')).toHaveValue('Bistro');
 await expect(b.getByLabel('Confirmed date')).toHaveValue('');
 await button(b,'Places').click();
 await expect(button(b,'Unrank Orchard')).toBeVisible();
 await button(b,'Bistro Unconfirm').click();
 await expect(button(b,'Bistro Confirm')).toBeVisible();
 await b.getByText('Manage suggestions').click();
 b.once('dialog',d=>d.accept());
 await button(b,'Remove Orchard').click();
 await expect(b.getByText('Suggestion removed.')).toBeVisible();
 await expect(button(b,'Unrank Orchard')).toHaveCount(0);
 await reloadPlaces(a);
 await expect(a.getByText('Leading · Bistro',{exact:true})).toBeVisible();
 expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 b.once('dialog',d=>d.accept());await b.getByRole('button',{name:'Close and delete meal'}).click();await expect(b.getByText('Meal closed for everyone.')).toBeVisible();
 await a.getByRole('button',{name:'Refresh meal'}).click();await expect(a.getByText('This meal has been closed or expired.')).toBeVisible();
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});

test('app refresh bypasses the cached document and retains local identity',async({page})=>{
 await page.goto('/?refresh=old&keep=1');
 const refresh=page.getByRole('button',{name:/Refresh app/});
 await page.getByRole('button',{name:/Create meal/}).click();
 await page.getByLabel('Your name').fill('Refresh tester');
 await page.getByRole('button',{name:'Create meal'}).click();
 await expect(page.getByText('Refresh tester (you)')).toBeVisible();
 await page.getByLabel('Meal name').fill('Unsaved draft');
 page.once('dialog',dialog=>dialog.dismiss());
 await refresh.click();
 await expect(page.getByLabel('Meal name')).toHaveValue('Unsaved draft');
 page.once('dialog',dialog=>dialog.accept());
 await Promise.all([
  page.waitForURL(url=>url.searchParams.get('keep')==='1'&&/^\d+$/.test(url.searchParams.get('refresh')||'')),
  refresh.click()
 ]);
 await page.locator('button.meal').click();
 await expect(page.getByText('Refresh tester (you)')).toBeVisible();
 await expect(page.getByText('Participants · 1')).toBeVisible();
 page.once('dialog',dialog=>dialog.accept());
 await page.getByRole('button',{name:'Close and delete meal'}).click();
 await expect(page.getByText('Meal closed for everyone.')).toBeVisible();
});

test('pasted invitations join once and reopen in the same app',async({browser,baseURL,page})=>{
 const guest=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  await page.goto(baseURL!);
  await page.getByRole('button',{name:/Create meal/}).click();
  await page.getByLabel('Your name').fill('Host');
  await page.getByRole('button',{name:'Create meal'}).click();
  await page.getByText('Invitation link',{exact:true}).click();
  const link=await page.getByLabel('Invitation link').inputValue();
  const openForm=()=>guest.getByRole('button',{name:'Join a meal'}).click();
  const paste=async(value:string)=>{
   await guest.getByLabel('Invitation link').fill(value);
   await guest.getByRole('button',{name:'Continue'}).click();
  };
  await guest.goto(baseURL!);
  await openForm();
  await paste('https://example.org/other');
  await expect(guest.getByRole('alert')).toBeVisible();
  await guest.getByRole('button',{name:'Cancel'}).click();
  await openForm();
  await paste(link);
  await guest.getByLabel('Your name').fill('Guest');
  await guest.getByRole('button',{name:'Join meal'}).click();
  await expect(guest.getByText('Guest (you)')).toBeVisible();
  expect(new URL(guest.url()).hash).toBe('');
  await guest.reload();
  await openForm();
  await paste(link);
  await expect(guest.getByText('Guest (you)')).toBeVisible();
  await expect(guest.getByText('Participants · 2')).toBeVisible();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Close and delete meal'}).click();
  await expect(page.getByText('Meal closed for everyone.')).toBeVisible();
 }finally{await guest.close()}
});
