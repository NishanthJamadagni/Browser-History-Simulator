/* ==========================================================================
   Browser History Simulator – DSA Mini Project
   --------------------------------------------------------------------------
   Data structure used: STACK (LIFO – Last In, First Out)

   Two stacks model the browser's navigation:
     backStack    -> pages visited BEFORE the current page
     forwardStack -> pages we LEFT by pressing Back

   The current page is kept in its own variable (it is in neither stack).
   ========================================================================== */

"use strict";

/* --------------------------------------------------------------------------
   1. STACK IMPLEMENTATION (manual, array based)
   --------------------------------------------------------------------------
   We do not use the built-in Array.push() / Array.pop() helpers.
   Instead we keep our own `top` index, exactly like a textbook stack:

       index:   0        1        2
       items: [ a.com,  b.com,  c.com ]
                                  ^
                                 top = 2

   Every operation only touches the `top` position, so each one is O(1).
   -------------------------------------------------------------------------- */
class Stack {
  constructor() {
    this.items = []; // underlying array that stores the elements
    this.top = -1;   // index of the top element; -1 means the stack is empty
  }

  /** PUSH: place a new element on top of the stack.  Time: O(1) */
  push(element) {
    this.top = this.top + 1;        // move top one position up
    this.items[this.top] = element; // store the element there
  }

  /** POP: remove and return the top element.  Time: O(1)
      Returns null when the stack is empty (stack underflow is handled safely). */
  pop() {
    if (this.isEmpty()) {
      return null; // nothing to remove – no error is thrown
    }
    const element = this.items[this.top]; // read the top element
    this.items.length = this.top;         // drop it from the array
    this.top = this.top - 1;              // move top one position down
    return element;
  }

  /** PEEK: return the top element WITHOUT removing it.  Time: O(1) */
  peek() {
    if (this.isEmpty()) {
      return null;
    }
    return this.items[this.top];
  }

  /** ISEMPTY: true when there are no elements.  Time: O(1) */
  isEmpty() {
    return this.top === -1;
  }

  /** Number of elements currently stored.  Time: O(1) */
  size() {
    return this.top + 1;
  }

  /** Remove every element (used when the Forward Stack is cleared). */
  clear() {
    this.items = [];
    this.top = -1;
  }

  /** Copy of the elements from TOP to BOTTOM – used only for drawing. */
  toArrayFromTop() {
    const result = [];
    for (let i = this.top; i >= 0; i--) {
      result[result.length] = this.items[i];
    }
    return result;
  }
}

/* --------------------------------------------------------------------------
   2. APPLICATION STATE
   -------------------------------------------------------------------------- */
const backStack = new Stack();    // pages behind the current page
const forwardStack = new Stack(); // pages ahead of the current page
let currentPage = null;           // { id, url, time } or null when nothing is open

let visitHistory = [];  // every page visited, in order (for the History panel)
let activityLog = [];   // newest first (for the Activity Log panel)
let nextPageId = 1;

const stats = { visited: 0, back: 0, forward: 0 };

const MAX_LOG_ENTRIES = 40;

const SAMPLE_SITES = [
  "google.com", "youtube.com", "github.com", "wikipedia.org",
  "stackoverflow.com", "geeksforgeeks.org", "leetcode.com", "amazon.in"
];

/* --------------------------------------------------------------------------
   3. NAVIGATION OPERATIONS (the DSA logic)
   -------------------------------------------------------------------------- */

/**
 * VISIT a new website.
 *   1. If a page is already open, PUSH it onto the Back Stack.
 *   2. The new website becomes the current page.
 *   3. CLEAR the Forward Stack – after a new visit there is nothing "ahead".
 */
