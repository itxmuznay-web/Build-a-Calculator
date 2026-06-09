/* ═══════════════════════════════════════════════
   CALCULATOR LOGIC
═══════════════════════════════════════════════ */

const displayEl    = document.getElementById('display');
const expressionEl = document.getElementById('expression');
const historyList  = document.getElementById('historyList');

let state = {
  current:           '0',
  previous:          null,
  operator:          null,
  justEvaled:        false,
  waitingForOperand: false,  // true after operator pressed — next digit starts fresh
};

let history = [];

/* ─── Display Update ─── */
function updateDisplay(val) {
  const num  = parseFloat(val);
  let   text = val;

  if (val !== 'Error' && !isNaN(num) && String(val).replace('-', '').replace('.', '').length > 11) {
    text = num.toPrecision(9).replace(/\.?0+$/, '');
  }

  displayEl.textContent = text;

  const len = text.length;
  if      (len > 14) displayEl.style.fontSize = '1.3rem';
  else if (len > 10) displayEl.style.fontSize = '1.75rem';
  else if (len > 7)  displayEl.style.fontSize = '2.1rem';
  else               displayEl.style.fontSize = '2.6rem';
}

/* ─── Operator highlight ─── */
function setActiveOp(op) {
  document.querySelectorAll('.btn-operator').forEach(b => {
    b.classList.toggle('active', b.dataset.val === op);
  });
}

function clearActiveOp() {
  document.querySelectorAll('.btn-operator').forEach(b => b.classList.remove('active'));
}

/* ─── Animations ─── */
function animateResult() {
  displayEl.classList.remove('result-animate');
  void displayEl.offsetWidth;
  displayEl.classList.add('result-animate');
}

function animateError() {
  displayEl.classList.add('error-shake');
  setTimeout(() => displayEl.classList.remove('error-shake'), 400);
}

/* ─── Core math ─── */
function calculate(a, b, op) {
  a = parseFloat(a);
  b = parseFloat(b);
  if (isNaN(a) || isNaN(b)) return 'Error';
  switch (op) {
    case '+':  return a + b;
    case '−':  return a - b;
    case '×':  return a * b;
    case '/':  return b === 0 ? 'Error' : a / b;
    default:   return b;
  }
}

function formatResult(n) {
  return String(parseFloat(n.toFixed(10)));
}

/* ─── History ─── */
function addHistory(expr, result) {
  history.unshift({ expr, result });
  if (history.length > 20) history.pop();
  renderHistory();
}

function renderHistory() {
  if (history.length === 0) {
    historyList.innerHTML = '<li class="history-empty">No calculations yet</li>';
    return;
  }
  historyList.innerHTML = history.map((h, i) => `
    <li class="history-item" data-index="${i}">
      <div class="history-item__expr">${h.expr}</div>
      <div class="history-item__result">${h.result}</div>
    </li>
  `).join('');
}

historyList.addEventListener('click', e => {
  const item = e.target.closest('.history-item');
  if (!item) return;
  const idx = parseInt(item.dataset.index);
  const val = history[idx].result;
  state.current    = val;
  state.justEvaled = true;
  state.operator   = null;
  state.previous   = null;
  clearActiveOp();
  expressionEl.textContent = '';
  updateDisplay(val);
});

/* ─── Actions ─── */
function handleNumber(val) {
  if (displayEl.textContent === 'Error') { handleClear(); }

  if (state.justEvaled || state.waitingForOperand) {
    state.current            = val;
    state.justEvaled         = false;
    state.waitingForOperand  = false;
    if (state.justEvaled) expressionEl.textContent = '';
  } else {
    state.current = state.current === '0' ? val : state.current + val;
  }

  if (state.operator) setActiveOp(state.operator);
  updateDisplay(state.current);
}

function handleDecimal() {
  if (state.justEvaled || state.waitingForOperand) {
    state.current            = '0.';
    state.justEvaled         = false;
    state.waitingForOperand  = false;
  } else if (!state.current.includes('.')) {
    state.current += '.';
  }
  updateDisplay(state.current);
}

function handleOperator(op) {
  if (displayEl.textContent === 'Error') return;
  state.justEvaled = false;

  if (state.operator && state.previous !== null && !state.waitingForOperand) {
    const result = calculate(state.previous, state.current, state.operator);
    if (result === 'Error') { showError(); return; }
    const res = formatResult(result);
    expressionEl.textContent = `${state.previous} ${state.operator} ${state.current} ${op}`;
    state.previous = res;
    state.current  = res;
    updateDisplay(res);
  } else {
    expressionEl.textContent = `${state.current} ${op}`;
    state.previous = state.current;
  }

  state.operator          = op;
  state.waitingForOperand = true;   // next digit will start a fresh number
  setActiveOp(op);
}

