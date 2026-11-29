import Axios from "/static/lib/axios.min.js";
import html from "/static/js/htm.js";
import cronParser from "https://esm.sh/cron-parser@4.9.0";


//--------------------------------------------------------------------------------------------------
// [SECTION] Types
//--------------------------------------------------------------------------------------------------

/**
 * @typedef {Object} Task
 * @property {number|null} completion_time
 * @property {string} text
 * @property {number} id
 */

/**
 * @typedef {Object} Tag
 * @property {string} name
 * @property {string[]} subtags
 */

/** @enum {string} */
const PseudoTag = {
  feed: "<feed>",
  all: "<all>",
  add: "(+)",
}

/** @typedef {Tag|PseudoTag} Category */

/** @typedef {"normal"|"scheduled"|"completed"} DisplayMode */

/**
 * @typedef {HTMLElement & {_task: Task}} TaskElement
 */

//--------------------------------------------------------------------------------------------------
// [SECTION] DOM/Backend access
//--------------------------------------------------------------------------------------------------

const elements = {
  tasks: /** @type {HTMLDivElement} */ (document.getElementById("tasks")),
  remainder: /** @type {HTMLDivElement} */ (document.getElementById("remainder")),
  tags: /** @type {HTMLDivElement} */ (document.getElementById("tags")),
  input: /** @type {HTMLInputElement} */ (document.getElementById("input")),
  input_clear: /** @type {HTMLButtonElement} */ (document.getElementById("input_clear")),
  status: /** @type {HTMLSpanElement} */ (document.getElementById("status")),
  title: /** @type {HTMLHeadingElement} */ (document.getElementById("title")),
};

/**
 * @param {string} msg
 */
const setError = msg => {
  elements.status.innerText = msg;
};

const api = Axios.create();
api.interceptors.response.use(
  response => response,
  error => {
    if (!error.response) {
      setError("Connection issues");
    } else {
      const status = error.response.status;
      if (status >= 500) {
        setError("Server error");
      } else if (status == 409 && error.response.data.status == "EXIST") {
        setError("Task already exists");
      } else if (status >= 400) {
        setError("Unknown error");
      }
    }
    return Promise.reject(error);
  },
);

const lineMirror = document.createElement("div");
lineMirror.className = "mirror";

/**
 * Places `hint` right after the last character of the first logical line
 * of `textarea`. Hides it for single-line tasks.
 * @param {HTMLTextAreaElement} textarea
 * @param {HTMLElement} hint
 */
const positionDetailsHint = (textarea, hint) => {
  const value = textarea.value;
  let newline_index = value.indexOf("\n");
  if (newline_index === -1) newline_index = value.length;

  const style = getComputedStyle(textarea);
  lineMirror.style.font = style.font;
  lineMirror.style.fontVariantLigatures = style.fontVariantLigatures;
  lineMirror.style.letterSpacing = style.letterSpacing;
  lineMirror.style.lineHeight = style.lineHeight;
  lineMirror.style.whiteSpace = style.whiteSpace;
  lineMirror.style.overflowWrap = style.overflowWrap;
  lineMirror.style.width = textarea.clientWidth + "px";
  lineMirror.textContent = value.slice(0, newline_index);

  document.body.append(lineMirror);

  const range = document.createRange();
  range.selectNodeContents(lineMirror);
  const rects = range.getClientRects();
  const last = rects[rects.length - 1];
  const origin = lineMirror.getBoundingClientRect();

  lineMirror.remove();

  hint.style.transform =
    `translate(${last.right - origin.left}px, ${last.top - origin.top}px)`;
};

/**
 * @this {HTMLTextAreaElement}
 */
const resizeTextarea = (textarea) => {
  textarea.style.height = "auto";  // Reset to calculate shrinkage
  textarea.style.height = textarea.scrollHeight + "px";
};

/**
 * @this {HTMLInputElement}
 */
const resizeInputText = function() {
  this.size = Math.max(3, this.value.length);
}

const isMobile = () => window.innerWidth < 600;

//--------------------------------------------------------------------------------------------------
// [SECTION] Auxiliary
//--------------------------------------------------------------------------------------------------

