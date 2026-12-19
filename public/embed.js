(function () {
  var ORIGIN = "https://herbally.app";
  try {
    if (
      typeof document !== "undefined" &&
      document.currentScript &&
      document.currentScript.src
    ) {
      ORIGIN = new URL(document.currentScript.src).origin;
    }
  } catch (_e) {
    ORIGIN = "https://herbally.app";
  }

  function sanitizeMaxWidth(raw) {
    if (typeof raw !== "string") return "480px";
    var trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) return trimmed + "px";
    if (/^\d+(?:\.\d+)?(?:px|%|rem|em|vw)$/.test(trimmed)) return trimmed;
    return "480px";
  }

  function resolveTheme(rawTheme) {
    if (rawTheme === "dark") return "dark";
    if (rawTheme === "light") return "light";
    try {
      if (
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        return "dark";
      }
    } catch (_e) {
      // Ignore matchMedia errors in locked sandboxes
    }
    return "light";
  }

  var resizeFrames = [];

  function registerResizeListener() {
    if (typeof window === "undefined" || window.__herballyEmbedResizeBound) {
      return;
    }
    window.__herballyEmbedResizeBound = true;
    window.addEventListener("message", function (event) {
      if (event.origin !== ORIGIN) return;
      var payload = event.data;
      if (
        !payload ||
        typeof payload !== "object" ||
        payload.type !== "herbally:resize"
      ) {
        return;
      }
      var nextHeight = Number(payload.height);
      if (!Number.isFinite(nextHeight)) return;
      var clamped = Math.max(320, Math.min(1200, Math.round(nextHeight)));
      for (var j = 0; j < resizeFrames.length; j++) {
        var frame = resizeFrames[j];
        if (frame && frame.contentWindow === event.source) {
          frame.style.height = clamped + "px";
          frame.height = String(clamped);
        }
      }
    });
  }

  function buildFrame(locale, maxWidth, theme) {
    var fr = locale === "fr";
    var resolvedTheme = resolveTheme(theme);
    var iframe = document.createElement("iframe");
    var path = fr ? "/fr/embed/checker" : "/embed/checker";
    iframe.src =
      resolvedTheme === "dark" ? ORIGIN + path + "?theme=dark" : ORIGIN + path;
    iframe.width = "100%";
    iframe.height = "460";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.setAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-forms allow-popups"
    );
    iframe.title = fr
      ? "Vérificateur d'interactions plante-médicament par HerbAlly"
      : "Herb-drug interaction checker by HerbAlly";
    var widthCss = sanitizeMaxWidth(maxWidth);
    iframe.style.border = "0";
    iframe.style.borderRadius = "16px";
    iframe.style.width = "100%";
    iframe.style.maxWidth = widthCss;
    iframe.style.display = "block";
    resizeFrames.push(iframe);
    return iframe;
  }

  function mountContainer(container) {
    if (!container || container.getAttribute("data-herbally-mounted") === "1") {
      return;
    }
    var locale =
      container.getAttribute("locale") ||
      container.getAttribute("data-locale") ||
      "en";
    var maxWidth =
      container.getAttribute("max-width") ||
      container.getAttribute("data-max-width") ||
      "480px";
    var theme =
      container.getAttribute("theme") ||
      container.getAttribute("data-theme") ||
      "auto";
    container.setAttribute("data-herbally-mounted", "1");
    container.innerHTML = "";
    registerResizeListener();
    container.appendChild(buildFrame(locale, maxWidth, theme));
  }

  if (
    typeof window !== "undefined" &&
    "customElements" in window &&
    !window.customElements.get("herbally-checker")
  ) {
    function HerballyCheckerElement() {
      return Reflect.construct(HTMLElement, [], HerballyCheckerElement);
    }
    HerballyCheckerElement.prototype = Object.create(HTMLElement.prototype);
    HerballyCheckerElement.prototype.constructor = HerballyCheckerElement;
    HerballyCheckerElement.prototype.connectedCallback = function () {
      mountContainer(this);
    };
    window.customElements.define("herbally-checker", HerballyCheckerElement);
  }

  if (typeof document !== "undefined") {
    var existing = document.querySelectorAll(
      "[data-herbally-checker], herbally-checker"
    );
    for (var i = 0; i < existing.length; i++) {
      mountContainer(existing[i]);
    }
  }
})();
