import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
const url=process.argv[2]||'http://127.0.0.1:5188/';
const out='playtest-results/art-'+new URL(url).hostname;
await mkdir(out,{recursive:true});
try {
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const act=id=>page.locator(`[data-action="${id}"]`).click();
 const shot=async id=>{await page.waitForTimeout(256);await page.screenshot({path:`${out}/${id}.png`,animations:'disabled'})};
 await page.goto(url);await act('settings'); await act('pref:quickText');await act('back');
 for(let i=0;i<6;i++){
   await act('chapters'); await act(`level:${i}`);await page.locator('.talk-panel').waitFor();await page.waitForLoadState('networkidle');await shot(`stage${i}`);
   await page.keyboard.press('Escape');await page.locator('#pause-toggle').waitFor(); await page.keyboard.down('d');await page.waitForTimeout(700);await page.keyboard.up('d');await shot(`run${i}`);
   await page.keyboard.press('Escape');await act('title');
 }
 await act('home');await page.waitForTimeout(500);await shot('home');
 if(errors.length)throw Error(errors.join(', '));
 console.log('All six chapter intros, first steps and farmhouse rendered with zero script exceptions.');
}finally {await browser.close()}