function visit(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (url === "") {
    showToast("Please enter a website URL.");
    shake(el.addressBar);
    return false;
  }
  if (currentPage !== null && currentPage.url === url) {
    showToast("You are already on " + url + ".");
    return false;
  }

  const animations = {};

  if (currentPage !== null) {
    backStack.push(currentPage);
    addLog("push", "PUSH: " + currentPage.url, "Back Stack");
    animations.backPush = true;
  }

  if (!forwardStack.isEmpty()) {
    animations.forwardCleared = forwardStack.toArrayFromTop();
    forwardStack.clear();
    addLog("clear", "Forward history cleared.", "Forward Stack");
  }

  currentPage = { id: nextPageId++, url: url, time: new Date() };
  visitHistory.push(currentPage);
  stats.visited++;
  addLog("visit", "VISIT: " + url, "Current page");

  render(animations);
  return true;
}

/**
 * Go BACK.
 *   1. If the Back Stack is empty, do nothing (no error).
 *   2. PUSH the current page onto the Forward Stack.
 *   3. POP the Back Stack – that page becomes the current page.
 */
function goBack() {
  if (backStack.isEmpty()) {
    showToast("Back Stack is empty. There is no previous page.");
    return false;
  }

  forwardStack.push(currentPage);
  addLog("push", "PUSH: " + currentPage.url, "Forward Stack");

  const previousPage = backStack.pop();
  addLog("pop", "POP: " + previousPage.url, "Back Stack");

  currentPage = previousPage;
  stats.back++;
  addLog("visit", "BACK to: " + currentPage.url, "Current page");

  render({ forwardPush: true, backPopped: previousPage });
  return true;
}

/**
 * Go FORWARD.
 *   1. If the Forward Stack is empty, do nothing (no error).
 *   2. PUSH the current page onto the Back Stack.
 *   3. POP the Forward Stack – that page becomes the current page.
 */
function goForward() {
  if (forwardStack.isEmpty()) {
    showToast("Forward Stack is empty. There is no next page.");
    return false;
  }

  backStack.push(currentPage);
  addLog("push", "PUSH: " + currentPage.url, "Back Stack");

  const nextPage = forwardStack.pop();
  addLog("pop", "POP: " + nextPage.url, "Forward Stack");

  currentPage = nextPage;
  stats.forward++;
  addLog("visit", "FORWARD to: " + currentPage.url, "Current page");

  render({ backPush: true, forwardPopped: nextPage });
  return true;
}

/** CLEAR HISTORY: empty both stacks, close the current page, reset statistics. */
function clearHistory() {
  if (currentPage === null && visitHistory.length === 0) {
    showToast("History is already empty.");
    return;
  }
  backStack.clear();
  forwardStack.clear();
  currentPage = null;
  visitHistory = [];
  stats.visited = 0;
  stats.back = 0;
  stats.forward = 0;
  addLog("clear", "History cleared. Both stacks are empty.", "All");
  el.urlInput.value = "";
  render({});
}

/* --------------------------------------------------------------------------
   4. HELPERS
   -------------------------------------------------------------------------- */

/** Turn what the user typed into a tidy address such as "google.com". */
function normalizeUrl(raw) {
  let url = String(raw || "").trim().toLowerCase();
  url = url.replace(/^[a-z]+:\/\//, ""); // remove http:// or https://
  url = url.replace(/^www\./, "");       // remove www.
  url = url.replace(/\s+/g, "");         // remove spaces
  url = url.replace(/\/+$/, "");         // remove trailing slashes
  if (url !== "" && url.indexOf(".") === -1) {
    url = url + ".com";                  // "google" becomes "google.com"
  }
  return url;
}

function addLog(type, message, target) {
  activityLog.unshift({ type: type, message: message, target: target, time: new Date() });
  if (activityLog.length > MAX_LOG_ENTRIES) {
    activityLog.length = MAX_LOG_ENTRIES;
  }
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** A stable colour for each website, derived from its name. */
function hueFor(url) {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) % 360;
  }
  return 200 + (hash % 110); // stays in the blue-to-purple range
}

function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function shake(node) {
  node.classList.remove("shake");
  void node.offsetWidth; // restart the animation
  node.classList.add("shake");
  node.addEventListener("animationend", function () { node.classList.remove("shake"); }, { once: true });
}

let toastTimer = null;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.toast.classList.remove("show"); }, 2400);
}

/* --------------------------------------------------------------------------
   5. RENDERING (drawing the state on the page)
   -------------------------------------------------------------------------- */
