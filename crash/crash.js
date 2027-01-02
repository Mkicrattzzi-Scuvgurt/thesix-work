(function () {
  "use strict";

  var ADS = window.RAINBOROUGH_ADS || {};
  var CREDIT_CAP = 6;
  var BET_KEY = "rainborough_alley_bet";
  var AUTO_KEY = "rainborough_alley_auto";

  var els = {
    panel: document.getElementById("panel"),
    scene: document.getElementById("scene"),
    trail: document.getElementById("trail"),
    multiplier: document.getElementById("multiplier"),
    crashLabel: document.getElementById("crash-label"),
    phaseNote: document.getElementById("phase-note"),
    flyer: document.getElementById("flyer"),
    raccoon: document.getElementById("raccoon"),
    balance: document.getElementById("balance-text"),
    betAmount: document.getElementById("bet-amount"),
    betMinus: document.getElementById("bet-minus"),
    betPlus: document.getElementById("bet-plus"),
    action: document.getElementById("action-btn"),
    auto: document.getElementById("auto-toggle"),
    status: document.getElementById("status-line"),
    giftDot: document.getElementById("gift-dot"),
    sheet: document.getElementById("sheet"),
    sheetTitle: document.getElementById("sheet-title"),
    sheetBody: document.getElementById("sheet-body"),
    bannerSlot: document.getElementById("banner-slot"),
    bannerPlaceholder: document.getElementById("banner-placeholder")
  };

  var state = null;
  var bet = Math.max(1, parseInt(localStorage.getItem(BET_KEY) || "10", 10) || 10);
  var autoLaunch = localStorage.getItem(AUTO_KEY) === "1";
  var busy = false;
  var lastPhase = "";
  var fallStarted = false;
  var tapCount = 0;
  var tapTimer = 0;
  var typed = "";
  var watchTimer = 0;
  var ctx = els.trail.getContext("2d");

  function fmt(n) {
    n = Number(n) || 0;
    var abs = Math.abs(n);
    if (abs >= 1e6) return (n / 1e6).toFixed(2).replace(/\.00$/, "") + "M";
    if (abs >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return Math.round(n).toLocaleString();
  }

  function setStatus(msg) {
    els.status.textContent = msg || "";
  }

  function api(path, opts) {
    return fetch(path, Object.assign({ credentials: "include", headers: { "Content-Type": "application/json" } }, opts || {}))
      .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); });
  }

  function saveBet() {
    localStorage.setItem(BET_KEY, String(bet));
    els.betAmount.textContent = fmt(bet);
  }

  function setAuto(on) {
    autoLaunch = !!on;
    localStorage.setItem(AUTO_KEY, autoLaunch ? "1" : "0");
    els.auto.setAttribute("aria-checked", autoLaunch ? "true" : "false");
  }

  function resizeTrail() {
    var rect = els.panel.getBoundingClientRect();
    var dpr = Math.max(1, window.devicePixelRatio || 1);
    els.trail.width = Math.round(rect.width * dpr);
    els.trail.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function curvePoint(t, w, h) {
    var x0 = w * 0.03, y0 = h * 0.93;
    var x1 = w * 0.20, y1 = h * 0.86;
    var x2 = w * 0.46, y2 = h * 0.62;
    var x3 = w * 0.78, y3 = h * 0.34;
    var u = 1 - t;
    return {
      x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
    };
  }

  function flightT(mult) {
    var m = Math.max(1, Number(mult) || 1);
    return Math.max(0.42, Math.min(0.96, 1 - Math.exp(-(m - 1) * 2.45)));
  }

  function placeFlyer(left, top) {
    var w = els.panel.clientWidth;
    var h = els.panel.clientHeight;
    var flying = els.panel.getAttribute("data-phase") === "flying" || els.panel.getAttribute("data-phase") === "crashed";
    var flyerW = els.flyer.offsetWidth || Math.min(w * (flying ? 0.20 : 0.58), flying ? 78 : 220);
    var flyerH = els.flyer.offsetHeight || flyerW;
    var halfW = flyerW / 2;
    var topAnchor = flyerH * (flying ? 0.88 : 0.72);
    var minLeft = halfW + 8;
    var maxLeft = Math.max(minLeft, w - halfW - 8);
    var minTop = topAnchor + 8;
    var maxTop = Math.max(minTop, h - (flyerH - topAnchor) - 8);
    els.flyer.style.left = Math.min(maxLeft, Math.max(minLeft, left)) + "px";
    els.flyer.style.top = Math.min(maxTop, Math.max(minTop, top)) + "px";
  }

  function drawTrail(phase, mult) {
    var w = els.panel.clientWidth;
    var h = els.panel.clientHeight;
    ctx.clearRect(0, 0, w, h);
    if (phase === "waiting") {
      placeFlyer(w * 0.46, h * 0.74);
      els.flyer.style.opacity = "1";
      return;
    }
    var tEnd = flightT(phase === "crashed" ? (state && state.crashedAt) || mult : mult);
    var crashed = phase === "crashed";
    var p0 = curvePoint(0, w, h);
    var tip = curvePoint(tEnd, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    for (var i = 1; i <= 64; i++) {
      var p = curvePoint((tEnd * i) / 64, w, h);
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(tip.x, h);
    ctx.lineTo(p0.x, h);
    ctx.closePath();
    ctx.clip();
    var fill = ctx.createLinearGradient(0, Math.min(tip.y, p0.y) - 6, 0, h);
    if (crashed) {
      fill.addColorStop(0, "rgba(176, 182, 196, 0.46)");
      fill.addColorStop(0.42, "rgba(120, 128, 146, 0.18)");
      fill.addColorStop(1, "rgba(90, 96, 112, 0.02)");
    } else {
      fill.addColorStop(0, "rgba(232, 184, 72, 0.55)");
      fill.addColorStop(0.42, "rgba(168, 122, 46, 0.26)");
      fill.addColorStop(1, "rgba(18, 24, 44, 0)");
    }
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    var fadeW = Math.max(26, w * 0.08);
    var fade = ctx.createLinearGradient(tip.x - fadeW, 0, tip.x + 1, 0);
    fade.addColorStop(0, "rgba(0, 0, 0, 0)");
    fade.addColorStop(1, "rgba(0, 0, 0, 0.92)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = fade;
    ctx.fillRect(tip.x - fadeW, 0, fadeW + 3, h);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    for (var j = 1; j <= 64; j++) {
      var q = curvePoint((tEnd * j) / 64, w, h);
      ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = crashed ? "rgba(176, 182, 196, 0.92)" : "#f0c14d";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = crashed ? "transparent" : "rgba(240, 193, 77, 0.75)";
    ctx.shadowBlur = crashed ? 0 : 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (crashed) {
      if (!fallStarted) {
        els.flyer.style.transition = "none";
        placeFlyer(tip.x, tip.y);
        els.flyer.style.opacity = "1";
        fallStarted = true;
        requestAnimationFrame(function () {
          els.flyer.style.transition = "";
          els.flyer.style.left = Math.min(w * 0.62, tip.x + w * 0.08) + "px";
          els.flyer.style.top = Math.min(h * 0.96, tip.y + h * 0.28) + "px";
          els.flyer.style.opacity = "1";
        });
      }
      return;
    }
    placeFlyer(tip.x, tip.y);
    els.flyer.style.opacity = "1";
  }

  function spriteFor(phase, hasBet) {
    if (phase === "crashed") return "/games/rainborough/crash-raccoon-fall.png";
    if (phase === "flying") return "/games/rainborough/crash-raccoon-fly.png";
    if (hasBet) return "/games/rainborough/crash-raccoon-ready.png";
    return "/games/rainborough/crash-raccoon-wait.png";
  }

  function render() {
    if (!state) return;
    var phase = state.phase || "waiting";
    var mult = phase === "crashed" ? (state.crashedAt || state.multiplier || 1) : (state.multiplier || 1);
    var tokens = state.adTokens || 0;
    var active = state.activeBet;
    var hasLiveBet = !!(active && !active.cashedOut);
    var cashed = !!(active && active.cashedOut);
    var stake = active ? active.adTokensUsed : bet;
    var payoutMult = Math.min(mult, state.creditCap || CREDIT_CAP);
    var cashValue = Math.round(stake * payoutMult);

    els.panel.setAttribute("data-phase", phase);
    var sceneSrc = (phase === "flying" || phase === "crashed")
      ? "/games/rainborough/bg-scroll-alley-sky-space.jpg"
      : "/games/rainborough/bg-alley.jpg";
    if (els.scene.getAttribute("src") !== sceneSrc) els.scene.src = sceneSrc;
    els.balance.textContent = fmt(tokens);
    els.multiplier.textContent = Number(mult).toFixed(2) + "x";
    els.crashLabel.hidden = phase !== "crashed";
    els.raccoon.src = spriteFor(phase, !!active);
    els.raccoon.alt = phase === "crashed"
      ? "Rainborough Crew raccoon falling after the crash"
      : phase === "flying"
        ? "Rainborough Crew raccoon flying up the alley sky"
        : "Rainborough Crew raccoon waiting in the alley";

    if (phase !== lastPhase) {
      if (phase === "crashed") fallStarted = false;
      else {
        fallStarted = false;
        els.flyer.style.transition = "none";
      }
      lastPhase = phase;
    }

    drawTrail(phase, mult);

    var canBet = phase === "waiting" && !active && tokens >= bet;
    els.betMinus.disabled = phase !== "waiting" || !!active;
    els.betPlus.disabled = phase !== "waiting" || !!active;

    if (phase === "flying" && hasLiveBet) {
      els.action.className = "action-btn cashout";
      els.action.textContent = "CASH OUT " + fmt(cashValue);
      els.action.disabled = busy;
      els.phaseNote.textContent = "Cash out before the crash";
    } else if (phase === "flying" && cashed) {
      els.action.className = "action-btn cashout";
      els.action.textContent = "CASHED OUT";
      els.action.disabled = true;
      els.phaseNote.textContent = "Locked in at " + Number(active.cashoutMultiplier || mult).toFixed(2) + "x";
    } else if (phase === "flying") {
      els.action.className = "action-btn launch";
      els.action.textContent = "LAUNCH";
      els.action.disabled = true;
      els.phaseNote.textContent = "Round in flight";
    } else if (phase === "waiting" && active) {
      els.action.className = "action-btn launch";
      els.action.textContent = "LAUNCHED";
      els.action.disabled = true;
      els.phaseNote.textContent = "Alley opens in a moment";
    } else if (phase === "crashed") {
      els.action.className = "action-btn launch";
      els.action.textContent = "LAUNCH";
      els.action.disabled = true;
      els.phaseNote.textContent = "Crashed at " + Number(state.crashedAt || mult).toFixed(2) + "x";
      if (/Bet placed/.test(els.status.textContent || "")) setStatus("");
    } else {
      els.action.className = "action-btn launch";
      els.action.textContent = "LAUNCH";
      els.action.disabled = busy || !canBet;
      els.phaseNote.textContent = tokens < bet ? "Not enough tokens for this bet" : "Place a bet, then launch";
    }

    if (autoLaunch && canBet && !busy) placeBet();
  }

  function refresh() {
    return api("/api/game/state").then(function (res) {
      if (!res.ok) throw new Error(res.body.error || "Could not load round");
      state = res.body;
      if (state.creditCap) CREDIT_CAP = state.creditCap;
      render();
    }).catch(function (err) {
      setStatus(err.message || "Round unavailable");
    });
  }

  function placeBet() {
    if (busy || !state || state.phase !== "waiting" || state.activeBet) return;
    busy = true;
    els.action.disabled = true;
    api("/api/game/place-bet", { method: "POST", body: JSON.stringify({ adTokens: bet }) })
      .then(function (res) {
        if (!res.ok) throw new Error(res.body.error || "Bet failed");
        setStatus(res.body.message || "Bet placed");
        return refresh();
      })
      .catch(function (err) { setStatus(err.message); })
      .finally(function () { busy = false; render(); });
  }

  function cashOut() {
    if (busy) return;
    busy = true;
    api("/api/game/cashout", { method: "POST", body: JSON.stringify({}) })
      .then(function (res) {
        if (!res.ok) throw new Error(res.body.error || "Too late");
        setStatus(res.body.message || "Cashed out");
        return refresh();
      })
      .catch(function (err) { setStatus(err.message); })
      .finally(function () { busy = false; render(); });
  }

  function openSheet(title, html) {
    els.sheetTitle.textContent = title;
    els.sheetBody.innerHTML = html;
    els.sheet.hidden = false;
  }
  function closeSheet() {
    els.sheet.hidden = true;
    if (watchTimer) {
      clearInterval(watchTimer);
      watchTimer = 0;
    }
  }

  function gamesMenu() {
    openSheet("Games", [
      '<a href="/">Airplane crash</a>',
      '<a href="/crash/">Rainborough Crash: Alley Escape</a>',
      '<a href="/retro-crash">Retro crash</a>',
      '<a href="/games/mines">Mines</a>',
      '<a class="muted" href="https://shop.thesix.work" target="_blank" rel="noopener noreferrer">Shop · shop.thesix.work</a>'
    ].join(""));
  }

  function historyMenu() {
    var rows = (state && state.history) || [];
    var chips = rows.map(function (row) {
      var v = Number(row.crashedAt) || 0;
      var cls = v >= 5 ? "good" : v >= 2 ? "mid" : "bad";
      return '<span class="chip ' + cls + '">' + v.toFixed(2) + "x</span>";
    }).join("") || '<span class="muted">No rounds yet.</span>';
    openSheet("History", [
      '<div class="history-row">' + chips + "</div>",
      '<p class="muted">Round ' + ((state && state.roundId) || 0) + " · seed hash " + ((state && state.serverSeedHash) || "pending") + "</p>",
      '<p class="muted">Payouts stop at the ' + CREDIT_CAP.toFixed(1) + "x credit cap, same as the current alley round.</p>"
    ].join(""));
  }

  function mainMenu() {
    openSheet("Alley Escape", [
      '<a href="/api/login?returnTo=/crash/">Sign in</a>',
      '<button class="sheet-link" type="button" id="open-packs">Token packs</button>',
      '<button class="sheet-link" type="button" id="open-gift">Watch for free coins</button>',
      '<a href="https://shop.thesix.work" target="_blank" rel="noopener noreferrer">+ SHOP</a>',
      '<a href="/">Back to the main game</a>',
      '<p class="muted">Rainborough Crash: Alley Escape. Guest tokens stay on this device. Type alley or tap the raccoon five times for the Crew secret.</p>'
    ].join(""));
    var packs = document.getElementById("open-packs");
    var gift = document.getElementById("open-gift");
    if (packs) packs.onclick = tokenPacks;
    if (gift) gift.onclick = giftPanel;
  }

  function tokenPacks() {
    openSheet("Token packs", '<p class="muted">Checking token packs…</p>');
    api("/api/game/buy-tokens/create-order", { method: "POST", body: JSON.stringify({}) })
      .then(function (res) {
        var msg = (res.body && (res.body.error || res.body.message)) || "Buying tokens is turned off. All games are free to play.";
        els.sheetBody.innerHTML = [
          '<p class="muted">' + msg + "</p>",
          '<a href="https://shop.thesix.work" target="_blank" rel="noopener noreferrer">Visit the shop</a>',
          '<button class="sheet-link" type="button" id="open-gift-2">Watch for free coins</button>'
        ].join("");
        var gift = document.getElementById("open-gift-2");
        if (gift) gift.onclick = giftPanel;
      });
  }

  function giftPanel() {
    var reward = ADS.watchRewardTokens || 100;
    var slot = ADS.rewardedSlotId || "";
    openSheet("Free coins", [
      '<div class="ad-slot-box" id="reward-ad-slot">',
      slot
        ? '<ins class="adsbygoogle" style="display:block" data-ad-client="' + ADS.publisherId + '" data-ad-slot="' + slot + '" data-ad-format="rectangle"></ins>'
        : "<div><strong>Ad placeholder</strong><br>Real rewarded ad goes here.<br>No fake ad is shown.</div>",
      "</div>",
      '<p class="muted">Watch the slot, then claim ' + reward + " coins. A cooldown starts after each claim.</p>",
      '<button class="primary-btn" type="button" id="watch-btn">Watch</button>',
      '<p class="muted" id="watch-status"></p>'
    ].join(""));
    if (slot && window.adsbygoogle) {
      try { window.adsbygoogle.push({}); } catch (e) {}
    }
    var btn = document.getElementById("watch-btn");
    var status = document.getElementById("watch-status");
    btn.onclick = function () {
      if (watchTimer) return;
      var left = 8;
      btn.disabled = true;
      status.textContent = "Watching placeholder… " + left + "s";
      watchTimer = setInterval(function () {
        left -= 1;
        if (left > 0) {
          status.textContent = "Watching placeholder… " + left + "s";
          return;
        }
        clearInterval(watchTimer);
        watchTimer = 0;
        api("/api/game/watch-ad-reward", { method: "POST", body: JSON.stringify({}) })
          .then(function (res) {
            if (!res.body.success) {
              var wait = Math.ceil((res.body.cooldownMs || 0) / 1000);
              status.textContent = res.body.message || ("Come back in " + wait + "s");
              btn.disabled = false;
              return;
            }
            status.textContent = "+" + res.body.tokensEarned + " coins added.";
            els.giftDot.hidden = true;
            refresh();
          })
          .catch(function () {
            status.textContent = "Could not credit coins.";
            btn.disabled = false;
          });
      }, 1000);
    };
  }

  function claimEasterEgg() {
    api("/api/game/pepe-easter-egg", { method: "POST", body: JSON.stringify({}) })
      .then(function (res) {
        setStatus(res.body.message || "Crew reward checked");
        refresh();
      });
  }

  function setupBanner() {
    var slot = ADS.bannerSlotId || "";
    if (!slot) return;
    els.bannerPlaceholder.hidden = true;
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "inline-block";
    ins.style.width = "320px";
    ins.style.height = "50px";
    ins.setAttribute("data-ad-client", ADS.publisherId || "");
    ins.setAttribute("data-ad-slot", slot);
    els.bannerSlot.appendChild(ins);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ADS.publisherId || "");
    s.crossOrigin = "anonymous";
    s.onload = function () {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    };
    document.head.appendChild(s);
  }

  els.betMinus.addEventListener("click", function () {
    bet = Math.max(1, bet - (bet > 50 ? 10 : 1));
    saveBet();
    render();
  });
  els.betPlus.addEventListener("click", function () {
    bet = bet + (bet >= 50 ? 10 : 1);
    saveBet();
    render();
  });
  els.action.addEventListener("click", function () {
    if (!state) return;
    if (state.phase === "flying" && state.activeBet && !state.activeBet.cashedOut) cashOut();
    else placeBet();
  });
  els.auto.addEventListener("click", function () { setAuto(!autoLaunch); });
  document.getElementById("btn-games").addEventListener("click", gamesMenu);
  document.getElementById("btn-trophy").addEventListener("click", historyMenu);
  document.getElementById("btn-gift").addEventListener("click", giftPanel);
  document.getElementById("btn-menu").addEventListener("click", mainMenu);
  els.sheet.addEventListener("click", function (ev) {
    if (ev.target && ev.target.hasAttribute("data-close-sheet")) closeSheet();
  });
  els.raccoon.addEventListener("click", function () {
    tapCount += 1;
    clearTimeout(tapTimer);
    if (tapCount >= 5) {
      tapCount = 0;
      claimEasterEgg();
      return;
    }
    tapTimer = setTimeout(function () { tapCount = 0; }, 2500);
  });
  window.addEventListener("keydown", function (ev) {
    if (ev.key && ev.key.length === 1) {
      typed = (typed + ev.key.toLowerCase()).slice(-5);
      if (typed === "alley") {
        typed = "";
        claimEasterEgg();
      }
    }
  });
  window.addEventListener("resize", function () {
    resizeTrail();
    if (state) drawTrail(state.phase, state.multiplier);
  });

  setAuto(autoLaunch);
  saveBet();
  resizeTrail();
  setupBanner();
  els.giftDot.hidden = false;
  refresh();
  setInterval(refresh, 400);
})();
