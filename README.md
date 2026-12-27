# Browser History Simulator – DSA Mini Project

Demonstrates how browser Back and Forward navigation works using the **Stack**
data structure (LIFO – Last In, First Out).

## How to run

1. Open this folder in VS Code.
2. Double-click `index.html`, or right-click it and choose **Open with Live Server**
   (if you have the Live Server extension).

No installation, internet connection or build step is needed.

## Files

| File         | Purpose                                              |
|--------------|------------------------------------------------------|
| `index.html` | Page structure: browser window, stacks, log, about   |
| `style.css`  | Dark theme, layout, animations                       |
| `script.js`  | Stack class and all navigation logic (commented)     |

## How it works

Two stacks and one variable hold the whole state:

- `backStack` – pages visited before the current page
- `forwardStack` – pages left by pressing Back
- `currentPage` – the page open right now

| Action  | Steps                                                                              |
|---------|------------------------------------------------------------------------------------|
| Visit   | PUSH current page to Back Stack → open new page → CLEAR Forward Stack              |
| Back    | PUSH current page to Forward Stack → POP Back Stack → open the popped page         |
| Forward | PUSH current page to Back Stack → POP Forward Stack → open the popped page         |

The `Stack` class in `script.js` is written by hand on top of an array with its
own `top` index and provides `push()`, `pop()`, `peek()` and `isEmpty()`.
Each of them runs in **O(1)** time. Popping an empty stack returns `null`
instead of causing an error.

## Try this in the demo

1. Click **Run demo**, or visit `google.com`, `youtube.com`, `github.com`.
2. Press **Back** twice – watch pages move to the Forward Stack.
3. Press **Forward** once.
4. Visit a new website – the Forward Stack is cleared.

Keyboard: `Enter` to visit, `Alt + ←` for Back, `Alt + →` for Forward.

## Git Branching Demonstration
This update demonstrates Git branching and version control.
