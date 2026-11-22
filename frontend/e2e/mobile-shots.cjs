// Captures phone-size (390 × 844) screens of the Class 7-B story for the mobile flow slides.
// Needs `npm run dev` running. Usage: node e2e/mobile-shots.cjs <out-folder>
const { chromium } = require('playwright-core')
const OUT = process.argv[2]
const URL = 'http://localhost:5173'

;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))

  const shot = async (name, selector) => {
    if (selector) {
      await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await page.evaluate(() => window.scrollBy(0, -16))
    } else {
      await page.evaluate(() => window.scrollTo(0, 0))
    }
    await page.screenshot({ path: `${OUT}/${name}.png` })
    console.log('saved', name)
  }
  const login = async (id) => {
    await page.goto(URL + '/login')
    await page.fill('#loginId', id)
    await page.fill('#password', 'campusfix123')
    await page.click('button:has-text("Sign in")')
    await page.waitForURL((u) => !u.pathname.startsWith('/login'))
  }
  const logout = () => page.click('button:has-text("Log out")')

  await page.goto(URL + '/login')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await shot('m01-login')

  // Student: report, AI suggestion, duplicate check
  await login('s-7-b-1')
  await shot('m02-my-issues')
  await page.goto(URL + '/report')
  await page.fill('#title', 'Ceiling fan in Class 7-B is sparking')
  await page.fill('#description', 'Sparks and a burning smell when the fan is switched on.')
  await shot('m03-report')
  await shot('m04-ai', 'text=AI suggestion')
  await page.click('button:has-text("Submit report")')
  await page.waitForURL('**/my-issues')
  await page.goto(URL + '/report')
  await page.fill('#title', 'Fan sparking in 7-B')
  await page.fill('#description', 'The ceiling fan gives sparks')
  await shot('m05-duplicate', 'text=Similar open issues here')
  await logout()

  // Class Teacher (L1)
  await login('teacher-7-b')
  await page.goto(URL + '/queue')
  await shot('m06-l1-queue')
  await page.goto(URL + '/issues/CF-0008')
  await shot('m07-l1-action', 'text=Your action')
  await page.click('button:has-text("Verify & forward")')
  await logout()

  // Coordinator (L2)
  await login('coord-middle')
  await page.goto(URL + '/issues/CF-0008')
  await shot('m08-l2-assign', 'text=Your action')
  await page.click('button:has-text("Assign")')
  await logout()

  // Department (L3) misses the deadline
  await login('staff-maint')
  await shot('m09-l3-queue')
  await page.click('button:has-text("+1 h")')
  await page.click('button:has-text("+1 h")')
  await logout()

  // Principal
  await login('principal')
  await shot('m10-oversight', 'text=Escalated to you')
  await page.goto(URL + '/issues/CF-0008')
  await shot('m11-reassign', 'text=Your action')
  await page.click('button:has-text("Reassign")')
  await logout()

  // Department resolves
  await login('staff-maint')
  await page.goto(URL + '/issues/CF-0008')
  await page.click('button:has-text("Start work")')
  await page.fill('input[placeholder^="What was done"]', 'Replaced the fan capacitor and wiring')
  await shot('m12-resolve', 'text=Your action')
  await page.click('button:has-text("Mark resolved")')
  await logout()

  // Student sees the result
  await login('s-7-b-1')
  await page.goto(URL + '/issues/CF-0008')
  await shot('m13-timeline', 'text=Timeline')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.click('button[aria-label^="Notifications"]')
  await page.screenshot({ path: `${OUT}/m14-notifications.png` })
  await logout()

  // Admin
  await login('admin')
  await shot('m15-moderation')
  await page.click('button:has-text("Deadlines")')
  await shot('m16-deadlines')

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors')
  await browser.close()
})().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
