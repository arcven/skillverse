import { business, inventory, marketing, money, numeric, integer, products, channels } from "../core/simulations.js";
import { formulaMatches } from "../core/spreadsheet.js";

/** @typedef {import("../core/contracts.js").Mission} Mission */
/** @typedef {import("../core/contracts.js").MissionRun} MissionRun */
/** @typedef {import("../core/contracts.js").Field} Field */
/** @typedef {import("../core/contracts.js").Choice} Choice */
/** @param {string} label @param {unknown} pass */
const objective = (label, pass) => ({ label, pass: Boolean(pass) });
/** @param {string} id @param {string} label @param {number} limit @param {{min?:number}} options @returns {Extract<Field, {kind:"number"}>} */
const number = (id, label, limit, options = {}) => ({ id, label, kind: "number", limit, ...options });
/** @param {string} id @param {string} label @param {Choice[]} options @returns {Extract<Field, {kind:"select"}>} */
const select = (id, label, options) => ({ id, label, kind: "select", options });
/** @param {string} value @param {string} label */
const option = (value, label) => ({ value, label });
/** @param {string} id @param {string} from @param {string} subject @param {string} body */
const message = (id, from, subject, body) => ({ id, from, subject, body });

const businessFields = [
  select("product", "Product", Object.entries(products).map(([id, product]) =>
    option(id, product.name + " · unit cost " + money(product.cost) + " · reference price " + money(product.fair)))),
  number("units", "Units to buy", 500, { min: 1 }),
  number("price", "Selling price (₹)", 3000, { min: 1 }),
  number("ads", "Marketing budget (₹)", 20000),
  number("fixed", "Operating expenses (₹)", 20000)
];

const repairFields = [
  select("lease", "Warehouse", [option("keep", "Keep larger warehouse · ₹9,000"), option("small", "Downsize · ₹4,000")]),
  select("software", "Software", [option("keep", "Keep overlapping tools · ₹4,000"), option("trim", "Consolidate tools · ₹1,000")]),
  number("price", "New unit price (₹)", 800, { min: 1 })
];
/** @param {MissionRun} run */
function repair(run) {
  const fields = run.fields;
  if (!["keep", "small"].includes(fields.lease) || !["keep", "trim"].includes(fields.software) || integer(fields.price, 1, 800) === null) {
    return { error: "Choose a warehouse and software plan, and set a whole-rupee price." };
  }
  return business({ product: "notebook", units: 108, price: fields.price, ads: 0,
    fixed: (fields.lease === "small" ? 4000 : 9000) + (fields.software === "trim" ? 1000 : 4000) });
}

const reportCells = { A1: "Product", B1: "Units", C1: "Price", D1: "Unit cost", E1: "Revenue", F1: "Cost",
  A2: "Notebooks", B2: "30", C2: "320", D2: "140", A3: "Totes", B3: "22", C3: "460", D3: "220",
  D5: "Totals", D6: "Profit", B6: "2500", A6: "Fixed expenses" };
const statCells = { A1: "Tickets", A2: "12", A3: "18", A4: "9", A5: "21",
  C1: "Metric", D1: "Formula", C2: "Total", C3: "Average", C4: "Minimum", C5: "Maximum", C6: "Growth on 12 (25%)" };