const el = {};

function cacheElements() {
  [
    "statVisited", "statBack", "statForward", "statCurrent", "tabIcon", "tabTitle",
    "visitForm", "backBtn", "forwardBtn", "addressBar", "urlInput", "sampleChips",
    "demoBtn", "viewport", "backSize", "forwardSize", "backPeek", "forwardPeek",
    "backStack", "forwardStack", "clearBtn", "historyList", "logCount", "logList", "toast"
  ].forEach(function (id) { el[id] = document.getElementById(id); });
}

function render(animations) {
  animations = animations || {};
  renderStats();
  renderBrowser();
  renderStack(el.backStack, backStack, {
    pushed: animations.backPush,
    popped: animations.backPopped ? [animations.backPopped] : []
  });
  renderStack(el.forwardStack, forwardStack, {
    pushed: animations.forwardPush,
    popped: animations.forwardPopped ? [animations.forwardPopped] : (animations.forwardCleared || [])
  });
  renderStackMeta();
  renderHistory();
  renderLog();
}

function renderStats() {
  el.statVisited.textContent = stats.visited;
  el.statBack.textContent = stats.back;
  el.statForward.textContent = stats.forward;
  el.statCurrent.textContent = currentPage ? currentPage.url : "None";
}

function renderBrowser() {
  // Buttons are enabled only when their stack has something to pop.
  el.backBtn.disabled = backStack.isEmpty();
  el.forwardBtn.disabled = forwardStack.isEmpty();

  el.viewport.textContent = "";

  if (currentPage === null) {
    el.tabTitle.textContent = "New Tab";
    el.tabIcon.textContent = "N";
    el.tabIcon.style.background = "";
    const empty = create("div", "page page-empty");
    empty.appendChild(create("h3", "", "No page open"));
    empty.appendChild(create("p", "", "Type a website in the address bar and press Visit, or pick a sample website above."));
    el.viewport.appendChild(empty);
    return;
  }

  const url = currentPage.url;
  const hue = hueFor(url);
  const colour = "hsl(" + hue + " 80% 62%)";

  el.tabTitle.textContent = url;
  el.tabIcon.textContent = url.charAt(0).toUpperCase();
  el.tabIcon.style.background = colour;
  el.urlInput.value = url;

  const page = create("div", "page page-live");
  page.style.setProperty("--site", colour);
  const avatar = create("div", "page-avatar", url.charAt(0).toUpperCase());
  page.appendChild(avatar);
  page.appendChild(create("span", "page-kicker", "Currently visiting"));
  page.appendChild(create("h3", "page-title", url));
  page.appendChild(create("p", "page-url", "https://" + url));
  const meta = create("div", "page-meta");
  meta.appendChild(create("span", "", "Back Stack: " + backStack.size()));
  meta.appendChild(create("span", "", "Forward Stack: " + forwardStack.size()));
  page.appendChild(meta);
  el.viewport.appendChild(page);
}

/**
 * Draw one stack. The TOP element is drawn first (at the top of the column),
 * so the picture matches how a stack is normally drawn.
 */
function renderStack(container, stack, options) {
  container.textContent = "";

  // "Ghost" cards show the POP animation for elements that just left the stack.
  (options.popped || []).forEach(function (page) {
    const ghost = create("div", "stack-card pop-out");
    ghost.appendChild(create("span", "card-url", page.url));
    ghost.appendChild(create("span", "tag tag-pop", "POP"));
    ghost.addEventListener("animationend", function () { ghost.remove(); });
    container.appendChild(ghost);
  });

  if (stack.isEmpty()) {
    container.appendChild(create("div", "stack-empty", "Stack is empty"));
    return;
  }

  const pages = stack.toArrayFromTop();
  pages.forEach(function (page, index) {
    const isTop = index === 0;
    const card = create("div", "stack-card" + (isTop ? " is-top" : ""));
    if (isTop && options.pushed) card.classList.add("push-in");
    card.appendChild(create("span", "card-index", String(pages.length - 1 - index)));
    card.appendChild(create("span", "card-url", page.url));
    if (isTop) card.appendChild(create("span", "tag tag-top", "TOP"));
    container.appendChild(card);
  });
  container.appendChild(create("div", "stack-base", "bottom of stack"));
}

