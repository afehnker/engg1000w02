// Place assets/data.csv in the project "assets" folder.
// This version expects the first line in data.csv to be the header.

// ---- Configuration ----

// --- Path config (declare this before preload!) ---
const DATA_PATH = "assets/data.csv"; // In the p5 Web Editor, use "data.csv"

let table = null;
const columns = [
  "testID",
  "initial x",
  "initial y",
  "mouse x",
  "mouse y",
  "expected output",
]; // expected header (order matters)
const types = ["String", "int", "int", "int", "float", "bool"]; // expected types per column

let errors = []; // list of strings
let colWidths = []; // computed max width per column (in pixels)

// Rendering config
let monoFont = "monospace"; // Using a system monospace to avoid font asset hassles
const FONT_SIZE = 16;
const LINE_HEIGHT = 20;

// For different evaluators
const id2name = ["Alice", "Bob", "Carol", "Dave"];
const num2day = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const versions = [
  [5, 4, 3, 2, 1],
  [2, 1, 5, 3, 4],
  [3, 5, 4, 1, 2],
  [3, 2, 1, 5, 4],
];

let codeID = Math.floor(Math.random(4));
let dayNum = Math.floor(Math.random(5));

// Adjust path depending on environment:
// - p5.js Web Editor: set to "data.csv" after uploading the file
// - Local / static host: keep as "assets/data.csv"

// Preload to guarantee the CSV is available in setup()
function preload() {
  // 'csv' and 'header' are p5.js options similar to Processing
  table = loadTable(DATA_PATH, "csv", "header");
}

function setup() {
  createCanvas(1000, 600);

  textFont(monoFont);
  textSize(FONT_SIZE);
  textLeading(LINE_HEIGHT);

  // Validate header and rows
  errors = validateTable(table);

  // Compute column widths (after loading/validating)
  colWidths = computeColumnWidths(table);

  print(table.getRowCount() + " data rows loaded (header excluded).");
}

function draw() {
  background(255);
  fill(0);
  textFont(monoFont);
  textSize(FONT_SIZE);
  textLeading(LINE_HEIGHT);

  text("*** ENGG1000 UNIT TEST HARNESS A: Distance Function ***", 50, 50);
  text("Author: " + id2name[codeID], 50, 70);
  text("Workday: " + num2day[dayNum], 50, 90);

  // If there are validation errors, show them instead of data
  if (errors.length > 0) {
    displayErrors(errors, 50, 120);
  } else {
    const pass = evaluateTable(table, versions[codeID][dayNum]);
    displayTable(table, pass, 50, 120);
  }

  fill(0, 0, 150);
  text("Select author: (A) Alice (B) Bob (C) Carol (D) Dave", 50, height - 70);
  text(
    "Select day: (1) Monday (2) Tuesday (3) Wednesday (4) Thursday (5) Friday",
    50,
    height - 50
  );
  text("Press (R) to reload CSV file.", 50, height - 30);
}

// -----------------------------------------------------------------------------
// Rendering helpers
// -----------------------------------------------------------------------------
function displayTable(tab, actual, leftX, topY) {
  let y = topY;
  let x = leftX;

  // Status line
  fill(0, 120, 0);
  text("Test CSV successfully imported!", leftX, y);
  y += 30;

  // --- Draw header (aligned to column positions) ---
  fill(0, 0, 150);

  // Show header titles for clarity
  let headerLine = "";

  for (let c = 0; c < tab.getColumnCount(); c++) {
    const title =
      tab.columns && tab.columns[c] !== undefined ? tab.columns[c] : null;

    let appendix = "Col" + c + ": ";
    appendix += title !== null && title !== undefined ? title : " - ";
    appendix += c < tab.getColumnCount() - 1 ? ", " : "";

    if (textWidth(headerLine) + textWidth(appendix) + leftX > width) {
      fill(0, 0, 150);
      text(headerLine, leftX, y);
      y += 20;
      headerLine = "";
    }
    headerLine += appendix;
  }
  fill(0, 0, 150);
  text(headerLine, leftX, y);
  y += 40;

  // --- First Row ---
  fill(150, 0, 0);
  x = leftX;
  for (let c = 0; c < tab.getColumnCount(); c++) {
    text("Col" + c, x, y);
    x += colWidths[c] + 24;
  }
  text("Actual", x, y);
  y += 20;

  // --- Draw data rows (aligned to column positions) ---
  for (let r = 0; r < tab.getRowCount(); r++) {
    fill(0);
    x = leftX;
    const row = tab.getRow(r);
    for (let c = 0; c < tab.getColumnCount(); c++) {
      let val = row.getString(c);
      if (val === null || val === undefined) {
        val = "";
      }
      text(val, x, y);
      x += colWidths[c] + 24;
    }

    const expectedStr = row.getString(tab.getColumnCount() - 1);
    if (actual[r] === expectedStr) {
      fill(0, 200, 0);
    } else {
      fill(200, 0, 0);
    }
    text(actual[r], x, y);

    y += 22;
    if (y > height - 100) {
      fill(120);
      text(
        " *** Too many entries to display. Output truncated! ***",
        leftX,
        y + 10
      );
      break;
    }
  }
}

