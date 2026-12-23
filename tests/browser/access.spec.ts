import {test,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {randomBytes,createHash} from 'node:crypto'

test('Owner grants, pauses and revokes access without a meal',async({page,browser,baseURL})=>{
 const sql=(q:string)=>execFileSync('psql',['-Xq','postgresql://postgres:postgres@127.0.0.1:54322/postgres','-v','ON_ERROR_STOP=1','-c',q])
 const key=()=>randomBytes(32).toString('hex')
 const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
 const owner=key(),friend=key(),backup=key()
 const ids=[owner,friend,backup].map(k=>"'"+hash(k)+"'").join(',')
 const guest=await browser.newPage()
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 const init=(k:string)=>localStorage.setItem('forkcast.scan-device.v1',k)
 sql(`insert into forkcast_private.scan_devices(approval_id,label,kind,remaining,until_at) values ('${hash(owner)}','Phone','owner',0,'infinity')`)
 try{
  await page.addInitScript(init,owner)
  await guest.addInitScript(init,friend)
  await page.setViewportSize({width:320,height:800})
  await page.goto(baseURL!)
  await button('Manage Forkcast').click()
  await expect(page.getByText('Phone (this browser)')).toBeVisible()
  page.on('dialog',d=>d.accept())
  for(const paused of [true,false]){
   const response=page.waitForResponse(r=>r.url().endsWith('/meal/access')&&r.request().method()==='POST'&&r.request().postDataJSON().command==='pause',{timeout:10000})
   await button(paused?'Pause scanning':'Resume scanning').click()
   const result=await response
   expect(result.status()).toBe(200)
   expect((await result.json()).paused).toBe(paused)
  }
  await expect(button('Pause scanning')).toBeVisible()
  await page.getByLabel('Device name').fill('Friend')
  await button('Create private link').click()
  await expect(page.getByText(/One use within 24 hours/)).toBeVisible()
  const url=await page.getByLabel('Scan invitation').inputValue()
  await guest.goto(url)
  await guest.getByRole('button',{name:'Enable scanning here'}).click()
  await expect(guest.getByText(/Guest scanning enabled/)).toBeVisible()
  expect(new URL(guest.url()).hash.length).toBe(0)
  await guest.getByRole('button',{name:'Done',exact:true}).click()
  await expect(guest.getByText('Manage Forkcast')).toHaveCount(0)
  await button('Refresh').click()
  await expect(button('Revoke Friend')).toBeVisible()
  await page.getByLabel('Device name').fill('Tablet')
  await page.locator('.admin select').selectOption('owner')
  await page.getByLabel('Approval ID from your own device').fill(hash(backup))
  await button('Grant owner access').click()
  await expect(button('Revoke Tablet')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await button('Revoke Friend').click()
  await expect(button('Revoke Friend')).toHaveCount(0)
  await expect(button('Revoke Tablet')).toBeVisible()
 }finally{
  await guest.close()
  sql(`update forkcast_private.scan_control set paused=false where singleton;delete from forkcast_private.scan_devices where approval_id in (${ids})`)
 }
})
