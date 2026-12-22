import {test,expect,type Page} from '@playwright/test'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const total=(page:Page)=>page.locator('.my-total')
test('split evenly without a meal, including spare pennies',async({page,baseURL})=>{
 await page.goto(baseURL!)
 await page.getByText('Split evenly',{exact:true}).click()
 await page.getByLabel('Check total with tax').fill('95')
 await page.getByLabel('Extra tip ($)').fill('5')
 await page.getByLabel('People',{exact:true}).fill('3')
 await expect(page.getByText('1 × $33.34 and 2 × $33.33')).toBeVisible()
})
test('household claims, personal Done, reload, live updates and reversible reconciliation',async({browser,baseURL})=>{
 const contexts=await Promise.all([320,390].map(width=>browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true})))
 const [a,b]=await Promise.all(contexts.map(c=>c.newPage()))
 try{
  await a.goto(baseURL!)
  await a.getByRole('button',{name:'Create meal'}).click()
  await a.getByLabel('Your name').fill('Host')
  await button(a,'Create meal').click()
  await a.getByText('Invitation link',{exact:true}).click()
  const link=await a.getByLabel('Invitation link').inputValue()
  await b.goto(link)
  await b.getByLabel('Your name').fill('Friend')
  await button(b,'Join meal').click()
  await button(a,'Split').click()
  await button(a,'Enter items manually').click()
  await a.getByLabel('Item',{exact:true}).fill('Pizza')
  await a.getByLabel('Qty').tap()
  await a.keyboard.type('3')
  await expect(a.getByLabel('Qty')).toHaveValue('3')
  for(const name of ['Discount','Check discount','Tax','Service charge','Gratuity on check','Tip amount ($)']){
   await expect(a.getByLabel(name,{exact:true})).toHaveAttribute('placeholder','0.00')
  }
  await a.getByLabel("Unit price").focus()
  await expect(a.getByText("Enter a unit price in dollars.")).toBeVisible()
  for(const [left,right] of [["Qty","Unit price"],["Line price","Discount"]]){
   const top=(name:string)=>a.getByLabel(name,{exact:true}).evaluate(el=>el.getBoundingClientRect().top)
   expect(await top(left)).toBeCloseTo(await top(right),0)
  }
  await a.getByLabel('Unit price').fill('12')
  await a.getByLabel('Subtotal after discounts').fill('36')
  await a.getByLabel('Tax',{exact:true}).fill('3')
  await a.getByLabel('Printed total').fill('39')
  await button(a,'Percent').click()
  await a.getByLabel('Tip percentage (%)').fill('20')
  await expect(a.getByText('Group total with tip · $46.20')).toBeVisible()
  a.once('dialog',d=>d.accept())
  await button(a,'Publish check').click()
  await button(a,'Share items').click()
  await button(a,'More shares for Pizza #1').click()
  await button(a,'Cancel').click()
  await button(a,'Share items').click()
  await expect(button(a,'Save splits')).toBeDisabled()
  await button(a,'More shares for Pizza #1').click()
  await button(a,'More shares for Pizza #2').click()
  await button(a,'More shares for Pizza #2').click()
  expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await button(a,'Save splits').click()
  await expect(a.getByText('2 of 2 available · $6.00 per share')).toBeVisible()
  await expect(a.getByText('3 of 3 available · $4.00 per share')).toBeVisible()
  await expect(total(a)).toContainText('$0.00')
  await button(a,'Claim Pizza #1 share 1').click()
  await expect(total(a)).toContainText('$7.70')
  await button(a,'Share items').click()
  await expect(button(a,'Fewer shares for Pizza #1')).toBeDisabled()
  await button(a,'Cancel').click()
  await button(a,'Release Pizza #1 share 1').click()
  await expect(total(a)).toContainText('$0.00')
  await button(a,'Share items').click()
  await button(a,'Fewer shares for Pizza #1').click()
  await button(a,'Fewer shares for Pizza #2').click()
  await button(a,'Fewer shares for Pizza #2').click()
  await button(a,'Save splits').click()
  await expect(a.getByText('3 left · $12.00 each')).toBeVisible()
  await button(a,'Claim Pizza').click()
  await expect(total(a)).toContainText('$15.40')
  const yours=a.getByRole("region",{name:"Your items"})
  const available=a.getByRole("region",{name:"Available"})
  await expect(yours.getByRole("button",{name:"Release Pizza"})).toBeVisible()
  await expect(available.getByRole("button",{name:"Claim Pizza"})).toBeVisible()
  const background=(el:Element)=>getComputedStyle(el).backgroundColor
  expect(await yours.evaluate(background)).not.toBe(await available.evaluate(background))
  await button(a,'Claim Pizza').click()
  await expect(total(a)).toContainText('$30.80')
  await expect(total(a)).toContainText('1 item remains')
  await button(a,'I’m done').click()
  await expect(button(a,'Edit my items')).toBeVisible()
  await button(b,'Split').click()
  await expect(b.getByText(/1 left/)).toBeVisible()
  await button(b,'Claim Pizza').click()
  await expect(total(b)).toContainText('Check reconciled')
  await expect(total(b)).toContainText('$15.40')
  await expect(button(b,'Claim Pizza')).toHaveCount(0)
  await expect(total(a)).toContainText('Check reconciled',{timeout:18000})
  await button(a,'Edit my items').click()
  await button(a,'Release Pizza').click()
  await expect(total(a)).toContainText('1 item remains')
  await expect(button(a,'Claim Pizza')).toBeVisible()
  await b.goto('about:blank')
  await b.goto(link)
  await button(b,'Split').click()
  await expect(total(b)).toContainText('$15.40')
  await expect(button(b,'Release Pizza')).toBeVisible()
  await button(b,'Claim Pizza').click()
  await expect(total(b)).toContainText('$30.80')
  await expect(total(b)).toContainText('Check reconciled')
  await b.getByText(/Group totals ·/).click()
  await expect(b.getByText('Printed total $39.00 + tip $7.20')).toBeVisible()
  await expect(b.locator('.parts p').filter({hasText:'Friend (you)'}).filter({hasText:'$30.80'})).toBeVisible()
  expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  // Hold one request until its peer has claimed the last unit. Both still
  // reach the real Edge Function and the loser must refresh without retrying.
  await button(b,'Release Pizza').click()
  await expect(total(b)).toContainText('1 item remains')
  await expect(button(a,'Close and delete meal')).toHaveCount(0)
  await a.getByText('More options',{exact:true}).click()
  await expect(a.getByText('Split evenly',{exact:true})).toBeVisible()
  await button(a,'Refresh meal').click()
  await expect(button(a,'Claim Pizza')).toBeVisible()
  let resume!:()=>void
  const gate=new Promise<void>(resolve=>{resume=resolve})
  await a.route('**/meal',async route=>{
   if(route.request().method()==='POST'&&route.request().postDataJSON().action==='claim')await gate
   await route.continue()
  })
  await button(a,'Claim Pizza').click()
  await expect(total(a)).toContainText('Saving')
  try{
   await button(b,'Claim Pizza').click()
   await expect(total(b)).toContainText('Check reconciled')
  }finally{resume()}
  await expect(total(a)).toContainText('That item was just claimed.')
  await expect(total(a)).toContainText('$15.40')
  await expect(button(a,'Claim Pizza')).toHaveCount(0)
  await a.unroute('**/meal')
  a.once('dialog',d=>d.accept())
  await button(a,'Close and delete meal').click()
  await expect(a.getByText('Meal closed for everyone.')).toBeVisible()
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})