function handleEquals() {
  if (!state.operator || state.previous === null) return;

  const expr = `${state.previous} ${state.operator} ${state.current}`;
  const result = calculate(state.previous, state.current, state.operator);

  if (result === 'Error') { showError(expr); return; }

  const res = formatResult(result);
  expressionEl.textContent = `${expr} =`;
  addHistory(expr + ' =', res);

  state.current    = res;
  state.previous   = null;
  state.operator   = null;
  state.justEvaled = true;

  clearActiveOp();
  updateDisplay(res);
  animateResult();
}

function handleClear() {
  state = { current: '0', previous: null, operator: null, justEvaled: false, waitingForOperand: false };
  expressionEl.textContent = '';
  clearActiveOp();
  updateDisplay('0');
}

function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  updateDisplay(state.current);
}

function handlePercent() {
  if (state.current === 'Error') return;
  const val = parseFloat(state.current);
  if (isNaN(val)) return;
  state.current = formatResult(val / 100);
  updateDisplay(state.current);
}

function handleBackspace() {
  if (state.justEvaled || state.current === 'Error') {
    handleClear(); return;
  }
  if (state.current.length > 1) {
    state.current = state.current.slice(0, -1);
  } else {
    state.current = '0';
  }
  updateDisplay(state.current);
}

function showError(expr = '') {
  if (expr) expressionEl.textContent = expr + ' =';
  updateDisplay('Error');
  animateError();
  state = { current: '0', previous: null, operator: null, justEvaled: false, waitingForOperand: false };
  clearActiveOp();
}

/* ─── Event delegation — button grid ─── */
document.getElementById('btn-grid').addEventListener('click', e => {
  const btn = e.target.closest('.btn-calc');
  if (!btn) return;
  const { action, val } = btn.dataset;
  switch (action) {
    case 'number':   handleNumber(val);     break;
    case 'decimal':  handleDecimal();       break;
    case 'operator': handleOperator(val);   break;
    case 'equals':   handleEquals();        break;
    case 'clear':    handleClear();         break;
    case 'sign':     handleSign();          break;
    case 'percent':  handlePercent();       break;
  }
});

/* ─── Backspace button in display ─── */
document.addEventListener('click', e => {
  if (e.target.closest('[data-action="backspace"]')) handleBackspace();
});

/* ─── Keyboard support ─── */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;

  if (e.key >= '0' && e.key <= '9')            handleNumber(e.key);
  else if (e.key === '.')                        handleDecimal();
  else if (e.key === '+')                        handleOperator('+');
  else if (e.key === '-')                        handleOperator('−');
  else if (e.key === '*')                        handleOperator('×');
  else if (e.key === '/') { e.preventDefault();  handleOperator('/'); }
  else if (e.key === '%')                        handlePercent();
  else if (e.key === 'Enter' || e.key === '=')  handleEquals();
  else if (e.key === 'Escape')                   handleClear();
  else if (e.key === 'Backspace')                handleBackspace();
});

/* ═══════════════════════════════════════════════
   NAVBAR INTERACTIONS
═══════════════════════════════════════════════ */

/* Hamburger toggle */
const hamburger   = document.getElementById('hamburger');
const mobileMenu  = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});

/* History panel toggle */
const historyBtn   = document.getElementById('historyBtn');
const historyPanel = document.getElementById('historyPanel');

historyBtn.addEventListener('click', () => {
  historyPanel.classList.toggle('open');
});

document.getElementById('clearHistory').addEventListener('click', () => {
  history = [];
  renderHistory();
});

/* Keyboard shortcuts tooltip */
const kbBtn    = document.querySelector('.nav-icon-btn--highlight');
const kbTooltip = document.getElementById('shortcutsTooltip');
let   tooltipTimer;

kbBtn.addEventListener('click', () => {
  kbTooltip.classList.toggle('visible');
  clearTimeout(tooltipTimer);
  if (kbTooltip.classList.contains('visible')) {
    tooltipTimer = setTimeout(() => kbTooltip.classList.remove('visible'), 5000);
  }
});

/* Close tooltip on outside click */
document.addEventListener('click', e => {
  if (!kbBtn.contains(e.target) && !kbTooltip.contains(e.target)) {
    kbTooltip.classList.remove('visible');
  }
});

/* Theme toggle (dark/light placeholder) */
const themeBtn = document.getElementById('themeBtn');
themeBtn.addEventListener('click', () => {
  const icon = themeBtn.querySelector('i');
  icon.classList.toggle('bi-moon-stars-fill');
  icon.classList.toggle('bi-sun-fill');
  // Future: implement full light theme here
});
