import {foreground} from './foreground'
import {readFileSync} from 'node:fs';
import {photo} from '../../supabase/functions/meal/scan';
import {test,expect} from '@playwright/test';
test('six independent participants, conflict, refresh, offline and deletion',async({browser,baseURL})=>{
 const contexts=await Promise.all(Array.from({length:6},()=>browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})));
 try{
 const pages=await Promise.all(contexts.map(c=>c.newPage()));const [a,b]=pages;
 await a.goto(baseURL!);await a.getByRole('button',{name:'Create meal'}).click();await a.getByLabel('Your name').fill('Alice');await a.getByRole('button',{name:'Create meal'}).click();await expect(a.getByText('Participants · 1')).toBeVisible();
 await a.getByText('Invitation link',{exact:true}).click();const link=await a.getByLabel('Invitation link').inputValue();
 for(let i=1;i<pages.length;i++){const p=pages[i];await p.goto(link);await p.getByLabel('Your name').fill('Friend '+i);await p.getByRole('button',{name:'Join meal'}).click();await expect(p.getByText('Friend '+i+' (you)',{exact:true})).toBeVisible();}
 await foreground(a);await expect(a.getByText('Participants · 6')).toBeVisible();
 const summary=a.locator('.meal-summary')
 await expect(summary.locator('dd')).toHaveText(['TBD','TBD','0 people'])
 await expect(summary).toBeInViewport()
 expect((await summary.boundingBox())!.y).toBeLessThan((await a.locator('.attendance').boundingBox())!.y)
 await b.getByRole('button',{name:'Yes',exact:true}).click()
 const plus=b.getByRole('button',{name:'Increase party size'})
 const minus=b.getByRole('button',{name:'Decrease party size'})
 await expect(minus).toBeDisabled()
 await plus.click()
 await minus.click()
 await expect(b.getByRole('group',{name:/Number coming/}).locator('output')).toHaveText('1')
 await plus.click()
 await plus.click()
 await b.getByRole('button',{name:'Save RSVP'}).click()
 await expect(b.getByText('RSVP saved.')).toBeVisible()
 await foreground(a)
 await expect(summary.locator('dd').last()).toHaveText('3 people')
 await expect(plus).toBeHidden()
 const changeReply=b.getByRole('button',{name:'Change RSVP'})
 await changeReply.click()
 await minus.click()
 await b.locator('.attendance').getByRole('button',{name:'Cancel'}).click()
 await expect(b.getByText('Your party · 3')).toBeVisible()
 await changeReply.click()
 await expect(b.locator('.party output')).toHaveText('3')
 await b.getByRole('button',{name:'No',exact:true}).click()
 await b.getByRole('button',{name:'Save RSVP'}).click()
 await expect(b.locator('.meal-summary dd').last()).toHaveText('0 people')
 await expect(plus).toBeHidden()
 for(const p of [a,b]){
  await expect(p.getByLabel('Meal name')).toBeHidden()
  await p.getByRole('button',{name:'Edit meal details'}).click()
 }
 await a.getByLabel('Meal name').fill('Shared test');await a.getByRole('button',{name:'Save details'}).click();await expect(a.getByText('Saved for everyone.')).toBeVisible();
 await b.getByLabel('Meal name').fill('Stale edit');await b.getByRole('button',{name:'Save details'}).click();await expect(b.getByText('Someone changed this meal. Reload before saving again.')).toBeVisible();
 b.once('dialog',d=>d.dismiss());await b.getByRole('button',{name:'Reload meal'}).click();
 await expect(b.getByLabel('Meal name')).toHaveValue('Stale edit');
 b.once('dialog',d=>d.accept());await b.getByRole('button',{name:'Reload meal'}).click();await expect(b.getByLabel('Meal name')).toHaveValue('Shared test');
 await expect(b.getByRole('button',{name:'Reload meal'})).toHaveCount(0)
 await contexts[1].setOffline(true)
 await b.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 const retry=b.getByRole('button',{name:'Retry sync'})
 await expect(retry).toBeVisible()
 await retry.click()
 await contexts[1].setOffline(false)
 await expect(retry).toBeHidden({timeout:15000})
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
  await foreground(p);
  await expect(button(p,'Dates')).toHaveAttribute('aria-current','page');
 };
 const transition=async(p:typeof a,action:string)=>{
  p.once('dialog',d=>d.accept());
  await button(p,action).click();
  await expect(p.getByText(action==='Start voting'?'Voting started for everyone.':'Suggestions reopened for everyone.')).toBeVisible();
 };
 await a.getByLabel('Confirmed restaurant').fill('Garden');
 await a.getByLabel('Confirmed date').fill(manual);
 await button(a,'Save details').click();
 await expect(a.getByText('Saved for everyone.')).toBeVisible();
 await Promise.all(pages.map(p=>button(p,'Dates').click()));
 const dateResult=a.getByRole('status',{name:'Date results'});
 const label=(value:string)=>new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(value));
 await expect(button(a,'Reopen suggestions')).toBeVisible();
 await expect(a.getByLabel('Suggest a date')).toHaveCount(0);
 a.once('dialog',d=>d.accept());
 await button(a,'Reopen suggestions').click();
 await expect(a.getByLabel('Suggest a date')).toBeVisible();
 await refresh(b);
 await add(a,first);
 await add(b,second);
 await Promise.all(pages.map(refresh));
 await b.getByLabel('Suggest a date').fill(first);
 await expect(button(b,'Add date')).toBeDisabled();
 await transition(a,'Start voting');
 await expect(a.getByLabel('Suggest a date')).toHaveCount(0);
 await button(a,'Results').click();
 await expect(dateResult).toContainText('No votes yet');
 await button(a,'My votes').click();
 await Promise.all(pages.map(refresh));
 const vote=async(p:typeof a,date:string,choice:string)=>{
  const row=card(p,date);
  const control=row.getByRole('button',{name:new RegExp('^'+choice+'$')});
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed','true');
 };
 await Promise.all(pages.map((p,i)=>vote(p,i%2?second:first,['Yes','Maybe','No'][Math.floor(i/2)])));
 await refresh(a);
 await button(a,'Results').click();
 await expect(a.getByText('Leading',{exact:true})).toHaveCount(2);
 await expect(dateResult).toContainText('Tie · '+label(first)+' / '+label(second));
 await expect(dateResult).toContainText('6 voters');
 const row=card(a,first);
 for(const name of ['Yes 1','Maybe 1','No 1'])await expect(row).toContainText(name);
 await row.getByText('See votes').click();
 for(const text of ['Yes · Alice','Maybe · Friend 2','No · Friend 4'])await expect(row.getByText(text)).toBeVisible();
 expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await button(a,'My votes').click();
 await contexts[0].setOffline(true);
 await row.getByRole('button',{name:'No',exact:true}).click();
 await expect(row.getByText(/Save unconfirmed/)).toBeVisible();
 await expect(row.getByRole('button',{name:'Yes',exact:true})).toHaveAttribute('aria-pressed','true');
 await contexts[0].setOffline(false);
 await vote(a,first,'No');
 await button(a,'Results').click();
 await expect(row).toContainText('No 2');
 await expect(a.getByText('Leading',{exact:true})).toHaveCount(1);
 await expect(dateResult).toContainText('Leading · '+label(second));
 await expect(dateResult).not.toContainText(label(first));
 await a.reload();
 await a.getByRole('button',{name:/Shared test/}).click();
 await button(a,'Edit meal details').click();
 await expect(a.getByLabel('Confirmed date')).toHaveValue('');
 await button(a,'Dates').click();
 await expect(row.getByRole('button',{name:'No',exact:true})).toHaveAttribute('aria-pressed','true');
 await button(b,'Results').click();
 await card(b,second).getByRole('button',{name:'Confirm date'}).click();
 await expect(button(b,'Reopen voting')).toBeVisible();
 await expect(b.getByRole('article')).toHaveCount(0);
 await refresh(a);
 await button(a,'Overview').click();
 await expect(summary.locator('dd')).toHaveText(['Garden',label(second),'0 people'])
 await expect(a.getByLabel('Confirmed date')).toHaveValue(second);
 await expect(button(a,'Unconfirm date')).toHaveCount(0);
 await expect(a.getByLabel('Confirmed date')).toBeEditable();
 await expect(a.getByLabel('Confirmed restaurant')).toHaveValue('Garden');
 const withinLabel=async(p:typeof a)=>expect(await p.locator('input[type=date]').evaluate(input=>{
  const box=input.getBoundingClientRect(),label=input.closest('label')!.getBoundingClientRect();
  return box.left>=label.left-1&&box.right<=label.right+1;
 })).toBe(true);
 await withinLabel(a);
 b.once('dialog',d=>d.accept());
 await button(b,'Reopen voting').click();
 await expect(button(b,'My votes')).toBeVisible();
 await foreground(a);
 await expect(a.getByLabel('Confirmed date')).toHaveValue('');
 await expect(a.getByLabel('Confirmed restaurant')).toHaveValue('Garden');
 await button(a,'Dates').click();
 await expect(row.getByRole('button',{name:'No',exact:true})).toBeVisible();
 await transition(a,'Reopen suggestions');
 await withinLabel(a);
 for(const n of [10,11,12])await add(a,day(n));
 await transition(a,'Start voting');
 await expect(row.getByRole('button',{name:'No',exact:true})).toHaveAttribute('aria-pressed','true');
 const height=await a.getByRole('article').evaluateAll(cards=>cards[4].getBoundingClientRect().bottom-cards[0].getBoundingClientRect().top);
 console.log("Five collapsed date cards at 390px width",height,"px");
 expect(height).toBeLessThanOrEqual(620);
 await button(a,'Split').click();
 await expect(a.getByRole('heading',{name:'Split a check'})).toBeVisible();
 const pkg=JSON.parse(readFileSync('package.json','utf8'));
 await expect(a.locator('.version')).toHaveText('v'+pkg.version);
 await expect(a.getByText('Manual entry only.',{exact:false})).toBeVisible();
 await expect(button(a,'Take or choose a photo')).toBeDisabled();
 await expect(button(a,'Enter items manually')).toBeEnabled();
 await expect(a.getByText('Scan access',{exact:true})).toBeHidden();
 await a.getByText('More options',{exact:true}).click();
 await a.getByText("Scan access",{exact:true}).click();
 await expect(a.locator(".check .actor")).toHaveText(/^[0-9a-f-]{36}$/);
 await expect(a.locator('.check .approval')).toHaveText(/^[a-f0-9]{64}$/);
 const accessRequest=a.waitForResponse(r=>r.url().endsWith('/meal/scan')&&r.request().method()==='POST');
 await button(a,'Check scan access').click();
 expect((await accessRequest).request().postDataJSON().payload).toEqual({});
 await expect(a.getByText('Scanning is switched off for everyone.')).toBeVisible();
 const approval=await a.locator('.check .approval').innerText();
 const accessHeaders={'Access-Control-Allow-Origin':'http://127.0.0.1:4173'};
 // Allow local editing once. The real pre-upload check below must still block sending.
 await a.route('**/meal/scan',route=>route.fulfill({json:{allowed:true},headers:accessHeaders}),{times:1});
 await button(a,'Check scan access').click();
 await expect(button(a,'Take or choose a photo')).toBeEnabled();
 await a.getByLabel(/Scan receipt/).setInputFiles('tests/receipts/images/usd-01.png');
 await expect(a.getByAltText('Local check preview')).toBeVisible();
 await expect(a.getByLabel(/Scan receipt/)).toBeHidden();
 await expect(a.getByText('Receipt photo ready')).toBeVisible();
 const tools=a.locator('.photo-tools button');
 await expect(tools).toHaveText(['Trim','Change','Remove']);
 const widths=await tools.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
 expect(Math.max(...widths)-Math.min(...widths)).toBeLessThan(1);
 await button(a,'Remove photo').click();
 await expect(a.getByAltText('Local check preview')).toHaveCount(0);
 const pick=async(label:string)=>{
  const [chooser]=await Promise.all([a.waitForEvent('filechooser'),button(a,label).click()]);
  await chooser.setFiles('tests/receipts/images/usd-01.png');
  await expect(button(a,'Trim photo')).toBeEnabled();
 };
 await pick('Take or choose a photo');
 await pick('Change photo');
 await expect(a.getByLabel(/Scan receipt/)).toBeHidden();
 await button(a,"Trim photo").click();
 await a.getByLabel(/Remove top/).fill("10");
 await button(a,"Apply trim").click();
 const denied=a.waitForResponse(r=>r.url().endsWith('/meal/scan')&&r.request().method()==='POST');
 await button(a,'Send to OpenAI and scan').click();
 const response=await denied;
 expect(response.status()).toBe(403);
 const digest=await a.evaluate(async()=>{
  const token=localStorage.getItem('forkcast.scan-device.v1')!;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
 });
 expect(digest===approval).toBe(true);
 expect(typeof response.request().postDataJSON().device_token==='string').toBe(true);
 expect(response.request().postDataJSON().payload).toEqual({});
 await expect(a.getByText("Scanning is disabled. Your photo stayed on this device. Enter items manually.")).toBeVisible();

 await a.route('**/meal/scan',route=>route.fulfill({status:403,json:{error:'unavailable'},headers:accessHeaders}),{times:1});
 await button(a,'Check scan access').click();
 await expect(a.getByText(/No active scan permission/)).toBeVisible();
 await expect(button(a,'Send to OpenAI and scan')).toBeDisabled();
 await expect(button(a,'Enter items manually')).toBeEnabled();
 await a.route('**/meal/scan',route=>route.abort(),{times:1});
 await button(a,'Check scan access').click();
 await expect(a.getByText(/Could not check access/)).toBeVisible();
 // Replay only the frozen AI result after testing real disabled transport.
 const {items,charges,total}=JSON.parse(readFileSync('tests/receipts/vision.json','utf8'))['usd-03'].parsed;
 let jpegAccepted=false;
 await a.route('**/meal/scan',route=>{
  const image=route.request().postDataJSON().payload.image;
  if(image)jpegAccepted=photo(image);
  return route.fulfill({json:image?{items,charges,total}:{allowed:true},headers:{'Access-Control-Allow-Origin':'http://127.0.0.1:4173'}});
 });
 await button(a,'Check scan access').click();
 await expect(a.getByText(/Approved for this meal/)).toBeVisible();
 expect(jpegAccepted).toBe(false);
 await button(a,'Send to OpenAI and scan').click();
 await expect(a.locator('.receipt-item')).toHaveCount(3);
 await expect(a.locator('.receipt-item[open]')).toHaveCount(0);
 await a.locator('.receipt-item summary').first().click();
 await expect(a.getByLabel('Qty').first()).toHaveValue('2');
 expect(jpegAccepted).toBe(true);
 await expect(a.getByLabel('Unit price').first()).toHaveValue('12.00');
 async function verifyCheckboxRow(name:string){
  const box=a.getByRole('checkbox',{name,exact:true});
  const label=box.locator('..').locator('span');
  const [rect,caption]=await Promise.all([box.boundingBox(),label.boundingBox()]);
  expect(rect!.x+rect!.width).toBeLessThan(caption!.x);
  expect(Math.abs(rect!.y-caption!.y)).toBeLessThan(5);
  await label.click();
  await expect(box).toBeChecked();
 }
 await verifyCheckboxRow('I verified quantities, charges and discounts');
 await verifyCheckboxRow('Tax already in item prices');
 await a.getByLabel('Tax already in item prices').uncheck();
 await expect(a.getByLabel('Check discount')).toHaveValue('6.00');
 const review=a.locator('section').filter({has:a.getByRole('heading',{name:'Review items · USD'})});
 await expect(review.locator('details:not(.receipt-item)')).toContainText('Tax · 2.40');
 await expect(review.getByLabel('Tax',{exact:true})).toHaveValue('2.40');
 await expect(review.getByLabel('Printed total')).toHaveValue('$32.40');
 await expect(button(a,'Publish check')).toBeEnabled();
 a.once('dialog',d=>d.accept());
 await button(a,'Discard draft').click();
 await a.unroute('**/meal/scan');
 await button(a,'Enter items manually').click();
 await a.getByLabel('Item',{exact:true}).fill('Tea');
 await a.getByLabel('Qty').fill('0');
 await expect(a.getByText('Enter 1 to 999 whole units.')).toBeVisible();
 await a.getByLabel('Qty').fill('2');
 await a.getByLabel('Unit price').fill('.4');
 await expect(a.getByLabel('Line price')).toHaveValue('0.80');
 await a.getByLabel('Line price').fill('.4');
 await expect(a.getByLabel('Unit price')).toHaveValue('0.20');
 await a.getByLabel('Unit price').fill('3.50');
 await a.getByLabel('Subtotal after discounts').fill('7');
 await a.getByLabel('Tax',{exact:true}).fill('0.50');
 await a.getByLabel('Printed total').fill('7');
 await expect(button(a,'Publish check')).toBeDisabled();
 await a.getByLabel('Printed total').fill('7.50');
 await expect(button(a,'Publish check')).toBeEnabled();
 await a.getByLabel('Service charge',{exact:true}).fill('1');
 await a.getByLabel('Subtotal after discounts').fill('8');
 await a.getByLabel('Printed total').fill('8.50');
 await expect(a.getByText(/difference matches the service charge/)).toBeVisible();
 await expect(button(a,'Publish check')).toBeDisabled();
 await verifyCheckboxRow('Printed subtotal includes the service charge');
 await expect(a.getByText('Calculated subtotal $8.00 · Total $8.50')).toBeVisible();
 await expect(button(a,'Publish check')).toBeEnabled();
 await button(b,'Split').click();
 await expect(b.getByText(/Tea/)).toHaveCount(0);
 await contexts[0].setOffline(true);
 a.once('dialog',d=>d.accept());
 await button(a,'Publish check').click();
 await expect(a.getByText(/Could not publish/)).toBeVisible();
 await contexts[0].setOffline(false);
 await expect(a.getByLabel('Item',{exact:true})).toHaveValue('Tea');
 expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 a.once('dialog',d=>d.accept());
 await button(a,'Publish check').click();
 await expect(a.getByText('View full receipt',{exact:true})).toBeVisible();
 await expect(button(a,'Correct check')).toHaveCount(0);
 await a.getByText('View full receipt',{exact:true}).click();
 await expect(button(a,'Correct check')).toBeVisible();
 await expect(b.getByText("View full receipt",{exact:true})).toBeVisible({timeout:20000});
 await b.getByText("More options",{exact:true}).click();
 await foreground(b);
 await b.getByText('View full receipt',{exact:true}).click();
 await expect(b.getByText(/2 × Tea/)).toBeVisible();
 await expect(b.getByText('Service charge · $1.00')).toBeVisible();
 await expect(b.getByText('Printed total · $8.50')).toBeVisible();
 await expect(button(b,'Correct check')).toHaveCount(0);
 await expect(b.getByAltText('Local check preview')).toHaveCount(0);
 await expect(button(b,'Replace check')).toHaveCount(0);
 await button(a,'Replace check').click();
 await button(a,'Cancel replacement').click();
 await a.getByText('View full receipt',{exact:true}).click();
 await expect(a.getByText(/2 × Tea/)).toBeVisible();
 await button(a,'Replace check').click();
 await button(a,'Enter items manually').click();
 await a.getByLabel('Item',{exact:true}).fill('Replacement soup');
 await a.getByLabel('Unit price').fill('9');
 await a.getByLabel('Subtotal after discounts').fill('9');
 await a.getByLabel('Printed total').fill('9');
 const buttonBox=(name:string)=>button(a,name).evaluate(el=>{
  const {x,width,height}=el.getBoundingClientRect();
  return {x,width,height};
 });
 for(const width of [320,390]){
  await a.setViewportSize({width,height:844});
  const publish=await buttonBox('Publish replacement');
  expect(publish.height).toBeGreaterThanOrEqual(44);
  for(const name of ['Discard draft','Add item','Remove 1'])expect(await buttonBox(name)).toEqual(publish);
  const dollars=await buttonBox('Dollars'),percent=await buttonBox('Percent');
  expect(Math.abs(dollars.width-percent.width)).toBeLessThan(1);
  expect(dollars.height).toBe(publish.height);
  expect(percent.height).toBe(publish.height);
  expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 a.once('dialog',d=>d.dismiss());
 await button(a,'Publish replacement').click();
 await foreground(b);
 await expect(b.getByText(/2 × Tea/)).toBeVisible();
 a.once('dialog',d=>d.accept());
 await button(a,'Publish replacement').click();
 await a.getByText('View full receipt',{exact:true}).click();
 await expect(a.getByText(/1 × Replacement soup/)).toBeVisible();
 await foreground(b);
 await expect(b.getByText(/1 × Replacement soup/)).toBeVisible();
 // Independent partial rankings across all six existing identities.
 await Promise.all(pages.map(p=>button(p,'Places').click()));
 const suggest=async(p:typeof a,name:string)=>{
  await p.getByLabel('Suggest a restaurant').fill(name);
  await button(p,'Add restaurant').click();
  await expect(button(p,'Remove '+name)).toBeVisible();
 };
 a.once('dialog',d=>d.accept());
 await button(a,'Reopen suggestions').click();
 await expect(a.getByLabel('Suggest a restaurant')).toBeVisible();
 await foreground(b);
 await expect(b.getByLabel('Suggest a restaurant')).toBeVisible();
 await suggest(a,'Orchard');
 await suggest(b,'Bistro');
 await suggest(a,'Terrace');
 const reloadPlaces=async(p:typeof a)=>{
  await foreground(p);
  await expect(button(p,'My Ranking')).toBeVisible();
 };
 await transition(a,'Start voting');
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
 const dragBistro=async()=>{
  const handle=last.locator('.rank-name').filter({hasText:'Bistro'})
  await handle.scrollIntoViewIfNeeded()
  const from=(await handle.boundingBox())!
  const to=(await last.locator('.rank-name').filter({hasText:'Terrace'}).boundingBox())!
  await last.mouse.move(from.x+8,from.y+from.height/2)
  await last.mouse.down()
  await last.mouse.move(to.x+8,to.y+(from.y>to.y?4:to.height-4),{steps:10})
  await last.mouse.up()
 }
 await dragBistro()
 await expect(last.getByText('1. Bistro',{exact:true})).toBeVisible()
 await dragBistro()
 await expect(last.getByText('2. Bistro',{exact:true})).toBeVisible()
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
 await expect(button(a,'Reopen voting')).toBeVisible();
 await b.reload();
 await b.getByRole('button',{name:/Shared test/}).click();
 await button(b,'Edit meal details').click();
 await expect(b.getByLabel('Confirmed restaurant')).toHaveValue('Bistro');
 await expect(b.getByLabel('Confirmed date')).toHaveValue('');
 await button(b,'Places').click();
 await expect(button(b,'Unrank Orchard')).toHaveCount(0);
 b.once('dialog',d=>d.accept());
 await button(b,'Reopen voting').click();
 await expect(button(b,'Unrank Orchard')).toBeVisible();
 await transition(b,'Reopen suggestions');
 b.once('dialog',d=>d.accept());
 await button(b,'Remove Orchard').click();
 await expect(b.getByText('Suggestion removed.')).toBeVisible();
 await expect(button(b,'Unrank Orchard')).toHaveCount(0);
 await transition(b,'Start voting');
 await reloadPlaces(a);
 await button(a,'Results').click();
 await expect(a.getByText('Leading · Bistro',{exact:true})).toBeVisible();
 expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 b.once('dialog',d=>d.accept());await b.getByRole('button',{name:'Close and delete meal'}).click();await expect(b.getByText('Meal closed for everyone.')).toBeVisible();
 await foreground(a);await expect(a.getByText('This meal has been closed or expired.')).toBeVisible();
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});