/** @param {Record<string,string>} cells */
const locked = cells => Object.keys(cells);
const accountingAccounts = ["Cash", "Owner equity", "Supplies", "Service revenue"].map(name => option(name, name));
const journal = [
  { id: "capital", label: "Owner contributes ₹8,000", debit: "Cash", credit: "Owner equity", amount: 8000 },
  { id: "supplies", label: "Buy supplies for ₹1,500 cash", debit: "Supplies", credit: "Cash", amount: 1500 },
  { id: "sale", label: "Receive ₹2,400 for services", debit: "Cash", credit: "Service revenue", amount: 2400 }
];
const responseFields = [
  select("late", "Asha · missed delivery", [option("blame", "Blame the carrier and close the case"), option("resolve", "Apologize, give the revised date, and offer a refund if it misses again"), option("promise", "Guarantee delivery this afternoon without checking")]),
  select("damaged", "Noor · damaged item", [option("deny", "Reject the complaint without reviewing it"), option("resolve", "Acknowledge the fault and offer a replacement or refund"), option("upsell", "Offer a paid upgrade as the only option")]),
  select("invoice", "Sam · duplicate invoice", [option("resolve", "Check the records and send a corrected invoice with a clear explanation"), option("repeat", "Resend both invoices"), option("share", "Forward another customer’s invoice as an example")])
];
const complaints = [
  message("late", "Asha · Customer", "My order missed its delivery date", "The order was meant to arrive Monday. I need a realistic date or a way to cancel."),
  message("damaged", "Noor · Customer", "The tote arrived with a broken strap", "I opened the package today and the strap was already torn. Could you put this right?"),
  message("invoice", "Sam · Customer", "I received two invoices", "Both invoices seem to cover the same order. Please confirm what I actually owe.")
];
const safetyMail = [
  message("urgent", "Payroll Desk <alerts@staff-payroll.example>", "Payroll lock notice", "Your pay will be locked in 10 minutes. Open the button labeled Staff Portal. In this fictional message, the displayed destination is login.staff-review.example. Your known workplace directory lists payroll.office.example."),
  message("file", "Shared Drive <delivery@unknown-files.example>", "Unexpected invoice file", "An unfamiliar sender included an attachment labeled invoice.pdf.exe. You did not request an invoice. No real attachment is included."),
  message("routine", "Help Desk <help@office.example>", "Scheduled window cleaning", "Window cleaning is booked for Friday. No payment, login, link, or attachment is requested.")
];

