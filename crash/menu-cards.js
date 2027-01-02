/* Render the original root-page menu cards with the site stylesheet, kept
   inside a shadow root so the /crash game chrome stays unchanged. */
(function () {
  "use strict";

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
    "@layer properties{*,::before,::after{--tw-border-style:solid;--tw-gradient-from:#0000;--tw-gradient-via:#0000;--tw-gradient-to:#0000;--tw-gradient-from-position:0%;--tw-gradient-via-position:50%;--tw-gradient-to-position:100%;--tw-shadow:0 0 #0000;--tw-backdrop-blur:initial;}}"
  ].join("");

  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/assets/index-UAdyKaG0.css";

  shadow.appendChild(theme);
  shadow.appendChild(link);
  shadow.appendChild(source.content.cloneNode(true));
})();
