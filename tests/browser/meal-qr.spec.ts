import {expect,test} from '@playwright/test'
import jsQR from 'jsqr'

test('locally rendered QR invites another browser to the same meal from either share surface',async({page,browser,baseURL})=>{
 const guest=await browser.newPage()
 try{
  await page.setViewportSize({width:320,height:700})
  await page.goto(baseURL!)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('＋ Create meal').click()
  await page.getByLabel('Your name').fill('Host')
  await button('Create meal').click()
  await page.getByText('Invitation link',{exact:true}).click()
  const url=await page.getByLabel('Invitation link').inputValue()
  expect(url).toMatch(/#meal=[a-f0-9]{64}$/)
  const modal=page.getByRole('dialog')
  const decode=async()=>{
   await button('Show QR code').click()
   await expect(modal).toBeVisible()
   expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
   const pixels=await modal.locator('canvas').evaluate((el:HTMLCanvasElement)=>{
    const copy=document.createElement('canvas')
    copy.width=copy.height=320
    const ctx=copy.getContext('2d')!
    ctx.drawImage(el,0,0,320,320)
    return Array.from(ctx.getImageData(0,0,320,320).data)
   })
   const code=jsQR(Uint8ClampedArray.from(pixels),320,320)
   expect(code?.data===url).toBe(true)
   return code!.data
  }
  await guest.goto(await decode())
  await guest.getByLabel('Your name').fill('Guest')
  await guest.getByRole('button',{name:'Join meal'}).click()
  await expect(guest.getByText('Participants · 2')).toBeVisible()
  await button('Done').click()
  await expect(modal).toBeHidden()
  await button('Split').click()
  await expect(button('Show QR code')).toBeHidden()
  await button('Invite people').click()
  await decode()
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await expect(modal).toBeHidden()
 }finally{await guest.close()}
})