/**
 * @param {number} a
 * @param {number} b
 * @return {number}
 */
const mod = (a, b) => ((a % b) + b) % b;

/**
 * @param {string} str
 * @return {string[]}
 */
const tokenize = (str) => {
  return str.trim().split(/\s+/);
};

//--------------------------------------------------------------------------------------------------
// [SECTION] Expression & tag logic
//--------------------------------------------------------------------------------------------------

const time_literals = {
  second: {k: 1, offset: 0},
  minute: {k: 60, offset: 0},
  hour: {k: 3600, offset: 0},
  day: {k: 24 * 3600, offset: 3 * 3600},
  week: {k: 7 * 24 * 3600, offset: 3 * 3600 + 3 * 24 * 3600},
  monday:    {k: 7 * 24 * 3600, offset: 3 * 3600 + 4 * 24 * 3600},
  tuesday:   {k: 7 * 24 * 3600, offset: 3 * 3600 + 5 * 24 * 3600},
  wednesday: {k: 7 * 24 * 3600, offset: 3 * 3600 + 6 * 24 * 3600},
  thursday:  {k: 7 * 24 * 3600, offset: 3 * 3600 + 0 * 24 * 3600},
  friday:    {k: 7 * 24 * 3600, offset: 3 * 3600 + 1 * 24 * 3600},
  saturday:  {k: 7 * 24 * 3600, offset: 3 * 3600 + 2 * 24 * 3600},
  sunday:    {k: 7 * 24 * 3600, offset: 3 * 3600 + 3 * 24 * 3600},
  // TODO year, month as special cases
}

time_literals.s = time_literals.second
time_literals.m = time_literals.minute
time_literals.h = time_literals.hour
time_literals.d = time_literals.day
time_literals.w = time_literals.week
time_literals.mon = time_literals.monday
time_literals.tue = time_literals.tuesday
time_literals.wed = time_literals.wednesday
time_literals.thu = time_literals.thursday
time_literals.fri = time_literals.friday
time_literals.sat = time_literals.saturday
time_literals.sun = time_literals.sunday

// TODO that is actually testable, I need tests here

/**
 * day means 03:00, week means sunday, month means the first day
 * @param {string} expr
 * @param {number} completionTime
 * @return {boolean}
 */
const isEveryCompleted = (expr, completionTime) => {
  const tokens = tokenize(expr.toLowerCase());
  let n, period;
  if (tokens.length == 1) {
    n = 1;
    period = tokens[0];
  } else if (tokens.length == 2) {
    n = Number(tokens[0]);
    period = tokens[1];
    if (period.endsWith("s")) {
      period = period.substring(0, period.length - 1);
    }
  } else {
    return false;
  }

  const stats = time_literals[period];
  if (stats === undefined) return false;

  const now = new Date();
  const seconds = now.getTime() / 1000;
  const tzOffset = now.getTimezoneOffset() * 60;
  const totalK = stats.k * n;
  const totalOffset = stats.offset + tzOffset;

  return Math.floor((seconds - totalOffset) / totalK) * totalK + totalOffset <= completionTime;
};

/**
 * @param {string} expr
 * @param {number} completionTime
 * @return {boolean}
 */
const isCronCompleted = (expr, completionTime) => {
  try {
    let interval = cronParser.parseExpression(expr, {currentDate: new Date(completionTime * 1000)});
    return Date.now() / 1000 <= Math.floor(interval.next().getTime() / 1000);
  } catch (err) {
    console.error(err);
    console.log(`Cron expression "${expr}" is invalid`);
    return false;
  }
};

const shorthands = {
  day: "0 3 * * *",
  mon: "0 3 * * mon",
  tue: "0 3 * * tue",
  wed: "0 3 * * wed",
  thu: "0 3 * * thu",
  fri: "0 3 * * fri",
  sat: "0 3 * * sat",
  sun: "0 3 * * sun",
}

/**
 * @param {Task} task
 * @return {boolean}
 */
