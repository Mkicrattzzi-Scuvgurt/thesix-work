/* Render the original root-page menu cards with the site stylesheet, kept
   inside a shadow root so the /crash game chrome stays unchanged. */
(function () {
  "use strict";

  var PLAY_INVITE = "https://play.google.com/apps/testing/com.mkicrattzzi.rainboroughstickers";
  var host = document.getElementById("menu-cards");
  var source = document.getElementById("menu-cards-source");
  if (!host || !source) return;

  var shadow = host.attachShadow({ mode: "open" });
  var theme = document.createElement("style");
  theme.textContent = [
    ":host{",
    "display:block;",
    "color:#fafafa;",
    "font-family:'Space Grotesk',sans-serif;",
    "font-weight:400;",
    "--background:240 15% 4%;",
    "--foreground:0 0% 98%;",
    "--card:240 12% 8%;",
    "--card-foreground:0 0% 98%;",
    "--primary:48 100% 50%;",
    "--primary-foreground:240 15% 4%;",
    "--secondary:190 100% 50%;",
    "--border:240 15% 15%;",
    "}",
    ":host a{color:inherit;}",
    ".tester-form,.tester-thanks{display:flex;flex-direction:column;gap:8px;margin-top:12px;}",
    ".tester-form[hidden],.tester-thanks[hidden]{display:none;}",
    ".tester-form label{font-size:11px;font-weight:700;color:#fff;}",
    ".tester-form input{width:100%;box-sizing:border-box;border:1px solid rgba(190,242,100,.35);",
    "border-radius:10px;background:rgba(8,12,22,.7);color:#fff;font:inherit;padding:10px 12px;}",
    ".tester-form button,.tester-play-btn{display:inline-flex;align-items:center;justify-content:center;",
    "border:0;border-radius:10px;background:#bef264;color:#14200a;font:inherit;font-weight:800;",
    "padding:10px 12px;cursor:pointer;text-decoration:none;}",
    ".tester-form .tester-status{margin:0;font-size:11px;line-height:1.4;color:#d9f99d;}",
    ".tester-form .tester-status.is-error{color:#fda4af;}",
    "@layer properties{*,::before,::after{--tw-border-style:solid;--tw-gradient-from:#0000;--tw-gradient-via:#0000;--tw-gradient-to:#0000;--tw-gradient-from-position:0%;--tw-gradient-via-position:50%;--tw-gradient-to-position:100%;--tw-shadow:0 0 #0000;--tw-backdrop-blur:initial;}}"
  ].join("");

  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/assets/index-UAdyKaG0.css";

  shadow.appendChild(theme);
  shadow.appendChild(link);
  shadow.appendChild(source.content.cloneNode(true));

  function isGmail(value) {
    return /^[^\s@]+@gmail\.com$/i.test(String(value || "").trim());
  }

  function openTesterMail(gmail) {
    var subject = "Rainborough sticker pack tester";
    var body = [
      "Please sign me up as a Rainborough Crew sticker pack tester.",
      "",
      "My Gmail: " + gmail,
      "",
      "Tester invite: " + PLAY_INVITE
    ].join("\n");
    window.location.href = "mailto:mkicrattzzi@gmail.com?subject=" +
      encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function showThanks() {
    var form = shadow.getElementById("tester-signup");
    var thanks = shadow.getElementById("tester-thanks");
    if (form) form.hidden = true;
    if (thanks) thanks.hidden = false;
  }

  var form = shadow.getElementById("tester-signup");
  if (!form) return;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var input = shadow.getElementById("tester-gmail");
    var status = shadow.getElementById("tester-signup-status");
    var gmail = input ? String(input.value || "").trim() : "";
    if (!isGmail(gmail)) {
      if (status) {
        status.textContent = "Enter a Gmail address, like you@gmail.com.";
        status.classList.add("is-error");
      }
      if (input) input.focus();
      return;
    }
    if (status) {
      status.textContent = "";
      status.classList.remove("is-error");
    }
    showThanks();
    openTesterMail(gmail);
  });
})();
