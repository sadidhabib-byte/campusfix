// Bangla for text the server sends in English: room, category and department names, notification messages,
// timeline notes and error messages. The server and its database stay in English (no migration, and the API and
// tests are unchanged); this file translates on the way to the screen. If the server's wording changes, a message
// simply shows in English until it is added here. Anything typed by a person (a title, a reason) passes through.
import { getLang, num } from './lang.js'

const NAMES = {
  // Categories (seed.js)
  Electrical: 'বৈদ্যুতিক',
  'Plumbing & Water': 'পানি ও পাইপলাইন',
  'Furniture & Building': 'আসবাব ও ভবন',
  Cleanliness: 'পরিচ্ছন্নতা',
  'IT & Wi-Fi': 'আইটি ও ওয়াই-ফাই',
  'Projector & Lab Equipment': 'প্রজেক্টর ও ল্যাবের যন্ত্রপাতি',
  Transport: 'যাতায়াত',
  'Fees & Administration': 'ফি ও প্রশাসন',
  Other: 'অন্যান্য',
  // Departments
  Maintenance: 'রক্ষণাবেক্ষণ',
  IT: 'আইটি',
  'Admin & Accounts': 'প্রশাসন ও হিসাব',
  // Shared places
  'Computer Lab': 'কম্পিউটার ল্যাব',
  'Science Lab': 'বিজ্ঞান ল্যাব',
  Library: 'লাইব্রেরি',
  Canteen: 'ক্যান্টিন',
  Playground: 'খেলার মাঠ',
  'Washroom (Ground Floor)': 'ওয়াশরুম (নিচতলা)',
  'Main Building': 'মূল ভবন',
  // Sections
  Primary: 'প্রাথমিক',
  Middle: 'মিডল',
  Senior: 'সিনিয়র',
  // Who owns a level (oversight table) and the system's own name in the timeline
  'Class Teacher': 'শ্রেণি শিক্ষক',
  'Section Coordinator': 'সেকশন সমন্বয়ক',
  Department: 'বিভাগ',
  Principal: 'প্রধান শিক্ষক',
  'System Admin': 'সিস্টেম অ্যাডমিন',
  System: 'সিস্টেম',
}

const DEPTS = '(Maintenance|IT|Admin & Accounts)'

// Patterns for the demo accounts' placeholder names; real names do not match and are shown as written
const NAME_PATTERNS = [
  [/^(.+) \(demo\)$/, (m) => `${name(m[1])} (ডেমো)`],
  [/^Class (\S+)$/, (m) => `শ্রেণি ${num(m[1])}`],
  [/^\d+-[A-Z]$/, (m) => num(m[0])],
  [/^Class Teacher (\S+)$/, (m) => `শ্রেণি শিক্ষক, ${num(m[1])}`],
  [/^Student (\d+), Class (\S+)$/, (m) => `শিক্ষার্থী ${num(m[1])}, শ্রেণি ${num(m[2])}`],
  [/^(Primary|Middle|Senior) Section Coordinator$/, (m) => `${NAMES[m[1]]} সেকশন সমন্বয়ক`],
  [new RegExp(`^Head of ${DEPTS}$`), (m) => `${NAMES[m[1]]} বিভাগের প্রধান`],
  [new RegExp(`^${DEPTS} Staff$`), (m) => `${NAMES[m[1]]} বিভাগের কর্মী`],
]

// A room, category, department, section or demo account name in the current language
export function name(text) {
  if (getLang() !== 'bn' || !text) return text
  if (NAMES[text]) return NAMES[text]
  for (const [re, fn] of NAME_PATTERNS) {
    const m = text.match(re)
    if (m) return fn(m)
  }
  return text
}

const PRIORITY = { URGENT: 'জরুরি', NORMAL: 'সাধারণ', LOW: 'কম জরুরি' }

// "45 min" / "1.5 h" from the server's reminders
const span = (s) => num(s.replace(/ min$/, ' মিনিট').replace(/ h$/, ' ঘণ্টা'))

// Moderation reasons (ai-service/app/moderation.py), joined with "; "
const REASONS = {
  Profanity: 'অশ্লীল ভাষা',
  'Possible threat against a person': 'কাউকে হুমকি দেওয়ার মতো কথা',
  'Insulting language': 'অপমানজনক ভাষা',
  'Contains a link (possible spam)': 'লিংক আছে (স্প্যাম হতে পারে)',
  'Looks like keyboard mashing': 'এলোমেলো কি-বোর্ড চাপা লেখা মনে হচ্ছে',
  'Repeated characters': 'একই অক্ষর বারবার',
  'The same word repeated': 'একই শব্দ বারবার',
  'Written in capitals': 'সব বড় হাতের অক্ষরে লেখা',
  'Flagged by the AI check': 'এআই যাচাইয়ে চিহ্নিত',
}
export const reasons = (text) => (getLang() === 'bn' && text ? text.split('; ').map((r) => REASONS[r] ?? r).join('; ') : text)