function displayErrors(errList, leftX, topY) {
  let y = topY;
  fill(176, 0, 32);
  text("Validation errors (" + errList.length + "):", leftX, y);
  y += 30;

  fill(0);
  for (const msg of errList) {
    if (y > height - 100) {
      fill(120);
      text(
        " *** Too many errors to display. Output truncated! ***",
        leftX,
        y + 10
      );
      break;
    }
    text("- " + msg, leftX, y);
    y += 20;
  }
}

// -----------------------------------------------------------------------------
// Compute the maximum width for each column based on header + all rows
// -----------------------------------------------------------------------------
function computeColumnWidths(tab) {
  const cols = tab.getColumnCount();
  const widths = new Array(cols).fill(0);

  // Ensure font metrics are set
  textFont(monoFont);
  textSize(FONT_SIZE);

  // Initial width from "ColX" labels
  for (let c = 0; c < cols; c++) {
    widths[c] = textWidth("Col" + c);
  }

  // Update with widest data cell per column
  for (let r = 0; r < tab.getRowCount(); r++) {
    const row = tab.getRow(r);
    for (let c = 0; c < cols; c++) {
      let val = row.getString(c);
      if (val === null || val === undefined) val = "";
      const w = textWidth(val);
      if (w > widths[c]) {
        widths[c] = w;
      }
    }
  }

  // Add a small internal pad so text doesn’t touch the next column
  for (let c = 0; c < cols; c++) {
    widths[c] += 2; // micro-padding inside the column
  }

  return widths;
}

// -----------------------------------------------------------------------------
// Validation: header + row types
// RETURNS an array of strings with all messages
// -----------------------------------------------------------------------------
function validateTable(tab) {
  const errList = [];

  // 1) Column count check
  if (tab.getColumnCount() !== columns.length) {
    errList.push(
      "Column count mismatch: expected " +
        columns.length +
        ", got " +
        tab.getColumnCount()
    );
  }

  // 2) Header name + order check
  const checkCols = min(columns.length, tab.getColumnCount());
  for (let c = 0; c < checkCols; c++) {
    const actual =
      tab.columns && tab.columns[c] !== undefined ? tab.columns[c] : null;
    if (actual === null || actual === undefined) {
      errList.push(
        "Header mismatch at column " +
          (c + 1) +
          ": expected '" +
          columns[c] +
          "', got an empty item instead."
      );
    } else if (actual !== columns[c]) {
      errList.push(
        "Header mismatch at column " +
          (c + 1) +
          ": expected '" +
          columns[c] +
          "', got '" +
          actual +
          "' instead."
      );
    }
  }

  // 3) Per-row type checking
  // Note: CSV row index for display is +2 because line 1 is the header.
  for (let r = 0; r < tab.getRowCount(); r++) {
    const row = tab.getRow(r);
    for (let c = 0; c < min(columns.length, tab.getColumnCount()); c++) {
      const value = row.getString(c);
      const expectedType = types[c];

      if (!isOfType(value, expectedType)) {
        let extra = "";
        if ("8bit".toLowerCase() === expectedType.toLowerCase()) {
          // If you later add the 8-bit sequence validator
          extra = " (one or more 8-bit groups separated by a single space)";
        }
        errList.push(
          "Row " +
            (r + 2) +
            ", column '" +
            columns[c] +
            "': expected type '" +
            expectedType +
            extra +
            "', got '" +
            value +
            "' instead."
        );
      }
    }
  }

  return errList;
}

