// Clicks through the Class 7-B story against the real API + database, and optionally saves screenshots.
// Needs the API (DEMO_MODE=1) and `npm run dev` running, or set APP_URL to the API serving the built site. Usage: node e2e/demo-flow.cjs [screenshot-folder] [--mobile]
const { chromium } = require('playwright-core')
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null
const MOBILE = process.argv.includes('--mobile')
const URL = process.env.APP_URL || 'http://localhost:5173' // http://localhost:4000 when the API serves the built site

;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage(
    MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } },
  )
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const shot = async (name, selector) => {
    if (!OUT) return
    if (selector) {
      await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await page.evaluate(() => window.scrollBy(0, -16))
    } else {
      await page.evaluate(() => window.scrollTo(0, 0))
    }
    await page.screenshot({ path: `${OUT}/${name}.png` })
  }
  const check = async (cond, msg) => {
    if (!(await cond)) throw new Error('FAILED: ' + msg)
    console.log('ok  ', msg)
  }
  const login = async (id) => {
    await page.goto(URL + '/login')
    await page.fill('#loginId', id)
    await page.fill('#password', 'campusfix123')
    await page.click('button:has-text("Sign in")')
    await page.waitForURL((u) => !u.pathname.startsWith('/login'))
  }
  const logout = () => page.click('button:has-text("Log out")')
  const openIssue = async (code) => {
    await page.goto(`${URL}/issues/${code}`)
    await page.waitForSelector(`text=${code}`)
  }

  await page.goto(URL + '/login')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.fill('#loginId', 's-7-b-1')
  await page.fill('#password', 'wrong')
  await page.click('button:has-text("Sign in")')
  await check(page.waitForSelector('text=Wrong ID or password.').then(() => true), 'wrong password shows one generic error')
  await shot('01-login')

  // Fresh sample data
  await login('s-7-b-1')
  await page.click('button:has-text("Reset demo")')
  await page.waitForSelector('text=Sample issues restored')
  await page.goto(URL + '/my-issues')
  await page.waitForSelector('text=CF-0001')
  await shot('02-my-issues')

  // 1. Student reports the sparking fan
  await page.click('a:has-text("+ New issue")')
  await page.fill('#title', 'Ceiling fan in Class 7-B is sparking')
  await page.fill('#description', 'Sparks and a burning smell when the fan is switched on.')
  await check(page.$eval('#category', (e) => e.value === 'Electrical'), 'suggested category Electrical')
  await check(page.$eval('#priority', (e) => e.value === 'URGENT'), 'suggested priority Urgent')
  await shot('03-report')
  await page.click('button:has-text("Submit report")')
  await page.waitForURL(/\/issues\/CF-\d+/)
  const code = page.url().split('/').pop()
  await check(page.waitForSelector('text=L1 · Class Teacher').then(() => true), `${code} saved and waiting at L1`)
  await shot('04-reported')
  await logout()

  // 2. Class Teacher (L1)
  await login('teacher-7-b')
  await page.waitForSelector(`text=${code}`)
  await check(page.isVisible(`text=${code}`), `${code} is in the L1 queue of teacher-7-b`)
  await shot('05-l1-queue')
  await openIssue(code)
  await shot('06-l1-action', 'text=Your action')
  await page.click('button:has-text("Verify & forward")')
  await page.waitForSelector('text=Forwarded to the Section Coordinator')
  await logout()

  // 3. Coordinator (L2)
  await login('coord-middle')
  await openIssue(code)
  await check(page.$eval('section select', (e) => e.selectedOptions[0].textContent === 'Maintenance'), 'Maintenance pre-selected')
  await shot('07-l2-assign', 'text=Your action')
  await page.click('button:has-text("Assign")')
  await page.waitForSelector('text=Assigned to Maintenance')
  await logout()

  // 4. Maintenance misses the 2 h deadline
  await login('staff-maint')
  await page.waitForSelector(`text=${code}`)
  await shot('08-l3-queue')
  await page.click('button:has-text("+1 h")')
  await page.waitForSelector('text=+1 h ·')
  await page.click('button:has-text("+1 h")')
  await page.waitForTimeout(800)
  await check(page.locator(`text=${code}`).count().then((n) => n === 0), `after 2 h ${code} left the Maintenance queue`)
  await logout()

  // 5. Principal reassigns
  await login('principal')
  await page.waitForSelector(`text=${code}`)
  await check(page.isVisible(`a:has-text("${code}")`), `${code} escalated to the Principal`)
  await shot('09-oversight')
  await openIssue(code)
  await shot('10-reassign', 'text=Your action')
  await page.click('button:has-text("Reassign")')
  await page.waitForSelector('text=Reassigned to Maintenance')
  await logout()

  // 6. Maintenance resolves
  await login('staff-maint')
  await openIssue(code)
  await page.click('button:has-text("Start work")')
  await page.waitForSelector('text=Mark resolved')
  await page.fill('input[placeholder^="What was done"]', 'Replaced the fan capacitor and wiring')
  await shot('11-resolve', 'text=Your action')
  await page.click('button:has-text("Mark resolved")')
  await page.waitForSelector('text=Replaced the fan capacitor')
  await logout()

  // 7. The student sees the whole history
  await login('s-7-b-1')
  await openIssue(code)
  await check(page.locator('text=Escalated').count().then((n) => n >= 1), 'student timeline shows the escalation')
  await shot('12-timeline', MOBILE ? 'text=Timeline' : null)

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors')
  await browser.close()
})().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