const EXACT = {
  // Errors from the API (backend/src)
  'Send hours for URGENT, NORMAL or LOW.': 'জরুরি, সাধারণ বা কম জরুরির জন্য ঘণ্টা দিন।',
  'Hours must be between 0.25 and 168.': 'ঘণ্টা ০.২৫ থেকে ১৬৮-এর মধ্যে হতে হবে।',
  'Login ID: 3–40 letters, numbers, dots or dashes.': 'লগইন আইডি: ৩–৪০টি ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, ডট বা ড্যাশ।',
  'Name is required.': 'নাম দিতে হবে।',
  'Choose a role.': 'একটি ভূমিকা বেছে নিন।',
  'A student needs a class.': 'শিক্ষার্থীর জন্য একটি শ্রেণি বেছে নিন।',
  'Department staff need a department.': 'বিভাগীয় কর্মীর জন্য একটি বিভাগ বেছে নিন।',
  'You cannot deactivate your own account.': 'নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যায় না।',
  'User not found.': 'ব্যবহারকারী পাওয়া যায়নি।',
  'Flag not found.': 'চিহ্নিত রিপোর্টটি পাওয়া যায়নি।',
  'Not found': 'পাওয়া যায়নি',
  'Internal server error': 'সার্ভারে একটি সমস্যা হয়েছে',
  'Please log in.': 'অনুগ্রহ করে লগইন করুন।',
  'Your session has expired. Please log in again.': 'আপনার সেশনের মেয়াদ শেষ। আবার লগইন করুন।',
  'You do not have access to this.': 'এটি দেখার অনুমতি আপনার নেই।',
  'Wrong ID or password.': 'আইডি বা পাসওয়ার্ড ভুল।',
  'Photos must be JPG, PNG or WebP images.': 'ছবি অবশ্যই JPG, PNG বা WebP হতে হবে।',
  'A photo is too large. Please take it again.': 'একটি ছবি অনেক বড়। আবার তুলুন।',
  'This action is not allowed at the issue’s current stage.': 'সমস্যাটির বর্তমান ধাপে এই কাজটি করা যায় না।',
  'Title and description are required.': 'শিরোনাম ও বিবরণ দিতে হবে।',
  'Unknown priority.': 'অজানা অগ্রাধিকার।',
  'You can attach up to 3 photos.': 'সর্বোচ্চ ৩টি ছবি যুক্ত করা যায়।',
  'Only students and class teachers can report issues.': 'শুধু শিক্ষার্থী ও শ্রেণি শিক্ষকেরা সমস্যা জানাতে পারেন।',
  'Choose a department.': 'একটি বিভাগ বেছে নিন।',
  'Give a reason for rejecting.': 'বাতিলের কারণ লিখুন।',
  // Errors raised in the app itself (api.js, lib/photos.js)
  'Cannot reach the CampusFix server. Check the Wi-Fi and the server address.':
    'CampusFix সার্ভারে পৌঁছানো যাচ্ছে না। ওয়াই-ফাই ও সার্ভারের ঠিকানা দেখুন।',
  'Only photos can be attached.': 'শুধু ছবি যুক্ত করা যায়।',
  'That photo is too large (over 30 MB).': 'ছবিটি অনেক বড় (৩০ MB-এর বেশি)।',
  'This photo could not be opened. Try taking it again, or choose a JPG or PNG.':
    'ছবিটি খোলা যায়নি। আবার তুলুন, অথবা JPG বা PNG ছবি বেছে নিন।',
  // Timeline notes
  'Reported by a teacher, so it starts at L2': 'শিক্ষক জানিয়েছেন, তাই এটি L2 থেকে শুরু হয়েছে',
  'Proof photo attached': 'কাজের প্রমাণের ছবি যুক্ত করা হয়েছে',
}

