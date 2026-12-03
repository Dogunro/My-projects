const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "Index.html"), "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "calculator script should be present");

const historyStorageKey = "calculator-history-v1";
const themeStorageKey = "calculator-theme-v1";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

function createCalculator(storage = createStorage()) {
  const listeners = {};
  const result = {
    textContent: "0",
    classList: {
      toggle(name, enabled) {
        this[name] = enabled;
      },
    },
  };
  const expression = { textContent: "" };
  const historyList = { textContent: "" };
  const historyEmpty = { hidden: false };
  const storageStatus = { textContent: "", hidden: true };
  const themeButton = {
    textContent: "Light mode",
    setAttribute(name, value) {
      this[name] = value;
    },
  };
  const operatorButtons = ["+", "-", "*", "/"].map((operator) => ({
    dataset: { operator },
    setAttribute(name, value) {
      this[name] = value;
    },
  }));
  const calculatorElement = {
    addEventListener(name, listener) {
      listeners[name] = listener;
    },
  };
  const elements = {
    ".result": result,
    ".expression": expression,
    ".calculator": calculatorElement,
    ".history-list": historyList,
    ".history-empty": historyEmpty,
    ".storage-status": storageStatus,
    ".theme-toggle": themeButton,
  };
  const body = { dataset: {} };
  const document = {
    body,
    querySelector(selector) {
      return elements[selector];
    },
    querySelectorAll() {
      return operatorButtons;
    },
    addEventListener(name, listener) {
      listeners[`document:${name}`] = listener;
    },
  };

  vm.runInNewContext(scriptMatch[1], {
    document,
    window: { localStorage: storage },
    DOMException,
  });

  function click(dataset) {
    listeners.click({
      target: {
        closest() {
          return { dataset };
        },
      },
    });
  }

  function press(key, target = { tagName: "BODY", isContentEditable: false }) {
    const event = {
      key,
      target,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    listeners["document:keydown"](event);
    return event;
  }

  function enter(expressionText) {
    for (const character of expressionText) {
      if (/^\d$/.test(character)) {
        click({ digit: character });
      } else if (character === ".") {
        click({ action: "decimal" });
      } else if (["+", "-", "*", "/"].includes(character)) {
        click({ operator: character });
      } else if (character === "%") {
        click({ action: "percent" });
      } else {
        throw new Error(`Unsupported test input: ${character}`);
      }
    }
  }

  return {
    body,
    click,
    enter,
    expression,
    historyEmpty,
    historyList,
    press,
    result,
    storage,
    storageStatus,
    themeButton,
  };
}

test("evaluates precedence, decimals, and signed expressions", () => {
  const calculator = createCalculator();

  calculator.enter("2+3*4");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "14");

  calculator.click({ action: "clear" });
  calculator.enter("0.1+0.2");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "0.3");

  calculator.click({ action: "clear" });
  calculator.enter("2-3");
  calculator.click({ action: "sign" });
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "5");

  calculator.click({ action: "clear" });
  calculator.enter("2*3");
  calculator.click({ action: "sign" });
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "-6");

  calculator.click({ action: "clear" });
  calculator.enter("1-2");
  calculator.click({ action: "sign" });
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "3");
});

test("supports percentage calculations and replaces repeated operators", () => {
  const calculator = createCalculator();

  calculator.enter("200+10");
  calculator.click({ action: "percent" });
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "220");

  calculator.click({ action: "clear" });
  calculator.enter("200*10");
  calculator.click({ action: "percent" });
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "20");

  calculator.click({ action: "clear" });
  calculator.enter("2+");
  calculator.click({ operator: "*" });
  calculator.enter("3");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "6");
});

test("persists history and theme across calculator reloads", () => {
  const storage = createStorage();
  const calculator = createCalculator(storage);

  calculator.enter("12+3");
  calculator.click({ action: "equals" });
  assert.equal(
    storage.getItem(historyStorageKey),
    JSON.stringify(["12 + 3 = 15"]),
  );

  calculator.click({ action: "toggle-theme" });
  assert.equal(calculator.body.dataset.theme, "light");
  assert.equal(storage.getItem(themeStorageKey), "light");

  const reloadedCalculator = createCalculator(storage);
  assert.equal(reloadedCalculator.historyList.textContent, "12 + 3 = 15");
  assert.equal(reloadedCalculator.historyEmpty.hidden, true);
  assert.equal(reloadedCalculator.body.dataset.theme, "light");
  assert.equal(reloadedCalculator.themeButton.textContent, "Dark mode");

  reloadedCalculator.click({ action: "clear-history" });
  assert.equal(storage.getItem(historyStorageKey), "[]");
  assert.equal(createCalculator(storage).historyList.textContent, "");
});

test("handles zero division, scientific results, and keyboard activation", () => {
  const calculator = createCalculator();

  calculator.enter("1/0");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "Cannot divide by zero");

  calculator.click({ action: "clear" });
  calculator.enter("1/100000000");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "1e-8");
  calculator.click({ operator: "+" });
  calculator.enter("1");
  calculator.click({ action: "equals" });
  assert.equal(calculator.result.textContent, "1.00000001");

  const focusedButton = {
    tagName: "BUTTON",
    isContentEditable: false,
    closest() {
      return {};
    },
  };
  const enterEvent = calculator.press("Enter", focusedButton);
  assert.equal(enterEvent.defaultPrevented, false);

  calculator.press("7");
  calculator.press("Backspace");
  assert.equal(calculator.result.textContent, "0");
  calculator.press("2");
  calculator.press("+");
  calculator.press("3");
  calculator.press("Enter");
  assert.equal(calculator.result.textContent, "5");
});

test("reports overflow instead of returning an invalid result", () => {
  const calculator = createCalculator();

  for (let index = 0; index < 310; index += 1) {
    calculator.click({ digit: "9" });
  }
  calculator.click({ operator: "*" });

  assert.equal(calculator.result.textContent, "Calculation error");
});
