import {expect,type Page} from '@playwright/test'

// Exercise the same sync as returning to a meal, without waiting ten seconds per turn.
export async function foreground(page:Page){
 await expect(page.getByRole('button',{name:'Overview',exact:true})).toBeEnabled()
 const read=page.waitForResponse(r=>r.url().endsWith('/meal')&&r.request().method()==='POST'&&r.request().postDataJSON().action==='get')
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await (await read).finished()
}
