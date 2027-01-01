import {test,expect} from '@playwright/test'

test('Google search is opt-in, saves a link and keeps manual entry after a quota rejection',async({page,baseURL})=>{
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
 await page.goto(baseURL!)
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('＋ Create meal').click()
 await page.getByLabel('Your name').fill('Alex')
 await button('Create meal').click()
 await button('Places').click()
 const suggestion=page.getByLabel('Suggest a restaurant')
 for(const input of ["Ruthie's all","Ruthie's"]){
  await button('Find on Google Maps').click()
  await page.getByLabel('Search Google Maps').fill(input)
  await button("Ruthie's All Day, 12 Birch St").click()
  await expect(suggestion).toHaveValue("Ruthie's All Day")
  if(queries===1){
   await button('Add restaurant').click()
   await expect(suggestion).toHaveValue('')
  }else{
   await expect(page.getByText(/This location is already listed/)).toBeVisible()
   await expect(button('Add restaurant')).toBeDisabled()
  }
 }
 await button('Overview').click()
 const label=page.getByLabel('Confirmed restaurant')
 await label.fill('Our cafe')
 expect(queries).toBe(2)
 await button('Find on Google Maps').click()
 await page.getByLabel('Search Google Maps').fill("Ruthie's all")
 await button("Ruthie's All Day, 12 Birch St").click()
 await button('Save details').click()
 await expect(page.getByText('Saved for everyone.')).toBeVisible()
 await page.reload()
 await page.getByRole("button",{name:/Ruthie's All Day/}).click()
 await expect(page.getByRole('link',{name:/Directions in Google Maps/})).toHaveAttribute('href',/destination_place_id=ChIJ_example/)
 await expect(label).toHaveValue("Ruthie's All Day")
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('12 Birch St')
 await button('Find on Google Maps').click()
 await page.getByLabel('Search Google Maps').fill('Other')
 await expect(page.getByText(/Search unavailable/)).toBeVisible()
 await label.fill('Manual')
 await expect(page.getByRole('link',{name:/Directions in Google Maps/})).toHaveCount(0)
 await button('Save details').click()
 await expect(page.getByText('Saved for everyone.')).toBeVisible()
 expect(queries).toBe(4)
})
