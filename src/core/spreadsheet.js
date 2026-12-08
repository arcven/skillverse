export const COLUMNS = "ABCDEFGH";
export const ROWS = 16;

export class FormulaError extends Error {}

/** @param {string} ref @returns {[number, number]} */
function cellPosition(ref) {
  if (!/^[A-H](?:[1-9]|1[0-6])$/.test(ref)) throw new FormulaError("Unknown cell " + ref);
  return [COLUMNS.indexOf(ref[0]), Number(ref.slice(1))];
}

/** @param {string} start @param {string} end */
function range(start, end) {
  const [x1, y1] = cellPosition(start);
  const [x2, y2] = cellPosition(end);
  const refs = [];
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) refs.push(COLUMNS[x] + y);
  }
  return refs;
}

/** @param {string} source @param {(ref:string) => string | number} lookup */
function parse(source, lookup) {
  if (source.length > 260) throw new FormulaError("Formula is too long");
  const clean = source.toUpperCase().replace(/\s/g, "");
  const tokens = clean.match(/\d+(?:\.\d*)?|\.\d+|[A-Z]+\d*|[-+*/(),:%]/g) ?? [];
  if (tokens.join("") !== clean) throw new FormulaError("Invalid characters");
  let index = 0;
  /** @param {string} token */
  const take = token => tokens[index] === token ? tokens[index++] : false;
  /** @param {string} token */
  const must = token => { if (!take(token)) throw new FormulaError("Expected " + token); };
  /** @param {string} ref */
  const readCell = ref => {
    cellPosition(ref);
    const value = lookup(ref);
    return typeof value === "number" ? value : 0;
  };
  /** @returns {number} */
  function primary() {
    if (take("+")) return primary();
    if (take("-")) return -primary();
    if (take("(")) {
      const value = sum();
      must(")");
      return value;
    }
    const token = tokens[index++];
    if (token && /^\d|^\./.test(token)) return Number(token);
    if (token && /^[A-Z]+\d+$/.test(token)) return readCell(token);
    if (!["SUM", "AVERAGE", "MIN", "MAX"].includes(token)) throw new FormulaError("Expected a value, cell or known function");
    must("(");
    const values = [];
    do {
      if (/^[A-Z]+\d+$/.test(tokens[index] ?? "") && tokens[index + 1] === ":") {
        const first = tokens[index];
        index += 2;
        for (const ref of range(first, tokens[index++])) {
          const value = lookup(ref);
          if (typeof value === "number") values.push(value);
        }
      } else {
        values.push(sum());
      }
    } while (take(","));
    must(")");
    if (token === "SUM") return values.reduce((total, value) => total + value, 0);
    if (!values.length) throw new FormulaError("No numbers in the range");
    if (token === "MIN") return Math.min(...values);
    if (token === "MAX") return Math.max(...values);
    return values.reduce((total, value) => total + value, 0) / values.length;
  }
  /** @returns {number} */
  function percent() {
    let value = primary();
    while (take("%")) value /= 100;
    return value;
  }
  /** @returns {number} */
  function product() {
    let value = percent();
    while (["*", "/"].includes(tokens[index])) {
      const operator = tokens[index++];
      const right = percent();
      if (operator === "/" && right === 0) throw new FormulaError("Cannot divide by zero");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }
  /** @returns {number} */
  function sum() {
    let value = product();
    while (["+", "-"].includes(tokens[index])) {
      const operator = tokens[index++];
      const right = product();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }
  const value = sum();
  if (index !== tokens.length || !Number.isFinite(value)) throw new FormulaError("Invalid expression");
  return value;
}

/**
 * @param {Record<string,string>} cells
 * @param {string} ref
 * @param {Set<string>} seen
 * @param {Map<string, string | number>} memo
 * @returns {number|string}
 */
export function evaluateCell(cells, ref, seen = new Set(), memo = new Map()) {
  cellPosition(ref);
  const cached = memo.get(ref);
  if (cached !== undefined) return cached;
  if (seen.has(ref)) throw new FormulaError("Circular reference");
  const raw = String(cells[ref] ?? "").trim();
  let value;
  if (!raw.startsWith("=")) {
    value = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) && Number.isFinite(Number(raw)) ? Number(raw) : raw;
  } else {
    seen.add(ref);
    try { value = parse(raw.slice(1), next => evaluateCell(cells, next, seen, memo)); }
    finally { seen.delete(ref); }
  }
  memo.set(ref, value);
  return value;
}

/** @param {Record<string,string>} cells @param {string} ref */
export function shownCell(cells, ref) {
  try {
    const result = evaluateCell(cells, ref);
    return typeof result === "number" ? String(Number(result.toFixed(6))) : result;
  } catch (error) {
    return "Error: " + (error instanceof Error ? error.message : String(error));
  }
}

/** @param {string} expression */
export function calculate(expression) {
  const clean = expression.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  if (/[A-Z]/i.test(clean)) throw new FormulaError("Use numbers and arithmetic operators");
  return parse(clean, () => 0);
}

/** @param {Record<string,string>} cells @param {string} ref @param {number} expected */
export function formulaMatches(cells, ref, expected, requiredFunction = "") {
  const raw = String(cells[ref] ?? "").trim().toUpperCase();
  if (!raw.startsWith("=") || (requiredFunction && !raw.includes(requiredFunction + "("))) return false;
  try {
    const value = evaluateCell(cells, ref);
    return typeof value === "number" && Math.abs(value - expected) < 0.00001;
  }
  catch { return false; }
}