/** @type {Mission[]} */
export const missions = [
  {
    id: "first-startup", title: "Your First Startup", world: "entrepreneur", level: "Beginner", minutes: 8, xp: 85,
    skills: ["Entrepreneurship", "Financial literacy"], apps: ["business", "mail", "calculator"],
    story: "You have ₹50,000 in fictional capital and one week to test a product. Buy inventory, set a price, fund marketing and reserve at least ₹2,000 for operations. Finish with a profit and serve at least 45 customers.",
    hint: "Compare the reference prices and unit costs. Demand rises by roughly one unit per ₹240 of marketing and falls by one per ₹6 above the reference price.",
    feedback: "Purchasing inventory uses cash immediately. Only the cost of items sold reduces profit this period. Unsold inventory still has value.",
    fields: businessFields, mail: [message("brief", "Mira · Incubator lead", "Your first launch", "Try a small batch before scaling. You have ₹50,000 of fictional funds. Build a plan in Business Dashboard, run the forecast, then check your objectives.")],
    preview: run => business(run.fields), check(run) {
      const result = business(run.fields);
      const ran = run.tried && result.error === undefined;
      return [objective("Run a valid plan with at least ₹2,000 for operations", ran && Number(run.fields.fixed) >= 2000),
        objective("Serve at least 45 customers", ran && result.sold >= 45),
        objective("Earn a positive profit", ran && result.profit > 0)];
    }
  },
  {
    id: "turnaround", title: "Save a Failing Business", world: "entrepreneur", level: "Intermediate", minutes: 9, xp: 145,
    skills: ["Entrepreneurship", "Problem-solving"], apps: ["business", "mail", "spreadsheet"],
    story: "A notebook shop priced at ₹250 is losing money. Review its recurring costs, cut at least ₹5,000 in overhead, adjust the price and keep at least 75 sales while returning to profitability.",
    hint: "Downsizing saves ₹5,000. Consolidating overlapping tools saves ₹3,000. Higher prices improve margin but can reduce demand.",
    feedback: "Removing recurring overhead raises profit without reducing each unit’s contribution. Compare that with a price rise, which also changes demand.",
    initial: { cells: { A1: "Previous month", A2: "Warehouse", B2: "9000", A3: "Software", B3: "4000", A4: "Unit cost", B4: "140", A5: "Price", B5: "250", A6: "Units sold", B6: "108", A7: "Profit", B7: "=B6*(B5-B4)-B2-B3" } },
    fields: repairFields, preview: repair, check(run) {
      const result = repair(run);
      const ran = run.tried && result.error === undefined;
      return [objective("Cut at least ₹5,000 from overhead", ran && result.expenses <= 8000),
        objective("Change the price and project a profit", ran && Number(run.fields.price) !== 250 && result.profit > 0),
        objective("Project at least 75 sales", ran && result.sold >= 75)];
    }
  },
  {
    id: "pricing", title: "Product Pricing Challenge", world: "entrepreneur", level: "Beginner", minutes: 6, xp: 75,
    skills: ["Financial literacy", "Entrepreneurship"], apps: ["business", "calculator"],
    story: "A new kit uses ₹90 of materials, ₹55 of labour and ₹15 of packaging. Fixed setup costs are ₹4,200. Set a whole-rupee price up to ₹330 with at least 35% gross margin, then work out how many units cover setup.",
    hint: "Gross margin is (price − unit cost) ÷ price. Round break-even units up so their contribution fully covers setup.",
    feedback: "Margin is measured against the selling price. Break-even uses contribution per unit and rounds up to a whole item.",
    fields: [number("cost", "Manufacturing cost per unit (₹)", 330), number("price", "Your selling price (₹)", 330), number("breakEven", "Break-even units", 1000)],
    check(run) {
      const price = integer(run.fields.price, 161, 330);
      return [objective("Calculate the manufacturing cost", numeric(run.fields.cost) === 160),
        objective("Set a price with at least 35% gross margin", price !== null && (price - 160) / price >= .35),
        objective("Calculate the whole-unit break-even point", price !== null && integer(run.fields.breakEven) === Math.ceil(4200 / (price - 160)))];
    }
  },
  {
    id: "complaints", title: "Manage Customer Complaints", world: "entrepreneur", level: "Beginner", minutes: 6, xp: 80,
    skills: ["Communication", "Entrepreneurship"], apps: ["mail", "business"], mail: complaints, fields: responseFields,
    story: "Three customers have contacted your shop. Read their messages in Mail and choose a reply for each one in Business Dashboard.",
    hint: "Acknowledge the issue, give a fair next step, and avoid promising anything you cannot confirm.",
    feedback: "Specific next steps, honest timelines and fair remedies help customers decide what to do.",
    check: run => complaints.map(item => objective("Read and resolve “" + item.subject + "”", run.read.includes(item.id) && run.fields[item.id] === "resolve"))
  },
  {
    id: "marketing", title: "Marketing Budget Simulator", world: "entrepreneur", level: "Intermediate", minutes: 9, xp: 135,
    skills: ["Entrepreneurship", "Financial literacy"], apps: ["business", "calculator"],
    story: "Spend at most ₹3,600 on two or more advertising channels. Attract at least 70 simulated customers and keep acquisition cost to ₹45 or below. Each customer contributes ₹95 before advertising.",
    hint: "Compare customers per placement. Each channel rounds its total conversions down after all placements are counted.",
    feedback: "A low cost per click can still buy expensive customers. Compare acquisition cost and contribution after campaign spend.",
    fields: channels.map(channel => number(channel.id, channel.name + " placements · " + money(channel.cost) + ", " +
      channel.visits + " visits, " + (channel.conversion * 100).toFixed(1).replace(/\.0$/, "") + "% conversion", 20)),
    preview: run => marketing(run.fields), check(run) {
      const result = marketing(run.fields);
      const ran = run.tried && result.error === undefined;
      return [objective("Run a valid campaign using at least two channels", ran && result.rows.filter(row => row.spend > 0).length >= 2),
        objective("Acquire at least 70 customers", ran && result.customers >= 70),
        objective("Keep acquisition cost at ₹45 or lower", ran && result.cac !== null && result.cac <= 45)];
    }
  },
  {
    id: "inventory", title: "Inventory Management", world: "entrepreneur", level: "Intermediate", minutes: 9, xp: 140,
    skills: ["Entrepreneurship", "Problem-solving"], apps: ["business", "calculator"],
    story: "Demand is 52 units in week one and 76 in week two. Each unit costs ₹125 and sells for ₹190. Start with ₹20,000 and plan two orders. Serve all customers and finish with no more than 8 unsold units.",
    hint: "Unsold stock carries into week two. Sales from week one add cash before the second order.",
    feedback: "Insufficient stock loses sales. Excess stock ties up cash and remains a cost when deciding what to buy next.",
    fields: [number("first", "Week 1 order", 160), number("reorder", "Week 2 reorder", 160)], preview: run => inventory(run.fields),
    check(run) {
      const result = inventory(run.fields);
      const ran = run.tried && result.error === undefined;
      return [objective("Run a plan within available cash", ran),
        objective("Meet all demand across both weeks", ran && result.missed === 0),
        objective("Finish with no more than 8 units in stock", ran && result.leftover <= 8)];
    }
  },
  {
    id: "business-report", title: "Build a Business Report", world: "entrepreneur", level: "Intermediate", minutes: 12, xp: 165,
    skills: ["Financial literacy", "Digital literacy"], apps: ["spreadsheet", "calculator", "notes"],
    story: "Complete the worksheet. Calculate revenue in E2–E3, costs in F2–F3, totals in E5 and F5, and net profit in E6. Fixed expenses are already in B6.",
    hint: "Try =B2*C2 for revenue. Use =SUM(E2:E3) for its total and subtract both total cost and fixed expenses when finding profit.",
    feedback: "Referencing source cells lets the report update automatically. Separating sales, direct costs and fixed expenses shows how profit was earned.",
    initial: { cells: reportCells, locked: locked(reportCells) },
    check: ({ cells }) => [
      objective("Calculate both revenue rows using formulas", formulaMatches(cells, "E2", 9600) && formulaMatches(cells, "E3", 10120)),
      objective("Calculate both cost rows using formulas", formulaMatches(cells, "F2", 4200) && formulaMatches(cells, "F3", 4840)),
      objective("Calculate revenue, cost and net profit totals", formulaMatches(cells, "E5", 19720) && formulaMatches(cells, "F5", 9040) && formulaMatches(cells, "E6", 8180))
    ]
  },
  {
    id: "accounting", title: "Your First Accounting Assignment", world: "entrepreneur", level: "Intermediate", minutes: 10, xp: 155,
    skills: ["Financial literacy", "Problem-solving"], apps: ["business", "calculator"],
    story: "Prepare a double-entry journal for three transactions. Choose the debit account, credit account and equal rupee amount for each.",
    hint: "Cash and Supplies are assets. An increase in an asset is a debit. An increase in owner equity or service revenue is a credit.",
    feedback: "Each transaction has equal debit and credit amounts. Account choices explain whether cash came from an owner, an operation or the sale of an asset.",
    fields: journal.flatMap(entry => [
      select(entry.id + "Debit", entry.label + " · debit", accountingAccounts),
      select(entry.id + "Credit", entry.label + " · credit", accountingAccounts),
      number(entry.id + "Amount", entry.label + " · amount (₹)", 10000)
    ]),
    check: run => journal.map(entry => objective("Journal “" + entry.label + "”",
      run.fields[entry.id + "Debit"] === entry.debit && run.fields[entry.id + "Credit"] === entry.credit &&
      numeric(run.fields[entry.id + "Amount"]) === entry.amount))
  },
  {
    id: "organize", title: "Organize the Office Computer", world: "technology", level: "Beginner", minutes: 7, xp: 75,
    skills: ["Digital literacy", "Productivity"], apps: ["files", "mail"],
    story: "Tidy the shared workspace. In File Explorer, create folders named Reports and Planning at the top level. Rename final-final.txt to Quarterly Report.txt and move it to Reports. Move kickoff.txt to Planning.",
    hint: "Use the Rename text field and the Move to folder selector. You can move any file without dragging.",
    feedback: "Clear names and a predictable folder structure make handoffs easier and reduce duplicate work.",
    initial: { files: [{ id: "report", name: "final-final.txt", type: "file", parent: "", content: "Quarterly reporting notes" },
      { id: "kickoff", name: "kickoff.txt", type: "file", parent: "", content: "Project kickoff notes" }] },
    check(run) {
      /** @param {string} name */
      const folder = name => run.files.find(file => file.type === "folder" && file.name.toLowerCase() === name && !file.parent);
      const reports = folder("reports"), planning = folder("planning");
      return [objective("Create the Reports and Planning folders", reports && planning),
        objective("Rename and file the original quarterly report", reports && run.files.some(file =>
          file.id === "report" && file.name.toLowerCase() === "quarterly report.txt" && file.parent === reports.id)),
        objective("File the original kickoff note in Planning", planning && run.files.some(file => file.id === "kickoff" && file.parent === planning.id))];
    }
  },
  {
    id: "spreadsheet-master", title: "Spreadsheet Master", world: "technology", level: "Intermediate", minutes: 10, xp: 150,
    skills: ["Digital literacy", "Productivity"], apps: ["spreadsheet", "calculator"],
    story: "A help desk tracked daily tickets in A2:A5. Write SUM, AVERAGE, MIN and MAX formulas in D2 through D5. In D6, calculate 12 tickets increased by 25%.",
    hint: "Start with =SUM(A2:A5). For a percentage increase, multiply by 1 plus the growth rate.",
    feedback: "The four functions summarize a set of observations. Percentage growth multiplies the original amount by one plus the change.",
    initial: { cells: statCells, locked: locked(statCells) },
    check: ({ cells }) => [
      objective("Use SUM and AVERAGE in D2 and D3", formulaMatches(cells, "D2", 60, "SUM") && formulaMatches(cells, "D3", 15, "AVERAGE")),
      objective("Use MIN and MAX in D4 and D5", formulaMatches(cells, "D4", 9, "MIN") && formulaMatches(cells, "D5", 21, "MAX")),
      objective("Calculate a 25% increase using a formula in D6", formulaMatches(cells, "D6", 15))]
  },
  {
    id: "shortcuts", title: "Keyboard Shortcut Challenge", world: "technology", level: "Beginner", minutes: 5, xp: 60,
    skills: ["Productivity", "Digital literacy"], apps: ["notes", "files", "calculator"],
    story: "Practise app shortcuts inside SkillOS. Focus the desktop keyboard control, then press N for Notes, F for Files and C for Calculator. Touch players can use the equivalent on-screen keys.",
    hint: "Use Tab to reach “Desktop keyboard control.” The shortcuts work only on that control, so typing inside apps is unaffected.",
    feedback: "Keyboard shortcuts improve speed when focus is clear. Dedicated focus keeps letters available for normal typing in documents.",
    check: run => (/** @type {const} */ (["notes", "files", "calculator"])).map(app =>
      objective("Use the " + app + " shortcut", run.shortcuts.includes(app)))
  },
  {
    id: "safety", title: "Digital Safety Detective", world: "technology", level: "Beginner", minutes: 7, xp: 90,
    skills: ["Digital literacy", "Problem-solving"], apps: ["mail", "business"], mail: safetyMail,
    story: "Review three fictional inbox items. Identify a misleading link, flag an unsafe attachment, and recognize a routine office notice. Then choose the safest next action.",
    hint: "Compare the known workplace address with the displayed destination. Look at the last extension in a filename. Verify unexpected requests through a trusted channel.",
    feedback: "Urgency and mismatched addresses warrant independent verification. An unexpected executable attachment should stay unopened.",
    fields: [select("urgent", "Payroll lock notice", [option("mismatch", "Urgency and an unfamiliar destination"), option("fine", "Routine because the subject says payroll")]),
      select("file", "Unexpected invoice file", [option("exe", "Unexpected executable disguised as a document"), option("fine", "Safe because the name contains .pdf")]),
      select("routine", "Window cleaning notice", [option("safe", "Ordinary notice with no request for action"), option("phish", "Phishing because it mentions Friday")]),
      select("action", "Safest next action", [option("report", "Report and verify using the trusted workplace directory"), option("try", "Open the link to see what happens")])],
    check: run => [objective("Classify all three messages after reading them",
      safetyMail.every(item => run.read.includes(item.id)) && run.fields.urgent === "mismatch" && run.fields.file === "exe" && run.fields.routine === "safe"),
      objective("Choose a safe next action", run.fields.action === "report")]
  },
  {
    id: "presentation", title: "Presentation Designer", world: "technology", level: "Intermediate", minutes: 11, xp: 160,
    skills: ["Creativity", "Communication"], apps: ["design", "notes"],
    story: "Design a slide for a fictional launch. Add a readable title containing “Launch” near the top, a separate text block of at least 12 characters containing “Friday” in the lower half, and one shape as an accent.",
    hint: "Try a light title at 28px or larger on the dark canvas, and set its Y position below 25%. Use the position fields to separate the text blocks.",
    feedback: "Hierarchy, contrast and spacing let viewers scan the title and find the date quickly. A shape can help guide attention.",
    check(run) {
      /** @param {string} color */
      const highContrast = color => {
        if (!/^#[a-f0-9]{6}$/i.test(color)) return false;
        const values = (color.slice(1).match(/../g) ?? []).map(part => parseInt(part, 16) / 255);
        const light = values.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        return (.2126 * light[0] + .7152 * light[1] + .0722 * light[2] + .05) / .066 >= 4.5;
      };
      return [objective("Add a high-contrast Launch title near the top at 26px or larger", run.design.some(item =>
        item.type === "text" && /launch/i.test(item.text) && item.size >= 26 && item.y <= 25 && highContrast(item.color))),
      objective("Place a readable Friday text block in the lower half", run.design.some(item =>
        item.type === "text" && /friday/i.test(item.text) && item.text.trim().length >= 12 && item.size >= 14 && item.y >= 50 && highContrast(item.color))),
      objective("Add an accent shape", run.design.some(item => item.type !== "text"))];
    }
  },
  {
    id: "project", title: "Project Manager", world: "technology", level: "Advanced", minutes: 12, xp: 260,
    skills: ["Productivity", "Problem-solving", "Communication"], apps: ["calendar", "business", "notes"],
    story: "Plan the launch across days 1–5. Design takes 4 hours, build 6 and review 4. Each person has at most 6 hours per day. Schedule them in dependency order and record the Day 5 milestone in Calendar.",
    hint: "Design must finish before Build’s day, and Build before Review’s day. Day 5 is the deadline, and the milestone title must contain “Launch.”",
    feedback: "A feasible plan respects time limits and dependencies. A calendar milestone keeps the team aligned on the finish date.",
    fields: ["Design", "Build", "Review"].flatMap(label => [
      number(label.toLowerCase() + "Day", label + " day", 5, { min: 1 }),
      select(label.toLowerCase() + "Owner", label + " owner", [option("ravi", "Ravi"), option("kim", "Kim")])
    ]),
    check(run) {
      const design = integer(run.fields.designDay, 1, 5), build = integer(run.fields.buildDay, 1, 5), review = integer(run.fields.reviewDay, 1, 5);
      return [objective("Allocate an owner to all three tasks", ["design", "build", "review"].every(task => ["ravi", "kim"].includes(run.fields[task + "Owner"]))),
        objective("Sequence the phases on valid days before the deadline",
          design !== null && build !== null && review !== null && design < build && build < review),
        objective("Record the Day 5 Launch milestone on 2030-06-07", run.events.some(event => event.date === "2030-06-07" && /launch/i.test(event.title)))];
    }
  },
  {
    id: "final-ceo", title: "Startup CEO Final Challenge", world: "entrepreneur", level: "Advanced", minutes: 20, xp: 450,
    skills: ["Entrepreneurship", "Financial literacy", "Communication", "Problem-solving"], apps: ["business", "mail", "spreadsheet", "calculator"],
    story: "Lead a launch with ₹50,000. Set a launch plan, reply to a customer after reading their email and run the simulation. Then report forecast revenue in B2, profit in B3 and closing cash in B4. All must match your latest plan.",
    hint: "Serve at least 70% of demand, avoid more than 25 leftover units, reserve ₹2,000 for operations and send a fair reply. Report the forecast from Business Dashboard.",
    feedback: "A responsible launch protects cash, satisfies customers and records its outcomes. Profit alone cannot capture service or exposure to excess stock.",
    fields: [...businessFields, responseFields[0]], mail: [complaints[0]],
    initial: { cells: { A1: "CEO report", A2: "Revenue", A3: "Profit", A4: "Closing cash" }, locked: ["A1", "A2", "A3", "A4"] },
    preview: run => business(run.fields, { service: run.fields.late === "resolve" ? 8 : 0 }),
    check(run) {
      const reply = run.read.includes("late") && run.fields.late === "resolve";
      const result = business(run.fields, { service: reply ? 8 : 0 });
      const ran = run.tried && result.error === undefined;
      return [objective("Run a profitable plan with at least ₹2,000 for operations", ran && result.profit > 0 && Number(run.fields.fixed) >= 2000),
        objective("Serve 70% of demand, leave at most 25 units and reach 85% satisfaction", ran && result.demand > 0 &&
          result.sold / result.demand >= .7 && result.unsold <= 25 && result.satisfaction >= 85),
        objective("Read the customer’s message and send a fair reply", reply),
        objective("Report the correct revenue, profit and closing cash", ran &&
          [result.revenue, result.profit, result.closingCash].every((amount, index) =>
            numeric(run.cells["B" + (index + 2)], -1_000_000) === amount))];
    }
  }
];

export const missionById = Object.fromEntries(missions.map(mission => [mission.id, mission]));