// [pattern, Bangla]; the s flag lets a title or reason at the end run over several lines
const PATTERNS = [
  // Errors
  [/^Password must be at least (\d+) characters\.$/, (m) => `পাসওয়ার্ড কমপক্ষে ${num(m[1])} অক্ষরের হতে হবে।`],
  [/^Login ID (.+) is already taken\.$/, (m) => `লগইন আইডি ${m[1]} আগে থেকেই ব্যবহৃত হচ্ছে।`],
  [/^This flag was already reviewed \(\w+\)\.$/, () => 'এই রিপোর্টটি আগেই পর্যালোচনা করা হয়েছে।'],
  [/^Issue (\S+) not found\.$/, (m) => `সমস্যা ${m[1]} পাওয়া যায়নি।`],
  [/^Request failed \((\d+)\)$/, (m) => `অনুরোধটি ব্যর্থ হয়েছে (${num(m[1])})`],
  // Notifications (backend/src/workflow.js, analysis.js, admin.js)
  [/^New issue (\S+) in your queue: (.*)$/s, (m) => `আপনার তালিকায় নতুন সমস্যা ${m[1]}: ${m[2]}`],
  [/^(\S+) was verified by your class teacher and sent to the coordinator$/, (m) => `${m[1]} আপনার শ্রেণি শিক্ষক যাচাই করে সমন্বয়কের কাছে পাঠিয়েছেন`],
  [/^(\S+) was assigned to (.+)$/, (m) => `${m[1]} ${name(m[2])} বিভাগকে দেওয়া হয়েছে`],
  [/^(\S+) was reassigned by the Principal to (.+)$/, (m) => `প্রধান শিক্ষক ${m[1]} নতুন করে ${name(m[2])} বিভাগকে দিয়েছেন`],
  [new RegExp(`^New job (\\S+) for ${DEPTS}: (.*)$`, 's'), (m) => `${name(m[2])} বিভাগের নতুন কাজ ${m[1]}: ${m[3]}`],
  [/^Work started on (\S+)$/, (m) => `${m[1]}-এর কাজ শুরু হয়েছে`],
  [/^(\S+) is resolved: (.*)$/s, (m) => `${m[1]} সমাধান হয়েছে: ${m[2]}`],
  [/^(\S+) is resolved$/, (m) => `${m[1]} সমাধান হয়েছে`],
  [/^(\S+) was rejected: (.*)$/s, (m) => `${m[1]} বাতিল করা হয়েছে: ${m[2]}`],
  [/^You missed the ([\d.]+) h deadline on (\S+); it moved up a level$/, (m) => `${m[2]}-এর ${num(m[1])} ঘণ্টার সময়সীমা পার হয়েছে; এটি পরের ধাপে চলে গেছে`],
  [/^(\S+) was escalated to you: (.*)$/s, (m) => `সময়সীমা পার হওয়ায় ${m[1]} আপনার কাছে এসেছে: ${m[2]}`],
  [/^(\S+) moved up a level after a missed deadline$/, (m) => `সময়সীমা পার হওয়ায় ${m[1]} পরের ধাপে গেছে`],
  [/^Reminder: (\S+) escalates in (.+?) unless you act: (.*)$/s, (m) => `মনে করিয়ে দেওয়া: ব্যবস্থা না নিলে ${span(m[2])} পরে ${m[1]} পরের ধাপে যাবে: ${m[3]}`],
  [/^(\S+) was flagged for review: (.*)$/s, (m) => `${m[1]} পর্যালোচনার জন্য চিহ্নিত হয়েছে: ${reasons(m[2])}`],
  [/^(\S+) was removed by an admin because it broke the reporting rules$/, (m) => `রিপোর্ট করার নিয়ম ভাঙায় অ্যাডমিন ${m[1]} সরিয়ে দিয়েছেন`],
  // Timeline notes
  [/^(URGENT|NORMAL|LOW) → (URGENT|NORMAL|LOW)$/, (m) => `${PRIORITY[m[1]]} → ${PRIORITY[m[2]]}`],
  [/^Assigned to (.+)$/, (m) => `${name(m[1])} বিভাগকে দেওয়া হয়েছে`],
  [/^Reassigned to (.+)$/, (m) => `নতুন করে ${name(m[1])} বিভাগকে দেওয়া হয়েছে`],
  [/^(\d+)% of the deadline used; (.+) left before it escalates$/, (m) => `সময়সীমার ${num(m[1])}% পার হয়েছে; পরের ধাপে যাওয়ার আগে আর ${span(m[2])} বাকি`],
  [/^Hidden by an admin after moderation review: (.*)$/s, (m) => `পর্যালোচনার পর অ্যাডমিন লুকিয়ে রেখেছেন: ${reasons(m[1])}`],
  [/^Class Teacher missed the ([\d.]+) h deadline; sent to the Section Coordinator$/, (m) => `শ্রেণি শিক্ষক ${num(m[1])} ঘণ্টার সময়সীমা পার করেছেন; সেকশন সমন্বয়কের কাছে পাঠানো হয়েছে`],
  [/^Coordinator missed the ([\d.]+) h deadline; auto-assigned to the suggested department$/, (m) => `সমন্বয়ক ${num(m[1])} ঘণ্টার সময়সীমা পার করেছেন; প্রস্তাবিত বিভাগকে নিজে থেকেই দেওয়া হয়েছে`],
  [/^Department missed the ([\d.]+) h deadline; escalated to the Principal$/, (m) => `বিভাগ ${num(m[1])} ঘণ্টার সময়সীমা পার করেছে; প্রধান শিক্ষকের কাছে পাঠানো হয়েছে`],
]

// A message, note or error from the server (or the app's own errors) in the current language
export function message(text) {
  if (getLang() !== 'bn' || !text) return text
  if (EXACT[text]) return EXACT[text]
  for (const [re, fn] of PATTERNS) {
    const m = text.match(re)
    if (m) return fn(m)
  }
  return text
}
