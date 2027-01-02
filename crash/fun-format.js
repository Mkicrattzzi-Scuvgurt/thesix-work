/* Pretend-currency display for /crash. Swap the FUN$ layout here. */
(function (root) {
  "use strict";

  function compactFun(n) {
    n = Number(n) || 0;
    var abs = Math.abs(n);
    var sign = n < 0 ? "-" : "";
    function trim(v) {
      return v.toFixed(2).replace(/\.?0+$/, "");
    }
    if (abs >= 1e9) return sign + trim(abs / 1e9) + "B";
    if (abs >= 1e6) return sign + trim(abs / 1e6) + "M";
    if (abs >= 1e3) return sign + trim(abs / 1e3) + "K";
    if (Math.abs(abs - Math.round(abs)) < 1e-9) return sign + String(Math.round(abs));
    return sign + abs.toFixed(2);
  }

  function formatFun(n) {
    return '<span class="fun-amt"><span class="fun-tag">FUN</span>$' + compactFun(n) + "</span>";
  }

  root.CrashFun = { compact: compactFun, format: formatFun };
})(window);