test('six diners independently reconcile a discounted dinner with service, gratuity and a spare tax cent',async({browser,baseURL})=>{
 const names=['Ada','Ben','Cal','Dee','Eli','Flo']
 const dishes=['Soup','Salad','Sandwich','Pasta','Salmon','Steak']
 const prices=['9','12','17','22','27','32']
 // After the $2 soup coupon and a $3 tea each, diners have $10 through $35
 // in $5 steps. Deduct 10%, add 8% tax plus one cent, 4% service, 18%
 // included gratuity and 2% extra tip. The largest tax remainder is Flo's.
 // Fixed oracle in cents, independent of the application's allocation code.
 const expected=[
  [900,72,36,162,18,1188],
  [1350,108,54,243,27,1782],
  [1800,144,72,324,36,2376],
  [2250,180,90,405,45,2970],
  [2700,216,108,486,54,3564],
  [3150,253,126,567,63,4159],
 ]
 const usd=(n:number)=>'$'+(n/100).toFixed(2)
 const contexts=await Promise.all(names.map((_,i)=>browser.newContext({
  viewport:{width:i%2?390:320,height:844},isMobile:true,hasTouch:true
 })))
 try{
  const pages=await Promise.all(contexts.map(c=>c.newPage()))
  const host=pages[0]
  await host.goto(baseURL!)
  await host.getByRole('button',{name:'Create meal'}).click()
  await host.getByLabel('Your name').fill(names[0])
  await button(host,'Create meal').click()
  await host.getByText('Invitation link',{exact:true}).click()
  const link=await host.getByLabel('Invitation link').inputValue()
  await Promise.all(pages.slice(1).map(async(p,i)=>{
   await p.goto(link)
   await p.getByLabel('Your name').fill(names[i+1])
   await button(p,'Join meal').click()
   await expect(button(p,'Split')).toBeVisible()
  }))
  await button(host,'Split').click()
  await button(host,'Enter items manually').click()
  for(const [i,name] of [...dishes,'Tea'].entries()){
   if(i)await button(host,'Add item').click()
   const row=host.locator('.receipt-item').nth(i)
   await row.getByLabel('Item',{exact:true}).fill(name)
   if(name==='Tea')await row.getByLabel('Qty').fill('6')
   await row.getByLabel('Unit price').fill(prices[i]??'3')
   if(name==='Soup')await row.getByLabel('Discount',{exact:true}).fill('2')
  }
  for(const [label,amount] of Object.entries({
   'Check discount':'13.50','Subtotal after discounts':'121.50','Tax':'9.73',
   'Service charge':'4.86','Gratuity on check':'21.87','Printed total':'157.96'
  }))await host.getByLabel(label,{exact:true}).fill(amount)
  await expect(host.getByText('Group total with tip · $157.96')).toBeVisible()
  await button(host,'Percent').click()
  await host.getByLabel('Tip percentage (%)').fill('2')
  await expect(host.getByText('Group total with tip · $160.39')).toBeVisible()
  host.once('dialog',d=>d.accept())
  await button(host,'Publish check').click()
  await expect(button(host,'Claim Soup')).toBeVisible()
  await Promise.all(pages.slice(1).map(p=>button(p,'Split').click()))
  await Promise.all(pages.map(p=>p.getByText('More options',{exact:true}).click()))
  // Wait for each real write before starting another wave. No mocked responses.
  async function wave(actions:string[]){
   await Promise.all(pages.map(async(p,i)=>{
    const saved=p.waitForResponse(r=>r.url().endsWith('/meal')&&r.request().method()==='POST'&&r.request().postDataJSON().action==='claim')
    await button(p,actions[i]).click()
    expect((await saved).status()).toBe(200)
    await expect(button(p,'Refresh meal')).toBeEnabled()
   }))
  }
  await wave(dishes.map(d=>'Claim '+d))
  await wave(names.map(()=>'Claim Tea'))
  await Promise.all(pages.map(async p=>{
   await expect(total(p)).toContainText('Check reconciled',{timeout:20000})
   await expect(button(p,'Claim Tea')).toHaveCount(0)
   await expect(button(p,'Release Tea')).toBeVisible()
  }))
  // Transfer dishes and drinks between pairs, then reverse the transfers.
  await wave(names.map((_,i)=>i%2?'Release Tea':'Release '+dishes[i]))
  await Promise.all(pages.map(p=>button(p,'Refresh meal').click()))
  await Promise.all(pages.map(p=>expect(total(p)).toContainText('6 items remain')))
  await wave(names.map((_,i)=>i%2?'Claim '+dishes[i-1]:'Claim Tea'))
  await Promise.all(pages.map(p=>expect(total(p)).toContainText('Check reconciled',{timeout:20000})))
  await wave(names.map((_,i)=>i%2?'Release '+dishes[i-1]:'Release Tea'))
  await Promise.all(pages.map(p=>button(p,'Refresh meal').click()))
  await Promise.all(pages.map(p=>expect(total(p)).toContainText('6 items remain')))
  await wave(names.map((_,i)=>i%2?'Claim Tea':'Claim '+dishes[i]))
  const amounts=await Promise.all(pages.map(async(p,i)=>{
   await expect(total(p)).toContainText('Check reconciled',{timeout:20000})
   await expect(total(p).locator('strong')).toHaveText(usd(expected[i][5]))
   await expect(button(p,'Release '+dishes[i])).toBeVisible()
   await expect(button(p,'Release Tea')).toBeVisible()
   if(i%2)await button(p,'I’m done').click()
   else await p.getByText('Your breakdown',{exact:true}).click()
   const breakdown=p.locator('.claiming .parts').first()
   await expect(breakdown).toBeVisible()
   await expect(breakdown.locator('b')).toHaveText(expected[i].slice(0,5).map(usd))
   await expect(total(p).locator('strong')).toHaveText(usd(expected[i][5]))
   await p.getByText('Group totals · $160.39',{exact:true}).click()
   const group=p.locator('.claiming .parts').last()
   await expect(group.locator('b')).toHaveCount(names.length+1)
   await expect(group.locator('.group-total b')).toHaveText('$160.39')
   for(const [j,name] of names.entries()){
    await expect(group.locator('p').filter({hasText:name}).locator('b')).toHaveText(usd(expected[j][5]))
   }
   await expect(group.getByText('Unclaimed')).toHaveCount(0)
   expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
   return Number((await total(p).locator('strong').innerText()).replace(/[$.]/g,''))
  }))
  expect(amounts.reduce((a,b)=>a+b,0)).toBe(16039)
  host.once('dialog',d=>d.accept())
  await button(host,'Close and delete meal').click()
  await expect(host.getByText('Meal closed for everyone.')).toBeVisible()
 }finally{await Promise.all(contexts.map(c=>c.close()))}
})