const isCompleted = task => {
  if (task.completion_time === null) return false;
  if (!task.text.includes("@")) return true;

  const everyMatch = task.text.match(/@every\(([^)]+)\)/);
  if (everyMatch) {
    return isEveryCompleted(everyMatch[1], task.completion_time);
  }

  const cronMatch = task.text.match(/@cron\(([^)]+)\)/);
  if (cronMatch) {
    return isCronCompleted(cronMatch[1], task.completion_time);
  }

  for (const shorthand in shorthands) {
    if (task.text.includes(shorthand)) {
      return isCronCompleted(shorthands[shorthand], task.completion_time);
    }
  }

  return false;
}

/**
 * @param {string} task_text
 * @return {boolean}
 */
const containsExpression = task_text => task_text
  .split(/\s+/)
  .some(part => part.startsWith("@") && part.length > 1);

/**
 * @param {Tag} tag
 * @param {string} taskText
 * @return {boolean}
 */
const doesTagMatch = (tag, taskText) => {
  const task_elements = tokenize(taskText.toLowerCase());
  return task_elements.some(
    e => tag.name.toLowerCase() == e
      || tag.subtags.some(st => st.toLowerCase() == e)
  );
};

//--------------------------------------------------------------------------------------------------
// [SECTION] The App
//--------------------------------------------------------------------------------------------------

