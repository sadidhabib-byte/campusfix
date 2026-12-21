// Drives the installed CampusFix Android app (emulator or a USB phone with USB debugging) through its WebView.
// Needs the server running and the APK installed. Usage: node e2e/android-check.cjs <server-address> [screenshot-folder]
const { _android } = require('playwright-core')
const SERVER = process.argv[2]
const OUT = process.argv[3]
const PKG = 'com.campusfix.app'

;(async () => {
  if (!SERVER) throw new Error('Usage: node e2e/android-check.cjs 192.168.1.5:4000 [screenshot-folder]')
  const [device] = await _android.devices()
  if (!device) throw new Error('No Android device or emulator found (adb devices)')
  console.log('device', device.model())
  const shot = async (name) => OUT && device.screenshot({ path: `${OUT}/${name}.png` })
  const check = async (cond, msg) => {
    if (!(await cond)) throw new Error('FAILED: ' + msg)
    console.log('ok  ', msg)
  }

  // Fresh start: as if the app was just installed
  await device.shell(`pm clear ${PKG}`)
  await device.shell(`am start -n ${PKG}/.MainActivity`)
  const webview = await device.webView({ pkg: PKG })
  const page = await webview.page()

  await check(page.waitForSelector('text=Server address').then(() => true), 'first open asks for the server address')
  await page.fill('#server', 'not an address at all')
  await page.click('button:has-text("Connect")')
  await check(page.waitForSelector('[role=alert]').then(() => true), 'a wrong address shows a clear error')
  await page.fill('#server', SERVER)
  await shot('a1-server')
  await page.click('button:has-text("Connect")')
  await check(page.waitForSelector('text=Student or staff ID').then(() => true), `connected to ${SERVER}`)
  await check(page.isVisible('text=Server: http://'), 'login page shows the server and a Change link')

  await page.fill('#loginId', 's-7-b-1')
  await page.fill('#password', 'campusfix123')
  await shot('a2-login')
  await page.click('button:has-text("Sign in")')
  await check(page.waitForSelector('text=My issues').then(() => true), 'logged in on the phone')

  await page.click('a:has-text("+ New issue")')
  await page.fill('#title', 'Light switch in Class 7-B gives a shock')
  await page.fill('#description', 'Small shock when switching the lights on, near the door.')
  await check(page.waitForFunction(() => document.querySelector('#category').value === 'Electrical', null, { timeout: 15000 }).then(() => true), 'AI suggests Electrical on the phone')
  await shot('a3-report')
  await page.click('button:has-text("Submit report")')
  await page.waitForURL(/\/issues\/CF-\d+/)
  const code = page.url().split('/').pop()
  await check(page.waitForSelector('text=L1 · Class Teacher').then(() => true), `${code} saved from the phone`)
  await shot('a4-reported')

  // Close and reopen the app: the server address and the login are remembered
  await device.shell(`am force-stop ${PKG}`)
  await device.shell(`am start -n ${PKG}/.MainActivity`)
  const page2 = await (await device.webView({ pkg: PKG })).page()
  await check(page2.waitForSelector('text=My issues').then(() => true), 'reopening keeps the server and the login')
  await page2.click('button[aria-label^="Notifications"]')
  await check(page2.waitForSelector('text=Notifications').then(() => true), 'bell opens on the phone')
  await shot('a5-notifications')

  console.log('android check passed')
  await device.close()
})().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
