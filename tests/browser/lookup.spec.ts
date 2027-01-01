import {test,expect} from '@playwright/test'

test('inline search, duplicate prevention, directions layout and manual fallback',async({page,baseURL})=>{
 let queries=0
 await page.route('**/meal',async route=>{
  const req=route.request()
  if(req.method()!=='POST')return route.continue()
  if(req.postDataJSON().action==='lookup'){
   queries++
   return route.fulfill({status:queries<=3?200:429,headers:{'Access-Control-Allow-Origin':baseURL!},
    json:{choices:[{id:'ChIJ_example',name:"Ruthie's All Day",text:"Ruthie's All Day, 12 Birch St"}]}})
  }
  const response=await route.fetch()
  await route.fulfill({response,json:{...await response.json(),lookupEnabled:true}})
 })
 await page.setViewportSize({width:320,height:780})
 await page.goto(baseURL!)
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('＋ Create meal').click()
 await page.getByLabel('Your name').fill('Alex')
 await button('Create meal').click()
 await button('Places').click()
 const suggestion=page.getByLabel('Suggest a restaurant')
 await expect(button('Refresh meal')).toHaveCount(0)
 const maps=page.getByRole('checkbox',{name:'Google Maps suggestions'})
 await maps.uncheck()
 await suggestion.fill('Private party')
 await page.waitForTimeout(600)
 expect(queries).toBe(0)
 await maps.check()
 await suggestion.fill("Ruthie's all")
 const result=page.getByRole('button',{name:/Ruthie's All Day.*12 Birch St/})
 await result.click()
 await expect(suggestion).toHaveValue("Ruthie's All Day")
 await button('Add restaurant').click()
 await expect(suggestion).toHaveValue('')
 const row=page.locator('.remove-row')
 const directions=row.getByRole('link',{name:/Directions in Google Maps/})
 await expect(directions).toBeVisible()
 const rect=await row.locator('span').first().boundingBox()
 const link=await directions.boundingBox()
 expect(link!.y).toBeGreaterThanOrEqual(rect!.y+rect!.height-1)
 expect(await directions.evaluate(a=>{
  const range=document.createRange()
  range.selectNodeContents(a)
  return range.getClientRects().length
 })).toBe(1)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await suggestion.fill("Ruthie's")
 await expect(result).toBeDisabled()
 await expect(result).toContainText('Already suggested')
 await button('Overview').click()
 await button('Edit meal details').click()
 const label=page.getByLabel('Confirmed restaurant')
 await label.fill("Ruthie's all")
 await result.click()
 await button('Save details').click()
 await expect(page.getByText('Saved for everyone.')).toBeVisible()
 await page.reload()
 await page.getByRole("button",{name:/Ruthie's All Day/}).click()
 await expect(page.getByRole('link',{name:/Directions in Google Maps/})).toHaveAttribute('href',/destination_place_id=ChIJ_example/)
 await button('Edit meal details').click()
 await expect(label).toHaveValue("Ruthie's All Day")
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('12 Birch St')
 await label.fill('Other')
 await expect(page.getByText(/Search unavailable/)).toBeVisible()
 await maps.uncheck()
 await label.fill('Manual')
 await expect(page.getByRole('link',{name:/Directions in Google Maps/})).toHaveCount(0)
 await button('Save details').click()
 await expect(page.getByText('Saved for everyone.')).toBeVisible()
 expect(queries).toBe(4)
})

test('different branches keep independent rankings, labels and directions with no extra lookups',async({page,baseURL})=>{
 const towns=['Arlington','Fairfax']
 let queries=0
 await page.route('**/meal',async route=>{
  const req=route.request()
  if(req.method()!=='POST')return route.continue()
  if(req.postDataJSON().action==='lookup'){
   queries++
   return route.fulfill({headers:{'Access-Control-Allow-Origin':baseURL!},json:{
    choices:towns.map(town=>({id:'ChIJ_'+town,name:'Garden',text:'Garden, Pine St, '+town}))
   }})
  }
  const response=await route.fetch()
  await route.fulfill({response,json:{...await response.json(),lookupEnabled:true}})
 })
 await page.setViewportSize({width:320,height:740})
 await page.goto(baseURL!)
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('＋ Create meal').click()
 await page.getByLabel('Your name').fill('Alex')
 await button('Create meal').click()
 await button('Places').click()
 for(const town of towns){
  await page.getByLabel('Suggest a restaurant').fill('Gar')
  await page.getByRole('button',{name:new RegExp('Pine St, '+town)}).click()
  const branch=page.getByLabel('Location label')
  if(town==='Fairfax'){
   await expect(button('Add restaurant')).toBeDisabled()
   await branch.fill('Arlington')
   await expect(button('Add restaurant')).toBeDisabled()
  }
  await branch.fill(town)
  await button('Add restaurant').click()
  await expect(page.locator('.remove-row').getByText(town,{exact:true})).toBeVisible()
 }
 page.once('dialog',d=>d.accept())
 await button('Start voting').click()
 for(const town of towns){
  await page.locator('.place-confirm').filter({hasText:town}).click()
  await expect(page.locator('.preference').filter({hasText:town}).locator('a')).toHaveAttribute('href',new RegExp('destination_place_id=ChIJ_'+town))
 }
 await button('Move Garden · Fairfax up').click()
 await expect(page.locator('.preference').first()).toContainText('Fairfax')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await button('Results').click()
 await expect(page.getByText('Leading · Garden · Fairfax')).toBeVisible()
 await page.locator('.place-confirm').filter({hasText:'Fairfax'}).click()
 await expect(page.locator('.tally h2')).toContainText('Fairfax')
 await button('Overview').click()
 await button('Edit meal details').click()
 await expect(page.getByLabel('Location label')).toHaveValue('Fairfax')
 await expect(page.locator('.map-link')).toHaveAttribute('href',/destination_place_id=ChIJ_Fairfax/)
 expect(queries).toBe(2)
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('Pine St')
})