function renderStackMeta() {
  const backTop = backStack.peek();
  const forwardTop = forwardStack.peek();
  el.backSize.textContent = "size " + backStack.size();
  el.forwardSize.textContent = "size " + forwardStack.size();
  el.backPeek.textContent = backTop ? backTop.url : "empty";
  el.forwardPeek.textContent = forwardTop ? forwardTop.url : "empty";
}

function renderHistory() {
  el.historyList.textContent = "";
  if (visitHistory.length === 0) {
    el.historyList.appendChild(create("li", "list-empty", "No websites visited yet."));
    return;
  }
  // Newest visit first.
  for (let i = visitHistory.length - 1; i >= 0; i--) {
    const page = visitHistory[i];
    const isCurrent = currentPage !== null && page.id === currentPage.id;
    const item = create("li", "history-item" + (isCurrent ? " is-current" : ""));
    const button = create("button", "history-btn");
    button.type = "button";
    button.title = "Visit " + page.url + " again";
    button.appendChild(create("span", "history-num", String(i + 1)));
    button.appendChild(create("span", "history-url", page.url));
    if (isCurrent) button.appendChild(create("span", "tag tag-current", "CURRENT"));
    button.appendChild(create("span", "history-time", formatTime(page.time)));
    button.addEventListener("click", function () { visit(page.url); });
    item.appendChild(button);
    el.historyList.appendChild(item);
  }
}

function renderLog() {
  el.logList.textContent = "";
  el.logCount.textContent = activityLog.length + (activityLog.length === 1 ? " entry" : " entries");
  if (activityLog.length === 0) {
    el.logList.appendChild(create("li", "list-empty", "No operations yet."));
    return;
  }
  activityLog.forEach(function (entry) {
    const item = create("li", "log-item log-" + entry.type);
    item.appendChild(create("span", "log-time", formatTime(entry.time)));
    item.appendChild(create("span", "log-msg", entry.message));
    item.appendChild(create("span", "log-target", entry.target));
    el.logList.appendChild(item);
  });
}

/* --------------------------------------------------------------------------
   6. EVENTS
   -------------------------------------------------------------------------- */
let demoRunning = false;

/** Plays a short scripted session so the stacks can be watched in action. */
function runDemo() {
  if (demoRunning) return;
  demoRunning = true;
  el.demoBtn.disabled = true;
  const steps = [
    function () { visit("google.com"); },
    function () { visit("youtube.com"); },
    function () { visit("github.com"); },
    function () { goBack(); },
    function () { goBack(); },
    function () { goForward(); },
    function () { visit("wikipedia.org"); }
  ];
  let i = 0;
  (function next() {
    if (i >= steps.length) {
      demoRunning = false;
      el.demoBtn.disabled = false;
      return;
    }
    steps[i++]();
    setTimeout(next, 900);
  })();
}

function init() {
  cacheElements();

  SAMPLE_SITES.forEach(function (site) {
    const chip = create("button", "chip", site);
    chip.type = "button";
    chip.addEventListener("click", function () { visit(site); });
    el.sampleChips.appendChild(chip);
  });

  el.visitForm.addEventListener("submit", function (event) {
    event.preventDefault(); // Enter key and the Visit button both land here
    visit(el.urlInput.value);
  });
  el.backBtn.addEventListener("click", goBack);
  el.forwardBtn.addEventListener("click", goForward);
  el.clearBtn.addEventListener("click", clearHistory);
  el.demoBtn.addEventListener("click", runDemo);
  el.urlInput.addEventListener("focus", function () { el.urlInput.select(); });

  // Keyboard shortcuts, like a real browser: Alt + Left / Alt + Right
  document.addEventListener("keydown", function (event) {
    if (!event.altKey) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); goBack(); }
    if (event.key === "ArrowRight") { event.preventDefault(); goForward(); }
  });

  render({});
}

document.addEventListener("DOMContentLoaded", init);
