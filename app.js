(function () {
  "use strict";
  var TOPICS = window.TOPICS || [];
  var LEVELS = ["All", "A1", "A2", "B1", "B2", "C1", "C2"];
  var KEY = "finnish-grammar-progress-v1";

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return { done: {}, mistakes: {} };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  var state = load();
  if (!state.done) state.done = {};
  if (!state.mistakes) state.mistakes = {};

  var level = "All";
  var query = "";

  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid"), countText = $("countText"), empty = $("empty");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function topicById(id) {
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i];
    return null;
  }
  function mistakeKeys() { return Object.keys(state.mistakes); }

  function renderProgress() {
    var doneCount = TOPICS.filter(function (t) { return state.done[t.id]; }).length;
    $("progressText").textContent = doneCount + " of " + TOPICS.length + " topics finished";
    $("progressBar").style.width = (TOPICS.length ? (doneCount / TOPICS.length) * 100 : 0) + "%";
    $("mistakeCount").textContent = mistakeKeys().length;
  }

  function renderLevels() {
    var nav = $("levels");
    nav.innerHTML = "";
    LEVELS.forEach(function (lv) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (level === lv ? " active" : "");
      b.textContent = lv;
      b.addEventListener("click", function () { level = lv; renderLevels(); renderGrid(); });
      nav.appendChild(b);
    });
  }

  function matches(t) {
    if (level !== "All" && t.level !== level) return false;
    if (!query) return true;
    var hay = (t.title + " " + t.summary + " " + (t.rules || []).join(" ") + " " +
      (t.examples || []).map(function (e) { return e.fi + " " + e.en; }).join(" ")).toLowerCase();
    return query.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function renderGrid() {
    var list = TOPICS.filter(matches);
    countText.textContent = list.length + (list.length === 1 ? " topic" : " topics") +
      (level === "All" ? "" : " at level " + level);
    empty.hidden = list.length > 0;
    grid.innerHTML = "";
    list.forEach(function (t) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "card" + (state.done[t.id] ? " done" : "");
      card.innerHTML =
        '<span class="tag">' + esc(t.level) + "</span>" +
        (state.done[t.id] ? '<span class="done-mark">Quiz done</span>' : "") +
        "<h3>" + esc(t.title) + "</h3><p>" + esc(t.summary) + "</p>";
      card.addEventListener("click", function () { openTopic(t.id); });
      grid.appendChild(card);
    });
    renderProgress();
  }

  function show(view) {
    ["listView", "topicView", "quizView", "mistakesView"].forEach(function (v) {
      $(v).hidden = v !== view;
    });
    window.scrollTo(0, 0);
  }

  function openTopic(id) {
    var t = topicById(id);
    if (!t) return;
    var html = '<span class="tag">' + esc(t.level) + "</span>" +
      (state.done[t.id] ? ' <span class="done-mark">Quiz done</span>' : "") +
      "<h2>" + esc(t.title) + "</h2><p>" + esc(t.summary) + "</p>";
    html += "<h3>Key forms and rules</h3><ul>" +
      (t.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>";
    html += "<h3>Examples</h3>" + (t.examples || []).map(function (e) {
      return '<div class="example"><div class="fi">' + esc(e.fi) + '</div><div class="en">' + esc(e.en) + "</div></div>";
    }).join("");
    if (t.trap) html += '<h3>Watch out</h3><div class="trap">' + esc(t.trap) + "</div>";
    html += '<p style="margin-top:20px"><button class="btn primary" id="topicQuizBtn" type="button">Quiz: ' +
      esc(t.title) + '</button> <a href="' + esc(t.source) + '" rel="noopener" target="_blank">Read more</a></p>';
    $("topicBody").innerHTML = html;
    $("topicQuizBtn").addEventListener("click", function () {
      startQuiz(t.title + " quiz", t.quiz.map(function (q, i) {
        return { topicId: t.id, qi: i, q: q };
      }), t.id);
    });
    show("topicView");
  }

  // Quiz engine. items: [{topicId, qi, q:{q,options,answer,why}}]
  // finishTopicId: when set, completing the quiz marks that topic green.
  function startQuiz(title, items, finishTopicId) {
    if (!items.length) return;
    $("quizTitle").textContent = title;
    var answered = 0, correct = 0;
    var body = $("quizBody");
    body.innerHTML = "";
    $("quizMeta").textContent = items.length + " questions. Pick an answer for each one.";

    items.forEach(function (item, idx) {
      var wrap = document.createElement("div");
      wrap.className = "q";
      var p = document.createElement("p");
      p.textContent = (idx + 1) + ". " + item.q.q;
      wrap.appendChild(p);
      var why = document.createElement("p");
      why.className = "why";
      why.hidden = true;

      item.q.options.forEach(function (opt, oi) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.textContent = opt;
        b.addEventListener("click", function () {
          var buttons = wrap.querySelectorAll(".opt");
          buttons.forEach(function (x) { x.disabled = true; });
          var key = item.topicId + ":" + item.qi;
          if (oi === item.q.answer) {
            b.classList.add("correct");
            correct++;
            if (state.mistakes[key]) delete state.mistakes[key];
            why.textContent = "Correct. " + (item.q.why || "");
          } else {
            b.classList.add("wrong");
            buttons[item.q.answer].classList.add("correct");
            state.mistakes[key] = true;
            why.textContent = "Not quite. " + (item.q.why || "");
          }
          why.hidden = false;
          answered++;
          save();
          renderProgress();
          if (answered === items.length) finish();
        });
        wrap.appendChild(b);
      });
      wrap.appendChild(why);
      body.appendChild(wrap);
    });

    function finish() {
      var msg = "You scored " + correct + " of " + items.length + ".";
      if (finishTopicId) {
        state.done[finishTopicId] = true;
        save();
        msg += " This topic is now green.";
      }
      var div = document.createElement("div");
      div.className = "result";
      div.textContent = msg;
      body.appendChild(div);
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn primary";
      back.textContent = "Back to topics";
      back.addEventListener("click", function () { renderGrid(); show("listView"); });
      body.appendChild(back);
      renderProgress();
    }
    show("quizView");
  }

  function allQuestions() {
    var out = [];
    TOPICS.forEach(function (t) {
      (t.quiz || []).forEach(function (q, i) { out.push({ topicId: t.id, qi: i, q: q }); });
    });
    return out;
  }

  $("randomBtn").addEventListener("click", function () {
    var pool = allQuestions().slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    startQuiz("Random quiz", pool.slice(0, 10), null);
  });

  function openMistakes() {
    var keys = mistakeKeys();
    var body = $("mistakesBody");
    if (!keys.length) {
      body.innerHTML = "<p>No mistakes saved. Nice work, or take a quiz first.</p>";
    } else {
      var byTopic = {};
      keys.forEach(function (k) {
        var parts = k.split(":");
        var t = topicById(parts[0]);
        if (!t) return;
        byTopic[t.id] = byTopic[t.id] || [];
        byTopic[t.id].push(t.title);
      });
      body.innerHTML = "<p>Topics to retry: " +
        Object.keys(byTopic).map(function (id) { return esc(topicById(id).title); }).join(", ") + "</p>" +
        '<button class="btn primary" id="retryMistakes" type="button">Retry ' + keys.length +
        (keys.length === 1 ? " mistake" : " mistakes") + "</button>";
      $("retryMistakes").addEventListener("click", function () {
        var items = mistakeKeys().map(function (k) {
          var parts = k.split(":");
          var t = topicById(parts[0]);
          return t ? { topicId: t.id, qi: Number(parts[1]), q: t.quiz[Number(parts[1])] } : null;
        }).filter(Boolean);
        startQuiz("Mistakes quiz", items, null);
      });
    }
    show("mistakesView");
  }
  $("mistakesBtn").addEventListener("click", openMistakes);

  // Ask the notes: keyword search over topic text, returns matching topics.
  function askNotes() {
    var text = $("ask").value.trim().toLowerCase();
    var box = $("askResults");
    if (!text) { box.hidden = true; return; }
    var stop = { "when": 1, "what": 1, "how": 1, "the": 1, "do": 1, "i": 1, "use": 1, "is": 1, "a": 1, "an": 1, "in": 1, "of": 1, "to": 1, "finnish": 1, "for": 1, "and": 1, "or": 1 };
    var words = text.replace(/[^a-zåäö0-9\s-]/g, " ").split(/\s+/).filter(function (w) {
      return w.length > 2 && !stop[w];
    });
    var scored = TOPICS.map(function (t) {
      var hay = (t.title + " " + t.summary + " " + (t.rules || []).join(" ") + " " + (t.trap || "")).toLowerCase();
      var score = 0;
      words.forEach(function (w) { if (hay.indexOf(w) !== -1) score++; });
      if (t.title.toLowerCase().split(/\s+/).some(function (w) { return words.indexOf(w) !== -1; })) score += 2;
      return { t: t, score: score };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 5);

    box.innerHTML = "";
    if (!scored.length) {
      box.innerHTML = "<p>No matching topic in the notes. Try a grammar word, for example partitive, passive or conditional.</p>";
    } else {
      var head = document.createElement("p");
      head.textContent = "Closest topics in the notes:";
      box.appendChild(head);
      scored.forEach(function (x) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = x.t.level + "  " + x.t.title + " - " + x.t.summary;
        b.addEventListener("click", function () { box.hidden = true; openTopic(x.t.id); });
        box.appendChild(b);
      });
    }
    box.hidden = false;
  }
  $("askBtn").addEventListener("click", askNotes);
  $("ask").addEventListener("keydown", function (e) { if (e.key === "Enter") askNotes(); });

  $("search").addEventListener("input", function (e) {
    query = e.target.value.trim();
    renderGrid();
    show("listView");
  });
  $("backBtn").addEventListener("click", function () { renderGrid(); show("listView"); });
  $("quizBackBtn").addEventListener("click", function () { renderGrid(); show("listView"); });
  $("mistakesBackBtn").addEventListener("click", function () { renderGrid(); show("listView"); });

  renderLevels();
  renderGrid();
})();
