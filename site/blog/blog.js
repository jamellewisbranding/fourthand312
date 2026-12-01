/* Fourth & 312 blog extras. The post reads fine without this file:
   both player lists show, every quarter of the game script shows, and the
   score picker stays hidden.
   1. Players to watch: Bears / Jaguars tabs.
   2. Game script: tap a quarter to update the scoreboard, or play it through.
   3. Your call: pick a final score and copy it for Facebook.
   4. Countdown: time left until kickoff. Hidden once the game starts. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Tabs */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var list = box.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    if (!list || !tabs.length) return;
    list.hidden = false;
    box.classList.add("is-ready");

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
    select(tabs[0], false);
  });

  /* 2. Game script */
  document.querySelectorAll("[data-script]").forEach(function (box) {
    var items = Array.prototype.slice.call(box.querySelectorAll(".script__item"));
    var label = box.querySelector("[data-q-label]");
    var chi = box.querySelector('[data-score="chi"]');
    var jax = box.querySelector('[data-score="jax"]');
    var play = box.querySelector("[data-play]");
    var timer = null;

    function setScore(el, value) {
      if (el.textContent === String(value)) return;
      el.textContent = value;
      if (!reduceMotion) {
        el.classList.remove("is-ticking");
        void el.offsetWidth; // restart the little tick
        el.classList.add("is-ticking");
      }
    }

    function show(i) {
      var item = items[i];
      items.forEach(function (it, n) {
        it.classList.toggle("is-active", n === i);
        it.querySelector(".script__btn").setAttribute("aria-pressed", n === i ? "true" : "false");
      });
      var c = parseInt(item.getAttribute("data-chi"), 10);
      var j = parseInt(item.getAttribute("data-jax"), 10);
      setScore(chi, c);
      setScore(jax, j);
      label.textContent = item.getAttribute("data-label");
      chi.parentElement.classList.toggle("is-leading", c > j);
      jax.parentElement.classList.toggle("is-leading", j > c);
    }

    function stop() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (play) play.textContent = "Play it out";
    }

    items.forEach(function (item, i) {
      item.querySelector(".script__btn").addEventListener("click", function () { stop(); show(i); });
    });

    if (play) {
      play.hidden = false;
      play.addEventListener("click", function () {
        if (timer) { stop(); return; }
        var i = 0;
        play.textContent = "Stop";
        (function step() {
          show(i);
          i += 1;
          if (i < items.length) timer = setTimeout(step, 1500);
          else { timer = null; play.textContent = "Play it again"; }
        })();
      });
    }

    show(items.length - 1);
  });

  /* 3. Your call */
  var call = document.querySelector("[data-yourcall]");
  if (call) {
    call.hidden = false;
    var out = call.querySelector("[data-call-text]");
    var status = call.querySelector("[data-copy-status]");
    var bears = document.getElementById("pick-chi");
    var jags = document.getElementById("pick-jax");

    function clamp(input) {
      var n = parseInt(input.value, 10);
      if (isNaN(n) || n < 0) n = 0;
      if (n > 99) n = 99;
      return n;
    }

    function text() {
      return "My call for Sunday: Bears " + clamp(bears) + ", Jaguars " + clamp(jags) + ". 🐻 fourthand312.com";
    }

    function render() {
      out.textContent = "My call: Bears " + clamp(bears) + ", Jaguars " + clamp(jags) + ".";
      status.textContent = "";
    }

    call.querySelectorAll("[data-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var input = document.getElementById(btn.getAttribute("data-for"));
        input.value = Math.max(0, Math.min(99, clamp(input) + parseInt(btn.getAttribute("data-step"), 10)));
        render();
      });
    });
    [bears, jags].forEach(function (input) {
      input.addEventListener("input", render);
      input.addEventListener("blur", function () { input.value = clamp(input); render(); });
    });

    call.querySelector("[data-copy]").addEventListener("click", function () {
      var msg = text();
      function fallback() {
        var range = document.createRange();
        out.textContent = msg;
        range.selectNodeContents(out);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        status.textContent = "Your call is selected above. Copy it, then paste it on our Facebook page.";
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () {
          status.textContent = "Copied. Now paste it in the comments on our Facebook page.";
        }, fallback);
      } else {
        fallback();
      }
    });

    render();
  }

  /* 4. Countdown to kickoff */
  document.querySelectorAll("[data-countdown]").forEach(function (box) {
    var kickoff = Date.parse(box.getAttribute("data-countdown"));
    var out = box.querySelector("[data-countdown-text]");
    if (isNaN(kickoff) || !out) return;

    function unit(n, one, many) {
      return "<span><b>" + n + "</b><small>" + (n === 1 ? one : many) + "</small></span>";
    }

    function tick() {
      var left = kickoff - Date.now();
      if (left <= 0) {
        box.hidden = true;
        return false;
      }
      var mins = Math.floor(left / 60000);
      var d = Math.floor(mins / 1440);
      var h = Math.floor((mins % 1440) / 60);
      var m = mins % 60;
      out.innerHTML = (d > 0 ? unit(d, "day", "days") : "") + unit(h, "hr", "hrs") + unit(m, "min", "min");
      box.hidden = false;
      return true;
    }

    if (tick()) {
      var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 30000);
    }
  });
})();
