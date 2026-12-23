import {test,expect,type Page} from '@playwright/test'

async function loseResponse(page:Page,action:string){
 const actions:string[]=[]
 await page.route('**/meal',async route=>{
  const req=route.request()
  if(req.method()==='POST'){
   const op=req.postDataJSON().action
   actions.push(op)
   if(op===action){
    // Wait for a real successful commit, then simulate a dropped reply.
    const response=await route.fetch()
    expect(response.status()).toBe(200)
    return route.abort('failed')
   }
  }
  return route.continue()
 })
 return actions
}

test('recover a lost create and join reply with one read each',async({page,browser,baseURL})=>{
 const guest=await browser.newPage()
 try{
  const create=await loseResponse(page,'create')
  await page.goto(baseURL!)
  await page.getByRole('button',{name:'Create meal'}).click()
  await expect(page.getByRole('heading',{level:1})).toBeFocused()
  await page.getByLabel('Your name').fill('Alex')
  await page.getByRole('button',{name:'Create meal'}).click()
  await expect(page.getByText('Participants · 1')).toBeVisible()
  await expect(page.getByRole('heading',{level:1})).toBeFocused()
  expect(create.slice(0,2)).toEqual(['create','get'])
  expect(create.filter(x=>x==='create')).toHaveLength(1)
  await page.getByText('Invitation link',{exact:true}).click()
  const join=await loseResponse(guest,'join')
  await guest.goto(await page.getByLabel('Invitation link').inputValue())
  await guest.getByLabel('Your name').fill('Blair')
  await guest.getByRole('button',{name:'Join meal'}).click()
  await expect(guest.getByText('Participants · 2')).toBeVisible()
  expect(join.slice(0,2)).toEqual(['join','get'])
  expect(join.filter(x=>x==='join')).toHaveLength(1)
  await guest.reload()
  await guest.getByRole('button',{name:/New Meal/}).click()
  await expect(guest.getByText('Blair (you)')).toBeVisible()
  await expect(guest.getByText('Participants · 2')).toBeVisible()
 }finally{await guest.close()}
})

test('discard prototype meals while preserving the shared meal on reload',async({page,baseURL})=>{
 await page.goto(baseURL!)
 await page.getByRole('button',{name:'Create meal'}).click()
 await page.getByLabel('Your name').fill('Reader')
 await page.getByRole('button',{name:'Create meal'}).click()
 await expect(page.getByText('Reader (you)')).toBeVisible()
 await page.evaluate(()=>localStorage.setItem('forkcast.meals.v1','[{"demo":true},{"demo":false}]'))
 await page.reload()
 await expect(page.getByText(/Local meals & example tools/)).toHaveCount(0)
 expect(await page.evaluate(()=>localStorage.getItem('forkcast.meals.v1'))).toBeNull()
 await page.getByRole('button',{name:/New Meal/}).click()
 await expect(page.getByText('Reader (you)')).toBeVisible()
})