test('app refresh bypasses the cached document and retains local identity',async({page})=>{
 await page.goto('/?refresh=old&keep=1');
 const refresh=page.getByRole('button',{name:/Refresh app/});
 await page.getByRole('button',{name:/Create meal/}).click();
 await page.getByLabel('Your name').fill('Refresh tester');
 await page.getByRole('button',{name:'Create meal'}).click();
 await expect(page.getByText('Refresh tester (you)')).toBeVisible();
 await page.getByRole('button',{name:'Edit meal details'}).click()
 await page.getByLabel('Meal name').fill('Unsaved draft');
 await page.getByRole('button',{name:'Hide meal details'}).click()
 await expect(page.getByText('Unsaved meal details')).toBeVisible()
 await page.getByRole('button',{name:'Edit meal details'}).click()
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
  await page.context().grantPermissions(['clipboard-read','clipboard-write'])
  const copy=page.getByRole('button',{name:'Copy link',exact:true})
  const field=page.getByLabel('Invitation link')
  await copy.click()
  await expect(page.getByText('Link copied.',{exact:true})).toBeVisible()
  await expect(field).toBeHidden()
  const link=await page.evaluate(()=>navigator.clipboard.readText())
  expect(await field.inputValue()===link).toBe(true)
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await copy.click()
  await expect(page.getByText('Copy the selected link manually.')).toBeVisible()
  await expect(field).toBeVisible()
  expect(await field.evaluate((el:HTMLInputElement)=>el.selectionStart===0&&el.selectionEnd===el.value.length)).toBe(true)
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
