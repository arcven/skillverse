export const guides = [
  ["business-simulator", "Business Simulator Online", "Build a fictional product launch and see how price, demand and costs change the outcome.", "first-startup", [
    "Start with a fixed cash balance and set aside operating costs. Decide how much inventory you can afford before choosing your price.",
    "Forecast revenue by multiplying units sold by price. Subtract the cost of the sold units and operating expenses to find profit. Unsold stock remains inventory and has already used cash."
  ]],
  ["entrepreneurship-simulator", "Free Entrepreneurship Simulator", "Practise testing a product idea by planning a small launch with fictional capital.", "first-startup", [
    "Compare product costs and reference prices before choosing a product. Estimate a batch size that leaves enough cash for marketing and operating expenses.",
    "Change one assumption at a time and compare the results. A higher price increases revenue per unit but may lower demand."
  ]],
  ["spreadsheet-practice", "Spreadsheet Practice Online", "Practise SUM, AVERAGE, MIN, MAX and percentages in a working virtual spreadsheet.", "spreadsheet-master", [
    "Enter numbers in A2 through A5. Type =SUM(A2:A5) in a new cell. A colon specifies a range and the leading equals sign starts a formula.",
    "Compare a total, average, minimum and maximum. To increase 12 by 25%, multiply by 1 plus 25%."
  ]],
  ["virtual-computer", "Virtual Computer Simulator", "Explore SkillOS and practise creating folders, renaming files and moving documents.", "organize", [
    "Create one folder for each project or document type. Establish names that make sense to other people reading the folder.",
    "Use the Move to folder selector to move files without dragging. Confirm the original file appears under the new folder."
  ]],
  ["business-management-game", "Business Management Game", "Investigate a fictional company’s expenses and design a turnaround plan.", "turnaround", [
    "Separate fixed overhead from costs that rise with sales. Look for recurring expenses the company could remove or consolidate.",
    "Estimate how a price change affects both contribution per unit and the number of units sold. Compare the results after overhead."
  ]],
  ["accounting-practice", "Accounting Practice Simulator", "Learn double-entry bookkeeping with three introductory fictional transactions.", "accounting", [
    "For each event, identify which accounts change and whether each account increases or decreases. Cash and supplies are assets.",
    "Record equal debits and credits. A balanced entry also needs the correct accounts and the correct amount."
  ]],
  ["career-exploration", "Career Exploration Games", "Try a workplace task and reflect on what you find interesting in the Career Explorer.", "project", [
    "A project manager sequences work, keeps track of capacity and makes deadlines visible to a team.",
    "After the exercise, write down which part you enjoyed and which part you would want to practise again. Use that reflection when you compare other career profiles."
  ]],
  ["digital-literacy", "Digital Literacy Challenges", "Practise recognizing misleading links and unexpected attachments in a fictional inbox.", "safety", [
    "Compare a message’s apparent sender and requested destination with a known directory. Treat urgent login requests as a reason to verify through a trusted channel.",
    "Check the final extension of an unexpected attachment while leaving it unopened. Routine messages that request no login, payment or download may need no further action."
  ]],
  ["financial-literacy", "Financial Literacy Simulation", "Practise margins, fixed costs and break-even calculations with fictional rupees.", "pricing", [
    "Calculate unit cost from the costs that go into each item. Gross margin divides the difference between selling price and unit cost by the selling price.",
    "Divide fixed costs by contribution per unit to calculate break-even. Round up to a whole item."
  ]]
].map(([slug, title, description, mission, paragraphs]) => ({ slug, title, description, mission, paragraphs }));
