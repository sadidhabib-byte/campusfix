// Clicks through the Class 7-B story in the draft site and saves screenshots for the deck.
const { chromium } = require('playwright-core')
const OUT = process.argv[2] // optional folder for screenshots
const URL = 'http://localhost:5173'

;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const shot = (name) => (OUT ? page.screenshot({ path: `${OUT}/${name}.png` }) : null)
  const check = async (cond, msg) => { if (!(await cond)) throw new Error('FAILED: ' + msg); console.log('ok  ', msg) }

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
  await page.fill('#loginId', 's-7-b-1')
  await page.fill('#password', 'wrong')
  await page.click('button:has-text("Sign in")')
  await check(page.isVisible('text=Wrong ID or password.'), 'wrong password shows one generic error')
  await shot('01-login')

  // 1. Student reports the sparking fan; the AI suggests Electrical + Urgent
  await login('s-7-b-1')
  await page.click('a:has-text("Report issue")')
  await page.fill('#title', 'Ceiling fan in Class 7-B is sparking')
  await page.fill('#description', 'Sparks and a burning smell when the fan is switched on.')
  await check(page.$eval('#category', (e) => e.value === 'Electrical'), 'AI suggests Electrical')
  await check(page.$eval('#priority', (e) => e.value === 'URGENT'), 'AI suggests Urgent')
  await shot('02-report')
  await page.click('button:has-text("Submit report")')
  await page.waitForURL('**/my-issues')
  await check(page.isVisible('text=CF-0008'), 'new issue CF-0008 appears in My issues')
  await shot('03-my-issues')
  await logout()

  // Duplicate check: a second student-style report about the same fan finds CF-0008
  await login('teacher-7-b')
  await page.goto(URL + '/report')
  await page.fill('#title', 'Fan sparking in 7-B')
  await page.fill('#description', 'The ceiling fan gives sparks')
  await check(page.isVisible('text=Support this instead'), 'similar-issue panel finds the existing fan report')
  await shot('04-duplicate')

  // 2. Class Teacher (L1) verifies and forwards
  await page.goto(URL + '/queue')
  await check(page.isVisible('text=CF-0008'), 'CF-0008 is in the L1 queue of teacher-7-b')
  await shot('05-l1-queue')
  await page.goto(URL + '/issues/CF-0008')
  await page.click('button:has-text("Verify & forward")')
  await check(page.isVisible('text=Forwarded to the Section Coordinator'), 'timeline shows the forward')
  await logout()

  // 3. Coordinator (L2) assigns to Maintenance (pre-selected)
  await login('coord-middle')
  await page.goto(URL + '/issues/CF-0008')
  await check(page.$eval('select', (e) => e.value === 'Maintenance'), 'AI department Maintenance pre-selected')
  await shot('06-l2-assign')
  await page.click('button:has-text("Assign")')
  await logout()

  // 4. Maintenance misses the 2 h deadline -> escalated to the Principal
  await login('staff-maint')
  await check(page.isVisible('text=CF-0008'), 'CF-0008 is in the Maintenance L3 queue')
  await page.click('button:has-text("+1 h")')
  await page.click('button:has-text("+1 h")')
  await check(page.locator('text=CF-0008').count().then((n) => n === 0), 'after 2 h CF-0008 left the Maintenance queue')
  await logout()

  await login('principal')
  await check(page.isVisible('text=Escalated to you'), 'principal oversight page loads')
  await check(page.isVisible('a:has-text("CF-0008")'), 'CF-0008 escalated to the Principal')
  await shot('07-oversight')
  await page.goto(URL + '/issues/CF-0008')
  await page.click('button:has-text("Reassign")')
  await logout()

  // 5. Maintenance starts work and resolves it
  await login('staff-maint')
  await page.goto(URL + '/issues/CF-0008')
  await page.click('button:has-text("Start work")')
  await page.fill('input[placeholder^="What was done"]', 'Replaced the fan capacitor and wiring')
  await page.click('button:has-text("Mark resolved")')
  await check(page.isVisible('text=Replaced the fan capacitor'), 'resolved with a note')
  await logout()

  // 6. The student sees the full timeline and notifications
  await login('s-7-b-1')
  await page.goto(URL + '/issues/CF-0008')
  await check(page.locator('text=Escalated').count().then((n) => n >= 1), 'student timeline shows the escalation')
  await shot('08-timeline')
  await page.click('button[aria-label^="Notifications"]')
  await shot('09-notifications')
  await logout()

  // Admin moderation + analytics
  await login('admin')
  await check(page.isVisible('text=test test asdf'), 'flagged spam is in the moderation queue')
  await shot('10-admin')
  await page.click('button:has-text("Analytics")')
  await shot('11-analytics')

  // Phone width
  await page.setViewportSize({ width: 390, height: 844 })
  await logout()
  await login('s-7-b-1')
  await page.goto(URL + '/issues/CF-0008')
  await shot('12-mobile')

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors')
  await browser.close()
})().catch((e) => { console.error(e.message); process.exit(1) })