test('tap once to replace a number, tap again to edit digits',async({page,baseURL})=>{
 await page.goto(baseURL!)
 await page.getByText('Split evenly',{exact:true}).click()
 const amount=page.getByLabel('Check total with tax')
 const tip=page.getByLabel('Extra tip ($)')
 const count=page.getByLabel('People',{exact:true})
 await expect(tip).toHaveValue('')
 await expect(tip).toHaveAttribute('placeholder','0.00')
 await amount.fill('12.00')
 await expect(page.getByText('$6.00 each')).toBeVisible()
 await count.tap()
 await page.keyboard.type('3')
 await expect(count).toHaveValue('3')
 await amount.tap()
 await page.keyboard.type('15.00')
 await expect(amount).toHaveValue('15.00')
 await amount.tap()
 expect(await amount.evaluate((el:HTMLInputElement)=>el.selectionStart===el.selectionEnd)).toBe(true)
 await page.keyboard.press('Tab')
 await page.keyboard.type('0.40')
 await expect(tip).toHaveValue('0.40')
 await amount.tap()
 await tip.tap()
 await page.keyboard.type('.60')
 await expect(page.getByText('$5.20 each')).toBeVisible()
 await tip.fill('')
 await expect(page.getByText('$5.00 each')).toBeVisible()
})