// -----------------------------------------------------------------------------
// Type helpers (current behaviour preserved: "string" accepts any non-empty)
// -----------------------------------------------------------------------------
function isOfType(s, type) {
  if (s === null || s === undefined) return false;
  s = String(s).trim();
  if (s.length === 0) return false;

  type = type.toLowerCase();
  switch (type) {
    case "int":
      return isInt(s);
    case "float":
      return isFloat(s);
    case "bool":
      return isBool(s);
    case "string":
      return true; // permissive definition
    default:
      return false;
  }
}

// Disallow decimals & scientific formats for an int
function isInt(s) {
  if (s.includes(".") || s.includes("e") || s.includes("E")) return false;
  const n = Number(s);
  return Number.isInteger(n);
}

function isFloat(s) {
  const n = Number(s);
  return Number.isFinite(n);
}

// Strict: only "true"/"false" (case-insensitive)
function isBool(s) {
  const t = s.toLowerCase();
  return t === "true" || t === "false";
}

// -----------------------------------------------------------------------------
// Key handling (reload + selector keys)
// -----------------------------------------------------------------------------
function keyPressed() {
  if (key === "r" || key === "R") {
    // loadTable outside preload is async; use a callback to recompute
    loadTable(DATA_PATH, "csv", "header", (t) => {
      table = t;
      errors = validateTable(table);
      colWidths = computeColumnWidths(table);
      print("Reloaded and re-validated.");
    });
  }

  if (key === "1") dayNum = 0;
  if (key === "2") dayNum = 1;
  if (key === "3") dayNum = 2;
  if (key === "4") dayNum = 3;
  if (key === "5") dayNum = 4;

  if (key === "A" || key === "a") codeID = 0;
  if (key === "B" || key === "b") codeID = 1;
  if (key === "C" || key === "c") codeID = 2;
  if (key === "D" || key === "d") codeID = 3;
}

// -----------------------------------------------------------------------------
// Evaluation logic (unchanged semantics)
// -----------------------------------------------------------------------------
function evaluateTable(tab, evaluator) {
  const results = new Array(tab.getRowCount());

  for (let r = 0; r < tab.getRowCount(); r++) {
    const row = tab.getRow(r);
    // { "testID", "initial x", "initial y", "mouse x", "mouse y", "expected output" }
    const initX = row.getNum("initial x");
    const initY = row.getNum("initial y");
    const mx = row.getNum("mouse x");
    const my = row.getNum("mouse y");

    let verdict = false;
    switch (evaluator) {
      case 1:
        verdict = isOn01(initX, initY, mx, my);
        break;
      case 2:
        verdict = isOn02(initX, initY, mx, my);
        break;
      case 3:
        verdict = isOn03(initX, initY, mx, my);
        break;
      case 4:
        verdict = isOn04(initX, initY, mx, my);
        break;
      default:
        verdict = isOn05(initX, initY, mx, my);
    }

    results[r] = String(verdict).toUpperCase();
  }

  return results;
}

// Distance functions
function isOn01(x, y, mx, my) {
  return Math.abs(x - mx) <= 50 && Math.abs(y - my) <= 50;
}
function isOn02(x, y, mx, my) {
  return Math.abs(x - mx) <= 50 || Math.abs(y - my) <= 50;
}
function isOn03(x, y, mx, my) {
  return dist(x, y, mx, my) <= 50;
}
function isOn04(x, y, mx, my) {
  return dist(x, y, mx, my) <= 50 * Math.SQRT2;
}
function isOn05(x, y, mx, my) {
  return dist(x, y, mx, my) <= 50 * 1.1;
}
