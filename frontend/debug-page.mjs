import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
page.on('console', message => console.log('CONSOLE', message.type(), message.text()))
page.on('pageerror', error => console.log('PAGEERROR', error.message))
await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' })
console.log('ROOT', await page.evaluate(() => document.getElementById('root')?.innerText || 'EMPTY'))
await browser.close()