const App = {
  /** @type {Task[]} */
  tasks: [],
  /** @type {Tag[]} */
  tags: [],
  /** @type {string} */
  currentCategory: window.location.hash != ""
    ? window.location.hash
    : PseudoTag.feed,
  /** @type {DisplayMode} */
  displayMode: "normal",

  // RENDERING //

  /**
   * @param {Category} category
   * @return {HTMLElement}
   */
  constructCategory: function(category) {
    const isPseudoTag = Object.values(PseudoTag).includes(category);
    let name, expandedName;
    if (isPseudoTag) {
      name = category;
      expandedName = category;
    } else {
      name = category.name;
      expandedName = category.name;
      if (category.subtags.length > 0) {
        expandedName += " " + category.subtags.join(" ");
      }
    }

    if (this.currentCategory != name) {
      return html`
        <span
          class="tag"
          title=${expandedName}
          onclick=${() => this.selectCategory(name)}
        >
          ${name}
        </span>
      `;
    }

    let input = html`
      <input
        type="text"
        class="active_tag"
        rows="1"
        disabled=${isPseudoTag && category !== PseudoTag.add}
        oninput=${resizeInputText}
      />
    `;

    if (!isPseudoTag) {
      input.onchange = async ev => this.changeTag(category.name, ev.currentTarget.value);
    }

    if (category === PseudoTag.add) {
      input.value = "";
      input.placeholder = "#tag subtag1 subtag2";
      input.size = input.placeholder.length;
      setTimeout(() => input.focus(), 0);
      input.onchange = async ev => this.addTag(ev.currentTarget.value);
    } else {
      input.value = expandedName;
      input.size = expandedName.length;
    }

    return input;
  },

  /**
   * @param {Task} task
   * @return {HTMLElement}
   */
  constructTask: function(task) {
    const handleKeydown = async (ev) => {
      const isMobile = window.matchMedia("(pointer: coarse)").matches;
      if (ev.key !== "Enter" || ev.shiftKey || isMobile) return;
      ev.preventDefault();

      try {
        await this.changeTask(div, ev.currentTarget.value);
      } catch (error) {
        if (error.status === 400) {
          setError("Invalid task");
        }
        return;
      }
    };

    const hideDetails = function(_) {
      const fullText = this.value;
      const firstLine = fullText.split('\n')[0];

      this.value = firstLine;
      this.style.height = "auto";
      const targetHeight = this.scrollHeight;

      this.value = fullText;
      this.style.height = targetHeight + "px";

      hint.hidden = !fullText.includes("\n");
    };

    const textarea = html`
      <textarea
        rows="1"
        onchange=${async _ => this.changeTask(div, textarea.value)}
        onkeydown=${handleKeydown}
        oninput=${_ => {
          resizeTextarea(textarea);
        }}
        onblur=${hideDetails}
        onfocus=${_ => {
          resizeTextarea(textarea);
          hint.hidden = true;
        }}>
        ${task.text}
      </textarea>
    `;

    const hint = html`
      <span class="task_details_hint" aria-hidden="true" hidden=${true}>...</span>
    `;

    setTimeout(() => {
      positionDetailsHint(textarea, hint);
      hideDetails.call(textarea);
    }, 0);

    const is_completed = isCompleted(task);
    const div = html`
      <div class="task" _task=${task}>
        <input
          type="checkbox"
          checked=${is_completed}
          onchange=${async ev => this.toggleTask(ev.currentTarget.closest(".task"))}
        />
        <div class="task_container">${textarea}${hint}</div>
      </div>
    `;

    return div;
  },

  /**
   * @param {boolean} noTasks
   * @return HTMLElement[]
   */
  constructRemainder: function(noTasks) {
    if (this.currentCategory === PseudoTag.add) return [];

    let completedCount = this.tasks
      .filter(t => isCompleted(t) && this.doesCategoryMatch(this.currentCategory, t.text))
      .length;
    if (noTasks) {
      let allDone = html`<span>-- all done --</span>`;
      if (completedCount > 0) {
        allDone.classList.add("button");
        allDone.onclick = () => this.reconstruct("completed");
      }
      return [allDone];
    }

    let scheduledCount = this.tasks
      .filter(t => this.doesCategoryMatch(this.currentCategory, t.text)
        && containsExpression(t.text))
      .length;
    if (this.displayMode === "normal") {
      if (completedCount === 0 && scheduledCount === 0) return [];

      let completedElement = html`<span>${completedCount} completed</span>`;
      if (completedCount > 0) {
        completedElement.classList.add("button");
        completedElement.onclick = () => this.reconstruct("completed");
      }

      let scheduledElement = html`<span>${scheduledCount} scheduled</span>`;
      if (scheduledCount > 0) {
        scheduledElement.classList.add("button");
        scheduledElement.onclick = () => this.reconstruct("scheduled");
      }

      return html`...${completedElement}, ${scheduledElement}`;
    }

    return [html`
      <span
        class="button"
        onclick=${() => this.reconstruct()}
      >(hide ${this.displayMode})</span>
    `];
  },

  /**
   * @param {Category} category
   * @param {string} taskText
   * @return {boolean}
   */
  doesCategoryMatch: function(category, taskText) {
    if (category === PseudoTag.feed) {
      return !this.tags.some(tag => doesTagMatch(tag, taskText));
    } else if (this.currentCategory === PseudoTag.all) {
      return true;
    } else if (this.currentCategory === PseudoTag.add) {
      return false;
    } else {
      const tag = this.tags.find(tag => tag.name === this.currentCategory);
      return doesTagMatch(tag, taskText);
    }
  },

  /**
   * @param {Task} task
   * @return {boolean}
   */
  filterTask: function(task) {
    if (!this.doesCategoryMatch(this.currentCategory, task.text)) return false;
    if (this.displayMode === "normal") {
      return !isCompleted(task);
    } else if (this.displayMode === "completed") {
      return true
    } else {
      return containsExpression(task.text);
    }
  },

  /**
   * @param {DisplayMode=} displayMode
   */
  reconstruct: function(displayMode) {
    this.displayMode = displayMode ?? "normal";
    setError("");
    elements.tags.replaceChildren(
      this.constructCategory(PseudoTag.feed),
      this.constructCategory(PseudoTag.all),
      ...this.tags.map(tag => this.constructCategory(tag)),
      this.constructCategory(PseudoTag.add),
    );

    let renderedTasks = this.tasks.filter(t => this.filterTask(t));

    let areCompleted = new Map();
    for (let task of renderedTasks) {
      areCompleted.set(task, isCompleted(task));
    }

    renderedTasks = renderedTasks
      .sort((a, b) => {
        const aCompleted = areCompleted.get(a);
        if (aCompleted !== areCompleted.get(b)) {
          return aCompleted ? -1 : 1;
        }

        const aTime = a.completion_time ?? Infinity;
        const bTime = b.completion_time ?? Infinity;
        if (aTime !== bTime) {
          return aTime - bTime;
        }

        return a.id - b.id;
      });

    elements.remainder.replaceChildren(...this.constructRemainder(renderedTasks.length === 0));
    let taskElements = renderedTasks.map(task => this.constructTask(task));
    const prevScrollHeight = elements.tasks.scrollHeight;
    elements.tasks.replaceChildren(...taskElements);
    setTimeout(() => {
      if (displayMode === "normal") {
        elements.tasks.scrollTop = elements.tasks.scrollHeight;
      } else if (displayMode === "completed") {
        elements.tasks.scrollTop += elements.tasks.scrollHeight - prevScrollHeight;
      } else if (displayMode === "scheduled") {
        elements.tasks.scrollTop = 0;
      }
    }, 0);
  },

  // INTERACTIONS //

  submitInput: async function() {
    const value = elements.input.value.trim()
    if (value === "") return;

    const response = await api.post("api/tasks", {"text": value});

    const task = {id: response.data.id, text: value, completion_time: null};
    this.tasks.push(task);

    const taskElement = this.constructTask(task);
    const scrollIsAtBottom = (
      elements.tasks.clientHeight + elements.tasks.scrollTop == elements.tasks.scrollHeight
    );
    elements.tasks.appendChild(taskElement);
    if (scrollIsAtBottom) {
      setTimeout(() => elements.tasks.scrollTop = elements.tasks.scrollHeight, 0);
    }
    if (!this.filterTask(task)) {
      taskElement.classList.add("punctuation");
    }

    elements.remainder.replaceChildren(...this.constructRemainder(false));

    const is_tag_unusable = Object.values(PseudoTag).includes(this.currentCategory);
    if (!is_tag_unusable) {
      const tag = this.tags.find(tag => tag.name == this.currentCategory);
      if (doesTagMatch(tag, value)) {
        elements.input.value = (tag.subtags[0] ?? tag.name) + " ";
      } else {
        elements.input.value = "";
      }
    } else {
      elements.input.value = "";
    }
    elements.input.style.height = "auto";
  },

  /**
   * @param {string} tagname
   */
  selectCategory: function(tagname) {
    const url = window.location.hash != tagname && tagname[0] == "#"
      ? tagname
      : "/";
    history.pushState(null, null, url);

    const unusable_prev = Object.values(PseudoTag).includes(this.currentCategory);
    const unusable_next = Object.values(PseudoTag).includes(tagname);
    const prev = this.tags.find(tag => tag.name == this.currentCategory);
    const next = this.tags.find(tag => tag.name == tagname);

    if (
      unusable_prev && elements.input.value === ""
      || !unusable_prev && doesTagMatch(prev, elements.input.value)
    ) {
      elements.input.value = unusable_next ? "" : (next.subtags[0] ?? next.name) + " ";
    }

    if (!isMobile()) elements.input.focus();

    const scrollPercentageBefore = elements.tasks.scrollTop
      / (elements.tasks.scrollHeight - elements.tasks.clientHeight);
    this.currentCategory = tagname;
    this.reconstruct();
    setTimeout(() => {
      elements.tasks.scrollTop = scrollPercentageBefore
        * (elements.tasks.scrollHeight - elements.tasks.clientHeight);
    }, 0);
  },

  /**
   * @param {TaskElement} element
   * @param {string} value
   */
  changeTask: async function(element, value) {
    // TODO reset on fail? or dimmed while pending -> normal color
    const task = element._task;
    if (task.text === value && value !== "") return;
    await api.post(`api/tasks/${task.id}/rename`, {text: value});

    if (value === "") {
      elements.tasks.removeChild(element);
      this.tasks = this.tasks.filter(t => t != task);
      return;
    }

    task.text = value;
    if (this.filterTask(task)) {
      element.classList.remove("punctuation");
    } else {
      element.classList.add("punctuation");
    }
    elements.remainder.replaceChildren(...this.constructRemainder(false));

    positionDetailsHint(
      element.querySelector("textarea"),
      element.querySelector(".task_details_hint")
    );
  },

  /**
   * @param {string} tagname
   * @param {string} expr
   */
  changeTag: async function(tagname, expr) {
    const args = tokenize(expr);
    if (args.some(a => Object.values(PseudoTag).includes(a))) {
      setError("Don't.");
      return;
    }

    const new_name = args[0];
    const subtags = args.slice(1);
    if (new_name.length === 0) {
      await api.post("api/tags/remove", {name: tagname});
      this.currentCategory = PseudoTag.feed;
    } else if (new_name != tagname) {
      await api.post("api/tags/remove", {name: tagname});
      await api.post("api/tags", {name: new_name, subtags: subtags});
      this.currentCategory = new_name;
    } else {
      await api.post("api/tags", {name: new_name, subtags: subtags});
    }

    this.tags = (await api.get("/api/tags")).data;
    this.reconstruct();
  },

  /**
   * @param {string} expr
   */
  addTag: async function(expr) {
    const args = tokenize(expr);
    if (args.some(a => Object.values(PseudoTag).includes(a))) {
      setError("Don't.");
      return;
    }

    const name = args[0];
    if (name.length === 0) {
      setError("Tag name should not be empty");
      return;
    }

    const subtags = args.slice(1);
    await api.post("api/tags", {name: name, subtags: subtags});
    this.currentCategory = name;

    this.tags = (await api.get("/api/tags")).data;
    this.reconstruct();
  },

  /**
   * @param {TaskElement} element
   */
  toggleTask: async function(element) {
    const task = element._task
    const checkbox = element.querySelector('input[type="checkbox"]');
    const completed = checkbox.checked

    const response = await api.post(
      `api/tasks/${task.id}/` + (completed ? "complete" : "reset")
    );

    if (response.data.status != "OK") return;

    task.completion_time = completed ? Date.now() / 1000 : null;
    if (this.displayMode !== "normal" || !completed) {
      element.classList.remove("punctuation");
    } else {
      element.classList.add("punctuation");
    }
    elements.remainder.replaceChildren(...this.constructRemainder(false));
  },

  // PUBLIC //

  bind: async function() {
    this.tasks = (await api.get("/api/tasks")).data;
    this.tags = (await api.get("/api/tags")).data;
    this.reconstruct();

    setTimeout(() => {
      window.scrollTo(0, document.body.scrollHeight);
      elements.tasks.scrollTo(0, elements.tasks.scrollHeight);
    }, 0);

    elements.tasks.addEventListener("keydown", ev => {
      if (ev.target.tagName !== "TEXTAREA") return;
      const textareas = Array.from(elements.tasks.querySelectorAll("textarea"));
      const textarea = ev.target;
      const index = textareas.indexOf(textarea);

      if (ev.key == "Tab") {
        ev.preventDefault();
        elements.input.focus();
        elements.input.select();
        return;
      }

      let offset;
      if (ev.key == "ArrowDown") {
        offset = 1;
      } else if (ev.key == "ArrowUp") {
        offset = -1;
      } else {
        return;
      }

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const next = textareas[mod(index + offset, textareas.length)];

      ev.preventDefault();
      next.focus();
      next.setSelectionRange(start, end);
    });

    elements.input.addEventListener("keydown", (ev) => {
      const isMobile = window.matchMedia("(pointer: coarse)").matches;
      if (ev.key !== "Enter" || ev.shiftKey || isMobile) return;
      ev.preventDefault();
      this.submitInput();
    });

    elements.input.addEventListener("input", _ => resizeTextarea(elements.input));
    resizeTextarea(elements.input);

    elements.input_clear.addEventListener("click", () => {
      elements.input.value = "";
    });

    window.addEventListener("hashchange", () => {
      this.selectCategory(window.location.hash);
    });

    window.addEventListener("resize", () => {
      for (const task of elements.tasks.querySelectorAll(".task")) {
        positionDetailsHint(
          task.querySelector("textarea"),
          task.querySelector(".task_details_hint")
        );
      }
    });

    elements.title.addEventListener("click", () => {
      window.location.reload();
    });
  },
};

//--------------------------------------------------------------------------------------------------
// [SECTION] Attach
//--------------------------------------------------------------------------------------------------

App.bind();
