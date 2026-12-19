/**
 * FlexBubbles — Cross-Platform Parametric Vector Chat Bubble Engine (Web / H5 / Web Component)
 * License: MIT | 100% Original Parametric Vector & Smart-Knockout Architecture
 *
 * Works standalone in any browser, iOS WKWebView, Android WebView, SillyTavern, React, or Vue.
 */
(function install(global, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  global.FlexBubbles = api;
  api.selectedSource = function (raw) {
    const recipe = api.normalizeRecipe(raw);
    const ids = ["none", ...new Set(["topLeft", "topRight", "bottomLeft", "bottomRight"].map((k) => recipe.charms[k]))];
    const entries = [];
    for (const id of new Set(ids)) {
      const charm = api.CHARMS[id];
      if (!charm) throw Error("未知挂件 " + id);
      const meta = JSON.stringify(charm);
      const body = charm.render ? meta.slice(0, -1) + "," + charm.render.toString() + "}" : meta;
      entries.push(JSON.stringify(id) + ":" + body);
    }
    const original = factory.toString();
    const zone = (text, key, replacement) => {
      const a = "/* START " + key + " */", b = "/* END " + key + " */";
      const i = text.indexOf(a), j = text.indexOf(b, i);
      if (i < 0 || j < i) throw Error("缺少组件源 " + key);
      return text.slice(0, i) + replacement + text.slice(j + b.length);
    };
    const selected = zone(
      zone(original, "CHARMS", "const CHARMS={" + entries.join(",") + "};"),
      "PRESETS",
      "const PRESETS=" + JSON.stringify([recipe]) + ";"
    );
    return "(function(global,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;global.FlexBubbles=api;})(typeof globalThis!=='undefined'?globalThis:this," + selected + ");";
  };
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this), function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const CUTE_FONT_STACK =
    "'STYuanti-SC-Regular', 'Yuanti SC', 'YouYuan', 'Hiragino Maru Gothic ProN', 'Quicksand', 'Nunito', 'Arial Rounded MT Bold', 'PingFang SC', sans-serif";
  let uidCounter = 0;

  function escXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * Unified Mochi Dango Eye Expression Renderer (supports 6 modes across all animal charms):
   *  - "auto"       : each charm's built-in expression
   *  - "dots"       : ●  ● (both round bean eyes, no wink)
   *  - "wink-left"  : >  ● (left eye wink)
   *  - "wink-right" : ●  < (right eye wink)
   *  - "wink-both"  : >  < (both eyes winking)
   *  - "blank"      :      (minimalist faceless silhouette)
   */
  function renderMochiEyes(opts) {
    const mode = (!opts.mode || opts.mode === "auto") ? (opts.defaultMode || "wink-left") : opts.mode;
    if (mode === "blank") return "";
    const cx = opts.cx || 5.6;
    const cy = opts.cy ?? 1.1;
    const r = opts.r || 1.5;
    const col = opts.color || "#9E8D93";
    const sw = opts.strokeWidth || 1.55;
    const leftIsWink = mode === "wink-left" || mode === "wink-both";
    const rightIsWink = mode === "wink-right" || mode === "wink-both";
    let out = "";
    if (leftIsWink) {
      out += `<path d="M ${(-cx - 1.4).toFixed(2)} ${(cy - 1.4).toFixed(2)} L ${(-cx + 1.3).toFixed(2)} ${cy.toFixed(2)} L ${(-cx - 1.4).toFixed(2)} ${(cy + 1.4).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      out += `<circle cx="${(-cx).toFixed(2)}" cy="${cy.toFixed(2)}" r="${r}" fill="${col}"/>`;
    }
    if (rightIsWink) {
      out += `<path d="M ${(cx + 1.4).toFixed(2)} ${(cy - 1.4).toFixed(2)} L ${(cx - 1.3).toFixed(2)} ${cy.toFixed(2)} L ${(cx + 1.4).toFixed(2)} ${(cy + 1.4).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      out += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r}" fill="${col}"/>`;
    }
    return out;
  }

  /**
   * Renders CN/EN custom label charms using offline rounded vector glyph paths
   * (GenSenRounded Bold + Quicksand Bold, OFL-licensed) when `label-glyphs.js` is loaded,
   * guaranteeing pixel-identical rounded typography across Web, iOS, Android, and exported SVGs.
   */
  function drawLabelArt(c, pill) {
    const raw = String(c.customText || "乖~").slice(0, 8);
    const col = c.customTextColor || c.strokeMain;
    const bg = c.customTextBgColor || (pill ? "#FFFDFD" : "#FFFFFF");
    const edge = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
    const glyphs = typeof globalThis !== "undefined" ? globalThis.FriendsLabelGlyphs : null;
    if (glyphs) {
      const EXTRA_GLYPHS = {
        "✦": [220, "M110,-190 C118,-112 138,-92 204,-82 C138,-72 118,-52 110,24 C102,-52 82,-72 16,-82 C82,-92 102,-112 110,-190 Z"],
        "✧": [220, "M110,-182 C118,-112 136,-92 196,-82 C136,-72 118,-52 110,18 C102,-52 84,-72 24,-82 C84,-92 102,-112 110,-182 Z"],
        "★": [228, "M114,-186 L142,-118 L214,-112 L158,-64 L176,8 L114,-30 L52,8 L70,-64 L14,-112 L86,-118 Z"],
        "☆": [228, "M114,-186 L142,-118 L214,-112 L158,-64 L176,8 L114,-30 L52,8 L70,-64 L14,-112 L86,-118 Z"],
        "♥": [224, "M112,4 C60,-42 18,-80 18,-126 C18,-160 44,-184 74,-184 C94,-184 106,-172 112,-158 C118,-172 130,-184 150,-184 C180,-184 206,-160 206,-126 C206,-80 164,-42 112,4 Z"],
        "♡": [224, "M112,4 C60,-42 18,-80 18,-126 C18,-160 44,-184 74,-184 C94,-184 106,-172 112,-158 C118,-172 130,-184 150,-184 C180,-184 206,-160 206,-126 C206,-80 164,-42 112,4 Z"]
      };
      const chars = Array.from(raw);
      const units = chars.map((ch) => EXTRA_GLYPHS[ch] || glyphs[ch] || glyphs["□"] || [180, ""]);
      const scale = (pill ? 11.2 : 12.5) / 256;
      let cursor = -units.reduce((sum, g) => sum + g[0] * scale, 0) / 2;
      const pw = Math.max(25, -2 * cursor + 13);
      const plate = pill
        ? `<rect x="${(-pw / 2).toFixed(1)}" y="-9.2" width="${pw.toFixed(1)}" height="18.4" rx="9.2" fill="${bg}" stroke="${edge}" stroke-width="1.75"/>`
        : "";
      const paths = units
        .map(([advance, d]) => {
          const path = d ? `<path transform="translate(${cursor.toFixed(3)} 4) scale(${scale})" d="${d}"/>` : "";
          cursor += advance * scale;
          return path;
        })
        .join("");
      return {
        knockout: pill
          ? `<rect x="${(-pw / 2 - 2).toFixed(1)}" y="-11" width="${(pw + 4).toFixed(1)}" height="22" rx="11"/>`
          : `<rect x="${(-pw / 2 - 2).toFixed(1)}" y="-10" width="${(pw + 4).toFixed(1)}" height="20" rx="10"/>`,
        art: `<g transform="rotate(${pill ? -4 : -5})">${plate}<g fill="${col}"${pill ? "" : ` stroke="${bg}" stroke-width="62" stroke-linejoin="round" paint-order="stroke fill"`}>${paths}</g></g>`
      };
    }
    const txt = escXml(raw);
    let unitW = 0;
    for (let i = 0; i < raw.length; i++) unitW += raw.charCodeAt(i) > 255 ? 11.5 : 7.2;
    const pw = Math.max(25, unitW + 13);
    if (pill) {
      return {
        knockout: `<rect x="${(-pw / 2 - 2).toFixed(1)}" y="-11" width="${(pw + 4).toFixed(1)}" height="22" rx="11"/>`,
        art: `<g transform="rotate(-4)"><rect x="${(-pw / 2).toFixed(1)}" y="-9.2" width="${pw.toFixed(1)}" height="18.4" rx="9.2" fill="${bg}" stroke="${edge}" stroke-width="1.75"/><text x="0" y="3.8" text-anchor="middle" font-family="${CUTE_FONT_STACK}" font-size="11.2" font-weight="700" fill="${col}">${txt}</text></g>`
      };
    }
    return {
      knockout: `<rect x="-20" y="-10" width="40" height="20" rx="10"/>`,
      art: `<g transform="rotate(-5)"><text x="0" y="3.5" text-anchor="middle" font-family="${CUTE_FONT_STACK}" font-size="12.5" font-weight="700" stroke="${bg}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill" fill="${col}">${txt}</text></g>`
    };
  }

  // ============================================================================
  // 1. BUILT-IN ORIGINAL CHARM REGISTRY
  // ============================================================================
  /* START CHARMS */
  const CHARMS = {
    none: { id: "none", label: "无装饰", pack: "all", occludesEar: false },

    // --- Pack 1: 粉萌喵喵套 (Mochi Kitty Pack) ---
    "sleeping-kitty": {
      id: "sleeping-kitty",
      label: "趴趴蝴蝶结奶猫",
      pack: "mochi-kitty",
      occludesEar: true,
      dx: 6,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const bow = c.accentPink || "#F4B8C8";
        const bodyShape = `
          <path d="M-17,6 C-19,1 -18,-7 -13,-12 L-11,-18 C-9,-20 -6,-18 -4,-14 C0,-15 4,-15 8,-14 C10,-18 13,-19 15,-16 L16,-10 C20,-5 20,3 16,7 C13,10 9,9 6,10 C3,12 -1,10 -5,10 C-8,13 -13,13 -15,9 Z"/>
        `;
        return {
          knockout: bodyShape,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-17,6 C-19,1 -18,-7 -13,-12 L-11,-18 C-9,-20 -6,-18 -4,-14 C0,-15 4,-15 8,-14 C10,-18 13,-19 15,-16 L16,-10 C20,-5 20,3 16,7 C13,10 9,9 6,10 C3,12 -1,10 -5,10 C-8,13 -13,13 -15,9 Z"
                    fill="#FFFDFD" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-8" cy="-2" r="4.5" fill="#FDE4EA" opacity="0.75"/>
              <circle cx="9" cy="-2" r="4.5" fill="#FDE4EA" opacity="0.75"/>
              <!-- sleepy eyes & whiskers -->
              <path d="M-7,-3.2 L-3.8,-2.8 M5.2,-3.2 L8.4,-2.8" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="0.8" cy="-1.2" rx="1.2" ry="0.8" fill="${st}" opacity="0.75"/>
              <path d="M-14.5,-3 L-12.5,-2.8 M-14.5,-0.5 L-12.3,-0.6 M14.2,-3.2 L16.2,-3 M14.0,-0.6 L16.2,-0.7" stroke="${st}" stroke-width="1.15" opacity="0.7"/>
              <!-- ribbon bow on left ear -->
              <g transform="translate(-13,-8) rotate(-14)">
                <path d="M-5,-3 C-2,-4 0,-1 0,0 C0,1 -2,4 -5,3 Z M5,-3 C2,-4 0,-1 0,0 C0,1 2,4 5,3 Z" fill="${bow}" stroke="${st}" stroke-width="1.25"/>
                <circle cx="0" cy="0" r="1.5" fill="#FFF6F8" stroke="${st}" stroke-width="1.1"/>
              </g>
            </g>`
        };
      }
    },

    "mochi-wink-cat": {
      id: "mochi-wink-cat",
      label: "眨眼团子猫",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: -4,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const outline = `<path d="M-14,7 C-16,3 -15,-3 -12,-7 L-10,-12 C-8,-13 -5,-11 -4,-9 C-1,-10 2,-10 5,-9 C7,-12 10,-13 11,-11 L13,-6 C16,-2 16,4 14,7 C11,9 -11,9 -14,7 Z"/>`;
        return {
          knockout: outline,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-14,7 C-16,3 -15,-3 -12,-7 L-10,-12 C-8,-13 -5,-11 -4,-9 C-1,-10 2,-10 5,-9 C7,-12 10,-13 11,-11 L13,-6 C16,-2 16,4 14,7 C11,9 -11,9 -14,7 Z"
                    fill="#FFFCFD" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-7.5" cy="2" r="3.4" fill="#FADCE4" opacity="0.75"/>
              <circle cx="7.5" cy="2" r="3.4" fill="#FADCE4" opacity="0.75"/>
              <!-- wink '>' & dot eye (supports live eyeStyle!) -->
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 5.8, cy: 1.1, r: 1.45, color: st, strokeWidth: 1.5 })}
            </g>`
        };
      }
    },

    "mini-fish": {
      id: "mini-fish",
      label: "酥脆小鱼干",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<path d="M-12,0 C-10,-7 1,-8 6,-3 L12,-7 L11,0 L12,7 L6,3 C1,8 -10,7 -12,0 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-12,0 C-10,-7 1,-8 6,-3 L12,-7 L11,0 L12,7 L6,3 C1,8 -10,7 -12,0 Z"
                    fill="#FFF7F9" stroke="${st}" stroke-width="1.75"/>
              <path d="M-2,-4.2 C0,-1.5 0,1.5 -2,4.2" fill="none" stroke="${st}" stroke-width="1.25" opacity="0.75"/>
              <path d="M-7.2,-1.4 L-4.8,1.0 M-4.8,-1.4 L-7.2,1.0" stroke="${st}" stroke-width="1.25"/>
              <circle cx="2.5" cy="0" r="2.2" fill="#FADCE4" opacity="0.65"/>
            </g>`
        };
      }
    },

    "twin-stars": {
      id: "twin-stars",
      label: "粉棕软软双星",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const starPath = "M0,-10 C1.5,-10 2.5,-5.5 4,-4.5 C5.5,-3.5 9.8,-3.5 10,-2 C10.2,-0.5 6.8,2.2 6.2,3.8 C5.6,5.4 7,9.5 5.6,10.3 C4.2,11.1 1.2,8.2 -0.2,8.2 C-1.6,8.2 -4.5,11 -5.9,10.2 C-7.3,9.4 -5.8,5.3 -6.4,3.7 C-7,2.1 -10.3,-0.6 -10,-2.1 C-9.7,-3.6 -5.5,-3.5 -4,-4.5 C-2.5,-5.5 -1.5,-10 0,-10 Z";
        return {
          knockout: `<g><path d="${starPath}"/><circle cx="10" cy="8" r="3.5"/></g>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${starPath}" fill="#FFFDFD" stroke="${st}" stroke-width="1.75"/>
              <g transform="translate(-10,-10) scale(0.52)">
                <path d="${starPath}" fill="${st}" opacity="0.75"/>
              </g>
              <circle cx="10" cy="8.5" r="2.1" fill="#FFFDFD" stroke="${st}" stroke-width="1.35"/>
              <circle cx="11.5" cy="-5" r="2.3" fill="#FAD9E2" opacity="0.85"/>
            </g>`
        };
      }
    },

    "ribbon-ear": {
      id: "ribbon-ear",
      label: "甜粉蝴蝶结",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: -2,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const bow = c.accentPink || "#F5B8C9";
        const p = `<path d="M-11,-6 C-6,-9 -2,-4 0,-1 C2,-4 6,-9 11,-6 C13,-2 12,5 9,7 C5,8 2,4 0,2 C-2,4 -5,8 -9,7 C-12,5 -13,-2 -11,-6 Z"/>`;
        return {
          knockout: p,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-11,-6 C-6,-9 -2,-4 0,-1 C2,-4 6,-9 11,-6 C13,-2 12,5 9,7 C5,8 2,4 0,2 C-2,4 -5,8 -9,7 C-12,5 -13,-2 -11,-6 Z"
                    fill="${bow}" stroke="${st}" stroke-width="1.6"/>
              <path d="M-3,2 L-6,10 M3,2 L6,10" stroke="${st}" stroke-width="1.5"/>
              <circle cx="0" cy="0" r="2.6" fill="#FFF8FA" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    "kaomoji-puff": {
      id: "kaomoji-puff",
      label: "颜文字糯团",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: 6,
      dy: -3,
      render(c) {
        const st = c.strokeMain;
        return {
          knockout: `<rect x="-15" y="-9" width="30" height="18" rx="9"/>`,
          art: `
            <g fill="none" stroke="${st}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
              <path d="M-12,-2 C-14,1 -14,5 -11,7 M12,-2 C14,1 14,5 11,7"/>
              <path d="M-8,-6 L-5,-8 L-2,-6 M2,-6 L5,-8 L8,-6"/>
              <path d="M-7,0 L-3,0 M-5,0 L-5,4.2 M3,0 L7,0 M5,0 L5,4.2 M-1.5,2.5 L1.5,2.5"/>
            </g>`
        };
      }
    },

    "paw-beans": {
      id: "paw-beans",
      label: "粉嫩小肉垫",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: -3,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const pink = c.accentPink || "#F4BAC9";
        return {
          knockout: `<circle cx="0" cy="0" r="12"/>`,
          art: `
            <g>
              <circle cx="0" cy="0" r="10.5" fill="#FFFDFD" stroke="${st}" stroke-width="1.6"/>
              <ellipse cx="0" cy="3" rx="4.2" ry="3.2" fill="${pink}"/>
              <circle cx="-4.5" cy="-2.2" r="1.8" fill="${pink}"/>
              <circle cx="0" cy="-4.0" r="1.9" fill="${pink}"/>
              <circle cx="4.5" cy="-2.2" r="1.8" fill="${pink}"/>
            </g>`
        };
      }
    },

    // --- Pack 2: 软萌云朵微风套 (Cloud & Critters Pack) ---
    "angel-wing": {
      id: "angel-wing",
      label: "云朵小羽翼",
      pack: "cloud-critters",
      occludesEar: false,
      dx: 1,
      dy: 4,
      render(c) {
        const st = c.strokeMain;
        const p = `<path d="M-4,7 C-12,7 -17,2 -16,-4 C-15,-9 -10,-11 -6,-9 C-4,-13 2,-14 6,-10 C9,-8 9,-3 6,0 C9,2 8,6 4,7 Z"/>`;
        return {
          knockout: p,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-4,7 C-12,7 -17,2 -16,-4 C-15,-9 -10,-11 -6,-9 C-4,-13 2,-14 6,-10 C9,-8 9,-3 6,0 C9,2 8,6 4,7 Z"
                    fill="#FFFFFF" stroke="${st}" stroke-width="1.65"/>
              <path d="M-9,-2 C-6,-3 -3,-2 -1,0 M-7,2.5 C-4,2 -2,2.5 0,4" fill="none" stroke="${st}" stroke-width="1.15" opacity="0.55"/>
            </g>`
        };
      }
    },

    "hanging-star": {
      id: "hanging-star",
      label: "垂挂摇曳小星（不拉长）",
      pack: "cloud-critters",
      occludesEar: false,
      dx: -3,
      dy: 6,
      render(c) {
        const st = c.strokeMain;
        return {
          knockout: `<g><circle cx="0" cy="-6" r="5"/><circle cx="0" cy="12" r="9"/></g>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="0" cy="-7" r="2.6" fill="#FFF9DB" stroke="${st}" stroke-width="1.5"/>
              <!-- Independent vertical silk thread: NEVER stretched by multi-line text! -->
              <line x1="0" y1="-4.2" x2="0" y2="5.5" stroke="${st}" stroke-width="1.35" stroke-dasharray="2.2 1.8"/>
              <path d="M0,4.5 L2.3,9.2 L7.5,9.9 L3.7,13.5 L4.6,18.6 L0,16.1 L-4.6,18.6 L-3.7,13.5 L-7.5,9.9 L-2.3,9.2 Z"
                    fill="#FFEAA7" stroke="${st}" stroke-width="1.55"/>
            </g>`
        };
      }
    },

    "rainy-cloud": {
      id: "rainy-cloud",
      label: "晴雨软云朵",
      pack: "cloud-critters",
      occludesEar: true,
      dx: -4,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const cloud = `<path d="M-12,4 C-16,4 -18,0 -15,-3 C-15,-8 -9,-11 -5,-8 C-2,-13 6,-13 9,-8 C14,-8 16,-3 14,1 C15,4 12,6 8,6 L-10,6 C-11,6 -12,5 -12,4 Z"/>`;
        return {
          knockout: cloud,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-12,4 C-16,4 -18,0 -15,-3 C-15,-8 -9,-11 -5,-8 C-2,-13 6,-13 9,-8 C14,-8 16,-3 14,1 C15,4 12,6 8,6 L-10,6 C-11,6 -12,5 -12,4 Z"
                    fill="#FFFFFF" stroke="${st}" stroke-width="1.65"/>
              <path d="M-7,9.5 L-8.5,13 M0,10 L-1.5,13.5 M7,9.5 L5.5,13" stroke="#9DC4F0" stroke-width="1.6"/>
            </g>`
        };
      }
    },

    "wind-chime": {
      id: "wind-chime",
      label: "夏夜小风铃",
      pack: "cloud-critters",
      occludesEar: false,
      dx: 3,
      dy: 5,
      render(c) {
        const st = c.strokeMain;
        return {
          knockout: `<g><circle cx="0" cy="-3" r="9"/><rect x="-4" y="6" width="8" height="15" rx="2"/></g>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-8,-1 C-8,-7 8,-7 8,-1 L8,2 C4,3 -4,3 -8,2 Z" fill="#EBF5FF" stroke="${st}" stroke-width="1.55"/>
              <path d="M-5,-2 C-2,-4 2,-4 5,-2" fill="none" stroke="#90BBE8" stroke-width="1.2"/>
              <line x1="0" y1="2.5" x2="0" y2="7" stroke="${st}" stroke-width="1.2"/>
              <rect x="-3.2" y="7" width="6.4" height="12.5" rx="1.6" fill="#D6EBFF" stroke="${st}" stroke-width="1.35"/>
            </g>`
        };
      }
    },

    "clover-blossom": {
      id: "clover-blossom",
      label: "奶油五瓣小花",
      pack: "cloud-critters",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        return {
          knockout: `<circle cx="0" cy="0" r="11"/>`,
          art: `
            <g stroke="${st}" stroke-width="1.45" fill="#FFF6FA">
              <circle cx="0" cy="-5.2" r="4.2"/>
              <circle cx="5.0" cy="-1.6" r="4.2"/>
              <circle cx="3.1" cy="4.3" r="4.2"/>
              <circle cx="-3.1" cy="4.3" r="4.2"/>
              <circle cx="-5.0" cy="-1.6" r="4.2"/>
              <circle cx="0" cy="0" r="3.1" fill="#FFE8A3"/>
            </g>`
        };
      }
    },

    // --- Pack 3: Moonlit 星图手稿套 (Moonlit Manuscript Pack — follows moonlit-ink visual language) ---
    "crescent-orbit": {
      id: "crescent-orbit",
      label: "弦月与断墨星轨",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#8C704D";
        const violet = c.accentViolet || "#7A5496";
        return {
          knockout: `<circle cx="0" cy="0" r="12"/>`,
          art: `
            <g fill="none" stroke-linecap="round" stroke-linejoin="round">
              <!-- Crescent moon with quiet ink weight -->
              <path d="M3,-9 C-4,-8 -8,-1 -5,6 C-2,11 5,11 9,7 C3,8 -2,4 -2,-2 C-2,-6 0,-8 3,-9 Z"
                    fill="${c.fillBg || '#F4F1EA'}" stroke="${ink}" stroke-width="1.25"/>
              <!-- Elliptical broken orbit arc (front solid, far side light broken) -->
              <path d="M-13,4 C-10,8 4,6 12,-2" stroke="${gold}" stroke-width="0.95" stroke-dasharray="9 2.5 3 2"/>
              <path d="M-12,1 C-7,-5 5,-8 11,-5" stroke="${ink}" stroke-width="0.6" opacity="0.5" stroke-dasharray="4 3"/>
              <!-- Asymmetric needle cross glint (never uniform rounded star sticker) -->
              <path d="M10,-8 L10,-3 M7.8,-5.5 L12.2,-5.5" stroke="${gold}" stroke-width="0.85"/>
              <circle cx="-9" cy="5.2" r="1.1" fill="${violet}"/>
            </g>`
        };
      }
    },

    "brass-telescope": {
      id: "brass-telescope",
      label: "微仰星图望远镜",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: -3,
      dy: 2,
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#8C704D";
        const bg = c.fillBg || "#F4F1EA";
        return {
          knockout: `<path d="M-13,3 L9,-9 L13,-2 L-9,9 Z"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Tapered barrel + front objective ring + eyepiece with subtle 3D depth -->
              <g transform="rotate(-26)">
                <path d="M-11,-2.2 L9,-4.2 L9,4.2 L-11,2.2 Z" fill="${bg}" stroke="${ink}" stroke-width="1.15"/>
                <ellipse cx="9" cy="0" rx="1.8" ry="4.3" fill="${bg}" stroke="${gold}" stroke-width="1.15"/>
                <line x1="-2" y1="-3.1" x2="-2" y2="3.1" stroke="${gold}" stroke-width="0.9"/>
                <rect x="-14.5" y="-1.3" width="3.5" height="2.6" fill="${bg}" stroke="${ink}" stroke-width="1.0"/>
              </g>
              <!-- Tripod pivot & tripod legs -->
              <path d="M-1,2 L-5,11 M-1,2 L3,11 M-1,2 L-1,10" stroke="${ink}" stroke-width="0.9" opacity="0.8"/>
              <circle cx="-1" cy="2" r="1.4" fill="${gold}"/>
            </g>`
        };
      }
    },

    "mini-harp": {
      id: "mini-harp",
      label: "手稿琴颈小竖琴",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#8C704D";
        const violet = c.accentViolet || "#7A5496";
        const bg = c.fillBg || "#F4F1EA";
        return {
          knockout: `<path d="M-8,-11 L8,-8 L5,10 L-8,10 Z"/>`,
          art: `
            <g fill="none" stroke-linecap="round" stroke-linejoin="round">
              <!-- Soundbox & pillar & curved harmonic neck -->
              <path d="M-6,-10 L-6,9 L5,9 C7,3 8,-3 7,-7 C3,-5 -1,-9 -6,-10 Z" fill="${bg}" fill-opacity="0.88" stroke="${ink}" stroke-width="1.15"/>
              <!-- Strings attached cleanly to neck and base -->
              <line x1="-2.8" y1="-8.2" x2="-2.8" y2="8.8" stroke="${gold}" stroke-width="0.75"/>
              <line x1="0.2" y1="-6.8" x2="0.2" y2="8.8" stroke="${violet}" stroke-width="0.75"/>
              <line x1="3.2" y1="-6.2" x2="3.2" y2="8.8" stroke="${ink}" stroke-width="0.65" opacity="0.7"/>
            </g>`
        };
      }
    },

    "astrolabe-corner": {
      id: "astrolabe-corner",
      label: "旧表盘刻度星针",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: -2,
      dy: -2,
      // Old pocket watch dial
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#8C704D";
        const bg = c.fillBg || "#F4F1EA";
        return {
          knockout: `<circle cx="0" cy="0" r="11"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="0" cy="0" r="9.5" fill="${bg}" stroke="${ink}" stroke-width="1.15" stroke-dasharray="18 2.5 11 2"/>
              <circle cx="0" cy="0" r="6.8" fill="none" stroke="${ink}" stroke-width="0.55" opacity="0.55"/>
              <path d="M0,-9.2 L0,-7.5 M9.2,0 L7.5,0 M0,9.2 L0,7.5 M-9.2,0 L-7.5,0" stroke="${ink}" stroke-width="0.85"/>
              <path d="M0,0 L4.5,-3.2 M0,0 L-2.2,-5.5" stroke="${gold}" stroke-width="1.15"/>
              <circle cx="0" cy="0" r="1.3" fill="${gold}"/>
            </g>`
        };
      }
    },

    // --- New Expansion Charms (Strawberry, Moon Pillow, Sea Shell, Sprout, Gears, Pearl Tassel) ---
    "juicy-strawberry": {
      id: "juicy-strawberry",
      label: "甜心奶油小草莓",
      pack: "mochi-kitty",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const berry = `<path d="M0,-8 C6,-8 10,-3 9,3 C8,8 3,12 0,12 C-3,12 -8,8 -9,3 C-10,-3 -6,-8 0,-8 Z"/>`;
        return {
          knockout: berry,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-8 C6,-8 10,-3 9,3 C8,8 3,12 0,12 C-3,12 -8,8 -9,3 C-10,-3 -6,-8 0,-8 Z"
                    fill="#FFB7C5" stroke="${st}" stroke-width="1.55"/>
              <path d="M-6,-7 C-3,-5 0,-6 0,-9 C0,-6 3,-5 6,-7 C4,-3 1,-3 0,-5 C-1,-3 -4,-3 -6,-7 Z"
                    fill="#A8D5A2" stroke="${st}" stroke-width="1.3"/>
              <circle cx="-3" cy="0" r="0.9" fill="#FFF7F9"/>
              <circle cx="3" cy="-0.5" r="0.9" fill="#FFF7F9"/>
              <circle cx="0" cy="4.2" r="0.9" fill="#FFF7F9"/>
              <circle cx="-3.5" cy="5.5" r="0.8" fill="#FFF7F9"/>
              <circle cx="3.5" cy="5.2" r="0.8" fill="#FFF7F9"/>
            </g>`
        };
      }
    },

    "crescent-pillow": {
      id: "crescent-pillow",
      label: "晚安软糯小月亮",
      pack: "cloud-critters",
      occludesEar: false,
      dx: 2,
      dy: 1,
      render(c) {
        const st = c.strokeMain;
        const m = `<path d="M4,-10 C-5,-10 -11,-2 -8,6 C-5,12 4,13 10,8 C3,9 -2,4 -2,-2 C-2,-6 0,-9 4,-10 Z"/>`;
        return {
          knockout: m,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M4,-10 C-5,-10 -11,-2 -8,6 C-5,12 4,13 10,8 C3,9 -2,4 -2,-2 C-2,-6 0,-9 4,-10 Z"
                    fill="#FFF0B8" stroke="${st}" stroke-width="1.6"/>
              <circle cx="-4.8" cy="1.5" r="1.8" fill="#F9C6D1" opacity="0.75"/>
              <path d="M-6.2,-1.5 Q-4.5,-0.5 -3.2,-1.5" fill="none" stroke="${st}" stroke-width="1.25"/>
              <path d="M7,-4 l1.2,-2.5 l1.2,2.5 l2.5,1.2 l-2.5,1.2 l-1.2,2.5 l-1.2,-2.5 l-2.5,-1.2 Z" fill="#FFE28A" stroke="${st}" stroke-width="0.9"/>
            </g>`
        };
      }
    },

    "bubble-shell": {
      id: "bubble-shell",
      label: "海盐珍珠小贝壳",
      pack: "cloud-critters",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const sh = `<path d="M-10,2 C-11,-5 -6,-10 0,-10 C6,-10 11,-5 10,2 C8,6 4,9 0,9 C-4,9 -8,6 -10,2 Z"/>`;
        return {
          knockout: sh,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-10,2 C-11,-5 -6,-10 0,-10 C6,-10 11,-5 10,2 C8,6 4,9 0,9 C-4,9 -8,6 -10,2 Z"
                    fill="#EBF8FF" stroke="${st}" stroke-width="1.55"/>
              <path d="M0,8 L-5,-6 M0,8 L0,-7.5 M0,8 L5,-6" stroke="${st}" stroke-width="1.05" opacity="0.55"/>
              <circle cx="0" cy="3.2" r="2.8" fill="#FFFDF9" stroke="${st}" stroke-width="1.1"/>
              <circle cx="11" cy="-7" r="2.2" fill="#FFFFFF" fill-opacity="0.85" stroke="${st}" stroke-width="1.1"/>
            </g>`
        };
      }
    },

    "sprout-leaf": {
      id: "sprout-leaf",
      label: "森系双叶小嫩芽",
      pack: "cloud-critters",
      occludesEar: false,
      dx: 1,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        return {
          knockout: `<circle cx="0" cy="-2" r="10"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,7 Q0,0 0,-3" fill="none" stroke="${st}" stroke-width="1.65"/>
              <path d="M0,-2 C-2,-9 -10,-10 -11,-4 C-11,1 -4,2 0,-2 Z" fill="#C9E9C0" stroke="${st}" stroke-width="1.45"/>
              <path d="M0,-3 C2,-10 10,-10 11,-4 C11,1 4,1 0,-3 Z" fill="#DDF3D5" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    "mini-gears": {
      id: "mini-gears",
      label: "古董咬合双齿轮",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#9E7E56";
        const bg = c.fillBg || "#F5F2EB";
        return {
          knockout: `<g><circle cx="-3" cy="-2" r="9"/><circle cx="7" cy="6" r="6.5"/></g>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="-3" cy="-2" r="7.2" fill="${bg}" stroke="${gold}" stroke-width="2.1" stroke-dasharray="2.4 2.1"/>
              <circle cx="-3" cy="-2" r="5.4" fill="${bg}" stroke="${ink}" stroke-width="1.1"/>
              <circle cx="-3" cy="-2" r="1.8" fill="${gold}"/>
              <circle cx="6.8" cy="5.8" r="4.8" fill="${bg}" stroke="${ink}" stroke-width="1.8" stroke-dasharray="2.0 1.8"/>
              <circle cx="6.8" cy="5.8" r="3.4" fill="${bg}" stroke="${gold}" stroke-width="0.95"/>
              <circle cx="6.8" cy="5.8" r="1.2" fill="${ink}"/>
            </g>`
        };
      }
    },

    "pearl-tassel": {
      id: "pearl-tassel",
      label: "骨瓷珍珠小流苏（不拉长）",
      pack: "moonlit-ink",
      occludesEar: false,
      dx: 3,
      dy: 5,
      render(c) {
        const ink = c.strokeMain;
        const gold = c.accentGold || "#9E7E56";
        return {
          knockout: `<g><circle cx="0" cy="-6" r="5"/><rect x="-6" y="-2" width="12" height="22" rx="5"/></g>`,
          art: `
            <g stroke-linecap="round">
              <circle cx="0" cy="-6.5" r="3.1" fill="#FFFDF9" stroke="${gold}" stroke-width="1.25"/>
              <line x1="-2.8" y1="-3.2" x2="-3.4" y2="12.5" stroke="${ink}" stroke-width="0.95" opacity="0.78"/>
              <line x1="0" y1="-3.2" x2="0" y2="16.5" stroke="${gold}" stroke-width="1.05"/>
              <line x1="2.8" y1="-3.2" x2="3.4" y2="11.5" stroke="${ink}" stroke-width="0.95" opacity="0.78"/>
              <circle cx="-3.4" cy="13.5" r="1.7" fill="#FFFDF9" stroke="${ink}" stroke-width="0.9"/>
              <circle cx="0" cy="18.0" r="2.2" fill="#FFFDF9" stroke="${gold}" stroke-width="1.05"/>
              <circle cx="3.4" cy="12.5" r="1.6" fill="#FFFDF9" stroke="${ink}" stroke-width="0.9"/>
            </g>`
        };
      }
    },

    // --- Pack 4: 甜点烘焙套 (Sweet Bakery Pack) ---
    "strawberry-shortcake": {
      id: "strawberry-shortcake",
      label: "奶油草莓小蛋糕",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 3,
      dy: -3,
      render(c) {
        const st = c.strokeMain;
        const cream = "#FFFDF9";
        const sponge = "#FFEAB8";
        const berry = c.accentPink || "#FF9CB5";
        const outline = `<path d="M-12,-2 L11,-8 L13,7 L-12,9 Z"/>`;
        return {
          knockout: `<g>${outline}<circle cx="0" cy="-10" r="5"/></g>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Sponge & Jam Layers -->
              <path d="M-11.5,-1.5 L11.5,-6.5 L12.5,6.8 L-11.5,8.5 Z" fill="${sponge}" stroke="${st}" stroke-width="1.75"/>
              <path d="M-11.2,3.5 L12.0,0.4" stroke="${berry}" stroke-width="2.6"/>
              <path d="M-11.5,-1.5 Q-7,-5.5 -2,-2.2 Q3,-6.5 8,-3.5 Q11,-5 12,-6.5 L11.5,-1.2 Q7,1.2 2,-0.8 Q-3,2.2 -8,0.2 Q-11,1.6 -11.5,-1.5 Z"
                    fill="${cream}" stroke="${st}" stroke-width="1.5"/>
              <!-- Plump Strawberry on Top -->
              <path d="M-1.5,-14.2 C2.8,-14.2 5.2,-10.2 3.2,-6.2 C1.4,-4.2 -3.4,-4.2 -5.0,-6.5 C-6.6,-10.2 -4.8,-14.2 -1.5,-14.2 Z"
                    fill="${berry}" stroke="${st}" stroke-width="1.55"/>
              <path d="M-3.2,-14.2 Q-1.5,-12.2 0.2,-14.2" fill="none" stroke="#85B87A" stroke-width="1.6"/>
              <circle cx="-1.8" cy="-9.2" r="0.65" fill="#FFFDF9"/>
              <circle cx="0.6" cy="-8.2" r="0.65" fill="#FFFDF9"/>
            </g>`
        };
      }
    },

    "butter-cookie": {
      id: "butter-cookie",
      label: "酥脆黄油小曲奇",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const biscuit = "#F8DCB2";
        const chip = "#8A604B";
        const body = `<path d="M0,-12.5 C3.5,-13.5 6.8,-11.5 8.0,-8.5 C11.2,-8.2 13.5,-5.2 12.6,-1.8 C14.5,1.2 13.2,5.5 10.2,6.8 C9.8,10.2 6.2,12.5 2.8,11.5 C0,13.5 -4.2,12.8 -6.2,10.2 C-9.8,10.5 -12.8,7.5 -12.0,3.8 C-14.2,1.2 -13.2,-3.5 -10.2,-5.2 C-10.2,-8.8 -7.2,-11.8 -3.5,-11.2 C-2.2,-12.2 -1,-12.6 0,-12.5 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-12.5 C3.5,-13.5 6.8,-11.5 8.0,-8.5 C11.2,-8.2 13.5,-5.2 12.6,-1.8 C14.5,1.2 13.2,5.5 10.2,6.8 C9.8,10.2 6.2,12.5 2.8,11.5 C0,13.5 -4.2,12.8 -6.2,10.2 C-9.8,10.5 -12.8,7.5 -12.0,3.8 C-14.2,1.2 -13.2,-3.5 -10.2,-5.2 C-10.2,-8.8 -7.2,-11.8 -3.5,-11.2 C-2.2,-12.2 -1,-12.6 0,-12.5 Z"
                    fill="${biscuit}" stroke="${st}" stroke-width="1.85"/>
              <!-- Chocolate Chips & Cute Tiny Smile -->
              <circle cx="-5.5" cy="-4.5" r="1.5" fill="${chip}"/>
              <circle cx="5.2" cy="-3.8" r="1.35" fill="${chip}"/>
              <circle cx="6.2" cy="4.2" r="1.45" fill="${chip}"/>
              <circle cx="-6.0" cy="4.8" r="1.3" fill="${chip}"/>
              <circle cx="0" cy="-6.8" r="1.15" fill="${chip}" opacity="0.85"/>
              <path d="M-2.2,1.8 Q0,3.6 2.2,1.8" fill="none" stroke="${st}" stroke-width="1.35"/>
            </g>`
        };
      }
    },

    "bear-macaron": {
      id: "bear-macaron",
      label: "小熊夹心马卡龙",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const shell = c.accentPink || "#F9C8D6";
        const body = `<ellipse cx="0" cy="0" rx="13.5" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="-8.2" cy="-7.8" r="3.4" fill="${shell}" stroke="${st}" stroke-width="1.75"/>
              <circle cx="8.2" cy="-7.8" r="3.4" fill="${shell}" stroke="${st}" stroke-width="1.75"/>
              <!-- Top & Bottom Macaron Shells + Cream Filling -->
              <path d="M-12.5,-0.5 C-12.5,-8.5 12.5,-8.5 12.5,-0.5 Z" fill="${shell}" stroke="${st}" stroke-width="1.8"/>
              <rect x="-13.2" y="-1.0" width="26.4" height="4.8" rx="2.4" fill="#FFFDF9" stroke="${st}" stroke-width="1.65"/>
              <path d="M-12.2,3.6 C-11.8,9.8 11.8,9.8 12.2,3.6 Z" fill="${shell}" stroke="${st}" stroke-width="1.8"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 3.6, cy: -3.4, r: 1.15, color: st, strokeWidth: 1.3 })}
            </g>`
        };
      }
    },

    "pudding-cup": {
      id: "pudding-cup",
      label: "焦糖布丁杯",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<path d="M-12,8 L-9,-8 C-4,-11 4,-11 9,-8 L12,8 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Custard Body -->
              <path d="M-11.5,7.2 L-8.6,-6.5 C-6,-10.2 6,-10.2 8.6,-6.5 L11.5,7.2 C7,9.4 -7,9.4 -11.5,7.2 Z"
                    fill="#FFF0B8" stroke="${st}" stroke-width="1.85"/>
              <!-- Caramel Glaze Wave -->
              <path d="M-8.4,-6.2 C-6,-10.2 6,-10.2 8.4,-6.2 C9.0,-3.2 6.2,-2.2 4.0,-3.8 C1.8,-1.8 -1.8,-1.8 -4.0,-3.8 C-6.2,-2.2 -9.0,-3.2 -8.4,-6.2 Z"
                    fill="#C98A5C" stroke="${st}" stroke-width="1.6"/>
              <!-- Cute Cherry on Top -->
              <circle cx="0" cy="-10.8" r="2.7" fill="#FF8FA8" stroke="${st}" stroke-width="1.45"/>
              <circle cx="-3.6" cy="2.5" r="1.15" fill="${st}"/>
              <circle cx="3.6" cy="2.5" r="1.15" fill="${st}"/>
              <ellipse cx="-6.2" cy="3.8" rx="1.8" ry="1.0" fill="#FADCE4" opacity="0.85"/>
              <ellipse cx="6.2" cy="3.8" rx="1.8" ry="1.0" fill="#FADCE4" opacity="0.85"/>
            </g>`
        };
      }
    },

    "milk-tea-boba": {
      id: "milk-tea-boba",
      label: "珍珠奶茶杯",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-10" y="-12" width="20" height="24" rx="6"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Straw -->
              <path d="M1,-6 L4.5,-16" stroke="${c.accentPink || "#F2A8BD"}" stroke-width="3.2"/>
              <path d="M1,-6 L4.5,-16" stroke="${st}" stroke-width="1.4"/>
              <!-- Cup & Domed Lid -->
              <path d="M-8.8,-4.5 L-7.0,9.5 C-4,11.2 4,11.2 7.0,9.5 L8.8,-4.5 Z" fill="#F8E2C6" stroke="${st}" stroke-width="1.8"/>
              <path d="M-10.2,-4.5 C-9.5,-11.5 9.5,-11.5 10.2,-4.5 Z" fill="#FFFDF9" stroke="${st}" stroke-width="1.75"/>
              <!-- Boba Tapioca Pearls -->
              <circle cx="-3.4" cy="7.0" r="1.5" fill="#634B44"/>
              <circle cx="0.2" cy="7.5" r="1.5" fill="#634B44"/>
              <circle cx="3.6" cy="6.8" r="1.5" fill="#634B44"/>
              <circle cx="-1.6" cy="4.4" r="1.35" fill="#634B44" opacity="0.85"/>
              <circle cx="2.2" cy="4.6" r="1.35" fill="#634B44" opacity="0.85"/>
            </g>`
        };
      }
    },

    "wrapped-candy": {
      id: "wrapped-candy",
      label: "糖纸水果硬糖",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#FADCE4";
        const body = `<ellipse cx="0" cy="0" rx="14" ry="8"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-14)">
              <path d="M-7.5,0 L-14.2,-5.5 L-13.2,0 L-14.2,5.5 Z" fill="${tint}" stroke="${st}" stroke-width="1.65"/>
              <path d="M7.5,0 L14.2,-5.5 L13.2,0 L14.2,5.5 Z" fill="${tint}" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="0" cy="0" rx="7.6" ry="6.2" fill="#FFFDFD" stroke="${st}" stroke-width="1.85"/>
              <path d="M-3.2,-5.2 C-1.5,-1.5 -1.5,1.5 -3.2,5.2 M2.4,-5.4 C4.0,-1.5 4.0,1.5 2.4,5.4" fill="none" stroke="${tint}" stroke-width="2.1"/>
            </g>`
        };
      }
    },

    // --- Pack 5: 治愈日常小物套 (Cozy Daily & Stationery Pack) ---
    "daisy-flower": {
      id: "daisy-flower",
      label: "元气小雏菊",
      pack: "cozy-daily",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <ellipse cx="0" cy="-7.2" rx="3.4" ry="5.0" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="0" cy="7.2" rx="3.4" ry="5.0" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="-6.3" cy="-3.6" rx="3.4" ry="5.0" transform="rotate(-60 -6.3 -3.6)" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="6.3" cy="3.6" rx="3.4" ry="5.0" transform="rotate(-60 6.3 3.6)" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="6.3" cy="-3.6" rx="3.4" ry="5.0" transform="rotate(60 6.3 -3.6)" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="-6.3" cy="3.6" rx="3.4" ry="5.0" transform="rotate(60 -6.3 3.6)" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <circle cx="0" cy="0" r="4.5" fill="#FFE699" stroke="${st}" stroke-width="1.65"/>
            </g>`
        };
      }
    },

    "tulip-bud": {
      id: "tulip-bud",
      label: "软萌郁金香",
      pack: "cozy-daily",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const petal = c.accentPink || "#F9B8CA";
        const body = `<ellipse cx="0" cy="0" rx="10" ry="13"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(8)">
              <path d="M0,2 L0,12.5" stroke="#85B382" stroke-width="2.1"/>
              <path d="M0,10 Q-7,7 -6,2 Q-2,4 0,10 Z" fill="#C7E6BE" stroke="${st}" stroke-width="1.45"/>
              <path d="M-7.5,-7.5 C-7.5,2.5 7.5,2.5 7.5,-7.5 L4.2,-4.0 L0,-10.5 L-4.2,-4.0 Z" fill="${petal}" stroke="${st}" stroke-width="1.75"/>
            </g>`
        };
      }
    },

    "love-envelope": {
      id: "love-envelope",
      label: "爱心火漆情书",
      pack: "cozy-daily",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const heart = c.accentPink || "#F7A6BC";
        const body = `<rect x="-12" y="-8.5" width="24" height="17" rx="4"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-7)">
              <rect x="-11.5" y="-8.0" width="23" height="16" rx="3.5" fill="#FFFDF9" stroke="${st}" stroke-width="1.8"/>
              <path d="M-10.5,-6.8 L0,1.2 L10.5,-6.8" fill="none" stroke="${st}" stroke-width="1.55"/>
              <path d="M0,3.6 C-3.2,1.2 -4.0,-1.4 -2.0,-2.4 C-0.8,-3.0 0,-1.6 0,-1.6 C0,-1.6 0.8,-3.0 2.0,-2.4 C4.0,-1.4 3.2,1.2 0,3.6 Z"
                    fill="${heart}" stroke="${st}" stroke-width="1.2"/>
            </g>`
        };
      }
    },

    "retro-camera": {
      id: "retro-camera",
      label: "拍立得小相机",
      pack: "cozy-daily",
      occludesEar: false,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const accent = c.accentPink || "#FADCE4";
        const body = `<rect x="-13" y="-9.5" width="26" height="19" rx="5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(6)">
              <path d="M-5,-8.5 L-3.2,-11.5 L3.2,-11.5 L5,-8.5 Z" fill="${accent}" stroke="${st}" stroke-width="1.6"/>
              <rect x="-12.2" y="-8.2" width="24.4" height="16.8" rx="4.5" fill="#FFFDFB" stroke="${st}" stroke-width="1.8"/>
              <rect x="-11.4" y="-1.8" width="22.8" height="4.0" fill="${accent}" opacity="0.65"/>
              <circle cx="0" cy="0.4" r="4.6" fill="#FFFFFF" stroke="${st}" stroke-width="1.75"/>
              <circle cx="0" cy="0.4" r="2.0" fill="${st}" opacity="0.8"/>
              <circle cx="7.8" cy="-4.6" r="1.4" fill="#FFE699" stroke="${st}" stroke-width="1.0"/>
            </g>`
        };
      }
    },

    "music-notes": {
      id: "music-notes",
      label: "轻快双音符",
      pack: "cozy-daily",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const fill = c.accentPink || "#FADCE4";
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-4.5,5.5 L-4.5,-7.5 L7.5,-10.2 L7.5,2.8" fill="none" stroke="${st}" stroke-width="2.0"/>
              <path d="M-4.5,-3.8 L7.5,-6.5" stroke="${st}" stroke-width="1.8"/>
              <ellipse cx="-7.2" cy="6.2" rx="3.4" ry="2.6" transform="rotate(-18 -7.2 6.2)" fill="${fill}" stroke="${st}" stroke-width="1.7"/>
              <ellipse cx="4.8" cy="3.5" rx="3.4" ry="2.6" transform="rotate(-18 4.8 3.5)" fill="${fill}" stroke="${st}" stroke-width="1.7"/>
            </g>`
        };
      }
    },

    "chained-glasses": {
      id: "chained-glasses",
      label: "圆框带链眼镜",
      pack: "cozy-daily",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<ellipse cx="0" cy="1" rx="14" ry="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-5)">
              <ellipse cx="-6.5" cy="-2.4" rx="5.2" ry="4.7" fill="#FFFFFF" fill-opacity="0.86" stroke="${st}" stroke-width="1.85"/>
              <ellipse cx="6.5" cy="-2.4" rx="5.2" ry="4.7" fill="#FFFFFF" fill-opacity="0.86" stroke="${st}" stroke-width="1.85"/>
              <path d="M-8.2,-4.2 L-6.8,-2.8 M4.8,-4.2 L6.2,-2.8" stroke="${c.accentPink || "#FADCE4"}" stroke-width="1.35"/>
              <path d="M-1.3,-2.6 Q0,-4.2 1.3,-2.6 M-11.7,-2.6 L-13.3,-2.9 M11.7,-2.6 L13.3,-2.9" fill="none" stroke="${st}" stroke-width="1.8"/>
              <path d="M-12.8,-2.2 Q-11.8,8.8 0,10.6 Q11.8,8.8 12.8,-2.2" fill="none" stroke="${st}" stroke-width="1.55" stroke-dasharray="0.4 3.4"/>
              <circle cx="0" cy="10.6" r="1.6" fill="#FFFDFD" stroke="${st}" stroke-width="1.3"/>
            </g>`
        };
      }
    },

    // --- Pack 6: 通用麻薯萌宠套 (Universal Recolorable Mochi Animals — All Support Wink Modes!) ---
    "mochi-fox": {
      id: "mochi-fox",
      label: "软萌小狐狸团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#FADCE4";
        const p = "M-14.4,7 C-16.8,3.2 -16,-2.5 -13,-6.5 L-13.2,-12.8 C-11.6,-14.6 -7.2,-12.4 -4.5,-9.2 C-1.5,-10.1 1.5,-10.1 4.5,-9.2 C7.2,-12.4 11.6,-14.6 13.2,-12.8 L13,-6.5 C16,-2.5 16.8,3.2 14.4,7 C11,9.2 -11,9.2 -14.4,7 Z";
        const cid = "ub_fx_" + (++uidCounter);
        const nose = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="3.5" rx="1.15" ry="0.8" fill="${st}"/>`;
        return {
          knockout: `<path d="${p}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <defs><clipPath id="${cid}"><path d="${p}"/></clipPath></defs>
              <path d="${p}" fill="#FFFCFD"/>
              <g clip-path="url(#${cid})">
                <path d="M-19,-16 L19,-16 L19,1.8 C12,-0.5 6,-0.2 0,3.2 C-6,-0.2 -12,-0.5 -19,1.8 Z" fill="${tint}" opacity="0.82"/>
              </g>
              <path d="${p}" fill="none" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-7.8" cy="2.6" r="3.1" fill="${tint}" opacity="0.72"/>
              <circle cx="7.8" cy="2.6" r="3.1" fill="${tint}" opacity="0.72"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 5.9, cy: 1.6, r: 1.5, color: st, strokeWidth: 1.55 })}
              ${nose}
            </g>`
        };
      }
    },

    "mochi-lion": {
      id: "mochi-lion",
      label: "蓬蓬小狮子团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const mane = c.accentGold || "#FAD49B";
        const manePath = "M0,-13.5 C3.5,-14.8 6.8,-13.2 8.2,-10.8 C11.8,-11.2 14.5,-8.6 14.2,-5.2 C17.2,-3.2 17.4,1.5 14.8,4.2 C15.2,7.6 12.2,9.8 8.6,9.2 C5.8,10.8 -5.8,10.8 -8.6,9.2 C-12.2,9.8 -15.2,7.6 -14.8,4.2 C-17.4,1.5 -17.2,-3.2 -14.2,-5.2 C-14.5,-8.6 -11.8,-11.2 -8.2,-10.8 C-6.8,-13.2 -3.5,-14.8 0,-13.5 Z";
        const nose = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.4" rx="1.2" ry="0.85" fill="${st}" opacity="0.85"/>`;
        return {
          knockout: `<path d="${manePath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="-11.8" cy="-9.8" r="3.3" fill="#FFFDF8" stroke="${st}" stroke-width="1.8"/>
              <circle cx="11.8" cy="-9.8" r="3.3" fill="#FFFDF8" stroke="${st}" stroke-width="1.8"/>
              <path d="${manePath}" fill="${mane}" fill-opacity="0.72" stroke="${st}" stroke-width="1.9"/>
              <rect x="-11.0" y="-6.5" width="22.0" height="14.0" rx="7.0" fill="#FFFCF7"/>
              <circle cx="-6.6" cy="2.2" r="2.9" fill="${c.accentPink || "#FADCE4"}" opacity="0.8"/>
              <circle cx="6.6" cy="2.2" r="2.9" fill="${c.accentPink || "#FADCE4"}" opacity="0.8"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 5.2, cy: 1.2, r: 1.5, color: st, strokeWidth: 1.55 })}
              ${nose}
            </g>`
        };
      }
    },

    "mochi-koala": {
      id: "mochi-koala",
      label: "大圆耳小考拉团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const koalaPath = "M-12.5,7 C-15,5 -14.8,2 -13.6,0.5 C-17.8,-0.5 -19.2,-6.5 -15.6,-9.8 C-12.8,-12.2 -8.8,-10.8 -7.4,-8.2 C-3,-9.8 3,-9.8 7.4,-8.2 C8.8,-10.8 12.8,-12.2 15.6,-9.8 C19.2,-6.5 17.8,-0.5 13.6,0.5 C14.8,2 15,5 12.5,7 C9.5,9.2 -9.5,9.2 -12.5,7 Z";
        const nose = c.eyeStyle === "blank" ? "" : `<rect x="-1.9" y="-0.2" width="3.8" height="4.8" rx="1.9" fill="${st}"/>`;
        return {
          knockout: `<path d="${koalaPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${koalaPath}" fill="#F3F5F8" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-12.8" cy="-5.0" r="2.7" fill="#FFFFFF" opacity="0.92"/>
              <circle cx="12.8" cy="-5.0" r="2.7" fill="#FFFFFF" opacity="0.92"/>
              <circle cx="-7.2" cy="2.6" r="3.1" fill="${c.accentPink || "#FADCE4"}" opacity="0.8"/>
              <circle cx="7.2" cy="2.6" r="3.1" fill="${c.accentPink || "#FADCE4"}" opacity="0.8"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 5.5, cy: 1.2, r: 1.45, color: st, strokeWidth: 1.5 })}
              ${nose}
            </g>`
        };
      }
    },

    "mochi-piggy": {
      id: "mochi-piggy",
      label: "粉嫩嘟嘟小猪团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const snout = c.accentPink || "#FCCAD9";
        const piggyPath = "M-14,7 C-16.2,3.2 -15.4,-2.5 -12.6,-6.2 L-13.4,-10.4 C-11.8,-12.0 -8.2,-10.8 -6.0,-8.8 C-2,-10.0 2,-10.0 6.0,-8.8 C8.2,-10.8 11.8,-12.0 13.4,-10.4 L12.6,-6.2 C15.4,-2.5 16.2,3.2 14,7 C11,9.2 -11,9.2 -14,7 Z";
        const nose = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.4" rx="3.4" ry="2.3" fill="${snout}"/><circle cx="-1.1" cy="2.4" r="0.75" fill="${st}"/><circle cx="1.1" cy="2.4" r="0.75" fill="${st}"/>`;
        return {
          knockout: `<path d="${piggyPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${piggyPath}" fill="#FFF4F7" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-8.0" cy="2.4" r="3.2" fill="${snout}" opacity="0.65"/>
              <circle cx="8.0" cy="2.4" r="3.2" fill="${snout}" opacity="0.65"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 6.1, cy: 1.3, r: 1.45, color: st, strokeWidth: 1.5 })}
              ${nose}
            </g>`
        };
      }
    },

    "mochi-bear": {
      id: "mochi-bear",
      label: "圆耳小熊团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const bearPath = "M-14,7 C-16.2,3.2 -15.2,-2.8 -12.4,-6.8 C-14.6,-9.6 -11.8,-13.6 -8.4,-12.2 C-6.8,-11.5 -5.8,-10.0 -5.2,-8.8 C-2,-9.8 2,-9.8 5.2,-8.8 C5.8,-10.0 6.8,-11.5 8.4,-12.2 C11.8,-13.6 14.6,-9.6 12.4,-6.8 C15.2,-2.8 16.2,3.2 14,7 C11,9.2 -11,9.2 -14,7 Z";
        const nose = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.2" rx="1.4" ry="1.0" fill="${st}"/>`;
        return {
          knockout: `<path d="${bearPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${bearPath}" fill="#FFF9F1" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-9.8" cy="-9.2" r="2.0" fill="${c.accentPink || "#F5DFC8"}" opacity="0.8"/>
              <circle cx="9.8" cy="-9.2" r="2.0" fill="${c.accentPink || "#F5DFC8"}" opacity="0.8"/>
              <circle cx="-7.6" cy="2.4" r="3.1" fill="${c.accentPink || "#FADCE4"}" opacity="0.75"/>
              <circle cx="7.6" cy="2.4" r="3.1" fill="${c.accentPink || "#FADCE4"}" opacity="0.75"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 5.5, cy: 1.1, r: 1.5, color: st, strokeWidth: 1.5 })}
              ${nose}
            </g>`
        };
      }
    },

    "mochi-bunny": {
      id: "mochi-bunny",
      label: "软软长耳小兔团子",
      pack: "mochi-animals",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const bunnyPath = "M-13.6,7 C-15.8,3.2 -14.8,-2.5 -11.5,-6.5 L-11.2,-16.8 C-10.2,-19.2 -6.4,-19.2 -5.5,-16.2 L-4.4,-9.2 C-1.5,-10.0 1.5,-10.0 4.4,-9.2 L5.5,-16.2 C6.4,-19.2 10.2,-19.2 11.2,-16.8 L11.5,-6.5 C14.8,-2.5 15.8,3.2 13.6,7 C10.8,9.2 -10.8,9.2 -13.6,7 Z";
        return {
          knockout: `<path d="${bunnyPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${bunnyPath}" fill="#FFFCFD" stroke="${st}" stroke-width="1.9"/>
              <ellipse cx="-8.2" cy="-12.8" rx="1.4" ry="3.4" fill="${c.accentPink || "#FADCE4"}" opacity="0.82"/>
              <ellipse cx="8.2" cy="-12.8" rx="1.4" ry="3.4" fill="${c.accentPink || "#FADCE4"}" opacity="0.82"/>
              <circle cx="-7.5" cy="2.4" r="3.2" fill="${c.accentPink || "#FADCE4"}" opacity="0.78"/>
              <circle cx="7.5" cy="2.4" r="3.2" fill="${c.accentPink || "#FADCE4"}" opacity="0.78"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-right", cx: 5.5, cy: 1.2, r: 1.45, color: st, strokeWidth: 1.5 })}
            </g>`
        };
      }
    },

    // --- Pack 7: 自定义可爱小字符角标 (Custom CN/EN Character Badges — Fixed Cute Rounded Font!) ---
    "custom-text": {
      id: "custom-text",
      label: "可爱小字符 · 描边贴纸款 (中英通用)",
      pack: "custom-chars",
      occludesEar: false,
      noMirror: true,
      dx: 0,
      dy: 0,
      render(c) {
        return drawLabelArt(c, false);
      }
    },

    "custom-pill": {
      id: "custom-pill",
      label: "可爱小字符 · 软萌铭牌款 (中英通用)",
      pack: "custom-chars",
      occludesEar: false,
      noMirror: true,
      dx: 0,
      dy: 0,
      render(c) {
        return drawLabelArt(c, true);
      }
    },

    // --- Pack 8: 海洋水母与贝壳套 (Ocean Dream Pack) ---
    "baby-jellyfish": {
      id: "baby-jellyfish",
      label: "透明果冻小水母",
      pack: "ocean-dream",
      occludesEar: false,
      dx: 3,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#D4EEFC";
        const body = `<path d="M-12,2 C-13,-12 13,-12 12,2 L10,13 L-10,13 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Wavy Tentacles -->
              <path d="M-5.5,3.5 Q-7.8,7.8 -4.8,11.5 M0,4.0 Q2.2,8.5 -0.4,13.0 M5.5,3.5 Q7.8,7.8 4.8,11.5"
                    fill="none" stroke="${st}" stroke-width="1.65"/>
              <!-- Plump Scalloped Jellyfish Dome -->
              <path d="M-11.2,1.2 C-11.5,-10.8 11.5,-10.8 11.2,1.2 C9.5,3.8 6.5,3.8 4.5,1.6 C2.2,4.2 -2.2,4.2 -4.5,1.6 C-6.5,3.8 -9.5,3.8 -11.2,1.2 Z"
                    fill="${tint}" fill-opacity="0.72" stroke="${st}" stroke-width="1.85"/>
              <path d="M-6.8,-5.2 Q-4.5,-7.6 -1.5,-7.0" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.9"/>
              <circle cx="-4.2" cy="-1.6" r="1.2" fill="${st}"/>
              <circle cx="4.2" cy="-1.6" r="1.2" fill="${st}"/>
              <ellipse cx="-6.8" cy="-0.4" rx="1.6" ry="0.95" fill="#FADCE4" opacity="0.85"/>
              <ellipse cx="6.8" cy="-0.4" rx="1.6" ry="0.95" fill="#FADCE4" opacity="0.85"/>
            </g>`
        };
      }
    },

    "starfish-puff": {
      id: "starfish-puff",
      label: "胖胖海星团子",
      pack: "ocean-dream",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const fill = c.accentPink || "#FFD8C9";
        const sp = "M0,-11.5 C1.8,-11.5 2.8,-6.2 4.5,-5.0 C6.2,-3.8 11.2,-4.0 11.5,-2.2 C11.8,-0.4 7.6,2.4 7.0,4.2 C6.4,6.0 8.0,10.8 6.4,11.8 C4.8,12.8 1.4,9.4 -0.2,9.4 C-1.8,9.4 -5.0,12.6 -6.6,11.6 C-8.2,10.6 -6.6,6.0 -7.2,4.2 C-7.8,2.4 -11.6,-0.6 -11.4,-2.4 C-11.2,-4.2 -6.2,-3.8 -4.5,-5.0 C-2.8,-6.2 -1.8,-11.5 0,-11.5 Z";
        return {
          knockout: `<path d="${sp}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${sp}" fill="${fill}" fill-opacity="0.82" stroke="${st}" stroke-width="1.85"/>
              <circle cx="0" cy="-6.2" r="1.0" fill="#FFFFFF" opacity="0.9"/>
              <circle cx="-5.8" cy="-1.4" r="0.9" fill="#FFFFFF" opacity="0.9"/>
              <circle cx="5.8" cy="-1.4" r="0.9" fill="#FFFFFF" opacity="0.9"/>
              <circle cx="-2.6" cy="1.8" r="1.15" fill="${st}"/>
              <circle cx="2.6" cy="1.8" r="1.15" fill="${st}"/>
            </g>`
        };
      }
    },

    "whale-spout": {
      id: "whale-spout",
      label: "喷水小蓝鲸",
      pack: "ocean-dream",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="14" ry="10"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Little Water Spout -->
              <path d="M-2,-7.5 Q-3,-13.5 -6.5,-13.2 M-2,-7.5 Q-1,-13.5 2.5,-13.2" fill="none" stroke="#8BC8EE" stroke-width="1.5"/>
              <!-- Chubby Mochi Whale -->
              <path d="M-12.5,2.5 C-13.2,-7.5 1.5,-9.8 7.5,-3.2 C9.5,-1.0 10.5,-3.8 13.8,-4.5 C13.2,-1.0 11.8,0.5 10.2,1.8 C12.5,3.2 13.8,5.2 12.6,6.8 C9.8,6.5 8.2,4.8 7.2,3.5 C2.5,7.8 -11.5,8.2 -12.5,2.5 Z"
                    fill="#D4ECFC" stroke="${st}" stroke-width="1.8"/>
              <path d="M-11.2,4.2 C-5.5,2.4 0.5,2.8 5.2,4.6 C0.5,7.4 -7.5,7.4 -11.2,4.2 Z" fill="#FFFFFF"/>
              ${c.eyeStyle === "blank" ? "" : (c.eyeStyle === "wink-left" || c.eyeStyle === "wink-right" || c.eyeStyle === "wink-both" ? `<path d="M-7.9,-1.7 L-5.2,-0.4 L-7.9,0.9" fill="none" stroke="${st}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle cx="-6.5" cy="-0.4" r="1.35" fill="${st}"/>`)}
              <ellipse cx="-3.5" cy="1.5" rx="1.8" ry="1.0" fill="#FADCE4" opacity="0.8"/>
            </g>`
        };
      }
    },

    "message-bottle": {
      id: "message-bottle",
      label: "星砂漂流瓶",
      pack: "ocean-dream",
      occludesEar: false,
      dx: 3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-9" y="-12" width="18" height="24" rx="7"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(14)">
              <rect x="-3.2" y="-13.2" width="6.4" height="4.2" rx="1.4" fill="#D9B18A" stroke="${st}" stroke-width="1.5"/>
              <path d="M-3.5,-9.2 L-3.5,-6.2 C-8.2,-4.5 -8.8,5.2 -6.5,9.2 C-4.2,11.2 4.2,11.2 6.5,9.2 C8.8,5.2 8.2,-4.5 3.5,-6.2 L3.5,-9.2 Z"
                    fill="#F2FAFF" fill-opacity="0.9" stroke="${st}" stroke-width="1.8"/>
              <path d="M-6.4,3.5 Q0,1.2 6.4,3.5 C6.8,7.2 5.2,9.8 0,10.2 C-5.2,9.8 -6.8,7.2 -6.4,3.5 Z" fill="#C4E6FC" opacity="0.85"/>
              <!-- Tiny Rolled Letter Inside -->
              <rect x="-2.2" y="-2.2" width="4.4" height="8.0" rx="1.8" transform="rotate(-12)" fill="#FFFDF7" stroke="${st}" stroke-width="1.15"/>
            </g>`
        };
      }
    },

    "mini-anchor": {
      id: "mini-anchor",
      label: "软萌小船锚",
      pack: "ocean-dream",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<circle cx="0" cy="0" r="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-10)">
              <circle cx="0" cy="-9.0" r="2.6" fill="#FFFFFF" stroke="${st}" stroke-width="1.8"/>
              <line x1="0" y1="-6.4" x2="0" y2="9.5" stroke="${st}" stroke-width="2.0"/>
              <line x1="-5.2" y1="-2.8" x2="5.2" y2="-2.8" stroke="${st}" stroke-width="1.85"/>
              <path d="M-8.8,3.2 C-8.2,9.8 8.2,9.8 8.8,3.2" fill="none" stroke="${st}" stroke-width="2.0"/>
              <path d="M-10.5,4.2 L-8.8,2.2 L-6.8,4.2 M6.8,4.2 L8.8,2.2 L10.5,4.2" fill="none" stroke="${st}" stroke-width="1.75"/>
            </g>`
        };
      }
    },

    // --- Pack 9: 秋冬暖绒与午茶套 (Winter Cozy Pack) ---
    "knit-mitten": {
      id: "knit-mitten",
      label: "毛线连指小手套",
      pack: "winter-cozy",
      occludesEar: false,
      dx: -3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const knit = c.accentPink || "#F9C6D2";
        const body = `<rect x="-10" y="-11" width="20" height="22" rx="8"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-12)">
              <path d="M-6.8,5.5 L-6.8,-3.5 C-6.8,-11.2 6.8,-11.2 6.8,-3.5 L6.8,0.2 C10.8,-1.5 12.2,2.8 8.4,4.8 L6.8,5.5 Z"
                    fill="${knit}" stroke="${st}" stroke-width="1.85"/>
              <rect x="-7.8" y="4.5" width="15.6" height="5.2" rx="2.6" fill="#FFFDF9" stroke="${st}" stroke-width="1.7"/>
              <path d="M0,-1.2 C-2.2,-2.8 -2.8,-4.6 -1.4,-5.4 C-0.6,-5.8 0,-4.8 0,-4.8 C0,-4.8 0.6,-5.8 1.4,-5.4 C2.8,-4.6 2.2,-2.8 0,-1.2 Z" fill="#FFFDF9"/>
            </g>`
        };
      }
    },

    "hot-cocoa": {
      id: "hot-cocoa",
      label: "棉花糖热可可杯",
      pack: "winter-cozy",
      occludesEar: false,
      dx: 3,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const mug = c.accentPink || "#F7D9C4";
        const body = `<rect x="-11" y="-10" width="24" height="20" rx="6"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <!-- Gentle Steam Curl -->
              <path d="M-2.5,-8.5 Q-4.2,-11.8 -1.8,-14.2 M2.8,-8.8 Q4.5,-11.5 2.2,-13.8" fill="none" stroke="${st}" stroke-width="1.35" opacity="0.65"/>
              <!-- Handle -->
              <path d="M7.5,-2.5 C13.2,-2.5 13.2,5.8 7.5,5.8" fill="none" stroke="${st}" stroke-width="2.0"/>
              <!-- Mug Body -->
              <path d="M-9.5,-5.5 L8.0,-5.5 L7.2,6.8 C6.8,9.8 -8.2,9.8 -8.8,6.8 Z" fill="${mug}" stroke="${st}" stroke-width="1.85"/>
              <!-- Cocoa Surface + Mini Floating Marshmallows -->
              <ellipse cx="-0.8" cy="-5.2" rx="8.4" ry="2.4" fill="#8C624A" stroke="${st}" stroke-width="1.4"/>
              <rect x="-5.2" y="-7.6" width="4.0" height="3.2" rx="1.2" fill="#FFFFFF" stroke="${st}" stroke-width="1.15"/>
              <rect x="0.6" y="-7.2" width="3.8" height="3.0" rx="1.2" fill="#FFFFFF" stroke="${st}" stroke-width="1.15"/>
            </g>`
        };
      }
    },

    "snowflake-lace": {
      id: "snowflake-lace",
      label: "软糯冰晶雪花",
      pack: "winter-cozy",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<circle cx="0" cy="0" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="0" cy="0" r="10.2" fill="#F4FAFF" fill-opacity="0.72"/>
              <path d="M0,-10.2 L0,10.2 M-8.8,-5.1 L8.8,5.1 M-8.8,5.1 L8.8,-5.1" stroke="${st}" stroke-width="1.8"/>
              <path d="M-2.4,-7.4 L0,-5.6 L2.4,-7.4 M-2.4,7.4 L0,5.6 L2.4,7.4 M-7.4,-2.0 L-4.8,-2.8 L-5.6,-5.4 M7.4,2.0 L4.8,2.8 L5.6,5.4 M-7.4,2.0 L-4.8,2.8 L-5.6,5.4 M7.4,-2.0 L4.8,-2.8 L5.6,-5.4"
                    fill="none" stroke="${st}" stroke-width="1.4"/>
              <circle cx="0" cy="0" r="2.6" fill="#FFFFFF" stroke="${st}" stroke-width="1.4"/>
            </g>`
        };
      }
    },

    "pine-cone-leaf": {
      id: "pine-cone-leaf",
      label: "冬青小红果",
      pack: "winter-cozy",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,0 C-5,-9 -13,-6 -10,2 C-7,6 -2,4 0,0 Z" fill="#B9DEB0" stroke="${st}" stroke-width="1.65"/>
              <path d="M0,0 C5,-9 13,-6 10,2 C7,6 2,4 0,0 Z" fill="#C9E8C0" stroke="${st}" stroke-width="1.65"/>
              <circle cx="-2.6" cy="2.6" r="2.6" fill="#FF8FA3" stroke="${st}" stroke-width="1.45"/>
              <circle cx="2.6" cy="2.6" r="2.6" fill="#FF8FA3" stroke="${st}" stroke-width="1.45"/>
              <circle cx="0" cy="-1.2" r="2.7" fill="#FF9EB0" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    "mochi-snowman": {
      id: "mochi-snowman",
      label: "围巾小雪人团",
      pack: "winter-cozy",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const scarf = c.accentPink || "#F7A6BC";
        const body = `<circle cx="0" cy="-1" r="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <ellipse cx="0" cy="-1.2" rx="11.8" ry="9.8" fill="#FFFFFF" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-6.8" cy="0.8" r="2.7" fill="#FADCE4" opacity="0.8"/>
              <circle cx="6.8" cy="0.8" r="2.7" fill="#FADCE4" opacity="0.8"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 4.8, cy: -1.0, r: 1.4, color: st, strokeWidth: 1.5 })}
              <ellipse cx="0" cy="0.8" rx="1.6" ry="1.1" fill="#F7A868"/>
              <!-- Cozy Knitted Scarf Band -->
              <rect x="-9.8" y="5.8" width="19.6" height="4.4" rx="2.2" fill="${scarf}" stroke="${st}" stroke-width="1.6"/>
              <path d="M3.5,9.5 L5.2,14.5 L8.6,13.6 L7.0,9.2 Z" fill="${scarf}" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    // --- Pack 10: 文具贴纸与魔法小物套 (Stationery & Magic Pack) ---
    "paper-plane": {
      id: "paper-plane",
      label: "折纸小飞机",
      pack: "stationery-magic",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<path d="M-12,-2 L12,-10 L5,10 L-2,3 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-14.5,10.5 Q-10,7.5 -6.5,5.5" fill="none" stroke="${st}" stroke-width="1.35" stroke-dasharray="2.2 2.6"/>
              <path d="M-11.5,-1.5 L11.5,-9.5 L4.8,8.5 L-1.8,3.2 Z" fill="#FFFDFB" stroke="${st}" stroke-width="1.8"/>
              <path d="M11.5,-9.5 L-1.8,3.2 L-1.8,8.2 L2.2,5.5" fill="${c.accentPink || "#FADCE4"}" fill-opacity="0.65" stroke="${st}" stroke-width="1.55"/>
            </g>`
        };
      }
    },

    "washi-tape": {
      id: "washi-tape",
      label: "斜贴和纸胶带",
      pack: "stationery-magic",
      occludesEar: false,
      dx: 1,
      dy: 1,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#FADCE4";
        const body = `<rect x="-14" y="-5" width="28" height="10" transform="rotate(-32)"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-32)">
              <path d="M-13.5,-4.6 L13.5,-4.6 L12.0,-1.5 L13.8,1.5 L12.2,4.6 L-13.5,4.6 L-12.0,1.5 L-13.8,-1.5 Z"
                    fill="${tint}" fill-opacity="0.72" stroke="${st}" stroke-width="1.5"/>
              <circle cx="-6.5" cy="0" r="1.4" fill="#FFFFFF" opacity="0.88"/>
              <circle cx="0" cy="0" r="1.4" fill="#FFFFFF" opacity="0.88"/>
              <circle cx="6.5" cy="0" r="1.4" fill="#FFFFFF" opacity="0.88"/>
            </g>`
        };
      }
    },

    "mini-pencil": {
      id: "mini-pencil",
      label: "矮胖小铅笔",
      pack: "stationery-magic",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-12" y="-5" width="24" height="10" transform="rotate(-38)"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-38)">
              <rect x="-10.5" y="-3.8" width="15.5" height="7.6" rx="1.5" fill="#FFE8A3" stroke="${st}" stroke-width="1.7"/>
              <path d="M5.0,-3.8 L12.2,0 L5.0,3.8 Z" fill="#FFF6E8" stroke="${st}" stroke-width="1.7"/>
              <path d="M9.8,-1.3 L12.2,0 L9.8,1.3 Z" fill="${st}"/>
              <rect x="-13.5" y="-3.8" width="3.8" height="7.6" rx="1.6" fill="#F9B8C9" stroke="${st}" stroke-width="1.65"/>
            </g>`
        };
      }
    },

    "magic-wand": {
      id: "magic-wand",
      label: "星月魔法棒",
      pack: "stationery-magic",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const starFill = c.metallicSilver ? `url(#${c.silverGradId})` : "#FFF3B8";
        const body = `<circle cx="0" cy="-2" r="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(28)">
              <line x1="0" y1="2" x2="0" y2="14.5" stroke="${st}" stroke-width="2.1"/>
              <path d="M-1,4.5 Q-6,7 -5,11 M1,4.5 Q6,7 5,11" fill="none" stroke="${c.accentPink || "#F7B8CC"}" stroke-width="1.7"/>
              <path d="M0,-11.5 L2.4,-6.4 L8.0,-5.6 L3.9,-1.7 L4.9,3.9 L0,1.2 L-4.9,3.9 L-3.9,-1.7 L-8.0,-5.6 L-2.4,-6.4 Z"
                    fill="${starFill}" stroke="${st}" stroke-width="1.75"/>
            </g>`
        };
      }
    },

    "potion-bottle": {
      id: "potion-bottle",
      label: "星光小药水瓶",
      pack: "stationery-magic",
      occludesEar: false,
      dx: -3,
      dy: -2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const liq = c.accentPink || "#D9C8F7";
        const body = `<circle cx="0" cy="2" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <rect x="-3.0" y="-12.5" width="6.0" height="3.8" rx="1.4" fill="#D9B18A" stroke="${st}" stroke-width="1.5"/>
              <path d="M-3.5,-8.8 L-3.5,-5.5 C-9.2,-3.8 -10.5,4.2 -7.2,8.5 C-4.2,11.5 4.2,11.5 7.2,8.5 C10.5,4.2 9.2,-3.8 3.5,-5.5 L3.5,-8.8 Z"
                    fill="#FFFDFD" stroke="${st}" stroke-width="1.8"/>
              <path d="M-7.5,2.2 Q0,0.2 7.5,2.2 C8.2,6.2 5.2,10.2 0,10.4 C-5.2,10.2 -8.2,6.2 -7.5,2.2 Z" fill="${liq}" opacity="0.88"/>
              <circle cx="-2.2" cy="5.2" r="1.2" fill="#FFFFFF"/>
              <circle cx="2.5" cy="3.8" r="0.9" fill="#FFFFFF"/>
            </g>`
        };
      }
    },

    // --- Pack 11: 水果乐园与萌物补完套 (Fruit Garden & Friends Pack) ---
    "peach-blush": {
      id: "peach-blush",
      label: "水蜜桃屁屁",
      pack: "fruit-garden",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="1" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-8.5 Q5,-13.5 9.5,-9.5 Q6,-6 0,-8.5 Z" fill="#C4E6BA" stroke="${st}" stroke-width="1.5"/>
              <path d="M0,-8.5 C-9.5,-10.5 -12.8,0.5 -7.5,7.2 C-4.2,10.5 -1.2,9.8 0,8.2 C1.2,9.8 4.2,10.5 7.5,7.2 C12.8,0.5 9.5,-10.5 0,-8.5 Z"
                    fill="#FFD8E2" stroke="${st}" stroke-width="1.85"/>
              <path d="M0,-7.5 C-2.5,-2.5 -2.2,2.5 0,7.5" fill="none" stroke="${st}" stroke-width="1.35" opacity="0.55"/>
              <circle cx="-4.5" cy="0.5" r="2.4" fill="#FFA8BE" opacity="0.45"/>
            </g>`
        };
      }
    },

    "cherry-twins": {
      id: "cherry-twins",
      label: "双子小红樱桃",
      pack: "fruit-garden",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="1" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-5.2,3.5 Q-2.8,-6.5 1.5,-10.5 Q4.5,-5.5 5.5,3.5" fill="none" stroke="#85B382" stroke-width="1.8"/>
              <path d="M1.5,-10.5 Q7.5,-13.5 9.5,-8.5 Q5.5,-6.5 1.5,-10.5 Z" fill="#C4E6BA" stroke="${st}" stroke-width="1.45"/>
              <circle cx="-5.5" cy="5.2" r="5.0" fill="#FF98AE" stroke="${st}" stroke-width="1.8"/>
              <circle cx="5.5" cy="5.2" r="5.0" fill="#FF98AE" stroke="${st}" stroke-width="1.8"/>
              <circle cx="-7.0" cy="3.5" r="1.2" fill="#FFFFFF" opacity="0.9"/>
              <circle cx="4.0" cy="3.5" r="1.2" fill="#FFFFFF" opacity="0.9"/>
            </g>`
        };
      }
    },

    "lemon-slice": {
      id: "lemon-slice",
      label: "元气小柠檬",
      pack: "fruit-garden",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="13" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-12)">
              <path d="M2,-7.5 Q7.5,-12.2 10.2,-7.5 Q6.5,-5.2 2,-7.5 Z" fill="#C4E6BA" stroke="${st}" stroke-width="1.45"/>
              <path d="M-12.2,0 C-10.2,-8.2 10.2,-8.2 12.2,0 C10.2,8.2 -10.2,8.2 -12.2,0 Z"
                    fill="#FFF099" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-3.6" cy="0.2" r="1.2" fill="${st}"/>
              <circle cx="3.6" cy="0.2" r="1.2" fill="${st}"/>
              <path d="M-1.5,2.2 Q0,3.6 1.5,2.2" fill="none" stroke="${st}" stroke-width="1.2"/>
            </g>`
        };
      }
    },

    "mochi-chick": {
      id: "mochi-chick",
      label: "呆萌小黄鸡团子",
      pack: "fruit-garden",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const chickPath = "M-13.5,6.8 C-15.8,2.5 -14.2,-6.5 -6.5,-8.8 C-3,-9.8 3,-9.8 6.5,-8.8 C14.2,-6.5 15.8,2.5 13.5,6.8 C10.2,9.2 -10.2,9.2 -13.5,6.8 Z";
        const beak = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.2" rx="2.1" ry="1.35" fill="#FFB26B" stroke="${st}" stroke-width="1.15"/>`;
        return {
          knockout: `<path d="${chickPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-0.8,-9.2 Q-2.2,-13.8 0.5,-14.2 M0.6,-9.2 Q2.4,-12.8 4.2,-12.2" fill="none" stroke="${st}" stroke-width="1.75"/>
              <path d="${chickPath}" fill="#FFF5C2" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-7.8" cy="2.4" r="3.0" fill="#FADCE4" opacity="0.82"/>
              <circle cx="7.8" cy="2.4" r="3.0" fill="#FADCE4" opacity="0.82"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 5.5, cy: 1.0, r: 1.5, color: st, strokeWidth: 1.55 })}
              ${beak}
            </g>`
        };
      }
    },

    "mochi-frog": {
      id: "mochi-frog",
      label: "软糯小青蛙团子",
      pack: "fruit-garden",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const frogPath = "M-14.2,6.8 C-16.2,3.2 -15.2,-2.2 -12.0,-5.5 C-13.5,-10.2 -8.2,-13.5 -4.2,-9.5 C-1.5,-10.0 1.5,-10.0 4.2,-9.5 C8.2,-13.5 13.5,-10.2 12.0,-5.5 C15.2,-2.2 16.2,3.2 14.2,6.8 C11,9.2 -11,9.2 -14.2,6.8 Z";
        const smile = c.eyeStyle === "blank" ? "" : `<path d="M-2.2,2.8 Q0,4.4 2.2,2.8" fill="none" stroke="${st}" stroke-width="1.4"/>`;
        return {
          knockout: `<path d="${frogPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${frogPath}" fill="#DDF2D2" stroke="${st}" stroke-width="1.9"/>
              <circle cx="-8.2" cy="2.4" r="3.0" fill="#FADCE4" opacity="0.82"/>
              <circle cx="8.2" cy="2.4" r="3.0" fill="#FADCE4" opacity="0.82"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 6.8, cy: -5.2, r: 1.65, color: st, strokeWidth: 1.55 })}
              ${smile}
            </g>`
        };
      }
    },

    // --- Pack 12: 夏夜祭典套 (Summer Matsuri Pack) ---
    "wind-chime": {
      id: "wind-chime",
      label: "玻璃小风铃",
      pack: "summer-matsuri",
      occludesEar: false,
      dx: 2,
      dy: 3,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#CDEAFF";
        const body = `<g><circle cx="0" cy="-4" r="9.5"/><rect x="-3.5" y="5" width="7" height="10" rx="2"/></g>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-13.5 L0,-11.2" stroke="${st}" stroke-width="1.6"/>
              <path d="M-8.2,-1.5 C-9.2,-9.5 -4.5,-11.8 0,-11.8 C4.5,-11.8 9.2,-9.5 8.2,-1.5 C6.5,0.6 -6.5,0.6 -8.2,-1.5 Z"
                    fill="#F2FAFF" stroke="${st}" stroke-width="1.75"/>
              <path d="M-6.8,-1.8 Q0,-4.2 6.8,-1.8 C5.5,0.2 -5.5,0.2 -6.8,-1.8 Z" fill="${tint}" opacity="0.72"/>
              <path d="M-4.6,-8.2 Q-2.8,-9.6 -1.2,-8.6" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.92"/>
              <line x1="0" y1="0.4" x2="0" y2="5.2" stroke="${st}" stroke-width="1.3"/>
              <circle cx="0" cy="2.6" r="1.6" fill="#FFE6A8" stroke="${st}" stroke-width="1.15"/>
              <path d="M-2.8,5.2 L2.8,5.2 L3.4,13.8 L0,12.2 L-3.4,13.8 Z" fill="#FFF2F6" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    "shaved-ice": {
      id: "shaved-ice",
      label: "草莓刨冰杯",
      pack: "summer-matsuri",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const syrup = c.accentPink || "#FFB8CA";
        const body = `<g><circle cx="0" cy="-2" r="10.5"/><rect x="-8" y="4" width="16" height="7" rx="3"/></g>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M6.5,-11.5 L2.5,-2.5" stroke="#E8C699" stroke-width="2.1"/>
              <path d="M-9.8,2.2 C-10.5,-5.2 -6.0,-10.5 0,-10.5 C6.0,-10.5 10.5,-5.2 9.8,2.2 Z"
                    fill="#FFFDFD" stroke="${st}" stroke-width="1.8"/>
              <path d="M-7.8,-4.2 C-5.8,-8.8 -2.5,-10.2 0,-10.2 C2.5,-10.2 5.8,-8.8 7.8,-4.2 C5.2,-2.2 2.8,-4.4 0,-2.4 C-2.8,-4.4 -5.2,-2.2 -7.8,-4.2 Z"
                    fill="${syrup}" opacity="0.9"/>
              <path d="M-9.6,2.2 L9.6,2.2 C8.8,7.2 5.2,9.2 0,9.2 C-5.2,9.2 -8.8,7.2 -9.6,2.2 Z"
                    fill="#DCF2FF" stroke="${st}" stroke-width="1.75"/>
              <path d="M-4.2,11.2 L4.2,11.2 M0,9.2 L0,11.2" stroke="${st}" stroke-width="1.7"/>
            </g>`
        };
      }
    },

    "paper-lantern": {
      id: "paper-lantern",
      label: "暖灯小提灯",
      pack: "summer-matsuri",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="10" ry="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <rect x="-4.5" y="-10.8" width="9" height="2.6" rx="1.2" fill="#7D6B68" stroke="${st}" stroke-width="1.4"/>
              <ellipse cx="0" cy="-0.5" rx="9.2" ry="8.4" fill="#FFE7C4" stroke="${st}" stroke-width="1.8"/>
              <path d="M-8.6,-3.2 Q0,-1.2 8.6,-3.2 M-8.8,2.2 Q0,4.2 8.8,2.2" fill="none" stroke="${st}" stroke-width="1.2" opacity="0.55"/>
              <ellipse cx="0" cy="-0.5" rx="4.2" ry="4.0" fill="#FFF9E6" opacity="0.72"/>
              <rect x="-4.0" y="7.5" width="8" height="2.4" rx="1.1" fill="#7D6B68" stroke="${st}" stroke-width="1.35"/>
              <path d="M0,10.0 L0,13.5 M-2.0,10.2 L-2.6,12.8 M2.0,10.2 L2.6,12.8" stroke="#F4A8B8" stroke-width="1.4"/>
            </g>`
        };
      }
    },

    "goldfish-scoop": {
      id: "goldfish-scoop",
      label: "金鱼小团子",
      pack: "summer-matsuri",
      occludesEar: false,
      dx: -2,
      dy: -1,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="13.5" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M5.5,0 C9.5,-5.5 13.8,-6.2 13.2,-1.2 C12.8,0 11.2,0.2 11.2,0.2 C11.2,0.2 13.2,1.2 12.6,5.2 C10.5,6.8 7.8,4.2 5.5,1.2 Z"
                    fill="#FFD1C7" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="-2.2" cy="0.5" rx="9.2" ry="7.4" fill="#FFB7A8" stroke="${st}" stroke-width="1.85"/>
              <ellipse cx="-1.5" cy="2.6" rx="5.8" ry="3.6" fill="#FFF7F2" opacity="0.72"/>
              <circle cx="-6.8" cy="2.2" r="2.2" fill="#FF93A8" opacity="0.5"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 3.4, cy: -0.6, r: 1.35, color: st, strokeWidth: 1.4 })}
              <circle cx="-13.2" cy="-5.2" r="1.5" fill="#DFF4FF" stroke="${st}" stroke-width="1.15"/>
              <circle cx="-11.0" cy="-8.6" r="1.0" fill="#DFF4FF" stroke="${st}" stroke-width="1.05"/>
            </g>`
        };
      }
    },

    "ramune-soda": {
      id: "ramune-soda",
      label: "波子汽水瓶",
      pack: "summer-matsuri",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-7" y="-12" width="14" height="24" rx="5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(10)">
              <rect x="-3.4" y="-12.5" width="6.8" height="3.0" rx="1.3" fill="#B8E4FF" stroke="${st}" stroke-width="1.5"/>
              <path d="M-3.0,-9.5 L-3.0,-5.5 C-6.2,-4.5 -6.8,-1.5 -5.2,0.2 C-6.8,1.8 -6.6,8.5 -5.2,10.5 C-3.2,11.6 3.2,11.6 5.2,10.5 C6.6,8.5 6.8,1.8 5.2,0.2 C6.8,-1.5 6.2,-4.5 3.0,-5.5 L3.0,-9.5 Z"
                    fill="#EBF8FF" stroke="${st}" stroke-width="1.75"/>
              <path d="M-5.2,2.5 Q0,1.2 5.2,2.5 L5.0,9.5 C3.0,10.6 -3.0,10.6 -5.0,9.5 Z" fill="#BCE6FF" opacity="0.82"/>
              <circle cx="0" cy="-2.2" r="2.1" fill="#FFFFFF" stroke="${st}" stroke-width="1.25"/>
              <circle cx="-2.0" cy="6.2" r="1.0" fill="#FFFFFF"/>
              <circle cx="2.2" cy="4.8" r="0.85" fill="#FFFFFF"/>
            </g>`
        };
      }
    },

    // --- Pack 13: 宇宙甜梦套 (Cosmic Dream Pack) ---
    "mini-ufo": {
      id: "mini-ufo",
      label: "甜甜圈飞碟",
      pack: "cosmic-dream",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="14.5" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-10)">
              <path d="M-5.5,4.2 L-8.5,11.5 L8.5,11.5 L5.5,4.2 Z" fill="#FFF3B8" opacity="0.45"/>
              <path d="M-6.8,-1.2 C-6.8,-8.8 6.8,-8.8 6.8,-1.2 Z" fill="#E8F6FF" stroke="${st}" stroke-width="1.75"/>
              <ellipse cx="0" cy="0.6" rx="13.5" ry="4.8" fill="${c.accentPink || "#E0D4FA"}" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-7.2" cy="0.8" r="1.4" fill="#FFF7C2"/>
              <circle cx="0" cy="1.6" r="1.4" fill="#FFF7C2"/>
              <circle cx="7.2" cy="0.8" r="1.4" fill="#FFF7C2"/>
            </g>`
        };
      }
    },

    "saturn-candy": {
      id: "saturn-candy",
      label: "糖果土星环",
      pack: "cosmic-dream",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const planet = c.accentPink || "#F5D0E6";
        const body = `<ellipse cx="0" cy="0" rx="15" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-18)">
              <circle cx="0" cy="0" r="7.8" fill="${planet}" stroke="${st}" stroke-width="1.8"/>
              <path d="M-14.5,0.8 C-14.5,4.6 14.5,4.6 14.5,0.8 C14.5,-1.2 10.8,-2.2 7.5,-2.2"
                    fill="none" stroke="#FFF4BE" stroke-width="3.2"/>
              <path d="M-14.5,0.8 C-14.5,4.6 14.5,4.6 14.5,0.8 C14.5,-1.0 11.2,-2.0 7.6,-2.2 M-7.6,-2.2 C-11.2,-2.0 -14.5,-1.0 -14.5,0.8"
                    fill="none" stroke="${st}" stroke-width="1.6"/>
              <circle cx="-3.0" cy="-2.8" r="1.4" fill="#FFFFFF" opacity="0.85"/>
              <circle cx="11.2" cy="-7.2" r="1.4" fill="#FFF3B8" stroke="${st}" stroke-width="1.0"/>
            </g>`
        };
      }
    },

    "sleepy-astronaut": {
      id: "sleepy-astronaut",
      label: "宇航员小团",
      pack: "cosmic-dream",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<circle cx="0" cy="0" r="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <line x1="0" y1="-11.5" x2="0" y2="-14.5" stroke="${st}" stroke-width="1.6"/>
              <circle cx="0" cy="-15.2" r="1.8" fill="#FFE6A3" stroke="${st}" stroke-width="1.3"/>
              <circle cx="0" cy="0" r="11.4" fill="#FFFDFD" stroke="${st}" stroke-width="1.85"/>
              <rect x="-8.2" y="-5.8" width="16.4" height="11.6" rx="5.8" fill="#E8EEFA" stroke="${st}" stroke-width="1.55"/>
              <circle cx="-5.0" cy="2.2" r="2.2" fill="#FADCE4" opacity="0.82"/>
              <circle cx="5.0" cy="2.2" r="2.2" fill="#FADCE4" opacity="0.82"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 4.0, cy: -0.2, r: 1.35, color: st, strokeWidth: 1.45 })}
            </g>`
        };
      }
    },

    "chubby-rocket": {
      id: "chubby-rocket",
      label: "胖胖小火箭",
      pack: "cosmic-dream",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const fin = c.accentPink || "#F9B8C9";
        const body = `<circle cx="0" cy="0" r="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(35)">
              <path d="M-5.8,3.2 L-10.2,8.5 L-5.2,7.8 Z M5.8,3.2 L10.2,8.5 L5.2,7.8 Z" fill="${fin}" stroke="${st}" stroke-width="1.55"/>
              <path d="M0,-12.5 C6.2,-8.2 7.2,1.2 5.2,7.8 L-5.2,7.8 C-7.2,1.2 -6.2,-8.2 0,-12.5 Z"
                    fill="#FFFDFD" stroke="${st}" stroke-width="1.85"/>
              <path d="M-4.6,-6.5 Q0,-5.0 4.6,-6.5 C3.4,-9.5 1.8,-11.2 0,-12.2 C-1.8,-11.2 -3.4,-9.5 -4.6,-6.5 Z" fill="${fin}" opacity="0.9"/>
              <circle cx="0" cy="-0.5" r="3.2" fill="#D4EEFC" stroke="${st}" stroke-width="1.5"/>
              <path d="M-2.8,8.5 Q0,13.5 2.8,8.5 Z" fill="#FFE699" stroke="${st}" stroke-width="1.35"/>
            </g>`
        };
      }
    },

    "shooting-comet": {
      id: "shooting-comet",
      label: "许愿流星尾",
      pack: "cosmic-dream",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.metallicSilver ? `url(#${c.silverGradId})` : c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="14" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-13.5,6.8 Q-6.5,2.5 -1.5,1.2" fill="none" stroke="${c.accentPink || "#F5C6D8"}" stroke-width="2.6"/>
              <path d="M-11.5,9.8 Q-4.5,6.2 0.2,4.5" fill="none" stroke="#D9ECFF" stroke-width="2.0"/>
              <path d="M5.2,-9.5 L7.2,-4.8 L12.2,-4.0 L8.5,-0.5 L9.4,4.6 L5.2,2.2 L1.0,4.6 L1.9,-0.5 L-1.8,-4.0 L3.2,-4.8 Z"
                    fill="#FFF2A8" stroke="${st}" stroke-width="1.7"/>
              <circle cx="-8.5" cy="-4.5" r="1.3" fill="#FFF2A8" stroke="${st}" stroke-width="1.0"/>
            </g>`
        };
      }
    },

    // --- Pack 14: 森林野餐套 (Forest Picnic Pack) ---
    "spotted-mushroom": {
      id: "spotted-mushroom",
      label: "波点小蘑菇",
      pack: "forest-picnic",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const cap = c.accentPink || "#F4A4A4";
        const body = `<circle cx="0" cy="0" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-5.2,1.2 L-5.8,8.5 C-5.8,10.5 5.8,10.5 5.8,8.5 L5.2,1.2 Z" fill="#FFF8EE" stroke="${st}" stroke-width="1.8"/>
              <path d="M-11.5,1.8 C-12.2,-7.5 -5.8,-11.2 0,-11.2 C5.8,-11.2 12.2,-7.5 11.5,1.8 C7.5,3.2 -7.5,3.2 -11.5,1.8 Z"
                    fill="${cap}" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-5.2" cy="-4.2" r="2.0" fill="#FFFDFD" opacity="0.92"/>
              <circle cx="4.8" cy="-5.2" r="1.8" fill="#FFFDFD" opacity="0.92"/>
              <circle cx="0.6" cy="-1.2" r="1.4" fill="#FFFDFD" opacity="0.92"/>
              <circle cx="-2.2" cy="5.6" r="1.05" fill="${st}"/>
              <circle cx="2.2" cy="5.6" r="1.05" fill="${st}"/>
            </g>`
        };
      }
    },

    "acorn-hat": {
      id: "acorn-hat",
      label: "贝雷帽橡果",
      pack: "forest-picnic",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(12)">
              <path d="M0,-11.8 Q2.2,-14.2 3.8,-13.2" fill="none" stroke="${st}" stroke-width="1.85"/>
              <path d="M-7.8,-1.2 C-8.2,6.2 -3.8,10.8 0,11.4 C3.8,10.8 8.2,6.2 7.8,-1.2 Z"
                    fill="#F3D9B8" stroke="${st}" stroke-width="1.8"/>
              <path d="M-9.6,-1.2 C-9.8,-8.2 -4.8,-11.2 0,-11.2 C4.8,-11.2 9.8,-8.2 9.6,-1.2 C5.8,0.4 -5.8,0.4 -9.6,-1.2 Z"
                    fill="#C9A283" stroke="${st}" stroke-width="1.8"/>
              <path d="M-5.2,-6.5 L-2.0,-3.2 M0,-7.5 L3.2,-3.2 M4.5,-6.5 L6.5,-3.8" stroke="#FFF4E6" stroke-width="1.15" opacity="0.7"/>
            </g>`
        };
      }
    },

    "clover-sprout": {
      id: "clover-sprout",
      label: "四叶幸运草",
      pack: "forest-picnic",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,1.5 Q2.5,8.5 5.8,11.5" fill="none" stroke="#85B382" stroke-width="1.85"/>
              <circle cx="-4.6" cy="-4.4" r="4.6" fill="#C9EBC0" stroke="${st}" stroke-width="1.7"/>
              <circle cx="4.6" cy="-4.4" r="4.6" fill="#C9EBC0" stroke="${st}" stroke-width="1.7"/>
              <circle cx="-4.6" cy="4.2" r="4.6" fill="#DDF5D6" stroke="${st}" stroke-width="1.7"/>
              <circle cx="4.6" cy="4.2" r="4.6" fill="#DDF5D6" stroke="${st}" stroke-width="1.7"/>
              <circle cx="0" cy="-0.1" r="2.0" fill="#FFF7C2" stroke="${st}" stroke-width="1.2"/>
            </g>`
        };
      }
    },

    "honey-jar": {
      id: "honey-jar",
      label: "小熊蜂蜜罐",
      pack: "forest-picnic",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="1" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <rect x="-6.2" y="-10.5" width="12.4" height="4.2" rx="2.0" fill="#FFF6E8" stroke="${st}" stroke-width="1.7"/>
              <path d="M-5.8,-6.2 C-9.8,-4.0 -10.5,4.2 -7.6,8.8 C-4.8,11.2 4.8,11.2 7.6,8.8 C10.5,4.2 9.8,-4.0 5.8,-6.2 Z"
                    fill="#FFE28A" stroke="${st}" stroke-width="1.85"/>
              <path d="M-6.2,-5.8 Q-3.2,-1.5 -1.0,-4.5 Q1.8,-0.5 4.2,-4.2 Q6.5,-2.2 6.8,-5.2"
                    fill="none" stroke="#FFFDF5" stroke-width="2.0" opacity="0.88"/>
              <rect x="-4.5" y="1.0" width="9.0" height="5.6" rx="2.2" fill="#FFFDF8" stroke="${st}" stroke-width="1.25"/>
              <circle cx="0" cy="3.8" r="1.4" fill="#F2B36B"/>
            </g>`
        };
      }
    },

    "mochi-hedgehog": {
      id: "mochi-hedgehog",
      label: "麻薯小刺猬",
      pack: "forest-picnic",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const quills = "M-13.8,5.8 C-16.2,1.5 -14.8,-5.2 -10.5,-7.8 C-8.2,-10.8 -3.5,-11.2 0,-9.8 C3.5,-11.2 8.2,-10.8 10.5,-7.8 C14.8,-5.2 16.2,1.5 13.8,5.8 C10.5,8.6 -10.5,8.6 -13.8,5.8 Z";
        const nose = c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.6" rx="1.6" ry="1.1" fill="${st}"/>`;
        return {
          knockout: `<path d="${quills}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${quills}" fill="#D6BEA8" stroke="${st}" stroke-width="1.9"/>
              <ellipse cx="0" cy="2.4" rx="9.6" ry="6.2" fill="#FFF8F0"/>
              <circle cx="-6.6" cy="3.2" r="2.6" fill="#FADCE4" opacity="0.82"/>
              <circle cx="6.6" cy="3.2" r="2.6" fill="#FADCE4" opacity="0.82"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 4.5, cy: 1.4, r: 1.4, color: st, strokeWidth: 1.5 })}
              ${nose}
            </g>`
        };
      }
    },

    // --- Pack 15: 复古游戏与音乐盒套 (Retro Play Pack) ---
    "mini-gamepad": {
      id: "mini-gamepad",
      label: "糖果小手柄",
      pack: "retro-play",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-14" y="-8.5" width="28" height="17" rx="8.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-7.5,-7.5 L7.5,-7.5 C12.8,-7.5 14.5,-1.5 13.2,4.8 C12.2,8.5 8.5,8.8 6.2,5.6 L4.5,3.8 L-4.5,3.8 L-6.2,5.6 C-8.5,8.8 -12.2,8.5 -13.2,4.8 C-14.5,-1.5 -12.8,-7.5 -7.5,-7.5 Z"
                    fill="#FFF7FB" stroke="${st}" stroke-width="1.8"/>
              <path d="M-8.5,-1.5 L-4.5,-1.5 M-6.5,-3.5 L-6.5,0.5" stroke="${st}" stroke-width="1.7"/>
              <circle cx="5.2" cy="-2.8" r="1.55" fill="#F8A8C0"/>
              <circle cx="8.2" cy="-0.4" r="1.55" fill="#B5DDF8"/>
            </g>`
        };
      }
    },

    "cassette-tape": {
      id: "cassette-tape",
      label: "复古磁带君",
      pack: "retro-play",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const label = c.accentPink || "#F9D6E2";
        const body = `<rect x="-13.5" y="-8.8" width="27" height="17.6" rx="3.8"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <rect x="-13.0" y="-8.2" width="26.0" height="16.4" rx="3.4" fill="#FFFDFB" stroke="${st}" stroke-width="1.8"/>
              <rect x="-10.2" y="-5.6" width="20.4" height="8.2" rx="1.8" fill="${label}" opacity="0.82"/>
              <circle cx="-4.8" cy="-1.5" r="2.3" fill="#FFFDFD" stroke="${st}" stroke-width="1.35"/>
              <circle cx="4.8" cy="-1.5" r="2.3" fill="#FFFDFD" stroke="${st}" stroke-width="1.35"/>
              <path d="M-5.5,8.2 L-4.0,4.8 L4.0,4.8 L5.5,8.2" fill="none" stroke="${st}" stroke-width="1.4"/>
            </g>`
        };
      }
    },

    "claw-capsule": {
      id: "claw-capsule",
      label: "扭蛋小胶囊",
      pack: "retro-play",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const bot = c.accentPink || "#F8C8DA";
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-14)">
              <circle cx="0" cy="0" r="10.2" fill="#FFFDFD" stroke="${st}" stroke-width="1.8"/>
              <path d="M-10.2,0 A10.2,10.2 0 0,0 10.2,0 Z" fill="${bot}" stroke="${st}" stroke-width="1.8"/>
              <path d="M0,-6.2 L1.4,-3.2 L4.6,-2.7 L2.3,-0.5 L2.8,2.6 L0,1.2 L-2.8,2.6 L-2.3,-0.5 L-4.6,-2.7 L-1.4,-3.2 Z"
                    fill="#FFE89E" stroke="${st}" stroke-width="1.25"/>
              <path d="M-5.8,-5.5 Q-3.8,-7.5 -1.5,-7.2" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.9"/>
            </g>`
        };
      }
    },

    "vinyl-record": {
      id: "vinyl-record",
      label: "迷你黑胶盘",
      pack: "retro-play",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const lbl = c.accentPink || "#FAD0DE";
        const body = `<circle cx="0" cy="0" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="0" cy="0" r="10.2" fill="#6D6373" stroke="${st}" stroke-width="1.75"/>
              <circle cx="0" cy="0" r="7.2" fill="none" stroke="#FFFFFF" stroke-width="0.9" opacity="0.35" stroke-dasharray="6 4"/>
              <circle cx="0" cy="0" r="4.2" fill="${lbl}" stroke="${st}" stroke-width="1.35"/>
              <circle cx="0" cy="0" r="1.2" fill="#FFFDFD"/>
            </g>`
        };
      }
    },

    "tamago-pet": {
      id: "tamago-pet",
      label: "电子宠物蛋",
      pack: "retro-play",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const shell = c.accentPink || "#D9EEFF";
        const body = `<ellipse cx="0" cy="0" rx="10" ry="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-11.5 C6.8,-11.5 10.2,-3.2 9.4,4.2 C8.6,9.8 4.8,11.5 0,11.5 C-4.8,11.5 -8.6,9.8 -9.4,4.2 C-10.2,-3.2 -6.8,-11.5 0,-11.5 Z"
                    fill="${shell}" stroke="${st}" stroke-width="1.8"/>
              <rect x="-5.4" y="-5.2" width="10.8" height="8.2" rx="2.0" fill="#F2FAE8" stroke="${st}" stroke-width="1.45"/>
              <circle cx="-1.8" cy="-1.2" r="1.0" fill="${st}"/>
              <circle cx="1.8" cy="-1.2" r="1.0" fill="${st}"/>
              <path d="M-1.2,0.8 Q0,1.8 1.2,0.8" fill="none" stroke="${st}" stroke-width="1.15"/>
              <circle cx="-3.6" cy="6.6" r="1.3" fill="#FFF2A8" stroke="${st}" stroke-width="1.0"/>
              <circle cx="0" cy="7.4" r="1.3" fill="#F8B4C8" stroke="${st}" stroke-width="1.0"/>
              <circle cx="3.6" cy="6.6" r="1.3" fill="#FFF2A8" stroke="${st}" stroke-width="1.0"/>
            </g>`
        };
      }
    },

    // --- Pack 16: 节日限定萌物套 (Festival Joy Pack — 10 Pastel Holiday Charms) ---
    "mini-xmas-tree": {
      id: "mini-xmas-tree",
      label: "奶油圣诞树",
      pack: "festival-joy",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<path d="M0,-13 L11,10 L-11,10 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <rect x="-2.4" y="8.2" width="4.8" height="4.2" rx="1.2" fill="#CFA686" stroke="${st}" stroke-width="1.5"/>
              <path d="M0,-9.8 C3.5,-6.2 7.5,-3.2 8.2,-1.2 C6.2,-1.0 5.2,-1.2 4.5,-1.2 C7.8,1.5 10.2,4.5 10.6,7.2 C6.5,9.0 -6.5,9.0 -10.6,7.2 C-10.2,4.5 -7.8,1.5 -4.5,-1.2 C-5.2,-1.2 -6.2,-1.0 -8.2,-1.2 C-7.5,-3.2 -3.5,-6.2 0,-9.8 Z"
                    fill="#BFE3BA" stroke="${st}" stroke-width="1.8"/>
              <path d="M0,-14.2 L1.2,-11.5 L4.0,-11.0 L2.0,-9.2 L2.5,-6.5 L0,-7.8 L-2.5,-6.5 L-2.0,-9.2 L-4.0,-11.0 L-1.2,-11.5 Z"
                    fill="#FFE68A" stroke="${st}" stroke-width="1.25"/>
              <circle cx="-3.5" cy="1.8" r="1.4" fill="#FFA8BA"/>
              <circle cx="3.2" cy="4.2" r="1.4" fill="#FFF0A6"/>
              <circle cx="0.2" cy="-2.2" r="1.2" fill="#FFFDFD"/>
            </g>`
        };
      }
    },

    "gingerbread-cookie": {
      id: "gingerbread-cookie",
      label: "姜饼小饼干",
      pack: "festival-joy",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-10.8 C4.6,-10.8 6.8,-7.4 5.8,-3.5 C9.2,-3.2 11.4,-1.2 10.4,1.4 C9.6,3.2 6.8,2.6 5.2,1.8 C5.6,4.8 7.6,8.2 6.2,10.4 C4.6,12.2 1.8,10.2 0,7.8 C-1.8,10.2 -4.6,12.2 -6.2,10.4 C-7.6,8.2 -5.6,4.8 -5.2,1.8 C-6.8,2.6 -9.6,3.2 -10.4,1.4 C-11.4,-1.2 -9.2,-3.2 -5.8,-3.5 C-6.8,-7.4 -4.6,-10.8 0,-10.8 Z"
                    fill="#E5B98E" stroke="${st}" stroke-width="1.8"/>
              <circle cx="-3.6" cy="-5.2" r="1.4" fill="#FADCE4" opacity="0.82"/>
              <circle cx="3.6" cy="-5.2" r="1.4" fill="#FADCE4" opacity="0.82"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 2.4, cy: -6.4, r: 1.15, color: st, strokeWidth: 1.3 })}
              ${c.eyeStyle === "blank" ? "" : `<path d="M-1.8,-3.8 Q0,-2.4 1.8,-3.8" fill="none" stroke="#FFFDFB" stroke-width="1.35"/>`}
              <circle cx="0" cy="1.2" r="1.3" fill="#FFA8BA"/>
              <circle cx="0" cy="4.4" r="1.3" fill="#C4E6BA"/>
            </g>`
        };
      }
    },

    "santa-hat-puff": {
      id: "santa-hat-puff",
      label: "绒球圣诞帽",
      pack: "festival-joy",
      occludesEar: false,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="13.5" ry="10.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-14)">
              <path d="M-9.8,4.2 C-9.2,-6.5 -1.5,-11.5 6.8,-7.8 C10.2,-6.2 11.5,-2.5 11.2,0.5 C8.5,-1.8 5.2,-2.5 2.5,-0.5 C5.8,0.8 8.5,2.5 9.8,4.2 Z"
                    fill="#F7A1AD" stroke="${st}" stroke-width="1.8"/>
              <rect x="-11.2" y="2.8" width="22.4" height="5.6" rx="2.8" fill="#FFFDFD" stroke="${st}" stroke-width="1.75"/>
              <circle cx="11.5" cy="0.2" r="3.2" fill="#FFFDFD" stroke="${st}" stroke-width="1.65"/>
            </g>`
        };
      }
    },

    "red-envelope-lucky": {
      id: "red-envelope-lucky",
      label: "福气小红包",
      pack: "festival-joy",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-10" y="-12" width="20" height="24" rx="4"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8)">
              <rect x="-8.8" y="-11.2" width="17.6" height="22.4" rx="3.6" fill="#F798A4" stroke="${st}" stroke-width="1.8"/>
              <path d="M-8.8,-5.2 Q0,1.2 8.8,-5.2" fill="none" stroke="#FFE599" stroke-width="1.8"/>
              <circle cx="0" cy="-1.2" r="3.4" fill="#FFE694" stroke="${st}" stroke-width="1.4"/>
              <rect x="-1.2" y="-2.4" width="2.4" height="2.4" rx="0.4" fill="#F798A4"/>
            </g>`
        };
      }
    },

    "mandarin-orange": {
      id: "mandarin-orange",
      label: "大吉小橘子",
      pack: "festival-joy",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="1" r="11"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-8.5 Q5.5,-13.5 9.8,-9.2 Q5.8,-6.2 0,-8.5 Z" fill="#BCE3B4" stroke="${st}" stroke-width="1.5"/>
              <path d="M0,-8.5 Q-4.5,-12.5 -7.5,-9.5 Q-4.2,-6.8 0,-8.5 Z" fill="#D2EFC8" stroke="${st}" stroke-width="1.45"/>
              <ellipse cx="0" cy="1.8" rx="10.2" ry="8.8" fill="#FFCA8C" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-4.2" cy="-1.2" r="1.3" fill="#FFFDF5" opacity="0.85"/>
              <circle cx="-3.5" cy="2.5" r="1.15" fill="${st}"/>
              <circle cx="3.5" cy="2.5" r="1.15" fill="${st}"/>
              <path d="M-1.4,4.4 Q0,5.6 1.4,4.4" fill="none" stroke="${st}" stroke-width="1.15"/>
            </g>`
        };
      }
    },

    "bunny-mooncake": {
      id: "bunny-mooncake",
      label: "兔兔小月饼",
      pack: "festival-joy",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-10.8 C2.4,-11.5 5.2,-10.2 6.2,-7.8 C8.8,-7.5 10.8,-5.2 10.4,-2.5 C11.8,-0.5 11.4,2.8 9.2,4.4 C9.5,7.2 7.2,9.8 4.4,9.6 C2.5,11.4 -2.5,11.4 -4.4,9.6 C-7.2,9.8 -9.5,7.2 -9.2,4.4 C-11.4,2.8 -11.8,-0.5 -10.4,-2.5 C-10.8,-5.2 -8.8,-7.5 -6.2,-7.8 C-5.2,-10.2 -2.4,-11.5 0,-10.8 Z"
                    fill="#F8D9A8" stroke="${st}" stroke-width="1.8"/>
              <circle cx="0" cy="0" r="6.8" fill="#FCE7C2" stroke="${st}" stroke-width="1.2" opacity="0.8"/>
              <path d="M-2.2,-1.2 L-3.2,-5.0 M2.2,-1.2 L3.2,-5.0" stroke="${st}" stroke-width="1.45"/>
              <ellipse cx="0" cy="1.8" rx="4.0" ry="3.0" fill="#FFF8EC" stroke="${st}" stroke-width="1.25"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "dots", cx: 1.6, cy: 1.6, r: 0.9, color: st, strokeWidth: 1.1 })}
            </g>`
        };
      }
    },

    "mochi-ghost": {
      id: "mochi-ghost",
      label: "软糯小幽灵",
      pack: "festival-joy",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const ghostPath = "M-10.5,8.2 C-11.5,1.5 -10.5,-9.8 0,-10.8 C10.5,-9.8 11.5,1.5 10.5,8.2 C8.5,10.2 5.8,8.8 4.2,7.2 C2.5,9.8 -2.5,9.8 -4.2,7.2 C-5.8,8.8 -8.5,10.2 -10.5,8.2 Z";
        return {
          knockout: `<path d="${ghostPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="${ghostPath}" fill="#FFFDFD" stroke="${st}" stroke-width="1.85"/>
              <circle cx="-5.8" cy="1.2" r="2.4" fill="#FADCE4" opacity="0.85"/>
              <circle cx="5.8" cy="1.2" r="2.4" fill="#FADCE4" opacity="0.85"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 4.0, cy: -1.0, r: 1.4, color: st, strokeWidth: 1.45 })}
              ${c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="2.0" rx="1.4" ry="1.8" fill="#F4A8BC"/>`}
            </g>`
        };
      }
    },

    "pastel-pumpkin": {
      id: "pastel-pumpkin",
      label: "奶呼呼小南瓜",
      pack: "festival-joy",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="1" rx="12.5" ry="10"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-7.5 Q1.8,-12.8 5.0,-11.5" fill="none" stroke="#85B382" stroke-width="2.1"/>
              <ellipse cx="-5.5" cy="1.5" rx="6.2" ry="8.0" fill="#FFCA99" stroke="${st}" stroke-width="1.75"/>
              <ellipse cx="5.5" cy="1.5" rx="6.2" ry="8.0" fill="#FFCA99" stroke="${st}" stroke-width="1.75"/>
              <ellipse cx="0" cy="1.5" rx="5.5" ry="8.4" fill="#FFD8B0" stroke="${st}" stroke-width="1.75"/>
              <circle cx="-3.2" cy="0.5" r="1.2" fill="${st}"/>
              <circle cx="3.2" cy="0.5" r="1.2" fill="${st}"/>
              <path d="M-2.2,3.2 Q0,4.8 2.2,3.2" fill="none" stroke="${st}" stroke-width="1.25"/>
            </g>`
        };
      }
    },

    "birthday-candle-cake": {
      id: "birthday-candle-cake",
      label: "许愿生日蛋糕",
      pack: "festival-joy",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const icing = c.accentPink || "#F9C6D6";
        const body = `<rect x="-11" y="-12" width="22" height="23" rx="5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-13.5 C2.2,-11.2 1.8,-8.8 0,-8.5 C-1.8,-8.8 -2.2,-11.2 0,-13.5 Z" fill="#FFE07A" stroke="${st}" stroke-width="1.2"/>
              <rect x="-1.6" y="-8.2" width="3.2" height="5.8" rx="1.0" fill="#FFFDFD" stroke="${st}" stroke-width="1.35"/>
              <rect x="-10.2" y="-2.5" width="20.4" height="12.2" rx="3.2" fill="#FFF6EA" stroke="${st}" stroke-width="1.8"/>
              <path d="M-10.2,-2.2 L10.2,-2.2 L10.2,2.5 Q6.8,5.2 3.4,2.5 Q0,5.2 -3.4,2.5 Q-6.8,5.2 -10.2,2.5 Z" fill="${icing}" stroke="${st}" stroke-width="1.55"/>
              <circle cx="-4.5" cy="6.2" r="1.2" fill="#FFA8BA"/>
              <circle cx="0" cy="6.6" r="1.2" fill="#FFE082"/>
              <circle cx="4.5" cy="6.2" r="1.2" fill="#B8E0FA"/>
            </g>`
        };
      }
    },

    "party-popper": {
      id: "party-popper",
      label: "彩带小礼花",
      pack: "festival-joy",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="0" r="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-9.5,9.5 L-2.5,-4.5 L5.5,3.5 Z" fill="#FFE8A8" stroke="${st}" stroke-width="1.8"/>
              <path d="M-6.2,3.0 L-1.2,7.0 M-3.8,-1.5 L2.0,3.8" stroke="#F8B0C4" stroke-width="1.5"/>
              <path d="M1.5,-5.5 Q5.5,-10.5 9.5,-7.5" fill="none" stroke="#F8A8C0" stroke-width="1.6"/>
              <path d="M5.5,-1.5 Q10.5,-3.2 11.2,1.5" fill="none" stroke="#A8D8FA" stroke-width="1.6"/>
              <circle cx="4.2" cy="-9.5" r="1.5" fill="#FFE082"/>
              <circle cx="9.8" cy="-3.8" r="1.4" fill="#F8A8C0"/>
              <circle cx="0.2" cy="-9.8" r="1.2" fill="#C4E6BA"/>
            </g>`
        };
      }
    },

    // --- Pack 4 Extension: 甜品烘焙套扩展 (8 More Sweet Bakery & Cake Charms) ---
    "strawberry-donut": {
      id: "strawberry-donut",
      label: "草莓甜甜圈",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const glaze = c.accentPink || "#F9B8CB";
        const body = `<circle cx="0" cy="0" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="0" cy="0" r="10.4" fill="#F5D9B5" stroke="${st}" stroke-width="1.85"/>
              <path d="M-9.6,-2.5 C-9.2,-8.2 -4.8,-10.4 0,-10.4 C4.8,-10.4 9.2,-8.2 9.6,-2.5 C7.5,0.5 5.2,-1.8 3.2,0.8 C1.2,2.8 -1.2,2.8 -3.2,0.8 C-5.2,-1.8 -7.5,0.5 -9.6,-2.5 Z"
                    fill="${glaze}" stroke="${st}" stroke-width="1.45"/>
              <circle cx="0" cy="0" r="3.4" fill="#FFFDFB" stroke="${st}" stroke-width="1.65"/>
              <line x1="-5.2" y1="-5.5" x2="-3.5" y2="-4.5" stroke="#FFFDFD" stroke-width="1.5"/>
              <line x1="4.2" y1="-6.2" x2="5.6" y2="-4.8" stroke="#FFF29C" stroke-width="1.5"/>
              <line x1="0.2" y1="-7.2" x2="1.6" y2="-6.4" stroke="#BFE8FF" stroke-width="1.5"/>
            </g>`
        };
      }
    },

    "mini-croissant": {
      id: "mini-croissant",
      label: "酥脆小可颂",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="13.5" ry="8.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-10)">
              <path d="M-12.5,3.2 C-11.5,-5.8 -4.8,-8.2 0,-8.2 C4.8,-8.2 11.5,-5.8 12.5,3.2 C9.8,6.2 6.8,4.2 5.2,2.5 C2.2,4.5 -2.2,4.5 -5.2,2.5 C-6.8,4.2 -9.8,6.2 -12.5,3.2 Z"
                    fill="#F7D29C" stroke="${st}" stroke-width="1.85"/>
              <path d="M-5.2,-6.5 Q-3.5,-1.5 -5.0,2.5 M5.2,-6.5 Q3.5,-1.5 5.0,2.5" fill="none" stroke="${st}" stroke-width="1.45" opacity="0.75"/>
              <path d="M-2.0,-5.0 Q0,-6.2 2.0,-5.0" fill="none" stroke="#FFF8EB" stroke-width="1.5" opacity="0.88"/>
            </g>`
        };
      }
    },

    "cupcake-swirl": {
      id: "cupcake-swirl",
      label: "裱花纸杯蛋糕",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const cream = c.accentPink || "#FCD0DE";
        const body = `<circle cx="0" cy="0" r="11.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-8.2,1.2 L8.2,1.2 L6.5,10.2 C4.2,11.2 -4.2,11.2 -6.5,10.2 Z" fill="#FFECC8" stroke="${st}" stroke-width="1.75"/>
              <path d="M-3.5,1.6 L-2.8,9.8 M0,1.6 L0,10.2 M3.5,1.6 L2.8,9.8" stroke="${st}" stroke-width="1.15" opacity="0.45"/>
              <path d="M-9.6,1.2 C-10.2,-3.2 -6.8,-5.5 -4.2,-5.8 C-5.5,-9.2 -1.2,-11.5 1.8,-9.2 C4.8,-9.5 7.2,-6.5 5.8,-4.5 C8.5,-3.8 10.2,-1.5 9.6,1.2 Z"
                    fill="${cream}" stroke="${st}" stroke-width="1.8"/>
              <circle cx="0.2" cy="-10.2" r="2.2" fill="#FF92A8" stroke="${st}" stroke-width="1.35"/>
            </g>`
        };
      }
    },

    "icecream-cone": {
      id: "icecream-cone",
      label: "双球冰淇淋",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const scoop = c.accentPink || "#FBC8D8";
        const body = `<ellipse cx="0" cy="0" rx="9.5" ry="13"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(10)">
              <path d="M-6.2,0.5 L6.2,0.5 L0,12.8 Z" fill="#F2CFA0" stroke="${st}" stroke-width="1.75"/>
              <path d="M-3.2,2.5 L2.5,6.8 M2.8,2.5 L-2.2,7.2" stroke="${st}" stroke-width="1.1" opacity="0.5"/>
              <circle cx="0" cy="-2.2" r="6.8" fill="#FFFDF5" stroke="${st}" stroke-width="1.75"/>
              <circle cx="0" cy="-7.8" r="5.6" fill="${scoop}" stroke="${st}" stroke-width="1.75"/>
              <circle cx="-2.0" cy="-9.2" r="1.2" fill="#FFFFFF" opacity="0.88"/>
            </g>`
        };
      }
    },

    "swiss-roll": {
      id: "swiss-roll",
      label: "奶油瑞士卷",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const sponge = c.accentPink || "#FCD6E2";
        const body = `<ellipse cx="0" cy="0" rx="12" ry="10.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <ellipse cx="0" cy="1.2" rx="10.8" ry="8.8" fill="${sponge}" stroke="${st}" stroke-width="1.85"/>
              <ellipse cx="0" cy="1.2" rx="7.6" ry="5.8" fill="#FFFDFB"/>
              <path d="M-5.5,1.2 C-5.5,-2.5 5.5,-2.5 5.5,1.2 C5.5,4.2 -2.8,4.2 -2.8,1.2 C-2.8,-0.5 2.0,-0.5 2.0,1.2"
                    fill="none" stroke="${st}" stroke-width="1.5" opacity="0.78"/>
              <circle cx="0" cy="-8.2" r="2.8" fill="#FF98AE" stroke="${st}" stroke-width="1.4"/>
              <path d="M1.2,-10.2 Q4.2,-11.8 5.2,-9.5" fill="none" stroke="#85B382" stroke-width="1.4"/>
            </g>`
        };
      }
    },

    "pancake-stack": {
      id: "pancake-stack",
      label: "松饼淋蜂蜜",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="1" rx="13" ry="9.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <ellipse cx="0" cy="5.5" rx="11.5" ry="4.4" fill="#F2C894" stroke="${st}" stroke-width="1.8"/>
              <ellipse cx="0" cy="0.8" rx="11.2" ry="4.4" fill="#F8D9A8" stroke="${st}" stroke-width="1.8"/>
              <path d="M-6.5,-0.5 Q-2.2,4.2 1.2,0.5 Q4.2,5.2 6.8,0.2" fill="none" stroke="#FFE082" stroke-width="2.2"/>
              <rect x="-3.4" y="-5.2" width="6.8" height="4.4" rx="1.2" fill="#FFF3A8" stroke="${st}" stroke-width="1.45"/>
            </g>`
        };
      }
    },

    "matcha-parfait": {
      id: "matcha-parfait",
      label: "抹茶芭菲杯",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<ellipse cx="0" cy="0" rx="10" ry="13"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M4.8,-12.5 L1.5,-3.5" stroke="#DFB182" stroke-width="2.0"/>
              <path d="M-7.8,-2.2 C-7.5,-8.5 7.5,-8.5 7.8,-2.2 Z" fill="#FFFDFD" stroke="${st}" stroke-width="1.75"/>
              <path d="M-8.2,-2.2 L8.2,-2.2 C7.2,5.5 4.2,8.2 0,8.2 C-4.2,8.2 -7.2,5.5 -8.2,-2.2 Z" fill="#D5ECC8" stroke="${st}" stroke-width="1.8"/>
              <path d="M-6.8,1.8 L6.8,1.8 C5.6,6.2 3.2,8.0 0,8.0 C-3.2,8.0 -5.6,6.2 -6.8,1.8 Z" fill="#FFF8EC" opacity="0.85"/>
              <path d="M0,8.2 L0,11.8 M-4.5,11.8 L4.5,11.8" stroke="${st}" stroke-width="1.75"/>
              <circle cx="-2.2" cy="-5.8" r="1.8" fill="#FF98AE"/>
            </g>`
        };
      }
    },

    "mochi-dango-stick": {
      id: "mochi-dango-stick",
      label: "三色花见团子",
      pack: "sweet-bakery",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<rect x="-6.5" y="-14" width="13" height="28" rx="6" transform="rotate(28)"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(28)">
              <line x1="0" y1="-11" x2="0" y2="14.5" stroke="#CFA684" stroke-width="2.0"/>
              <circle cx="0" cy="-7.2" r="4.6" fill="#FBCAD8" stroke="${st}" stroke-width="1.7"/>
              <circle cx="0" cy="0.2" r="4.6" fill="#FFFDFB" stroke="${st}" stroke-width="1.7"/>
              <circle cx="0" cy="7.6" r="4.6" fill="#C9E6BE" stroke="${st}" stroke-width="1.7"/>
              <circle cx="-1.6" cy="-8.4" r="1.0" fill="#FFFFFF" opacity="0.85"/>
              <circle cx="-1.6" cy="6.4" r="1.0" fill="#FFFFFF" opacity="0.85"/>
            </g>`
        };
      }
    },

    // --- Pack 17: 梦幻游乐园套 (Amusement Park Pack — 8 Pastel Carnival Charms) ---
    "ferris-wheel": {
      id: "ferris-wheel",
      label: "奶油摩天轮",
      pack: "amusement-park",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="-1" r="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-5.5,11.2 L0,-1.5 L5.5,11.2 M-7.2,11.2 L7.2,11.2" fill="none" stroke="${st}" stroke-width="1.75"/>
              <circle cx="0" cy="-1.5" r="9.4" fill="#FFFDFB" fill-opacity="0.72" stroke="${st}" stroke-width="1.75"/>
              <path d="M0,-10.9 L0,7.9 M-9.4,-1.5 L9.4,-1.5 M-6.6,-8.1 L6.6,5.1 M6.6,-8.1 L-6.6,5.1" stroke="${st}" stroke-width="1.05" opacity="0.45"/>
              <circle cx="0" cy="-10.8" r="2.2" fill="#F9B8CB" stroke="${st}" stroke-width="1.2"/>
              <circle cx="9.2" cy="-1.5" r="2.2" fill="#FFE699" stroke="${st}" stroke-width="1.2"/>
              <circle cx="-9.2" cy="-1.5" r="2.2" fill="#BFE4FF" stroke="${st}" stroke-width="1.2"/>
              <circle cx="6.6" cy="-8.1" r="2.0" fill="#D2EFC8" stroke="${st}" stroke-width="1.2"/>
              <circle cx="-6.6" cy="-8.1" r="2.0" fill="#E3D2FA" stroke="${st}" stroke-width="1.2"/>
              <circle cx="0" cy="-1.5" r="2.2" fill="#FFF2A8" stroke="${st}" stroke-width="1.25"/>
            </g>`
        };
      }
    },

    "carousel-horse": {
      id: "carousel-horse",
      label: "旋转木马小马",
      pack: "amusement-park",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const saddle = c.accentPink || "#F9B8CB";
        const body = `<ellipse cx="0" cy="0" rx="13" ry="12"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <line x1="0.5" y1="-12.5" x2="0.5" y2="12.5" stroke="#E5C07B" stroke-width="2.1"/>
              <path d="M-9.5,-3.2 C-11.2,-6.5 -8.5,-10.2 -5.2,-9.5 C-3.2,-9.0 -2.5,-6.5 -2.2,-4.2 C1.5,-4.5 6.8,-4.0 8.5,-0.5 C10.8,-1.5 12.2,0.5 11.2,3.2 C10.2,5.0 8.2,4.2 7.5,2.5 C7.5,5.2 8.2,7.8 6.5,8.6 C5.0,9.2 4.0,6.5 3.8,4.2 L-3.2,4.2 C-3.8,6.8 -5.2,9.2 -6.8,8.5 C-8.2,7.8 -7.2,5.0 -6.5,2.8 C-9.2,2.2 -11.5,-0.2 -9.5,-3.2 Z"
                    fill="#FFFDFB" stroke="${st}" stroke-width="1.75"/>
              <path d="M-2.2,-3.8 C0.5,-1.2 3.2,-1.2 5.2,-3.5 C4.8,0.2 -1.2,0.5 -2.2,-3.8 Z" fill="${saddle}" stroke="${st}" stroke-width="1.2"/>
              <circle cx="-6.8" cy="-6.2" r="1.1" fill="${st}"/>
              <circle cx="-8.0" cy="-4.5" r="1.3" fill="#FADCE4" opacity="0.85"/>
            </g>`
        };
      }
    },

    "cotton-candy": {
      id: "cotton-candy",
      label: "云朵棉花糖",
      pack: "amusement-park",
      occludesEar: false,
      dx: 2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const puff = c.accentPink || "#FCD0E2";
        const body = `<ellipse cx="0" cy="-2" rx="11.5" ry="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-12)">
              <path d="M-2.2,4.5 L2.2,4.5 L0.8,13.5 L-0.8,13.5 Z" fill="#FFF6EA" stroke="${st}" stroke-width="1.6"/>
              <path d="M-8.2,3.2 C-11.8,0.5 -10.8,-5.5 -6.8,-7.2 C-6.2,-11.5 0.5,-12.8 4.2,-9.5 C8.8,-10.5 12.2,-5.2 9.5,-0.8 C10.8,3.2 6.8,6.2 2.8,4.8 C0.5,6.2 -5.5,6.0 -8.2,3.2 Z"
                    fill="${puff}" stroke="${st}" stroke-width="1.8"/>
              <path d="M-5.5,-3.5 Q0,-6.2 5.5,-3.2" fill="none" stroke="#DFF2FF" stroke-width="2.4" opacity="0.75"/>
              <circle cx="-3.5" cy="-6.8" r="1.2" fill="#FFFFFF" opacity="0.88"/>
            </g>`
        };
      }
    },

    "balloon-bunch": {
      id: "balloon-bunch",
      label: "马卡龙气球束",
      pack: "amusement-park",
      occludesEar: false,
      dx: -2,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const body = `<circle cx="0" cy="-2" r="12.5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M-4.5,3.5 Q-3.2,8.5 0,12.8 M0,2.5 Q0.5,8.0 0,12.8 M4.8,3.5 Q3.2,8.5 0,12.8" fill="none" stroke="${st}" stroke-width="1.25" opacity="0.75"/>
              <ellipse cx="-5.5" cy="-2.2" rx="5.2" ry="6.2" fill="#C9E9FF" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="5.5" cy="-2.2" rx="5.2" ry="6.2" fill="#FFF0A8" stroke="${st}" stroke-width="1.65"/>
              <ellipse cx="0" cy="-4.8" rx="5.6" ry="6.6" fill="#FBC4D6" stroke="${st}" stroke-width="1.75"/>
              <path d="M-2.2,-7.8 Q-1.2,-9.2 0.2,-8.8" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.9"/>
            </g>`
        };
      }
    },

    "popcorn-bucket": {
      id: "popcorn-bucket",
      label: "条纹爆米花桶",
      pack: "amusement-park",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const stripe = c.accentPink || "#F9B8CB";
        const body = `<rect x="-10" y="-12" width="20" height="24" rx="5"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <circle cx="-5.5" cy="-5.2" r="3.6" fill="#FFF6C8" stroke="${st}" stroke-width="1.6"/>
              <circle cx="0.2" cy="-7.2" r="4.0" fill="#FFFBE0" stroke="${st}" stroke-width="1.6"/>
              <circle cx="5.5" cy="-4.8" r="3.6" fill="#FFF3B8" stroke="${st}" stroke-width="1.6"/>
              <path d="M-8.5,-2.5 L8.5,-2.5 L6.5,10.5 C4.2,11.4 -4.2,11.4 -6.5,10.5 Z" fill="#FFFDFD" stroke="${st}" stroke-width="1.8"/>
              <path d="M-4.2,-2.2 L-3.2,10.5 M0,-2.2 L0,10.8 M4.2,-2.2 L3.2,10.5" stroke="${stripe}" stroke-width="2.4"/>
              <path d="M-8.5,-2.5 L8.5,-2.5 L6.5,10.5 C4.2,11.4 -4.2,11.4 -6.5,10.5 Z" fill="none" stroke="${st}" stroke-width="1.8"/>
            </g>`
        };
      }
    },

    "park-ticket": {
      id: "park-ticket",
      label: "游乐园入场券",
      pack: "amusement-park",
      occludesEar: false,
      dx: -2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const tint = c.accentPink || "#FFE8B8";
        const body = `<rect x="-13.5" y="-8" width="27" height="16" rx="3" transform="rotate(-14)"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round" transform="rotate(-14)">
              <path d="M-12.5,-6.8 L12.5,-6.8 L12.5,-2.5 A2.5,2.5 0 0,0 12.5,2.5 L12.5,6.8 L-12.5,6.8 L-12.5,2.5 A2.5,2.5 0 0,0 -12.5,-2.5 Z"
                    fill="${tint}" stroke="${st}" stroke-width="1.75"/>
              <line x1="4.8" y1="-6.2" x2="4.8" y2="6.2" stroke="${st}" stroke-width="1.2" stroke-dasharray="2.0 2.0" opacity="0.6"/>
              <path d="M-3.5,-3.8 L-2.4,-1.4 L0.2,-1.0 L-1.7,0.8 L-1.2,3.4 L-3.5,2.1 L-5.8,3.4 L-5.3,0.8 L-7.2,-1.0 L-4.6,-1.4 Z"
                    fill="#FFFDFB" stroke="${st}" stroke-width="1.2"/>
            </g>`
        };
      }
    },

    "circus-tent": {
      id: "circus-tent",
      label: "条纹小帐篷",
      pack: "amusement-park",
      occludesEar: false,
      dx: 2,
      dy: -2,
      render(c) {
        const st = c.strokeMain;
        const stripe = c.accentPink || "#F9B8CB";
        const body = `<path d="M0,-13 L12,10 L-12,10 Z"/>`;
        return {
          knockout: body,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,-13.5 L0,-8.5 M0,-13.2 L4.8,-11.5 L0,-9.8 Z" fill="#FFE694" stroke="${st}" stroke-width="1.35"/>
              <path d="M-9.5,0.5 L9.5,0.5 L10.2,10.2 L-10.2,10.2 Z" fill="#FFFDFB" stroke="${st}" stroke-width="1.75"/>
              <path d="M-3.4,10.2 L-3.4,4.2 C-3.4,1.8 3.4,1.8 3.4,4.2 L3.4,10.2 Z" fill="#FFECC4" stroke="${st}" stroke-width="1.45"/>
              <path d="M0,-8.5 C4.2,-4.2 8.2,-1.5 11.2,0.5 C8.5,2.6 5.5,2.6 3.5,0.8 C1.5,2.8 -1.5,2.8 -3.5,0.8 C-5.5,2.6 -8.5,2.6 -11.2,0.5 C-8.2,-1.5 -4.2,-4.2 0,-8.5 Z"
                    fill="${stripe}" stroke="${st}" stroke-width="1.8"/>
              <path d="M0,-8.2 L-3.5,0.8 M0,-8.2 L3.5,0.8" stroke="#FFFDFD" stroke-width="1.6" opacity="0.85"/>
            </g>`
        };
      }
    },

    "clown-bear-balloon": {
      id: "clown-bear-balloon",
      label: "小熊气球团",
      pack: "amusement-park",
      occludesEar: true,
      dx: 3,
      dy: 2,
      render(c) {
        const st = c.strokeMain;
        const fill = c.accentPink || "#FCE0C5";
        const bearPath = "M-9.8,3.2 C-11.5,-1.5 -10.5,-6.2 -7.8,-8.2 C-9.8,-11.2 -6.2,-14.2 -3.6,-10.8 C-1.5,-11.4 1.5,-11.4 3.6,-10.8 C6.2,-14.2 9.8,-11.2 7.8,-8.2 C10.5,-6.2 11.5,-1.5 9.8,3.2 C7.8,6.8 -7.8,6.8 -9.8,3.2 Z";
        return {
          knockout: `<path d="${bearPath}"/>`,
          art: `
            <g stroke-linecap="round" stroke-linejoin="round">
              <path d="M0,6.8 Q-2.2,10.5 1.2,13.8" fill="none" stroke="${st}" stroke-width="1.4"/>
              <path d="${bearPath}" fill="${fill}" stroke="${st}" stroke-width="1.8"/>
              <path d="M-6.2,-6.5 Q-4.5,-8.2 -2.5,-7.6" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.88"/>
              <circle cx="-5.4" cy="0.6" r="2.2" fill="#FADCE4" opacity="0.85"/>
              <circle cx="5.4" cy="0.6" r="2.2" fill="#FADCE4" opacity="0.85"/>
              ${renderMochiEyes({ mode: c.eyeStyle, defaultMode: "wink-left", cx: 4.0, cy: -1.4, r: 1.35, color: st, strokeWidth: 1.45 })}
              ${c.eyeStyle === "blank" ? "" : `<ellipse cx="0" cy="0.8" rx="1.4" ry="1.0" fill="${st}"/>`}
            </g>`
        };
      }
    }
  };
  /* END CHARMS */

  // ============================================================================
  // 2. CURATED STARTER PRESETS
  // ============================================================================
  /* START PRESETS */
  const PRESETS = [
    {
      version: 1,
      id: "pink-brown-star-cat",
      name: "粉棕星星猫",
      pack: "mochi-kitty",
      silhouette: {
        shape: "cat",
        cornerRadius: 16,
        curvature: 0.08,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#FADCE4",
        whiskers: true,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "blush",
        color: "#FFF3F6",
        secondaryColor: "#FFE3EC",
        opacity: 0.94
      },
      border: {
        enabled: true,
        color: "#A89B9E",
        secondaryColor: "#DFB8C4",
        opacity: 0.95,
        width: 2.3,
        continuity: "breathing",
        doubleLine: false,
        wobble: 0.12
      },
      text: { color: "#6E5D63", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "none",
        topRight: "none",
        bottomLeft: "twin-stars",
        bottomRight: "mochi-wink-cat",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "mochi-kitty-fish",
      name: "粉萌喵吃鱼",
      pack: "mochi-kitty",
      silhouette: {
        shape: "cat",
        cornerRadius: 17,
        curvature: 0.1,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#F9D6E2",
        whiskers: true,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "blush",
        color: "#FFF4F7",
        secondaryColor: "#FDE0EA",
        opacity: 0.95
      },
      border: {
        enabled: true,
        color: "#C8A6B2",
        secondaryColor: "#E8C3D0",
        opacity: 0.95,
        width: 2.2,
        continuity: "breathing",
        doubleLine: false,
        wobble: 0.15
      },
      text: { color: "#785E68", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "sleeping-kitty",
        topRight: "ribbon-ear",
        bottomLeft: "kaomoji-puff",
        bottomRight: "mini-fish",
        accentScatter: "paws"
      }
    },
    {
      version: 1,
      id: "pure-complete-cat",
      name: "清透极简纯猫框（零挂件完整态）",
      pack: "mochi-kitty",
      silhouette: {
        shape: "cat",
        cornerRadius: 16,
        curvature: 0.06,
        earSize: 14,
        innerEar: true,
        innerEarColor: "#FADCE4",
        whiskers: true,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "solid",
        color: "#FFF9FB",
        secondaryColor: "#FFE8F0",
        opacity: 0.88
      },
      border: {
        enabled: true,
        color: "#B49CA5",
        secondaryColor: "#D8BDC7",
        opacity: 1.0,
        width: 2.1,
        continuity: "solid",
        doubleLine: false,
        wobble: 0.08
      },
      text: { color: "#5E4E54", padding: { top: 12, bottom: 12, leading: 17, trailing: 17 } },
      charms: {
        topLeft: "none",
        topRight: "none",
        bottomLeft: "none",
        bottomRight: "none",
        accentScatter: "none"
      }
    },
    {
      version: 1,
      id: "cloud-wing-chime",
      name: "晴云羽翼风铃",
      pack: "cloud-critters",
      silhouette: {
        shape: "rounded",
        cornerRadius: 18,
        curvature: 0.11,
        earSize: 13,
        innerEar: false,
        innerEarColor: "#DDF0FF",
        whiskers: false,
        tail: "soft"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#F5FAFF",
        secondaryColor: "#E1EFFF",
        opacity: 0.94
      },
      border: {
        enabled: true,
        color: "#9DB9D8",
        secondaryColor: "#C3D8F0",
        opacity: 0.95,
        width: 2.0,
        continuity: "solid",
        doubleLine: false,
        wobble: 0.1
      },
      text: { color: "#435970", padding: { top: 12, bottom: 12, leading: 17, trailing: 17 } },
      charms: {
        topLeft: "angel-wing",
        topRight: "rainy-cloud",
        bottomLeft: "wind-chime",
        bottomRight: "clover-blossom",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "starry-drop-bunny",
      name: "晚安吊星软兔",
      pack: "cloud-critters",
      silhouette: {
        shape: "bunny",
        cornerRadius: 16,
        curvature: 0.08,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#EDE4FF",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "blush",
        color: "#F8F5FF",
        secondaryColor: "#EAE2FF",
        opacity: 0.93
      },
      border: {
        enabled: true,
        color: "#8E80B8",
        secondaryColor: "#B7ACE0",
        opacity: 0.96,
        width: 2.1,
        continuity: "dashed",
        doubleLine: false,
        wobble: 0.1
      },
      text: { color: "#4D436B", padding: { top: 13, bottom: 13, leading: 17, trailing: 17 } },
      charms: {
        topLeft: "none",
        topRight: "hanging-star",
        bottomLeft: "clover-blossom",
        bottomRight: "none",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "moonlit-parchment",
      name: "星图手稿 · 暖米星笺",
      pack: "moonlit-ink",
      silhouette: {
        shape: "manuscript",
        cornerRadius: 10,
        curvature: 0.02,
        earSize: 12,
        innerEar: false,
        innerEarColor: "#EAE4D7",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "paper",
        color: "#F4F1EA",
        secondaryColor: "#ECE6DA",
        opacity: 0.96
      },
      border: {
        enabled: true,
        color: "#474F4A",
        secondaryColor: "#8C704D",
        opacity: 0.9,
        width: 1.15,
        continuity: "ink-broken",
        doubleLine: true,
        wobble: 0.05
      },
      text: { color: "#3D4440", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "crescent-orbit",
        topRight: "none",
        bottomLeft: "none",
        bottomRight: "astrolabe-corner",
        accentScatter: "stardust"
      }
    },
    {
      version: 1,
      id: "moonlit-nocturne",
      name: "星图手稿 · 墨蓝夜航",
      pack: "moonlit-ink",
      silhouette: {
        shape: "manuscript",
        cornerRadius: 10,
        curvature: 0.02,
        earSize: 12,
        innerEar: false,
        innerEarColor: "#1D2432",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#0F1521",
        secondaryColor: "#182032",
        opacity: 0.94
      },
      border: {
        enabled: true,
        color: "#D1D6D9",
        secondaryColor: "#CCB087",
        opacity: 0.88,
        width: 1.1,
        continuity: "ink-broken",
        doubleLine: true,
        wobble: 0.05
      },
      text: { color: "#E8E1CA", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "none",
        topRight: "brass-telescope",
        bottomLeft: "mini-harp",
        bottomRight: "none",
        accentScatter: "stardust"
      }
    },
    // --- Borderless (无边框 + 底色 + 四角装饰) Featured Presets ---
    {
      version: 1,
      id: "peach-jelly-borderless",
      name: "无边框 · 蜜桃果冻猫团",
      pack: "mochi-kitty",
      silhouette: {
        shape: "cat",
        cornerRadius: 18,
        curvature: 0.11,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#FFC8D6",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#FFEAF0",
        secondaryColor: "#FFD4E2",
        opacity: 0.95,
        softShadow: true
      },
      border: {
        enabled: false,
        color: "#C48B9B",
        secondaryColor: "#E6B5C3",
        opacity: 0.95,
        width: 2.0,
        continuity: "solid",
        doubleLine: false,
        wobble: 0
      },
      text: { color: "#734E59", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "sleeping-kitty",
        topRight: "ribbon-ear",
        bottomLeft: "juicy-strawberry",
        bottomRight: "paw-beans",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "mint-cloud-borderless",
      name: "无边框 · 海盐薄荷软云",
      pack: "cloud-critters",
      silhouette: {
        shape: "cloud",
        cornerRadius: 18,
        curvature: 0.1,
        earSize: 14,
        innerEar: false,
        innerEarColor: "#D6F2FF",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#EAF8FF",
        secondaryColor: "#D5F0FA",
        opacity: 0.94,
        softShadow: true
      },
      border: {
        enabled: false,
        color: "#739AB2",
        secondaryColor: "#9DC4DC",
        opacity: 0.95,
        width: 1.9,
        continuity: "solid",
        doubleLine: false,
        wobble: 0
      },
      text: { color: "#36576B", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "angel-wing",
        topRight: "bubble-shell",
        bottomLeft: "wind-chime",
        bottomRight: "clover-blossom",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "taro-bunny-borderless",
      name: "无边框 · 香芋晚安兔团",
      pack: "cloud-critters",
      silhouette: {
        shape: "bunny",
        cornerRadius: 18,
        curvature: 0.1,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#DFD0FA",
        whiskers: false,
        tail: "soft"
      },
      fill: {
        enabled: true,
        style: "blush",
        color: "#F3EEFF",
        secondaryColor: "#E3D7FD",
        opacity: 0.95,
        softShadow: true
      },
      border: {
        enabled: false,
        color: "#8876B2",
        secondaryColor: "#B3A3DA",
        opacity: 0.95,
        width: 2.0,
        continuity: "solid",
        doubleLine: false,
        wobble: 0
      },
      text: { color: "#4D3E70", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "crescent-pillow",
        topRight: "hanging-star",
        bottomLeft: "kaomoji-puff",
        bottomRight: "twin-stars",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "velvet-night-borderless",
      name: "无边框 · 夜航四角星器",
      pack: "moonlit-ink",
      silhouette: {
        shape: "manuscript",
        cornerRadius: 12,
        curvature: 0.03,
        earSize: 12,
        innerEar: false,
        innerEarColor: "#1D2432",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#141C2B",
        secondaryColor: "#1E293F",
        opacity: 0.92,
        softShadow: true
      },
      border: {
        enabled: false,
        color: "#CFD5DC",
        secondaryColor: "#CCB087",
        opacity: 0.9,
        width: 1.1,
        continuity: "ink-broken",
        doubleLine: false,
        wobble: 0
      },
      text: { color: "#EAE3CE", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "crescent-orbit",
        topRight: "brass-telescope",
        bottomLeft: "mini-harp",
        bottomRight: "astrolabe-corner",
        accentScatter: "stardust"
      }
    },
    // --- Additional Rich Bordered Theme Presets ---
    {
      version: 1,
      id: "matcha-sprout-bear",
      name: "抹茶奶盖嫩芽熊",
      pack: "cloud-critters",
      silhouette: {
        shape: "bear",
        cornerRadius: 17,
        curvature: 0.09,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#D9EED2",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "blush",
        color: "#F6FBF3",
        secondaryColor: "#E4F3DD",
        opacity: 0.95,
        softShadow: false
      },
      border: {
        enabled: true,
        color: "#73946B",
        secondaryColor: "#A5C49D",
        opacity: 0.95,
        width: 2.2,
        continuity: "breathing",
        doubleLine: false,
        wobble: 0.1
      },
      text: { color: "#3F573A", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "sprout-leaf",
        topRight: "none",
        bottomLeft: "none",
        bottomRight: "mochi-wink-cat",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "everhart-clockwork-pearl",
      name: "古典机芯与骨瓷珠丝",
      pack: "moonlit-ink",
      silhouette: {
        shape: "ticket",
        cornerRadius: 13,
        curvature: 0.02,
        earSize: 13,
        innerEar: false,
        innerEarColor: "#EAE3D5",
        whiskers: false,
        tail: "none"
      },
      fill: {
        enabled: true,
        style: "paper",
        color: "#F6F2EA",
        secondaryColor: "#EAE2D3",
        opacity: 0.96,
        softShadow: true
      },
      border: {
        enabled: true,
        color: "#695E53",
        secondaryColor: "#A38660",
        opacity: 0.92,
        width: 1.35,
        continuity: "ink-broken",
        doubleLine: false,
        wobble: 0.04
      },
      text: { color: "#3D3630", padding: { top: 13, bottom: 13, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "pearl-tassel",
        topRight: "mini-gears",
        bottomLeft: "none",
        bottomRight: "astrolabe-corner",
        accentScatter: "stardust"
      }
    },
    {
      version: 1,
      id: "choco-berry-kitty",
      name: "黑巧草莓甜酷喵",
      pack: "mochi-kitty",
      silhouette: {
        shape: "cat",
        cornerRadius: 16,
        curvature: 0.08,
        earSize: 15,
        innerEar: true,
        innerEarColor: "#F2A7BE",
        whiskers: true,
        tail: "soft"
      },
      fill: {
        enabled: true,
        style: "linear",
        color: "#2C2428",
        secondaryColor: "#3A2E34",
        opacity: 0.94,
        softShadow: true
      },
      border: {
        enabled: true,
        color: "#F3B6C8",
        secondaryColor: "#C895A6",
        opacity: 0.95,
        width: 2.0,
        continuity: "breathing",
        doubleLine: false,
        wobble: 0.08
      },
      text: { color: "#FCEBF0", padding: { top: 13, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "none",
        topRight: "ribbon-ear",
        bottomLeft: "juicy-strawberry",
        bottomRight: "paw-beans",
        accentScatter: "paws"
      }
    },
    {
      version: 1,
      id: "strawberry-biscuit-cake",
      name: "法式曲奇 · 草莓奶油蛋糕",
      pack: "sweet-bakery",
      silhouette: { shape: "scallop", cornerRadius: 16, curvature: 0.04, earSize: 14, innerEar: false, innerEarColor: "#FF9CB5", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF8F0", secondaryColor: "#FFEAD4", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#B88468", secondaryColor: "#E8B89A", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "dotted", doubleLine: false, wobble: 0.06 },
      text: { color: "#5E4335", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "strawberry-shortcake",
        topRight: "butter-cookie",
        bottomLeft: "custom-pill",
        bottomRight: "bear-macaron",
        eyeStyle: "auto",
        customText: "甜甜~",
        customTextColor: "#9E6448",
        customTextBgColor: "#FFFDF9",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "boba-pudding-borderless",
      name: "无边框 · 焦糖布丁与珍珠奶茶",
      pack: "sweet-bakery",
      silhouette: { shape: "cloud", cornerRadius: 18, curvature: 0.10, earSize: 14, innerEar: false, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFBF0", secondaryColor: "#FCE8C2", opacity: 0.96, softShadow: true },
      border: { enabled: false, color: "#A67C5E", secondaryColor: "#E8C39E", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "solid", doubleLine: false, wobble: 0.06 },
      text: { color: "#594332", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "pudding-cup",
        topRight: "milk-tea-boba",
        bottomLeft: "wrapped-candy",
        bottomRight: "custom-text",
        eyeStyle: "auto",
        customText: "喝奶茶!",
        customTextColor: "#946646",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "daisy-letter-stationery",
      name: "春日雏菊与火漆情书",
      pack: "cozy-daily",
      silhouette: { shape: "ticket", cornerRadius: 15, curvature: 0.02, earSize: 13, innerEar: false, innerEarColor: "#F9B8CA", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "solid", color: "#FFFEF9", secondaryColor: "#F7F2E4", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#8B8478", secondaryColor: "#C8B8A2", metallicSilver: false, opacity: 0.92, width: 1.85, continuity: "dashed", doubleLine: true, wobble: 0.05 },
      text: { color: "#4D4840", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "daisy-flower",
        topRight: "tulip-bud",
        bottomLeft: "love-envelope",
        bottomRight: "retro-camera",
        eyeStyle: "auto",
        customText: "Dear",
        customTextColor: "#787064",
        customTextBgColor: "#FFFDF9",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "universal-mochi-fox",
      name: "通用软萌 · 麻薯小狐狸与眼镜链",
      pack: "mochi-animals",
      silhouette: { shape: "fox", cornerRadius: 18, curvature: 0.10, earSize: 16, innerEar: true, innerEarColor: "#FBD5C5", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF6F2", secondaryColor: "#FCE3D6", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#B88474", secondaryColor: "#E8BCAE", metallicSilver: false, opacity: 0.95, width: 2.1, continuity: "breathing", doubleLine: false, wobble: 0.08 },
      text: { color: "#5C423A", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "mochi-fox",
        topRight: "none",
        bottomLeft: "custom-pill",
        bottomRight: "chained-glasses",
        eyeStyle: "wink-left",
        customText: "Hi~",
        customTextColor: "#9E6A5B",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "universal-koala-piggy-borderless",
      name: "无边框萌团 · 考拉小猪与小狮子",
      pack: "mochi-animals",
      silhouette: { shape: "koala", cornerRadius: 18, curvature: 0.11, earSize: 15, innerEar: true, innerEarColor: "#FFFFFF", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "silver-sheen", color: "#F1F4F9", secondaryColor: "#DFE6F0", opacity: 0.96, softShadow: true },
      border: { enabled: false, color: "#7E8999", secondaryColor: "#D2DCE8", metallicSilver: true, opacity: 0.95, width: 2.0, continuity: "dotted", doubleLine: false, wobble: 0.06 },
      text: { color: "#3C4654", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "mochi-koala",
        topRight: "mochi-piggy",
        bottomLeft: "custom-text",
        bottomRight: "mochi-lion",
        eyeStyle: "wink-both",
        customText: "乖乖",
        customTextColor: "#5C687A",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "ocean-jellyfish-dream",
      name: "海盐梦境 · 透明水母与漂流瓶",
      pack: "ocean-dream",
      silhouette: { shape: "cloud", cornerRadius: 18, curvature: 0.10, earSize: 14, innerEar: false, innerEarColor: "#D4EEFC", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#EEF9FF", secondaryColor: "#D2EEFC", opacity: 0.96, softShadow: true },
      border: { enabled: false, color: "#6898B8", secondaryColor: "#AED6F0", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "solid", doubleLine: false, wobble: 0.06 },
      text: { color: "#315066", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "baby-jellyfish",
        topRight: "message-bottle",
        bottomLeft: "starfish-puff",
        bottomRight: "whale-spout",
        eyeStyle: "auto",
        customText: "海盐~",
        customTextColor: "#507F9E",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "winter-cocoa-mitten",
      name: "冬日暖绒 · 热可可与围巾小雪人",
      pack: "winter-cozy",
      silhouette: { shape: "stamp", cornerRadius: 12, curvature: 0.0, earSize: 13, innerEar: false, innerEarColor: "#F9C6D2", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF8F5", secondaryColor: "#FCE8E0", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#A68276", secondaryColor: "#DFB8AA", metallicSilver: false, opacity: 0.94, width: 1.85, continuity: "dashed", doubleLine: true, wobble: 0.05 },
      text: { color: "#574038", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "mochi-snowman",
        topRight: "snowflake-lace",
        bottomLeft: "hot-cocoa",
        bottomRight: "knit-mitten",
        eyeStyle: "dots",
        customText: "暖暖",
        customTextColor: "#8C6358",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "washi-tape-journal",
      name: "手账拼贴 · 和纸胶带与折纸飞机",
      pack: "stationery-magic",
      silhouette: { shape: "stamp", cornerRadius: 10, curvature: 0.0, earSize: 13, innerEar: false, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "paper", color: "#FFFEF8", secondaryColor: "#F5EFE2", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#8C8279", secondaryColor: "#C7B8A8", metallicSilver: false, opacity: 0.92, width: 1.7, continuity: "solid", doubleLine: true, wobble: 0.06 },
      text: { color: "#4A433D", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "washi-tape",
        topRight: "paper-plane",
        bottomLeft: "custom-pill",
        bottomRight: "mini-pencil",
        eyeStyle: "auto",
        customText: "日记✦",
        customTextColor: "#786D63",
        customTextBgColor: "#FFFDF9",
        accentScatter: "none"
      }
    },
    {
      version: 1,
      id: "magic-potion-pastel",
      name: "星月魔法 · 软萌小角与魔法棒",
      pack: "stationery-magic",
      silhouette: { shape: "devil-cute", cornerRadius: 17, curvature: 0.08, earSize: 15, innerEar: false, innerEarColor: "#DECFF7", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "silver-sheen", color: "#F4F0FD", secondaryColor: "#E3D9FA", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#8B7EB5", secondaryColor: "#DCD4F5", metallicSilver: true, opacity: 0.95, width: 2.0, continuity: "breathing", doubleLine: false, wobble: 0.06 },
      text: { color: "#463B6B", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "magic-wand",
        topRight: "crescent-pillow",
        bottomLeft: "custom-text",
        bottomRight: "potion-bottle",
        eyeStyle: "auto",
        customText: "Magic",
        customTextColor: "#6B5CA0",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "peach-chick-garden",
      name: "果园午后 · 水蜜桃与小鸡青蛙团",
      pack: "fruit-garden",
      silhouette: { shape: "chick", cornerRadius: 18, curvature: 0.11, earSize: 15, innerEar: false, innerEarColor: "#FFD8E2", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFDF2", secondaryColor: "#FCEEC8", opacity: 0.97, softShadow: true },
      border: { enabled: false, color: "#B89368", secondaryColor: "#E8C99E", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "dotted", doubleLine: false, wobble: 0.06 },
      text: { color: "#5E4932", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "mochi-chick",
        topRight: "peach-blush",
        bottomLeft: "cherry-twins",
        bottomRight: "mochi-frog",
        eyeStyle: "wink-left",
        customText: "元气!",
        customTextColor: "#9E7448",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "summer-furin-matsuri",
      name: "夏夜祭典 · 玻璃风铃与草莓刨冰",
      pack: "summer-matsuri",
      silhouette: { shape: "scallop", cornerRadius: 16, curvature: 0.08, earSize: 14, innerEar: false, innerEarColor: "#FFD4E0", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#F2FAFF", secondaryColor: "#FFE8F0", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#799FB8", secondaryColor: "#F2B6C8", metallicSilver: false, opacity: 0.92, width: 1.9, continuity: "solid", doubleLine: false, wobble: 0.06 },
      text: { color: "#395266", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "wind-chime",
        topRight: "shaved-ice",
        bottomLeft: "goldfish-scoop",
        bottomRight: "paper-lantern",
        eyeStyle: "dots",
        customText: "夏夜",
        customTextColor: "#5C839E",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "cosmic-pastel-ufo",
      name: "宇宙甜梦 · 糖果土星与胖胖火箭",
      pack: "cosmic-dream",
      silhouette: { shape: "cloud", cornerRadius: 18, curvature: 0.10, earSize: 14, innerEar: false, innerEarColor: "#E0D4FA", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "silver-sheen", color: "#F5F2FF", secondaryColor: "#E4DCFC", opacity: 0.96, softShadow: true },
      border: { enabled: false, color: "#7E74AD", secondaryColor: "#D6CEF5", metallicSilver: true, opacity: 0.95, width: 2.0, continuity: "breathing", doubleLine: false, wobble: 0.06 },
      text: { color: "#433A6E", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "sleepy-astronaut",
        topRight: "saturn-candy",
        bottomLeft: "mini-ufo",
        bottomRight: "chubby-rocket",
        eyeStyle: "wink-left",
        customText: "星航",
        customTextColor: "#6B5CA6",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "forest-mushroom-picnic",
      name: "森系野餐 · 波点蘑菇与蜂蜜罐",
      pack: "forest-picnic",
      silhouette: { shape: "cat-paw", cornerRadius: 18, curvature: 0.09, earSize: 14, innerEar: true, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#F9FDF4", secondaryColor: "#E9F5DE", opacity: 0.96, softShadow: true },
      border: { enabled: true, color: "#879E7A", secondaryColor: "#C5DBB8", metallicSilver: false, opacity: 0.94, width: 2.0, continuity: "solid", doubleLine: false, wobble: 0.08 },
      text: { color: "#3F5237", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "mochi-hedgehog",
        topRight: "spotted-mushroom",
        bottomLeft: "clover-sprout",
        bottomRight: "honey-jar",
        eyeStyle: "dots",
        customText: "野餐~",
        customTextColor: "#657D58",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "retro-pastel-arcade",
      name: "像素糖果 · 迷你手柄与扭蛋机",
      pack: "retro-play",
      silhouette: { shape: "ticket", cornerRadius: 14, curvature: 0.04, earSize: 13, innerEar: false, innerEarColor: "#F9D6E2", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF6FB", secondaryColor: "#EBF4FF", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#8C7DA8", secondaryColor: "#F2BBD0", metallicSilver: false, opacity: 0.94, width: 1.95, continuity: "dashed", doubleLine: true, wobble: 0.04 },
      text: { color: "#4D4066", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "mini-gamepad",
        topRight: "claw-capsule",
        bottomLeft: "tamago-pet",
        bottomRight: "cassette-tape",
        eyeStyle: "auto",
        customText: "PLAY!",
        customTextColor: "#7A669E",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "royal-crown-ribbon",
      name: "奶糕皇冠 · 迷你皇冠与草莓蛋糕",
      pack: "sweet-bakery",
      silhouette: { shape: "crown", cornerRadius: 17, curvature: 0.08, earSize: 15, innerEar: false, innerEarColor: "#FFE6A8", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFDF7", secondaryColor: "#FDEEF4", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#C29B6B", secondaryColor: "#F2C6D4", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "solid", doubleLine: true, wobble: 0.06 },
      text: { color: "#5E4836", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "strawberry-shortcake",
        topRight: "love-envelope",
        bottomLeft: "custom-pill",
        bottomRight: "wrapped-candy",
        eyeStyle: "auto",
        customText: "Princess",
        customTextColor: "#A67C4E",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "gift-ribbon-box",
      name: "拆礼盒啦 · 蝴蝶结与小熊马卡龙",
      pack: "sweet-bakery",
      silhouette: { shape: "ribbon", cornerRadius: 16, curvature: 0.06, earSize: 15, innerEar: false, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF8F9", secondaryColor: "#FCE5EC", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#C48A9A", secondaryColor: "#F0BCCB", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "dashed", doubleLine: false, wobble: 0.06 },
      text: { color: "#5E3E48", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "bear-macaron",
        topRight: "butter-cookie",
        bottomLeft: "tulip-bud",
        bottomRight: "milk-tea-boba",
        eyeStyle: "dots",
        customText: "Gift",
        customTextColor: "#A86C7E",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "loaf-cat-milk-tea",
      name: "趴趴奶猫 · 探头身子与翘尾巴",
      pack: "mochi-animals",
      silhouette: { shape: "loaf-cat", cornerRadius: 20, curvature: 0.08, earSize: 14, innerEar: true, innerEarColor: "#FADCE4", whiskers: true, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFDF9", secondaryColor: "#FCECE4", opacity: 0.98, softShadow: true },
      border: { enabled: true, color: "#A8938C", secondaryColor: "#E0BFB6", metallicSilver: false, opacity: 0.95, width: 2.05, continuity: "solid", doubleLine: false, wobble: 0.06 },
      text: { color: "#574742", padding: { top: 7, bottom: 7, leading: 26, trailing: 16 } },
      charms: {
        topLeft: "none",
        topRight: "none",
        bottomLeft: "none",
        bottomRight: "none",
        eyeStyle: "wink-left",
        customText: "喵呜~",
        customTextColor: "#8F746C",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "loaf-corgi-toast",
      name: "趴趴小狗 · 大耳长身与桃心屁屁",
      pack: "mochi-animals",
      silhouette: { shape: "loaf-corgi", cornerRadius: 15, curvature: 0.05, earSize: 14, innerEar: true, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF6E6", secondaryColor: "#F9DFB8", opacity: 0.98, softShadow: true },
      border: { enabled: true, color: "#B0845E", secondaryColor: "#E3B88F", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "solid", doubleLine: false, wobble: 0.05 },
      text: { color: "#5C422E", padding: { top: 7, bottom: 7, leading: 26, trailing: 16 } },
      charms: {
        topLeft: "none",
        topRight: "none",
        bottomLeft: "none",
        bottomRight: "none",
        eyeStyle: "dots",
        customText: "汪~",
        customTextColor: "#996C47",
        customTextBgColor: "#FFFDF9",
        accentScatter: "paws"
      }
    },
    {
      version: 1,
      id: "park-ferris-cotton-candy",
      name: "梦幻游乐园 · 摩天轮与云朵棉花糖",
      pack: "amusement-park",
      silhouette: { shape: "cloud", cornerRadius: 18, curvature: 0.09, earSize: 14, innerEar: false, innerEarColor: "#FCD0E2", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF7FB", secondaryColor: "#E8F6FF", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#9E87B0", secondaryColor: "#F5BBD0", metallicSilver: false, opacity: 0.94, width: 2.0, continuity: "dotted", doubleLine: false, wobble: 0.05 },
      text: { color: "#4D3E5E", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "cotton-candy",
        topRight: "ferris-wheel",
        bottomLeft: "park-ticket",
        bottomRight: "balloon-bunch",
        eyeStyle: "auto",
        customText: "Park✦",
        customTextColor: "#8A6DA6",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "park-carousel-popcorn",
      name: "旋转木马 · 爆米花与小熊气球",
      pack: "amusement-park",
      silhouette: { shape: "ticket", cornerRadius: 14, curvature: 0.04, earSize: 13, innerEar: false, innerEarColor: "#FCE0C5", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFDF6", secondaryColor: "#FDEFF4", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#B88C84", secondaryColor: "#F2C6D4", metallicSilver: false, opacity: 0.95, width: 1.95, continuity: "dashed", doubleLine: true, wobble: 0.05 },
      text: { color: "#5C4440", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "clown-bear-balloon",
        topRight: "carousel-horse",
        bottomLeft: "circus-tent",
        bottomRight: "popcorn-bucket",
        eyeStyle: "wink-left",
        customText: "Fun!",
        customTextColor: "#A6726A",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "festival-xmas-gingerbread",
      name: "圣诞暖冬 · 奶油圣诞树与姜饼人",
      pack: "festival-joy",
      silhouette: { shape: "scallop", cornerRadius: 16, curvature: 0.06, earSize: 14, innerEar: false, innerEarColor: "#F7A1AD", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFBF5", secondaryColor: "#F5FBF2", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#88A885", secondaryColor: "#E8A4AE", metallicSilver: false, opacity: 0.94, width: 2.0, continuity: "dashed", doubleLine: true, wobble: 0.06 },
      text: { color: "#4A423C", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "santa-hat-puff",
        topRight: "mini-xmas-tree",
        bottomLeft: "snowflake-lace",
        bottomRight: "gingerbread-cookie",
        eyeStyle: "dots",
        customText: "Merry✦",
        customTextColor: "#C47280",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "festival-lunar-newyear",
      name: "新年大吉 · 福气小红包与小橘子",
      pack: "festival-joy",
      silhouette: { shape: "stamp", cornerRadius: 12, curvature: 0.0, earSize: 13, innerEar: false, innerEarColor: "#F798A4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFF8F5", secondaryColor: "#FFE8E2", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#C9757D", secondaryColor: "#E8BE7D", metallicSilver: false, opacity: 0.95, width: 1.95, continuity: "solid", doubleLine: true, wobble: 0.05 },
      text: { color: "#613639", padding: { top: 14, bottom: 14, leading: 19, trailing: 19 } },
      charms: {
        topLeft: "red-envelope-lucky",
        topRight: "paper-lantern",
        bottomLeft: "custom-pill",
        bottomRight: "mandarin-orange",
        eyeStyle: "auto",
        customText: "大吉✦",
        customTextColor: "#B85C66",
        customTextBgColor: "#FFFDF8",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "festival-pastel-halloween",
      name: "软萌万圣 · 麻薯小幽灵与小南瓜",
      pack: "festival-joy",
      silhouette: { shape: "devil-cute", cornerRadius: 17, curvature: 0.08, earSize: 14, innerEar: false, innerEarColor: "#FFCA99", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FAF6FF", secondaryColor: "#F2E6FF", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#8E7AA8", secondaryColor: "#F0BA8E", metallicSilver: false, opacity: 0.94, width: 2.0, continuity: "breathing", doubleLine: false, wobble: 0.06 },
      text: { color: "#4D3D63", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "mochi-ghost",
        topRight: "crescent-pillow",
        bottomLeft: "wrapped-candy",
        bottomRight: "pastel-pumpkin",
        eyeStyle: "wink-left",
        customText: "Boo~",
        customTextColor: "#7E67A0",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "festival-birthday-wish",
      name: "生日快乐 · 许愿小蛋糕与彩带礼花",
      pack: "festival-joy",
      silhouette: { shape: "crown", cornerRadius: 17, curvature: 0.08, earSize: 14, innerEar: false, innerEarColor: "#FFE6A8", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFDF7", secondaryColor: "#FFF0F5", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#C792A2", secondaryColor: "#F2C6D4", metallicSilver: false, opacity: 0.95, width: 2.0, continuity: "dotted", doubleLine: false, wobble: 0.05 },
      text: { color: "#5E424B", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "birthday-candle-cake",
        topRight: "party-popper",
        bottomLeft: "custom-pill",
        bottomRight: "cupcake-swirl",
        eyeStyle: "auto",
        customText: "HBD!",
        customTextColor: "#B87287",
        customTextBgColor: "#FFFFFF",
        accentScatter: "sparkles"
      }
    },
    {
      version: 1,
      id: "bakery-afternoon-tea",
      name: "甜品下午茶 · 瑞士卷、甜甜圈与花见团子",
      pack: "sweet-bakery",
      silhouette: { shape: "ribbon", cornerRadius: 17, curvature: 0.08, earSize: 14, innerEar: false, innerEarColor: "#FADCE4", whiskers: false, tail: "none" },
      fill: { enabled: true, style: "blush", color: "#FFFBF7", secondaryColor: "#FDEEF2", opacity: 0.97, softShadow: true },
      border: { enabled: true, color: "#B88C84", secondaryColor: "#F2C4D0", metallicSilver: false, opacity: 0.94, width: 2.0, continuity: "solid", doubleLine: false, wobble: 0.06 },
      text: { color: "#5C4440", padding: { top: 14, bottom: 13, leading: 18, trailing: 18 } },
      charms: {
        topLeft: "strawberry-donut",
        topRight: "swiss-roll",
        bottomLeft: "pancake-stack",
        bottomRight: "mochi-dango-stick",
        eyeStyle: "auto",
        customText: "甜品~",
        customTextColor: "#A6726A",
        customTextBgColor: "#FFFDFB",
        accentScatter: "sparkles"
      }
    }
  ];
  /* END PRESETS */

  // ============================================================================
  // 3. PARAMETRIC VECTOR SILHOUETTE & STROKE PATH GENERATOR
  // ============================================================================
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeRecipe(partial) {
    const base = deepClone(PRESETS[0]);
    const r = !partial ? base : {
      version: 1,
      id: partial.id || base.id,
      name: partial.name || base.name,
      pack: partial.pack || base.pack,
      silhouette: Object.assign({}, base.silhouette, partial.silhouette || {}),
      fill: Object.assign({}, base.fill, partial.fill || {}),
      border: Object.assign({}, base.border, partial.border || {}),
      text: {
        color: (partial.text && partial.text.color) || base.text.color,
        padding: Object.assign({}, base.text.padding, (partial.text && partial.text.padding) || {})
      },
      charms: Object.assign({}, base.charms, partial.charms || {})
    };
    const offsets = {};
    for (const slot of ["topLeft", "topRight", "bottomLeft", "bottomRight"]) {
      const val = (r.charms.offsets && r.charms.offsets[slot]) || {};
      offsets[slot] = {
        x: clamp(Number(val.x) || 0, -24, 24),
        y: clamp(Number(val.y) || 0, -24, 24)
      };
    }
    r.charms.offsets = offsets;
    return r;
  }

  /**
   * Generates the closed fill path AND stroke path(s) for box [x0, y0, x1, y1].
   * Critically:
   *  - If silhouette.shape is 'cat' or 'bunny', both ears are part of the COMPLETE silhouette!
   *  - If a charm with `occludesEar: true` is placed on that top corner, that single ear
   *    smoothly folds down into a rounded corner so it doesn't poke through the sleeping cat;
   *    removing the charm immediately restores the complete ear!
   */
  function buildContourPaths(x0, y0, x1, y1, recipe, opts) {
    const W = x1 - x0;
    const H = y1 - y0;
    const sil = recipe.silhouette;
    const brd = recipe.border;
    const shape = sil.shape || "rounded";
    const r = clamp(sil.cornerRadius, 2, Math.min(W * 0.42, H * 0.42, 30));
    const curv = clamp(sil.curvature || 0, -0.18, 0.28);
    // Outward bulge in pt (capped gently so long paragraphs don't balloon excessively)
    const bx = clamp(H * curv * 0.26, -10, 14);
    const by = clamp(W * curv * 0.14, -8, 10);

    const occludeL = !!opts.occludeLeftEar;
    const occludeR = !!opts.occludeRightEar;
    const earH = clamp(sil.earSize || 14, 8, 22);
    const earW = clamp(earH * 1.48, 14, Math.max(15, (W - 2 * r) * 0.42));

    let fillPath = "";
    let strokePaths = [];
    let extraSVG = "";

    // Optional bubble tail at bottom-left (receiver) or bottom-right (sender / mirrored)
    const tailMode = sil.tail || "none";
    const tailRight = !!opts.isSender;

    if (
      shape === "cat" ||
      shape === "bunny" ||
      shape === "bear" ||
      shape === "fox" ||
      shape === "koala" ||
      shape === "piggy" ||
      shape === "lion"
    ) {
      const isBunny = shape === "bunny";
      const isBear = shape === "bear";
      const isFox = shape === "fox";
      const isKoala = shape === "koala";
      const isPiggy = shape === "piggy";
      const isLion = shape === "lion";
      const eH = isBunny
        ? earH * 1.32
        : isFox
        ? earH * 1.15
        : isKoala
        ? earH * 1.05
        : isPiggy
        ? earH * 0.86
        : isLion
        ? earH * 0.92
        : isBear
        ? earH * 0.88
        : earH;
      const inset = clamp(r * (isKoala ? 0.35 : 0.55), 4, 14);
      const actualEarW = isKoala
        ? clamp(earH * 1.65, 14, Math.max(15, (W - 2 * r) * 0.42))
        : isBear || isLion
        ? earW * 0.92
        : earW;
      const lxA = x0 + inset;
      const lxB = Math.min(x0 + W * 0.46, lxA + actualEarW);
      const lxMid = (lxA + lxB) * 0.5;

      const rxB = x1 - inset;
      const rxA = Math.max(x0 + W * 0.54, rxB - actualEarW);
      const rxMid = (rxA + rxB) * 0.5;

      const topMidX = (x0 + x1) * 0.5;
      const topArchY = y0 - by * 0.45;

      function leftEarSeg(reverse) {
        const endX = reverse ? lxA : lxB;
        if (occludeL) {
          return `L ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isKoala) {
          const c1x = reverse ? lxB + 5.5 : lxA - 9.5;
          const c2x = reverse ? lxA - 9.5 : lxB + 5.5;
          return `C ${c1x.toFixed(2)} ${(y0 - eH * 1.10).toFixed(2)}, ${c2x.toFixed(2)} ${(y0 - eH * 1.10).toFixed(2)}, ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isPiggy) {
          const c1x = reverse ? lxMid + 2.0 : lxA - 5.5;
          const c2x = reverse ? lxA - 5.5 : lxMid + 2.0;
          return `C ${c1x.toFixed(2)} ${(y0 - eH * 1.06).toFixed(2)}, ${c2x.toFixed(2)} ${(y0 - eH * 1.05).toFixed(2)}, ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isFox) {
          const c1x = reverse ? lxA + 1.5 : lxA - 5.2;
          const c2x = reverse ? lxA - 5.2 : lxA + 1.5;
          const c1y = reverse ? y0 - eH * 1.24 : y0 - eH * 0.92;
          const c2y = reverse ? y0 - eH * 0.92 : y0 - eH * 1.24;
          return `C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isBunny) {
          const c1x = reverse ? lxB + 2 : lxA - 2;
          const c2x = reverse ? lxA - 2 : lxB + 2;
          return `C ${c1x.toFixed(2)} ${(y0 - eH * 1.08).toFixed(2)}, ${c2x.toFixed(2)} ${(y0 - eH * 1.08).toFixed(2)}, ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isBear || isLion) {
          const c1x = reverse ? lxB + 3.8 : lxA - 3.8;
          const c2x = reverse ? lxA - 3.8 : lxB + 3.8;
          return `C ${c1x.toFixed(2)} ${(y0 - eH * 1.0).toFixed(2)}, ${c2x.toFixed(2)} ${(y0 - eH * 1.0).toFixed(2)}, ${endX.toFixed(2)} ${y0.toFixed(2)}`;
        }
        return `Q ${(lxMid - 1.5).toFixed(2)} ${(y0 - eH * 1.18).toFixed(2)} ${endX.toFixed(2)} ${y0.toFixed(2)}`;
      }

      function rightEarSeg() {
        if (occludeR) {
          return `L ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isKoala) {
          return `C ${(rxA - 5.5).toFixed(2)} ${(y0 - eH * 1.10).toFixed(2)}, ${(rxB + 9.5).toFixed(2)} ${(y0 - eH * 1.10).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isPiggy) {
          return `C ${(rxMid - 2.0).toFixed(2)} ${(y0 - eH * 1.05).toFixed(2)}, ${(rxB + 5.5).toFixed(2)} ${(y0 - eH * 1.06).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isFox) {
          return `C ${(rxB - 1.5).toFixed(2)} ${(y0 - eH * 1.24).toFixed(2)}, ${(rxB + 5.2).toFixed(2)} ${(y0 - eH * 0.92).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isBunny) {
          return `C ${(rxA - 2).toFixed(2)} ${(y0 - eH * 1.08).toFixed(2)}, ${(rxB + 2).toFixed(2)} ${(y0 - eH * 1.08).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        if (isBear || isLion) {
          return `C ${(rxA - 3.8).toFixed(2)} ${(y0 - eH * 1.0).toFixed(2)}, ${(rxB + 3.8).toFixed(2)} ${(y0 - eH * 1.0).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
        }
        return `Q ${(rxMid + 1.5).toFixed(2)} ${(y0 - eH * 1.18).toFixed(2)} ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
      }

      let topBridgeSeg = `Q ${topMidX.toFixed(2)} ${topArchY.toFixed(2)} ${rxA.toFixed(2)} ${y0.toFixed(2)}`;
      if (isLion && rxA - lxB > 16) {
        const m1 = lxB + (rxA - lxB) * 0.33;
        const m2 = lxB + (rxA - lxB) * 0.67;
        topBridgeSeg = [
          `Q ${((lxB + m1) * 0.5).toFixed(2)} ${(y0 - 4.8).toFixed(2)} ${m1.toFixed(2)} ${y0.toFixed(2)}`,
          `Q ${((m1 + m2) * 0.5).toFixed(2)} ${(y0 - 5.6).toFixed(2)} ${m2.toFixed(2)} ${y0.toFixed(2)}`,
          `Q ${((m2 + rxA) * 0.5).toFixed(2)} ${(y0 - 4.8).toFixed(2)} ${rxA.toFixed(2)} ${y0.toFixed(2)}`
        ].join(" ");
      }

      // Full closed animal head contour
      fillPath = [
        `M ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${lxA.toFixed(2)} ${y0.toFixed(2)}`,
        leftEarSeg(false),
        topBridgeSeg,
        rightEarSeg(),
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${(y0 + H * 0.5).toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${topMidX.toFixed(2)} ${(y1 + by * 0.6).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${(y0 + H * 0.5).toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        "Z"
      ].join(" ");

      // Inner ear blush (automatically hidden only on the ear covered by an ear-occluding charm!)
      if (sil.innerEar) {
        const ieCol = sil.innerEarColor || "#FADCE4";
        if (!occludeL) {
          if (isBear || isKoala || isLion) {
            extraSVG += `<ellipse cx="${lxMid.toFixed(2)}" cy="${(y0 - eH * 0.36).toFixed(2)}" rx="${((lxB - lxA) * 0.28).toFixed(2)}" ry="${(eH * 0.32).toFixed(2)}" fill="${ieCol}" opacity="0.85"/>`;
          } else {
            const iw = (lxB - lxA) * 0.24;
            extraSVG += `<path d="M ${(lxA + iw).toFixed(2)} ${(y0 - 1.2).toFixed(2)} Q ${(lxMid - 0.8).toFixed(2)} ${(y0 - eH * 0.72).toFixed(2)} ${(lxB - iw).toFixed(2)} ${(y0 - 1.2).toFixed(2)} Z" fill="${ieCol}" opacity="0.85"/>`;
          }
        }
        if (!occludeR) {
          if (isBear || isKoala || isLion) {
            extraSVG += `<ellipse cx="${rxMid.toFixed(2)}" cy="${(y0 - eH * 0.36).toFixed(2)}" rx="${((rxB - rxA) * 0.28).toFixed(2)}" ry="${(eH * 0.32).toFixed(2)}" fill="${ieCol}" opacity="0.85"/>`;
          } else {
            const iw = (rxB - rxA) * 0.24;
            extraSVG += `<path d="M ${(rxA + iw).toFixed(2)} ${(y0 - 1.2).toFixed(2)} Q ${(rxMid + 0.8).toFixed(2)} ${(y0 - eH * 0.72).toFixed(2)} ${(rxB - iw).toFixed(2)} ${(y0 - 1.2).toFixed(2)} Z" fill="${ieCol}" opacity="0.85"/>`;
          }
        }
      }

      if (brd.continuity === "breathing") {
        const gapTop = Math.max(0, (rxA - lxB) * 0.26);
        const gapBot = Math.max(8, (W - 2 * r) * 0.22);
        const leftHalf = [
          `M ${(lxB + gapTop).toFixed(2)} ${y0.toFixed(2)}`,
          `L ${lxB.toFixed(2)} ${y0.toFixed(2)}`,
          leftEarSeg(true),
          `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
          `Q ${(x0 - bx).toFixed(2)} ${(y0 + H * 0.5).toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
          `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
          `L ${(topMidX - gapBot).toFixed(2)} ${(y1 + by * 0.3).toFixed(2)}`
        ].join(" ");

        const rightHalf = [
          `M ${(rxA - gapTop).toFixed(2)} ${y0.toFixed(2)}`,
          `L ${rxA.toFixed(2)} ${y0.toFixed(2)}`,
          rightEarSeg(),
          `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
          `Q ${(x1 + bx).toFixed(2)} ${(y0 + H * 0.5).toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
          `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
          `L ${(topMidX + gapBot).toFixed(2)} ${(y1 + by * 0.3).toFixed(2)}`
        ].join(" ");

        strokePaths.push(leftHalf, rightHalf);
      } else {
        strokePaths.push(fillPath);
      }

      if (sil.whiskers) {
        const wy = y0 + Math.min(28, Math.max(15, H * 0.45));
        const stW = Math.max(1.5, brd.width * 0.92);
        const wStroke = `stroke="url(#${opts.strokeGradId})" stroke-width="${stW.toFixed(2)}" stroke-linecap="round"`;
        extraSVG += `
          <g ${wStroke}>
            <line x1="${(x0 - 5.5).toFixed(2)}" y1="${(wy - 2.6).toFixed(2)}" x2="${(x0 + 1.8).toFixed(2)}" y2="${(wy - 2.0).toFixed(2)}"/>
            <line x1="${(x0 - 5.8).toFixed(2)}" y1="${(wy + 2.8).toFixed(2)}" x2="${(x0 + 1.8).toFixed(2)}" y2="${(wy + 2.3).toFixed(2)}"/>
            <line x1="${(x1 - 1.8).toFixed(2)}" y1="${(wy - 2.0).toFixed(2)}" x2="${(x1 + 5.5).toFixed(2)}" y2="${(wy - 2.6).toFixed(2)}"/>
            <line x1="${(x1 - 1.8).toFixed(2)}" y1="${(wy + 2.3).toFixed(2)}" x2="${(x1 + 5.8).toFixed(2)}" y2="${(wy + 2.8).toFixed(2)}"/>
          </g>`;
      }
    } else if (shape === "stamp") {
      // Vintage Postage Stamp Perforation Edge (semicircular inward notches around a crisp stationery card!)
      const step = 12;
      const nTop = Math.max(4, Math.round((W - 8) / step));
      const nSide = Math.max(2, Math.round((H - 8) / step));
      const notch = 2.6;
      const cmds = [`M ${(x0 + 4).toFixed(2)} ${y0.toFixed(2)}`];
      for (let i = 0; i < nTop; i++) {
        const xa = x0 + 4 + ((W - 8) * i) / nTop;
        const xb = x0 + 4 + ((W - 8) * (i + 1)) / nTop;
        const xm = (xa + xb) * 0.5;
        cmds.push(`L ${(xm - 2.6).toFixed(2)} ${y0.toFixed(2)} Q ${xm.toFixed(2)} ${(y0 + notch).toFixed(2)} ${(xm + 2.6).toFixed(2)} ${y0.toFixed(2)} L ${xb.toFixed(2)} ${y0.toFixed(2)}`);
      }
      cmds.push(`Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + 4).toFixed(2)}`);
      for (let j = 0; j < nSide; j++) {
        const ya = y0 + 4 + ((H - 8) * j) / nSide;
        const yb = y0 + 4 + ((H - 8) * (j + 1)) / nSide;
        const ym = (ya + yb) * 0.5;
        cmds.push(`L ${x1.toFixed(2)} ${(ym - 2.6).toFixed(2)} Q ${(x1 - notch).toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${(ym + 2.6).toFixed(2)} L ${x1.toFixed(2)} ${yb.toFixed(2)}`);
      }
      cmds.push(`Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - 4).toFixed(2)} ${y1.toFixed(2)}`);
      for (let i = nTop; i > 0; i--) {
        const xb = x0 + 4 + ((W - 8) * i) / nTop;
        const xa = x0 + 4 + ((W - 8) * (i - 1)) / nTop;
        const xm = (xa + xb) * 0.5;
        cmds.push(`L ${(xm + 2.6).toFixed(2)} ${y1.toFixed(2)} Q ${xm.toFixed(2)} ${(y1 - notch).toFixed(2)} ${(xm - 2.6).toFixed(2)} ${y1.toFixed(2)} L ${xa.toFixed(2)} ${y1.toFixed(2)}`);
      }
      cmds.push(`Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - 4).toFixed(2)}`);
      for (let j = nSide; j > 0; j--) {
        const yb = y0 + 4 + ((H - 8) * j) / nSide;
        const ya = y0 + 4 + ((H - 8) * (j - 1)) / nSide;
        const ym = (ya + yb) * 0.5;
        cmds.push(`L ${x0.toFixed(2)} ${(ym + 2.6).toFixed(2)} Q ${(x0 + notch).toFixed(2)} ${ym.toFixed(2)} ${x0.toFixed(2)} ${(ym - 2.6).toFixed(2)} L ${x0.toFixed(2)} ${ya.toFixed(2)}`);
      }
      cmds.push(`Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + 4).toFixed(2)} ${y0.toFixed(2)} Z`);
      fillPath = cmds.join(" ");
      strokePaths.push(fillPath);
    } else if (shape === "chick") {
      // Plump Rounded Mochi Frame with Cute Baby-Chick Top Ahoge Hair Curls!
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      fillPath = [
        `M ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 - by).toFixed(2)} ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        "Z"
      ].join(" ");
      strokePaths.push(fillPath);
      const stW = Math.max(1.8, brd.width);
      extraSVG += `<path d="M ${(midX - 1.5).toFixed(2)} ${(y0 - by * 0.45).toFixed(2)} Q ${(midX - 5.5).toFixed(2)} ${(y0 - by * 0.45 - 8.5).toFixed(2)} ${(midX - 0.5).toFixed(2)} ${(y0 - by * 0.45 - 9.8).toFixed(2)} M ${(midX + 1.2).toFixed(2)} ${(y0 - by * 0.45).toFixed(2)} Q ${(midX + 4.5).toFixed(2)} ${(y0 - by * 0.45 - 6.8).toFixed(2)} ${(midX + 7.2).toFixed(2)} ${(y0 - by * 0.45 - 6.0).toFixed(2)}" fill="none" stroke="url(#${opts.strokeGradId})" stroke-width="${stW.toFixed(2)}" stroke-linecap="round"/>`;
    } else if (shape === "devil-cute") {
      // Sweet-Cool Baby Imp Plump Curved Little Horns Frame (occludes cleanly when top charms sit over corners!)
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const inset = clamp(r * 0.55, 5, 14);
      const hW = clamp(earH * 1.15, 11, Math.max(12, (W - 2 * r) * 0.34));
      const lxA = x0 + inset;
      const lxB = Math.min(x0 + W * 0.44, lxA + hW);
      const rxB = x1 - inset;
      const rxA = Math.max(x0 + W * 0.56, rxB - hW);
      const lHorn = occludeL
        ? `L ${lxB.toFixed(2)} ${y0.toFixed(2)}`
        : `C ${(lxA - 4.5).toFixed(2)} ${(y0 - earH * 0.45).toFixed(2)}, ${(lxA - 5.2).toFixed(2)} ${(y0 - earH * 1.05).toFixed(2)}, ${(lxA + 0.5).toFixed(2)} ${(y0 - earH * 0.92).toFixed(2)} Q ${(lxB - 1.5).toFixed(2)} ${(y0 - earH * 0.55).toFixed(2)} ${lxB.toFixed(2)} ${y0.toFixed(2)}`;
      const rHorn = occludeR
        ? `L ${rxB.toFixed(2)} ${y0.toFixed(2)}`
        : `Q ${(rxA + 1.5).toFixed(2)} ${(y0 - earH * 0.55).toFixed(2)} ${(rxB - 0.5).toFixed(2)} ${(y0 - earH * 0.92).toFixed(2)} C ${(rxB + 5.2).toFixed(2)} ${(y0 - earH * 1.05).toFixed(2)}, ${(rxB + 4.5).toFixed(2)} ${(y0 - earH * 0.45).toFixed(2)}, ${rxB.toFixed(2)} ${y0.toFixed(2)}`;
      fillPath = [
        `M ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${lxA.toFixed(2)} ${y0.toFixed(2)}`,
        lHorn,
        `Q ${midX.toFixed(2)} ${(y0 - by * 0.45).toFixed(2)} ${rxA.toFixed(2)} ${y0.toFixed(2)}`,
        rHorn,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.6).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        "Z"
      ].join(" ");
      strokePaths.push(fillPath);
    } else if (shape === "crown") {
      // Plump Rounded Mini-Crown Frame (integrated 3-peak pastel crown at top-center!)
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const cw = Math.min(34, W * 0.32);
      const ch = clamp(sil.earSize || 14, 9, 17);
      const cx0 = midX - cw * 0.5;
      const cx1 = midX + cw * 0.5;
      const crownTop = `L ${cx0.toFixed(2)} ${y0.toFixed(2)} Q ${(cx0 - 2.5).toFixed(2)} ${(y0 - ch * 0.72).toFixed(2)} ${(cx0 + cw * 0.16).toFixed(2)} ${(y0 - ch * 0.82).toFixed(2)} Q ${(cx0 + cw * 0.30).toFixed(2)} ${(y0 - ch * 0.32).toFixed(2)} ${midX.toFixed(2)} ${(y0 - ch * 1.05).toFixed(2)} Q ${(cx1 - cw * 0.30).toFixed(2)} ${(y0 - ch * 0.32).toFixed(2)} ${(cx1 - cw * 0.16).toFixed(2)} ${(y0 - ch * 0.82).toFixed(2)} Q ${(cx1 + 2.5).toFixed(2)} ${(y0 - ch * 0.72).toFixed(2)} ${cx1.toFixed(2)} ${y0.toFixed(2)}`;
      fillPath = [
        `M ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        crownTop,
        `L ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.6).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        "Z"
      ].join(" ");
      strokePaths.push(fillPath);
      extraSVG += `<g fill="${sil.innerEarColor || "#FFE6A8"}" stroke="${brd.color}" stroke-width="${Math.max(1.0, brd.width * 0.6).toFixed(2)}" opacity="0.92"><circle cx="${(cx0 + cw * 0.14).toFixed(2)}" cy="${(y0 - ch * 0.88).toFixed(2)}" r="2.1"/><circle cx="${midX.toFixed(2)}" cy="${(y0 - ch * 1.12).toFixed(2)}" r="2.5"/><circle cx="${(cx1 - cw * 0.14).toFixed(2)}" cy="${(y0 - ch * 0.88).toFixed(2)}" r="2.1"/></g>`;
    } else if (shape === "ribbon") {
      // Cute Gift-Box Ribbon Frame (puffed twin-loop bow perched at top-center!)
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      fillPath = [
        `M ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 - by * 0.45).toFixed(2)} ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.6).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        "Z"
      ].join(" ");
      strokePaths.push(fillPath);
      const bowCol = sil.innerEarColor || brd.secondaryColor || "#FADCE4";
      extraSVG += `<g transform="translate(${midX.toFixed(2)}, ${(y0 - 2.0).toFixed(2)})" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-2.2,1.5 L-7.5,7.2 M2.2,1.5 L7.5,7.2" stroke="${brd.color}" stroke-width="${Math.max(1.3, brd.width * 0.72).toFixed(2)}"/>
        <path d="M-12.5,-6.5 C-7.5,-10.2 -2.2,-4.8 0,-1.2 C2.2,-4.8 7.5,-10.2 12.5,-6.5 C14.8,-2.2 13.5,4.2 9.5,5.2 C5.2,6.0 2.0,2.5 0,1.0 C-2.0,2.5 -5.2,6.0 -9.5,5.2 C-13.5,4.2 -14.8,-2.2 -12.5,-6.5 Z"
              fill="${bowCol}" stroke="${brd.color}" stroke-width="${Math.max(1.4, brd.width * 0.78).toFixed(2)}"/>
        <circle cx="0" cy="-0.2" r="2.7" fill="#FFFDFD" stroke="${brd.color}" stroke-width="${Math.max(1.2, brd.width * 0.68).toFixed(2)}"/>
      </g>`;
    } else if (shape === "cat-paw") {
      // Squishy Kitty Toe-Beans Top Frame (three plump little paw bumps along the top edge!)
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const pw = Math.min(44, W * 0.42);
      const ph = clamp((sil.earSize || 14) * 0.62, 6, 11);
      const p0 = midX - pw * 0.5;
      const p1 = p0 + pw / 3;
      const p2 = p0 + (pw * 2) / 3;
      const p3 = midX + pw * 0.5;
      const pawTop = `L ${p0.toFixed(2)} ${y0.toFixed(2)} Q ${((p0 + p1) * 0.5).toFixed(2)} ${(y0 - ph * 1.15).toFixed(2)} ${p1.toFixed(2)} ${(y0 - ph * 0.22).toFixed(2)} Q ${midX.toFixed(2)} ${(y0 - ph * 1.48).toFixed(2)} ${p2.toFixed(2)} ${(y0 - ph * 0.22).toFixed(2)} Q ${((p2 + p3) * 0.5).toFixed(2)} ${(y0 - ph * 1.15).toFixed(2)} ${p3.toFixed(2)} ${y0.toFixed(2)}`;
      fillPath = [
        `M ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        pawTop,
        `L ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.6).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        "Z"
      ].join(" ");
      strokePaths.push(fillPath);
      if (sil.innerEar) {
        const padCol = sil.innerEarColor || "#FADCE4";
        extraSVG += `<g fill="${padCol}" opacity="0.72"><ellipse cx="${((p0 + p1) * 0.5).toFixed(2)}" cy="${(y0 - ph * 0.36).toFixed(2)}" rx="3.2" ry="2.2"/><ellipse cx="${midX.toFixed(2)}" cy="${(y0 - ph * 0.52).toFixed(2)}" rx="3.8" ry="2.6"/><ellipse cx="${((p2 + p3) * 0.5).toFixed(2)}" cy="${(y0 - ph * 0.36).toFixed(2)}" rx="3.2" ry="2.2"/></g>`;
      }
    } else if (shape === "loaf-cat" || shape === "loaf-corgi") {
      // Unified Seamless Lounging Cat & Puppy Silhouettes (Sleek Elongated Proportions!):
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const dir = opts.mirrorForSender ? -1 : 1;
      const mx = (x) => (dir === 1 ? x : x0 + x1 - x);
      const stCol = brd.metallicSilver ? `url(#${opts.strokeGradId})` : (brd.color || "#9E8D93");
      const sw = clamp(brd.width || 2.0, 1.5, 2.3).toFixed(2);
      const earCol = sil.innerEarColor || brd.secondaryColor || "#FADCE4";
      const eyeMode = opts.eyeStyle || "auto";
      const eScale = clamp((sil.earSize || 14) / 14, 0.78, 1.28);

      const headSpan = Math.min(28, W * 0.44);
      const tailSpan = Math.min(18, W * 0.30);
      const neckY = y0 + Math.min(14, H * 0.44);
      const tailDropY = y0 + Math.min(12, H * 0.38);
      const sleekR = Math.min(r, H * 0.36);

      let headSeg = "";
      let faceInnerSVG = "";
      let tailSeg = "";
      let tailAccentSVG = "";

      if (shape === "loaf-cat") {
        const eh = 13.5 * eScale;
        headSeg = [
          `C ${mx(x0 - 5.2).toFixed(2)} ${(neckY - 3.6).toFixed(2)}, ${mx(x0 - 4.8).toFixed(2)} ${(y0 + 0.8).toFixed(2)}, ${mx(x0 - 0.8).toFixed(2)} ${(y0 - 1.5).toFixed(2)}`,
          `C ${mx(x0 - 1.8).toFixed(2)} ${(y0 - eh * 0.96).toFixed(2)}, ${mx(x0 + 4.2).toFixed(2)} ${(y0 - eh * 1.12).toFixed(2)}, ${mx(x0 + 7.8).toFixed(2)} ${(y0 - 3.4).toFixed(2)}`,
          `Q ${mx(x0 + 12.2).toFixed(2)} ${(y0 - 5.0).toFixed(2)} ${mx(x0 + 16.5).toFixed(2)} ${(y0 - 3.4).toFixed(2)}`,
          `C ${mx(x0 + 20.2).toFixed(2)} ${(y0 - eh * 1.10).toFixed(2)}, ${mx(x0 + 25.5).toFixed(2)} ${(y0 - eh * 0.88).toFixed(2)}, ${mx(x0 + headSpan).toFixed(2)} ${y0.toFixed(2)}`
        ].join(" ");
        faceInnerSVG = `
          ${sil.innerEar ? `<path d="M ${mx(x0 + 0.6).toFixed(2)} ${(y0 - 2.6).toFixed(2)} L ${mx(x0 + 2.0).toFixed(2)} ${(y0 - eh * 0.78).toFixed(2)} L ${mx(x0 + 5.8).toFixed(2)} ${(y0 - 3.0).toFixed(2)} Z M ${mx(x0 + 18.2).toFixed(2)} ${(y0 - 3.0).toFixed(2)} L ${mx(x0 + 22.0).toFixed(2)} ${(y0 - eh * 0.74).toFixed(2)} L ${mx(x0 + 23.8).toFixed(2)} ${(y0 - 1.6).toFixed(2)} Z" fill="${earCol}" opacity="0.88"/>` : ""}
          <g transform="translate(${mx(x0 + 10.6).toFixed(2)}, ${(y0 + 5.6).toFixed(2)}) scale(${dir}, 1)" stroke-linecap="round" stroke-linejoin="round">
            <path d="M-2.2,-6.8 L-2.2,-4.6 M0,-7.2 L0,-4.4 M2.2,-6.8 L2.2,-4.6" stroke="${stCol}" stroke-width="1.1" opacity="0.45"/>
            <circle cx="-5.8" cy="2.0" r="2.3" fill="#FADCE4" opacity="0.88"/>
            <circle cx="5.4" cy="2.0" r="2.3" fill="#FADCE4" opacity="0.88"/>
            ${renderMochiEyes({ mode: eyeMode, defaultMode: "wink-left", cx: 4.1, cy: 0.1, r: 1.35, color: stCol, strokeWidth: 1.45 })}
            ${eyeMode === "blank" ? "" : `<path d="M-2.0,2.2 Q-0.8,3.6 0.2,2.2 Q1.2,3.6 2.3,2.2" fill="none" stroke="${stCol}" stroke-width="1.25"/>`}
            ${sil.whiskers ? `<path d="M-16.8,-0.8 L-10.2,0.4 M-17.2,2.4 L-10.2,2.0 M-16.2,5.4 L-10.4,3.8" stroke="${stCol}" stroke-width="1.2" opacity="0.85"/>` : ""}
          </g>`;
        tailSeg = [
          `C ${mx(x1 - 7.5).toFixed(2)} ${y0.toFixed(2)}, ${mx(x1 - 2.5).toFixed(2)} ${(y0 - 2.2).toFixed(2)}, ${mx(x1 + 2.5).toFixed(2)} ${(y0 - 11.5).toFixed(2)}`,
          `C ${mx(x1 + 6.5).toFixed(2)} ${(y0 - 19.2).toFixed(2)}, ${mx(x1 + 1.5).toFixed(2)} ${(y0 - 21.8).toFixed(2)}, ${mx(x1 - 1.2).toFixed(2)} ${(y0 - 17.2).toFixed(2)}`,
          `C ${mx(x1 - 2.4).toFixed(2)} ${(y0 - 15.0).toFixed(2)}, ${mx(x1 + 0.8).toFixed(2)} ${(y0 - 13.8).toFixed(2)}, ${mx(x1 + 2.6).toFixed(2)} ${(y0 - 16.0).toFixed(2)}`,
          `C ${mx(x1 + 4.8).toFixed(2)} ${(y0 - 18.2).toFixed(2)}, ${mx(x1 + 12.2).toFixed(2)} ${(y0 - 16.8).toFixed(2)}, ${mx(x1 + 9.8).toFixed(2)} ${(y0 - 8.2).toFixed(2)}`,
          `C ${mx(x1 + 7.8).toFixed(2)} ${(y0 - 1.2).toFixed(2)}, ${mx(x1 + 4.2).toFixed(2)} ${(y0 + 3.8).toFixed(2)}, ${mx(x1).toFixed(2)} ${tailDropY.toFixed(2)}`
        ].join(" ");
      } else {
        // loaf-corgi: Cute Regular Lounging Puppy (oversized perky rounded ears + cream snout + peach-heart butt!)
        const eh = 16.0 * eScale;
        headSeg = [
          `C ${mx(x0 - 4.8).toFixed(2)} ${(neckY - 3.5).toFixed(2)}, ${mx(x0 - 4.4).toFixed(2)} ${(y0 + 0.8).toFixed(2)}, ${mx(x0 - 1.2).toFixed(2)} ${(y0 - 1.5).toFixed(2)}`,
          `C ${mx(x0 - 5.0).toFixed(2)} ${(y0 - eh * 0.92).toFixed(2)}, ${mx(x0 + 3.2).toFixed(2)} ${(y0 - eh * 1.18).toFixed(2)}, ${mx(x0 + 8.0).toFixed(2)} ${(y0 - 3.4).toFixed(2)}`,
          `Q ${mx(x0 + 12.5).toFixed(2)} ${(y0 - 5.0).toFixed(2)} ${mx(x0 + 16.8).toFixed(2)} ${(y0 - 3.4).toFixed(2)}`,
          `C ${mx(x0 + 21.8).toFixed(2)} ${(y0 - eh * 1.16).toFixed(2)}, ${mx(x0 + 29.2).toFixed(2)} ${(y0 - eh * 0.88).toFixed(2)}, ${mx(x0 + headSpan).toFixed(2)} ${y0.toFixed(2)}`
        ].join(" ");
        faceInnerSVG = `
          ${sil.innerEar ? `<path d="M ${mx(x0 - 0.2).toFixed(2)} ${(y0 - 2.6).toFixed(2)} L ${mx(x0 - 0.6).toFixed(2)} ${(y0 - eh * 0.78).toFixed(2)} L ${mx(x0 + 5.8).toFixed(2)} ${(y0 - 3.0).toFixed(2)} Z M ${mx(x0 + 18.6).toFixed(2)} ${(y0 - 3.0).toFixed(2)} L ${mx(x0 + 24.4).toFixed(2)} ${(y0 - eh * 0.74).toFixed(2)} L ${mx(x0 + 25.4).toFixed(2)} ${(y0 - 1.6).toFixed(2)} Z" fill="${earCol}" opacity="0.88"/>` : ""}
          <g transform="translate(${mx(x0 + 10.6).toFixed(2)}, ${(y0 + 5.6).toFixed(2)}) scale(${dir}, 1)" stroke-linecap="round" stroke-linejoin="round">
            <ellipse cx="-0.2" cy="2.8" rx="5.6" ry="3.4" fill="#FFFFFF" opacity="0.9"/>
            <circle cx="-6.0" cy="1.8" r="2.2" fill="#FADCE4" opacity="0.84"/>
            <circle cx="5.6" cy="1.8" r="2.2" fill="#FADCE4" opacity="0.84"/>
            ${renderMochiEyes({ mode: eyeMode, defaultMode: "dots", cx: 4.1, cy: 0.0, r: 1.4, color: stCol, strokeWidth: 1.45 })}
            ${eyeMode === "blank" ? "" : `<ellipse cx="-0.2" cy="1.6" rx="1.45" ry="1.0" fill="${stCol}"/><path d="M-2.0,3.2 Q-0.2,4.4 1.5,3.2" fill="none" stroke="${stCol}" stroke-width="1.2"/>`}
          </g>`;
        tailSeg = [
          `C ${mx(x1 - 6.0).toFixed(2)} ${y0.toFixed(2)}, ${mx(x1 - 1.2).toFixed(2)} ${(y0 - 7.8).toFixed(2)}, ${mx(x1 + 6.2).toFixed(2)} ${(y0 - 9.0).toFixed(2)}`,
          `C ${mx(x1 + 12.2).toFixed(2)} ${(y0 - 9.8).toFixed(2)}, ${mx(x1 + 13.2).toFixed(2)} ${(y0 - 1.2).toFixed(2)}, ${mx(x1 + 6.2).toFixed(2)} ${(y0 + 3.0).toFixed(2)}`,
          `Q ${mx(x1 + 1.8).toFixed(2)} ${(y0 + 5.5).toFixed(2)} ${mx(x1).toFixed(2)} ${tailDropY.toFixed(2)}`
        ].join(" ");
        tailAccentSVG = `<path d="M ${mx(x1 - 3.0).toFixed(2)} ${(y0 + 4.5).toFixed(2)} C ${mx(x1 - 8.5).toFixed(2)} ${(y0 + 9.5).toFixed(2)}, ${mx(x1 - 8.5).toFixed(2)} ${(y0 + 16.5).toFixed(2)}, ${mx(x1 - 2.0).toFixed(2)} ${(y0 + 20.5).toFixed(2)}" fill="none" stroke="#FFFFFF" stroke-width="3.0" opacity="0.88" stroke-linecap="round"/>`;
      }

      const topBridgeSeg = `Q ${midX.toFixed(2)} ${(y0 - by * 0.4).toFixed(2)} ${mx(x1 - tailSpan).toFixed(2)} ${y0.toFixed(2)}`;
      const pawR = Math.min(8, sleekR * 0.72);
      fillPath = [
        `M ${mx(x0).toFixed(2)} ${neckY.toFixed(2)}`,
        headSeg,
        topBridgeSeg,
        tailSeg,
        `Q ${mx(x1 + bx * 0.4).toFixed(2)} ${midY.toFixed(2)} ${mx(x1).toFixed(2)} ${(y1 - pawR).toFixed(2)}`,
        `Q ${mx(x1 + 3.8).toFixed(2)} ${(y1 + 2.0).toFixed(2)} ${mx(x1 - 3.2).toFixed(2)} ${(y1 + 2.2).toFixed(2)}`,
        `Q ${mx(x1 - 7.8).toFixed(2)} ${(y1 + 2.2).toFixed(2)} ${mx(x1 - 11.5).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.35).toFixed(2)} ${mx(x0 + 16.5).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${mx(x0 + 13.0).toFixed(2)} ${(y1 + 2.4).toFixed(2)} ${mx(x0 + 9.4).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${mx(x0 + 4.8).toFixed(2)} ${(y1 + 2.5).toFixed(2)} ${mx(x0 + 1.0).toFixed(2)} ${(y1 - 2.0).toFixed(2)}`,
        `Q ${mx(x0).toFixed(2)} ${(y1 - pawR).toFixed(2)} ${mx(x0).toFixed(2)} ${(y1 - sleekR).toFixed(2)}`,
        `Q ${mx(x0 - bx * 0.35).toFixed(2)} ${midY.toFixed(2)} ${mx(x0).toFixed(2)} ${neckY.toFixed(2)}`,
        "Z"
      ].join(" ");

      strokePaths.push(fillPath);
      extraSVG += `${tailAccentSVG}${faceInnerSVG}`;
    } else if (shape === "scallop") {
      // French Butter Biscuit / Lace Doily Scalloped Edge! Adapts scallop count cleanly to any bubble size!
      const nTop = Math.max(4, Math.round(W / 16));
      const nSide = Math.max(2, Math.round(H / 16));
      const scH = 3.4;
      const cmds = [`M ${x0.toFixed(2)} ${(y0 + 5).toFixed(2)}`];
      for (let i = 0; i < nTop; i++) {
        const xa = x0 + (W * i) / nTop;
        const xb = x0 + (W * (i + 1)) / nTop;
        cmds.push(`Q ${((xa + xb) * 0.5).toFixed(2)} ${(y0 - scH).toFixed(2)} ${xb.toFixed(2)} ${(y0 + (i === nTop - 1 ? 5 : 1.5)).toFixed(2)}`);
      }
      for (let j = 0; j < nSide; j++) {
        const ya = y0 + 5 + ((H - 10) * j) / nSide;
        const yb = y0 + 5 + ((H - 10) * (j + 1)) / nSide;
        cmds.push(`Q ${(x1 + scH).toFixed(2)} ${((ya + yb) * 0.5).toFixed(2)} ${x1.toFixed(2)} ${yb.toFixed(2)}`);
      }
      for (let i = nTop; i > 0; i--) {
        const xb = x0 + (W * i) / nTop;
        const xa = x0 + (W * (i - 1)) / nTop;
        cmds.push(`Q ${((xa + xb) * 0.5).toFixed(2)} ${(y1 + scH).toFixed(2)} ${xa.toFixed(2)} ${(y1 - (i === 1 ? 5 : 1.5)).toFixed(2)}`);
      }
      for (let j = nSide; j > 0; j--) {
        const yb = y0 + 5 + ((H - 10) * j) / nSide;
        const ya = y0 + 5 + ((H - 10) * (j - 1)) / nSide;
        cmds.push(`Q ${(x0 - scH).toFixed(2)} ${((ya + yb) * 0.5).toFixed(2)} ${x0.toFixed(2)} ${ya.toFixed(2)}`);
      }
      cmds.push("Z");
      fillPath = cmds.join(" ");
      strokePaths.push(fillPath);
    } else if (shape === "cloud") {
      // Adaptive fluffy cloud puffs around perimeter: puff size ~26pt so long messages add round puffs without stretching!
      // When an ear-occluding large charm sits on TL or TR, flatten that corner puff gently so charm sits flush; removing charm restores full puff!
      const nTop = Math.max(3, Math.round(W / 28));
      const nSide = Math.max(2, Math.round(H / 24));
      const puffH = 5.5;
      const topCmds = [];
      for (let i = 0; i < nTop; i++) {
        const xa = x0 + (W * i) / nTop;
        const xb = x0 + (W * (i + 1)) / nTop;
        const xm = (xa + xb) * 0.5;
        const flatCorner = (i === 0 && occludeL) || (i === nTop - 1 && occludeR);
        const py = flatCorner ? y0 + 1 : y0 - puffH;
        topCmds.push(`Q ${xm.toFixed(2)} ${py.toFixed(2)} ${xb.toFixed(2)} ${(y0 + (i === nTop - 1 ? 8 : 2)).toFixed(2)}`);
      }
      const rightCmds = [];
      for (let j = 0; j < nSide; j++) {
        const ya = y0 + 8 + ((H - 16) * j) / nSide;
        const yb = y0 + 8 + ((H - 16) * (j + 1)) / nSide;
        const ym = (ya + yb) * 0.5;
        rightCmds.push(`Q ${(x1 + puffH).toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${yb.toFixed(2)}`);
      }
      const botCmds = [];
      for (let i = nTop; i > 0; i--) {
        const xb = x0 + (W * i) / nTop;
        const xa = x0 + (W * (i - 1)) / nTop;
        const xm = (xa + xb) * 0.5;
        botCmds.push(`Q ${xm.toFixed(2)} ${(y1 + puffH).toFixed(2)} ${xa.toFixed(2)} ${(y1 - (i === 1 ? 8 : 2)).toFixed(2)}`);
      }
      const leftCmds = [];
      for (let j = nSide; j > 0; j--) {
        const yb = y0 + 8 + ((H - 16) * j) / nSide;
        const ya = y0 + 8 + ((H - 16) * (j - 1)) / nSide;
        const ym = (ya + yb) * 0.5;
        leftCmds.push(`Q ${(x0 - puffH).toFixed(2)} ${ym.toFixed(2)} ${x0.toFixed(2)} ${ya.toFixed(2)}`);
      }
      fillPath = [`M ${x0.toFixed(2)} ${(y0 + 8).toFixed(2)}`, ...topCmds, ...rightCmds, ...botCmds, ...leftCmds, "Z"].join(" ");

      if (brd.continuity === "breathing" && nTop >= 3) {
        // Leave center top & center bottom cloud puff open for airy breathing look while keeping left & right cloud brackets complete!
        const leftCloud = [`M ${(x0 + W / nTop).toFixed(2)} ${(y0 + 2).toFixed(2)}`, `Q ${(x0 + W / (2 * nTop)).toFixed(2)} ${(occludeL ? y0 + 1 : y0 - puffH).toFixed(2)} ${x0.toFixed(2)} ${(y0 + 8).toFixed(2)}`, ...leftCmds.slice().reverse().map((_, idx) => {
          const ya = y0 + 8 + ((H - 16) * idx) / nSide;
          const yb = y0 + 8 + ((H - 16) * (idx + 1)) / nSide;
          return `Q ${(x0 - puffH).toFixed(2)} ${((ya + yb) * 0.5).toFixed(2)} ${x0.toFixed(2)} ${yb.toFixed(2)}`;
        }), `Q ${(x0 + W / (2 * nTop)).toFixed(2)} ${(y1 + puffH).toFixed(2)} ${(x0 + W / nTop).toFixed(2)} ${(y1 - 2).toFixed(2)}`].join(" ");

        const rightCloud = [`M ${(x1 - W / nTop).toFixed(2)} ${(y0 + 2).toFixed(2)}`, `Q ${(x1 - W / (2 * nTop)).toFixed(2)} ${(occludeR ? y0 + 1 : y0 - puffH).toFixed(2)} ${x1.toFixed(2)} ${(y0 + 8).toFixed(2)}`, ...rightCmds, `Q ${(x1 - W / (2 * nTop)).toFixed(2)} ${(y1 + puffH).toFixed(2)} ${(x1 - W / nTop).toFixed(2)} ${(y1 - 2).toFixed(2)}`].join(" ");
        strokePaths.push(leftCloud, rightCloud);
      } else {
        strokePaths.push(fillPath);
      }
    } else if (shape === "ticket") {
      // Vintage inward-scalloped concave corner ticket/stamp frame!
      const cr = clamp(r * 0.85, 6, 18);
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      fillPath = [
        `M ${(x0 + cr).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 - by * 0.5).toFixed(2)} ${(x1 - cr).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${(x1 - cr * 0.15).toFixed(2)} ${(y0 + cr * 0.15).toFixed(2)} ${x1.toFixed(2)} ${(y0 + cr).toFixed(2)}`,
        `Q ${(x1 + bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - cr).toFixed(2)}`,
        `Q ${(x1 - cr * 0.15).toFixed(2)} ${(y1 - cr * 0.15).toFixed(2)} ${(x1 - cr).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.5).toFixed(2)} ${(x0 + cr).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${(x0 + cr * 0.15).toFixed(2)} ${(y1 - cr * 0.15).toFixed(2)} ${x0.toFixed(2)} ${(y1 - cr).toFixed(2)}`,
        `Q ${(x0 - bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + cr).toFixed(2)}`,
        `Q ${(x0 + cr * 0.15).toFixed(2)} ${(y0 + cr * 0.15).toFixed(2)} ${(x0 + cr).toFixed(2)} ${y0.toFixed(2)}`,
        "Z"
      ].join(" ");
      if (brd.continuity === "breathing") {
        const gap = Math.max(8, (W - 2 * cr) * 0.24);
        strokePaths.push(
          `M ${(midX - gap).toFixed(2)} ${y0.toFixed(2)} L ${(x0 + cr).toFixed(2)} ${y0.toFixed(2)} Q ${(x0 + cr * 0.15).toFixed(2)} ${(y0 + cr * 0.15).toFixed(2)} ${x0.toFixed(2)} ${(y0 + cr).toFixed(2)} Q ${(x0 - bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y1 - cr).toFixed(2)} Q ${(x0 + cr * 0.15).toFixed(2)} ${(y1 - cr * 0.15).toFixed(2)} ${(x0 + cr).toFixed(2)} ${y1.toFixed(2)} L ${(midX - gap).toFixed(2)} ${y1.toFixed(2)}`,
          `M ${(midX + gap).toFixed(2)} ${y0.toFixed(2)} L ${(x1 - cr).toFixed(2)} ${y0.toFixed(2)} Q ${(x1 - cr * 0.15).toFixed(2)} ${(y0 + cr * 0.15).toFixed(2)} ${x1.toFixed(2)} ${(y0 + cr).toFixed(2)} Q ${(x1 + bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - cr).toFixed(2)} Q ${(x1 - cr * 0.15).toFixed(2)} ${(y1 - cr * 0.15).toFixed(2)} ${(x1 - cr).toFixed(2)} ${y1.toFixed(2)} L ${(midX + gap).toFixed(2)} ${y1.toFixed(2)}`
        );
      } else {
        strokePaths.push(fillPath);
      }
    } else if (shape === "manuscript") {
      // Moonlit chamfered manuscript plate + asymmetric secondary hairline rule
      const c = clamp(r * 0.75, 4, 14);
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      fillPath = [
        `M ${(x0 + c).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 - by * 0.5).toFixed(2)} ${(x1 - c).toFixed(2)} ${y0.toFixed(2)}`,
        `L ${x1.toFixed(2)} ${(y0 + c).toFixed(2)}`,
        `Q ${(x1 + bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - c).toFixed(2)}`,
        `L ${(x1 - c).toFixed(2)} ${y1.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 + by * 0.5).toFixed(2)} ${(x0 + c).toFixed(2)} ${y1.toFixed(2)}`,
        `L ${x0.toFixed(2)} ${(y1 - c).toFixed(2)}`,
        `Q ${(x0 - bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + c).toFixed(2)}`,
        "Z"
      ].join(" ");
      if (brd.continuity === "breathing") {
        const gap = Math.max(8, (W - 2 * c) * 0.24);
        strokePaths.push(
          `M ${(midX - gap).toFixed(2)} ${y0.toFixed(2)} L ${(x0 + c).toFixed(2)} ${y0.toFixed(2)} L ${x0.toFixed(2)} ${(y0 + c).toFixed(2)} Q ${(x0 - bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y1 - c).toFixed(2)} L ${(x0 + c).toFixed(2)} ${y1.toFixed(2)} L ${(midX - gap).toFixed(2)} ${y1.toFixed(2)}`,
          `M ${(midX + gap).toFixed(2)} ${y0.toFixed(2)} L ${(x1 - c).toFixed(2)} ${y0.toFixed(2)} L ${x1.toFixed(2)} ${(y0 + c).toFixed(2)} Q ${(x1 + bx * 0.5).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - c).toFixed(2)} L ${(x1 - c).toFixed(2)} ${y1.toFixed(2)} L ${(midX + gap).toFixed(2)} ${y1.toFixed(2)}`
        );
      } else {
        strokePaths.push(fillPath);
      }

      if (brd.doubleLine) {
        const ins = 3.2;
        const ic = Math.max(2, c - 1.5);
        const subRule1 = `M ${(x0 + ins + ic).toFixed(2)} ${(y0 + ins).toFixed(2)} L ${(x0 + ins).toFixed(2)} ${(y0 + ins + ic).toFixed(2)} L ${(x0 + ins).toFixed(2)} ${(y1 - ins - ic * 2).toFixed(2)}`;
        const subRule2 = `M ${(x1 - ins - ic * 2.5).toFixed(2)} ${(y1 - ins).toFixed(2)} L ${(x1 - ins - ic).toFixed(2)} ${(y1 - ins).toFixed(2)} L ${(x1 - ins).toFixed(2)} ${(y1 - ins - ic).toFixed(2)} L ${(x1 - ins).toFixed(2)} ${(y0 + ins + ic * 2).toFixed(2)}`;
        extraSVG += `<path d="${subRule1} ${subRule2}" fill="none" stroke="${brd.secondaryColor || brd.color}" stroke-width="${Math.max(0.45, brd.width * 0.52).toFixed(2)}" opacity="0.52" stroke-dasharray="16 3 6 2.5" stroke-linecap="round"/>`;
      }
    } else {
      // Standard parametric rounded / convex / inward-concave box (+ optional bubble tail)
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      let bottomSeg = `Q ${midX.toFixed(2)} ${(y1 + by).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`;

      if (tailMode !== "none") {
        if (tailRight) {
          const tx = Math.max(x0 + r + 14, x1 - r - 4);
          bottomSeg = `L ${(tx + 6).toFixed(2)} ${y1.toFixed(2)} Q ${(tx + 10).toFixed(2)} ${(y1 + 8).toFixed(2)} ${(tx + 13).toFixed(2)} ${(y1 + 8.5).toFixed(2)} Q ${(tx + 4).toFixed(2)} ${(y1 + 7).toFixed(2)} ${(tx - 2).toFixed(2)} ${y1.toFixed(2)} Q ${midX.toFixed(2)} ${(y1 + by).toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`;
        } else {
          const tx = Math.min(x1 - r - 14, x0 + r + 4);
          bottomSeg = `Q ${midX.toFixed(2)} ${(y1 + by).toFixed(2)} ${(tx + 2).toFixed(2)} ${y1.toFixed(2)} Q ${(tx - 4).toFixed(2)} ${(y1 + 7).toFixed(2)} ${(tx - 13).toFixed(2)} ${(y1 + 8.5).toFixed(2)} Q ${(tx - 10).toFixed(2)} ${(y1 + 8).toFixed(2)} ${(tx - 6).toFixed(2)} ${y1.toFixed(2)} L ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`;
        }
      }

      fillPath = [
        `M ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 - by).toFixed(2)} ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
        bottomSeg,
        `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
        `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
        "Z"
      ].join(" ");

      if (brd.continuity === "breathing") {
        const gapX = Math.max(8, (W - 2 * r) * 0.24);
        const leftArc = [
          `M ${(midX - gapX).toFixed(2)} ${(y0 - by * 0.5).toFixed(2)}`,
          `L ${(x0 + r).toFixed(2)} ${y0.toFixed(2)}`,
          `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${x0.toFixed(2)} ${(y0 + r).toFixed(2)}`,
          `Q ${(x0 - bx).toFixed(2)} ${midY.toFixed(2)} ${x0.toFixed(2)} ${(y1 - r).toFixed(2)}`,
          `Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${(x0 + r).toFixed(2)} ${y1.toFixed(2)}`,
          `L ${(midX - gapX).toFixed(2)} ${(y1 + by * 0.5).toFixed(2)}`
        ].join(" ");
        const rightArc = [
          `M ${(midX + gapX).toFixed(2)} ${(y0 - by * 0.5).toFixed(2)}`,
          `L ${(x1 - r).toFixed(2)} ${y0.toFixed(2)}`,
          `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + r).toFixed(2)}`,
          `Q ${(x1 + bx).toFixed(2)} ${midY.toFixed(2)} ${x1.toFixed(2)} ${(y1 - r).toFixed(2)}`,
          `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - r).toFixed(2)} ${y1.toFixed(2)}`,
          `L ${(midX + gapX).toFixed(2)} ${(y1 + by * 0.5).toFixed(2)}`
        ].join(" ");
        strokePaths.push(leftArc, rightArc);
      } else {
        strokePaths.push(fillPath);
      }
    }

    // Universal inner cute stitch / double-line rule for any non-manuscript shape when doubleLine is enabled!
    if (brd.doubleLine && shape !== "manuscript") {
      const ins = 3.8;
      const ir = Math.max(4, r - ins);
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const innerLoop = [
        `M ${(x0 + ins + ir).toFixed(2)} ${(y0 + ins).toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y0 + ins - by * 0.35).toFixed(2)} ${(x1 - ins - ir).toFixed(2)} ${(y0 + ins).toFixed(2)}`,
        `Q ${(x1 - ins).toFixed(2)} ${(y0 + ins).toFixed(2)} ${(x1 - ins).toFixed(2)} ${(y0 + ins + ir).toFixed(2)}`,
        `Q ${(x1 - ins + bx * 0.4).toFixed(2)} ${midY.toFixed(2)} ${(x1 - ins).toFixed(2)} ${(y1 - ins - ir).toFixed(2)}`,
        `Q ${(x1 - ins).toFixed(2)} ${(y1 - ins).toFixed(2)} ${(x1 - ins - ir).toFixed(2)} ${(y1 - ins).toFixed(2)}`,
        `Q ${midX.toFixed(2)} ${(y1 - ins + by * 0.4).toFixed(2)} ${(x0 + ins + ir).toFixed(2)} ${(y1 - ins).toFixed(2)}`,
        `Q ${(x0 + ins).toFixed(2)} ${(y1 - ins).toFixed(2)} ${(x0 + ins).toFixed(2)} ${(y1 - ins - ir).toFixed(2)}`,
        `Q ${(x0 + ins - bx * 0.4).toFixed(2)} ${midY.toFixed(2)} ${(x0 + ins).toFixed(2)} ${(y0 + ins + ir).toFixed(2)}`,
        `Q ${(x0 + ins).toFixed(2)} ${(y0 + ins).toFixed(2)} ${(x0 + ins + ir).toFixed(2)} ${(y0 + ins).toFixed(2)}`
      ].join(" ");
      extraSVG += `<path d="${innerLoop}" fill="none" stroke="${brd.secondaryColor || brd.color}" stroke-width="${Math.max(0.65, brd.width * 0.48).toFixed(2)}" opacity="0.55" stroke-dasharray="4 3.5" stroke-linecap="round"/>`;
    }

    return { fillPath, strokePaths, extraSVG };
  }

  function renderAccentScatter(x0, y0, x1, y1, mode, recipe) {
    if (!mode || mode === "none") return "";
    const st = recipe.border.color || "#A89B9E";
    const sec = recipe.border.secondaryColor || "#E4BAC7";
    if (mode === "sparkles") {
      return `
        <g pointer-events="none" opacity="0.82">
          <path d="M${x0 - 8},${y0 + 6} l1.5,-3.5 l1.5,3.5 l3.5,1.5 l-3.5,1.5 l-1.5,3.5 l-1.5,-3.5 l-3.5,-1.5 Z" fill="${sec}"/>
          <path d="M${x1 + 7},${y0 + 10} l1.1,-2.6 l1.1,2.6 l2.6,1.1 l-2.6,1.1 l-1.1,2.6 l-1.1,-2.6 l-2.6,-1.1 Z" fill="${st}" opacity="0.7"/>
          <circle cx="${x0 - 6}" cy="${y1 - 8}" r="1.8" fill="${sec}"/>
          <circle cx="${x1 + 8}" cy="${y1 - 12}" r="1.5" fill="${sec}"/>
        </g>`;
    }
    if (mode === "paws") {
      return `
        <g pointer-events="none" fill="${sec}" opacity="0.85">
          <g transform="translate(${x1 + 7}, ${y0 - 6}) rotate(18) scale(0.65)">
            <ellipse cx="0" cy="2.5" rx="3.8" ry="2.8"/>
            <circle cx="-4" cy="-2" r="1.6"/><circle cx="0" cy="-3.5" r="1.7"/><circle cx="4" cy="-2" r="1.6"/>
          </g>
          <circle cx="${x0 - 7}" cy="${y0 + 12}" r="1.8"/>
          <circle cx="${x1 + 8}" cy="${y1 - 9}" r="1.7"/>
        </g>`;
    }
    if (mode === "stardust") {
      // Moonlit multi-scale pinpoints & asymmetric needle filaments (no glowing round radial circles!)
      const gold = recipe.border.secondaryColor || "#8C704D";
      return `
        <g pointer-events="none">
          <circle cx="${x0 - 6}" cy="${y0 + 9}" r="0.95" fill="${gold}" opacity="0.8"/>
          <circle cx="${x0 - 9}" cy="${y0 + 15}" r="0.6" fill="${st}" opacity="0.55"/>
          <path d="M${x1 + 7},${y0 + 7} L${x1 + 7},${y0 + 12.5} M${x1 + 4.8},${y0 + 9.6} L${x1 + 9.2},${y0 + 9.6}" stroke="${gold}" stroke-width="0.75" stroke-linecap="round"/>
          <circle cx="${x1 + 6}" cy="${y1 - 8}" r="0.85" fill="${st}" opacity="0.65"/>
          <line x1="${x0 + 14}" y1="${y1 + 4.2}" x2="${x0 + 23}" y2="${y1 + 4.2}" stroke="${gold}" stroke-width="0.6" opacity="0.5"/>
        </g>`;
    }
    return "";
  }

  // ============================================================================
  // 4. SVG OVERLAY BUILDER & LIVE AUTO-RESIZE BINDING
  // ============================================================================
  function buildBubbleSVGString(boxW, boxH, recipeInput, options) {
    const recipe = normalizeRecipe(recipeInput);
    const opts = options || {};
    const isSender = !!opts.isSender;
    const mirrorCharms = !!opts.mirrorForSender && isSender;

    const uid = "fb_" + (++uidCounter);
    const MARGIN = 84; // Full 84px internal coordinate space for render.cjs / iOS / Android parity
    const totalW = Math.max(44, boxW) + MARGIN * 2;
    const totalH = Math.max(30, boxH) + MARGIN * 2;
    const x0 = MARGIN;
    const y0 = MARGIN;
    const x1 = MARGIN + Math.max(44, boxW);
    const y1 = MARGIN + Math.max(30, boxH);
    const tb = opts.tightBleed || null;
    const vbX = tb ? (MARGIN - tb.left) : 0;
    const vbY = tb ? (MARGIN - tb.top) : 0;
    const vbW = tb ? (Math.max(44, boxW) + tb.left + tb.right) : totalW;
    const vbH = tb ? (Math.max(30, boxH) + tb.top + tb.bottom) : totalH;

    // Resolve charms (swap left/right slots if mirrorForSender is enabled!)
    const rawC = recipe.charms || {};
    const slotMap = {
      topLeft: mirrorCharms ? rawC.topRight : rawC.topLeft,
      topRight: mirrorCharms ? rawC.topLeft : rawC.topRight,
      bottomLeft: mirrorCharms ? rawC.bottomRight : rawC.bottomLeft,
      bottomRight: mirrorCharms ? rawC.bottomLeft : rawC.bottomRight
    };

    const tlDef = CHARMS[slotMap.topLeft] || CHARMS.none;
    const trDef = CHARMS[slotMap.topRight] || CHARMS.none;

    const strokeGradId = `${uid}_sgrad`;
    const fillGradId = `${uid}_fgrad`;
    const silverGradId = `${uid}_sterling`;
    const maskId = `${uid}_knockout`;
    const wobbleFilterId = `${uid}_wobble`;
    const shadowFilterId = `${uid}_softshadow`;

    const contour = buildContourPaths(x0, y0, x1, y1, recipe, {
      occludeLeftEar: !!tlDef.occludesEar,
      occludeRightEar: !!trDef.occludesEar,
      isSender,
      mirrorForSender: mirrorCharms,
      eyeStyle: rawC.eyeStyle || "auto",
      strokeGradId
    });

    // Resolve per-corner eye expressions (mirrored left/right wink when sender bubble is mirrored!)
    const rawEyeMap = {
      topLeft: mirrorCharms ? rawC.topRightEye : rawC.topLeftEye,
      topRight: mirrorCharms ? rawC.topLeftEye : rawC.topRightEye,
      bottomLeft: mirrorCharms ? rawC.bottomRightEye : rawC.bottomLeftEye,
      bottomRight: mirrorCharms ? rawC.bottomLeftEye : rawC.bottomRightEye
    };
    function resolveSlotEye(slotKey) {
      const slotVal = rawEyeMap[slotKey];
      return (slotVal && slotVal !== "inherit") ? slotVal : (rawC.eyeStyle || "auto");
    }

    // Build corner charms & their automatic knockout masks!
    const baseCharmPalette = {
      strokeMain: recipe.border.color || "#9E8D93",
      accentPink: recipe.silhouette.innerEarColor || "#F4BAC9",
      accentGold: recipe.border.secondaryColor || "#8C704D",
      accentViolet: recipe.fill.color.toLowerCase().startsWith("#0") ? "#BD96E0" : "#7A5496",
      fillBg: recipe.fill.color || "#FFF6F8",
      metallicSilver: !!recipe.border.metallicSilver,
      silverGradId,
      customText: rawC.customText || "乖~",
      customTextColor: rawC.customTextColor || recipe.border.color || "#9E8D93",
      customTextBgColor: rawC.customTextBgColor || "#FFFFFF"
    };

    const anchors = {
      topLeft: { x: x0, y: y0, flipX: mirrorCharms },
      topRight: { x: x1, y: y0, flipX: mirrorCharms },
      bottomLeft: { x: x0, y: y1, flipX: mirrorCharms },
      bottomRight: { x: x1, y: y1, flipX: mirrorCharms }
    };

    let maskKnockouts = "";
    let charmArts = "";

    const sourceSlotMap = {
      topLeft: mirrorCharms ? "topRight" : "topLeft",
      topRight: mirrorCharms ? "topLeft" : "topRight",
      bottomLeft: mirrorCharms ? "bottomRight" : "bottomLeft",
      bottomRight: mirrorCharms ? "bottomLeft" : "bottomRight"
    };

    Object.keys(anchors).forEach((slotKey) => {
      const cid = slotMap[slotKey];
      const cdef = CHARMS[cid];
      if (!cdef || cdef.id === "none" || !cdef.render) return;
      const anc = anchors[slotKey];
      const origSlot = sourceSlotMap[slotKey];
      const off = (rawC.offsets && rawC.offsets[origSlot]) || { x: 0, y: 0 };
      const offX = anc.flipX ? -off.x : off.x;
      const posX = anc.x + (cdef.dx || 0) + offX;
      const posY = anc.y + (cdef.dy || 0) + off.y;
      const shouldFlip = anc.flipX && !cdef.noMirror;
      const scaleTransform = shouldFlip ? " scale(-1,1)" : "";
      const slotPalette = Object.assign({}, baseCharmPalette, { eyeStyle: resolveSlotEye(slotKey) });
      const rendered = cdef.render(slotPalette);
      if (rendered.knockout) {
        maskKnockouts += `<g transform="translate(${posX.toFixed(2)}, ${posY.toFixed(2)})${scaleTransform}" fill="#000" stroke="#000" stroke-width="5.2" stroke-linejoin="round">${rendered.knockout}</g>`;
      }
      if (rendered.art) {
        charmArts += `<g transform="translate(${posX.toFixed(2)}, ${posY.toFixed(2)})${scaleTransform}">${rendered.art}</g>`;
      }
    });

    // Defs: Sterling Silver Gradient, Fill Gradient, Stroke Gradient, Knockout Mask, Wobble
    const fill = recipe.fill;
    const brd = recipe.border;
    let fillAttr = "none";
    let defsSVG = `
      <linearGradient id="${silverGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#8F9AA8"/>
        <stop offset="28%" stop-color="#F6F9FC"/>
        <stop offset="54%" stop-color="#AEBAC8"/>
        <stop offset="78%" stop-color="#EEF3F8"/>
        <stop offset="100%" stop-color="#85909E"/>
      </linearGradient>`;

    if (fill.enabled) {
      const c1 = fill.color || "#FFF4F7";
      const c2 = fill.secondaryColor || c1;
      if (fill.style === "silver-sheen") {
        defsSVG += `
          <linearGradient id="${fillGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
            <stop offset="38%" stop-color="#FFFFFF" stop-opacity="${clamp(fill.opacity * 0.98, 0, 1)}"/>
            <stop offset="72%" stop-color="${c2}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
            <stop offset="100%" stop-color="${c1}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
          </linearGradient>`;
        fillAttr = `url(#${fillGradId})`;
      } else if (fill.style === "blush") {
        defsSVG += `
          <radialGradient id="${fillGradId}" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${clamp(fill.opacity * 0.92, 0, 1)}"/>
            <stop offset="68%" stop-color="${c1}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
            <stop offset="100%" stop-color="${c2}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
          </radialGradient>`;
        fillAttr = `url(#${fillGradId})`;
      } else if (fill.style === "linear") {
        defsSVG += `
          <linearGradient id="${fillGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
            <stop offset="100%" stop-color="${c2}" stop-opacity="${clamp(fill.opacity, 0, 1)}"/>
          </linearGradient>`;
        fillAttr = `url(#${fillGradId})`;
      } else {
        fillAttr = c1;
      }
    }

    const sc1 = brd.color || "#A89B9E";
    const sc2 = brd.secondaryColor || sc1;
    if (brd.metallicSilver) {
      defsSVG += `
        <linearGradient id="${strokeGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${sc1}"/>
          <stop offset="26%" stop-color="#FFFFFF"/>
          <stop offset="52%" stop-color="${sc2}"/>
          <stop offset="78%" stop-color="#F4F8FC"/>
          <stop offset="100%" stop-color="${sc1}"/>
        </linearGradient>`;
    } else {
      defsSVG += `
        <linearGradient id="${strokeGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${sc1}"/>
          <stop offset="55%" stop-color="${sc2}"/>
          <stop offset="100%" stop-color="${sc1}"/>
        </linearGradient>`;
    }
    defsSVG += `
      <mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="${totalW}" height="${totalH}">
        <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFF"/>
        ${maskKnockouts}
      </mask>`;

    let filterAttr = "";
    if (brd.wobble && brd.wobble > 0.02) {
      const disp = (brd.wobble * 1.45).toFixed(2);
      defsSVG += `
        <filter id="${wobbleFilterId}" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="17" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="${disp}" xChannelSelector="R" yChannelSelector="G"/>
        </filter>`;
      filterAttr = `filter="url(#${wobbleFilterId})"`;
    }

    let dashAttr = "";
    if (brd.continuity === "dashed") {
      const d = Math.max(4, brd.width * 2.8).toFixed(1);
      const g = Math.max(3.5, brd.width * 2.2).toFixed(1);
      dashAttr = `stroke-dasharray="${d} ${g}"`;
    } else if (brd.continuity === "dotted") {
      const gap = Math.max(4.5, brd.width * 2.55).toFixed(1);
      dashAttr = `stroke-dasharray="0.2 ${gap}"`;
    } else if (brd.continuity === "ink-broken") {
      dashAttr = `stroke-dasharray="26 3.5 11 2.8 38 4.2 7 2.5 19 3.2"`;
    }

    const fillOpacityAttr = (fill.enabled && (fill.style === "solid" || fill.style === "paper"))
      ? `fill-opacity="${clamp(fill.opacity, 0, 1)}"`
      : "";

    // Subtle paper fiber lines when style === 'paper' (Moonlit manuscript quiet stationery)
    let paperFibers = "";
    if (fill.enabled && fill.style === "paper") {
      paperFibers = `
        <g opacity="0.11" stroke="${sc1}" stroke-width="0.5" pointer-events="none">
          <path d="M${x0 + 10},${y0 + 9} q12,-1.5 26,0.5 M${x1 - 38},${y1 - 8} q11,1.2 22,-0.6"/>
        </g>`;
    }

    let strokeGroup = "";
    if (brd.enabled) {
      const pathsHTML = contour.strokePaths
        .map((d) => `<path d="${d}" fill="none" stroke="url(#${strokeGradId})" stroke-width="${brd.width}" stroke-opacity="${brd.opacity ?? 1}" stroke-linecap="round" stroke-linejoin="round" ${dashAttr}/>`)
        .join("");
      strokeGroup = `<g mask="url(#${maskId})" ${filterAttr}>${pathsHTML}${contour.extraSVG}</g>`;
    } else if (contour.extraSVG) {
      strokeGroup = `<g mask="url(#${maskId})">${contour.extraSVG}</g>`;
    }

    const scatterSVG = renderAccentScatter(x0, y0, x1, y1, rawC.accentScatter, recipe);

    let fillFilterAttr = "";
    if (fill.enabled && (fill.softShadow || !brd.enabled)) {
      // Soft airy marshmallow elevation so borderless bubbles (and soft cards) stand out cleanly on any background!
      const shOpacity = !brd.enabled ? "0.10" : "0.06";
      defsSVG += `
        <filter id="${shadowFilterId}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="3.8" flood-color="${sc1}" flood-opacity="${shOpacity}"/>
        </filter>`;
      if (fill.softShadow !== false) {
        fillFilterAttr = `filter="url(#${shadowFilterId})"`;
      }
    }

    return `
      <svg xmlns="${SVG_NS}" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="${vbW}" height="${vbH}" class="fb-svg-layer" style="overflow:visible;" aria-hidden="true">
        <defs>${defsSVG}</defs>
        ${fill.enabled ? `<path d="${contour.fillPath}" fill="${fillAttr}" ${fillOpacityAttr} ${fillFilterAttr}/>` : ""}
        ${paperFibers}
        ${strokeGroup}
        ${scatterSVG}
        <g class="fb-charms-layer">${charmArts}</g>
      </svg>`;
  }

  function computeVisibleOverhang(recipe, isSender, mirrorForSender) {
    const r = normalizeRecipe(recipe);
    const shape = String(r.silhouette.shape || "rounded");
    const rawC = r.charms || {};
    const mirrorCharms = !!isSender && !!mirrorForSender;
    const hasWhiskers = !!r.silhouette.whiskers;
    const hasTail = r.silhouette.tail && r.silhouette.tail !== "none";

    let overL = 4, overR = 4, overT = 4, overB = hasTail ? 12 : 4;
    if (shape === "loaf-cat" || shape === "loaf-corgi") {
      overT = 22; overB = 6; overL = 18; overR = 16;
    } else if (["cat", "bear", "bunny", "fox", "koala", "piggy", "lion", "devil-cute", "crown", "ribbon", "cat-paw"].includes(shape)) {
      overT = Math.ceil((r.silhouette.earSize || 14) + 6);
      overL = hasWhiskers ? 14 : 6;
      overR = hasWhiskers ? 14 : 6;
    } else if (shape === "cloud" || shape === "scallop" || shape === "stamp") {
      overT = 8; overR = 8; overB = 8; overL = 8;
    }
    if (rawC.accentScatter && rawC.accentScatter !== "none") {
      overL = Math.max(overL, 12); overR = Math.max(overR, 12);
      overT = Math.max(overT, 10); overB = Math.max(overB, 10);
    }

    const slotMap = {
      topLeft: mirrorCharms ? rawC.topRight : rawC.topLeft,
      topRight: mirrorCharms ? rawC.topLeft : rawC.topRight,
      bottomLeft: mirrorCharms ? rawC.bottomRight : rawC.bottomLeft,
      bottomRight: mirrorCharms ? rawC.bottomLeft : rawC.bottomRight
    };
    const origMap = {
      topLeft: mirrorCharms ? "topRight" : "topLeft",
      topRight: mirrorCharms ? "topLeft" : "topRight",
      bottomLeft: mirrorCharms ? "bottomRight" : "bottomLeft",
      bottomRight: mirrorCharms ? "bottomLeft" : "bottomRight"
    };
    const rawText = String(rawC.customText || "乖~").slice(0, 8);
    let badgeHalfW = 24;
    let unitW = 0;
    for (let i = 0; i < rawText.length; i++) unitW += rawText.charCodeAt(i) > 255 ? 11.8 : 7.5;
    badgeHalfW = Math.min(68, Math.max(24, Math.ceil((unitW + 18) / 2)));

    for (const slot of ["topLeft", "topRight", "bottomLeft", "bottomRight"]) {
      const cid = slotMap[slot];
      const cdef = CHARMS[cid];
      if (!cdef || cid === "none" || !cdef.render) continue;
      const isText = cid.startsWith("custom-");
      const hw = isText ? badgeHalfW : 24;
      const hh = isText ? 22 : 24;
      const off = (rawC.offsets && rawC.offsets[origMap[slot]]) || { x: 0, y: 0 };
      const ox = mirrorCharms ? -(Number(off.x) || 0) : (Number(off.x) || 0);
      const oy = Number(off.y) || 0;
      const dx = (cdef.dx || 0) + ox;
      const dy = (cdef.dy || 0) + oy;
      if (slot === "topLeft" || slot === "bottomLeft") overL = Math.max(overL, Math.ceil(hw - dx));
      if (slot === "topRight" || slot === "bottomRight") overR = Math.max(overR, Math.ceil(hw + dx));
      if (slot === "topLeft" || slot === "topRight") overT = Math.max(overT, Math.ceil(hh - dy));
      if (slot === "bottomLeft" || slot === "bottomRight") overB = Math.max(overB, Math.ceil(hh + dy));
    }

    return {
      top: clamp(Math.ceil(overT), 4, 84),
      right: clamp(Math.ceil(overR), 4, 84),
      bottom: clamp(Math.ceil(overB), 4, 84),
      left: clamp(Math.ceil(overL), 4, 84)
    };
  }

  function computeSafePadding(recipe, isSender, mirrorForSender) {
    const pad = recipe.text.padding || { top: 12, bottom: 12, leading: 16, trailing: 16 };
    const ch = recipe.charms || {};
    const hasLeft = (ch.topLeft && ch.topLeft !== "none") || (ch.bottomLeft && ch.bottomLeft !== "none");
    const hasRight = (ch.topRight && ch.topRight !== "none") || (ch.bottomRight && ch.bottomRight !== "none");
    const hasTopBig = !!(
      (CHARMS[ch.topLeft] && CHARMS[ch.topLeft].occludesEar) ||
      (CHARMS[ch.topRight] && CHARMS[ch.topRight].occludesEar)
    );
    const isLoaf = String(recipe.silhouette.shape || "").startsWith("loaf-");
    const baseL = (isLoaf ? Math.max(pad.leading, 24) : pad.leading) + (hasLeft ? 3 : 0);
    const baseR = pad.trailing + (hasRight ? 3 : 0);
    const baseT = isLoaf ? Math.min(pad.top, 8) : (pad.top + (hasTopBig ? 3 : 0));
    const baseB = isLoaf ? Math.min(pad.bottom, 8) : pad.bottom;
    const mirrored = !!isSender && !!mirrorForSender;
    return {
      top: baseT,
      bottom: baseB,
      left: mirrored ? baseR : baseL,
      right: mirrored ? baseL : baseR,
      minHeight: isLoaf ? 30 : 36
    };
  }

  // ============================================================================
  // 5. DOM MOUNTING HELPER & <flex-bubble> CUSTOM ELEMENT
  // ============================================================================
  function mountBubble(el, recipeInput, options) {
    const recipe = normalizeRecipe(recipeInput);
    const opts = options || {};
    el.classList.add("fb-bubble-host");

    let contentEl = el.querySelector(".fb-bubble-content");
    let bgHolder = el.querySelector(".fb-bubble-bg");
    if (!contentEl) {
      const existingHTML = el.innerHTML;
      el.innerHTML = "";
      bgHolder = document.createElement("div");
      bgHolder.className = "fb-bubble-bg";
      bgHolder.style.inset = "-84px";
      contentEl = document.createElement("div");
      contentEl.className = "fb-bubble-content";
      contentEl.innerHTML = existingHTML;
      el.appendChild(bgHolder);
      el.appendChild(contentEl);
    } else if (bgHolder) {
      bgHolder.style.inset = "-84px";
    }

    if (opts.text !== undefined) {
      contentEl.textContent = opts.text;
    }

    const sp = computeSafePadding(recipe, !!opts.isSender, !!opts.mirrorForSender);
    const ov = computeVisibleOverhang(recipe, !!opts.isSender, !!opts.mirrorForSender);
    el.style.margin = `${Math.max(8, ov.top)}px ${Math.max(10, ov.right)}px ${Math.max(8, ov.bottom)}px ${Math.max(10, ov.left)}px`;
    if (bgHolder) {
      bgHolder.style.inset = `${-ov.top}px ${-ov.right}px ${-ov.bottom}px ${-ov.left}px`;
    }
    contentEl.style.padding = `${sp.top}px ${sp.right}px ${sp.bottom}px ${sp.left}px`;
    contentEl.style.minHeight = `${sp.minHeight}px`;
    contentEl.style.color = recipe.text.color || "#5C4F54";

    function redraw() {
      const rect = contentEl.getBoundingClientRect();
      const w = Math.max(44, Math.ceil(rect.width || contentEl.offsetWidth || 80));
      const h = Math.max(sp.minHeight, Math.ceil(rect.height || contentEl.offsetHeight || sp.minHeight));
      bgHolder.innerHTML = buildBubbleSVGString(w, h, recipe, Object.assign({}, opts, { tightBleed: ov }));
    }

    redraw();

    if (typeof ResizeObserver !== "undefined") {
      if (el._fbObserver) el._fbObserver.disconnect();
      el._fbObserver = new ResizeObserver(() => redraw());
      el._fbObserver.observe(contentEl);
    }

    return { redraw, element: el };
  }

  // Register <flex-bubble> Web Component so friends can write <flex-bubble preset="pink-brown-star-cat">你好！</flex-bubble>
  if (typeof customElements !== "undefined" && !customElements.get("flex-bubble")) {
    class FlexBubbleElement extends HTMLElement {
      static get observedAttributes() {
        return ["preset", "recipe", "sender"];
      }
      connectedCallback() {
        this._render();
      }
      attributeChangedCallback() {
        if (this.isConnected) this._render();
      }
      _render() {
        let recipe = PRESETS[0];
        const presetId = this.getAttribute("preset");
        if (presetId) {
          const found = PRESETS.find((p) => p.id === presetId);
          if (found) recipe = found;
        }
        const rawJson = this.getAttribute("recipe");
        if (rawJson) {
          try {
            recipe = normalizeRecipe(JSON.parse(rawJson));
          } catch (e) {}
        }
        const isSender = this.hasAttribute("sender") && this.getAttribute("sender") !== "false";
        mountBubble(this, recipe, { isSender, mirrorForSender: true });
      }
    }
    customElements.define("flex-bubble", FlexBubbleElement);
  }

  /**
   * Auto-mounts & watches dynamic chat messages (ideal for SillyTavern 酒馆, 小手机, iOS PWA shells)
   */
  function observeChatContainer(rootEl, selector, rawRecipe, isSenderFn) {
    const targetRoot = rootEl || document.body;
    const apply = (node) => {
      if (!node || node.nodeType !== 1) return;
      const matches = node.matches && node.matches(selector) ? [node] : [];
      const children = node.querySelectorAll ? Array.from(node.querySelectorAll(selector)) : [];
      matches.concat(children).forEach((msgEl) => {
        const sender = typeof isSenderFn === "function" ? !!isSenderFn(msgEl) : false;
        mountBubble(msgEl, rawRecipe, { isSender: sender, mirrorForSender: true });
      });
    };
    apply(targetRoot);
    if (typeof MutationObserver !== "undefined") {
      const mo = new MutationObserver((muts) => {
        muts.forEach((m) => m.addedNodes.forEach(apply));
      });
      mo.observe(targetRoot, { childList: true, subtree: true });
      return mo;
    }
    return null;
  }

  /**
   * Generates a 100% self-contained Pure CSS snippet (inline SVG Data-URIs for all 4 corner charms!)
   * Works in SillyTavern (酒馆自定义CSS) & 小手机气泡美化框 even when <script> tags are disabled!
   */
  function generatePureCssForTavern(rawRecipe, selector) {
    const r = normalizeRecipe(rawRecipe);
    const sel = selector || ".mes_text, .chat-bubble";
    const rawC = r.charms || {};
    const basePalette = {
      strokeMain: r.border.color || "#9E8D93",
      accentPink: r.silhouette.innerEarColor || "#F4BAC9",
      accentGold: r.border.secondaryColor || "#8C704D",
      accentViolet: r.fill.color.toLowerCase().startsWith("#0") ? "#BD96E0" : "#7A5496",
      fillBg: r.fill.color || "#FFF6F8",
      metallicSilver: !!r.border.metallicSilver,
      silverGradId: "fb_st_silv",
      customText: rawC.customText || "乖~",
      customTextColor: rawC.customTextColor || r.border.color || "#9E8D93",
      customTextBgColor: rawC.customTextBgColor || "#FFFFFF"
    };

    function charmDataUri(id, slotEye) {
      const cdef = CHARMS[id];
      if (!cdef || cdef.id === "none" || !cdef.render) return null;
      const eyeStyle = slotEye && slotEye !== "inherit" ? slotEye : (rawC.eyeStyle || "auto");
      const rendered = cdef.render(Object.assign({}, basePalette, { eyeStyle }));
      if (!rendered || !rendered.art) return null;
      const isText = id.startsWith("custom-");
      const w = isText ? 136 : 48;
      const h = isText ? 44 : 48;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}"><defs><linearGradient id="fb_st_silv" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#8F9AA8"/><stop offset="30%" stop-color="#F6F9FC"/><stop offset="56%" stop-color="#AEBAC8"/><stop offset="80%" stop-color="#EEF3F8"/><stop offset="100%" stop-color="#85909E"/></linearGradient></defs>${rendered.art}</svg>`;
      return { uri: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, w, h, isText };
    }

    const ov = computeVisibleOverhang(r, false, false);
    const bgLayers = [];
    const bgPos = [];
    const bgSizes = [];
    const offs = rawC.offsets || {};
    const corners = [
      { slot: "topLeft", id: rawC.topLeft, eye: rawC.topLeftEye, hSide: "left", vSide: "top" },
      { slot: "topRight", id: rawC.topRight, eye: rawC.topRightEye, hSide: "right", vSide: "top" },
      { slot: "bottomLeft", id: rawC.bottomLeft, eye: rawC.bottomLeftEye, hSide: "left", vSide: "bottom" },
      { slot: "bottomRight", id: rawC.bottomRight, eye: rawC.bottomRightEye, hSide: "right", vSide: "bottom" }
    ];
    let padL_after = ov.left, padR_after = ov.right, padT_after = ov.top, padB_after = ov.bottom;
    corners.forEach((c) => {
      const item = charmDataUri(c.id, c.eye);
      if (!item) return;
      const cdef = CHARMS[c.id] || {};
      const off = offs[c.slot] || { x: 0, y: 0 };
      const dispW = item.w;
      const dispH = item.h;
      const totalDx = (cdef.dx || 0) + (Number(off.x) || 0);
      const totalDy = (cdef.dy || 0) + (Number(off.y) || 0);
      if (c.hSide === "left") padL_after = Math.max(padL_after, Math.ceil(dispW / 2 - totalDx));
      else padR_after = Math.max(padR_after, Math.ceil(dispW / 2 + totalDx));
      if (c.vSide === "top") padT_after = Math.max(padT_after, Math.ceil(dispH / 2 - totalDy));
      else padB_after = Math.max(padB_after, Math.ceil(dispH / 2 + totalDy));
    });
    corners.forEach((c) => {
      const item = charmDataUri(c.id, c.eye);
      if (!item) return;
      const cdef = CHARMS[c.id] || {};
      const off = offs[c.slot] || { x: 0, y: 0 };
      const dispW = item.w;
      const dispH = item.h;
      const totalDx = (cdef.dx || 0) + (Number(off.x) || 0);
      const totalDy = (cdef.dy || 0) + (Number(off.y) || 0);
      const hVal = c.hSide === "left" ? (padL_after - dispW / 2 + totalDx) : (padR_after - dispW / 2 - totalDx);
      const vVal = c.vSide === "top" ? (padT_after - dispH / 2 + totalDy) : (padB_after - dispH / 2 - totalDy);
      bgLayers.push(item.uri);
      bgPos.push(`${c.hSide} ${hVal.toFixed(1)}px ${c.vSide} ${vVal.toFixed(1)}px`);
      bgSizes.push(`${dispW}px ${dispH}px`);
    });

    const c1 = r.fill.color || "#FFF3F6";
    const c2 = r.fill.secondaryColor || c1;
    const fillCss = !r.fill.enabled
      ? "transparent"
      : r.fill.style === "silver-sheen"
      ? `linear-gradient(135deg, ${c1} 0%, #FFFFFF 38%, ${c2} 74%, ${c1} 100%)`
      : r.fill.style === "blush"
      ? `radial-gradient(circle at 50% 50%, #FFFFFF 0%, ${c1} 58%, ${c2} 100%)`
      : `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;

    const bStyle = r.border.continuity === "dotted" ? "dotted" : (r.border.continuity === "dashed" ? "dashed" : "solid");
    const borderCss = !r.border.enabled ? "none" : `${r.border.width}px ${bStyle} ${r.border.color}`;
    const shadowCss = r.fill.softShadow !== false ? "0 3px 10px rgba(32, 22, 29, 0.08)" : "none";
    const sp = computeSafePadding(r, false, false);
    const effRadius = r.silhouette.shape === "manuscript" ? Math.max(4, Math.round(r.silhouette.cornerRadius * 0.45)) : (r.silhouette.shape === "stamp" || r.silhouette.shape === "ticket" ? Math.min(r.silhouette.cornerRadius, 12) : r.silhouette.cornerRadius);

    const mT = bgLayers.length > 0 ? Math.max(10, padT_after) : 10;
    const mR = bgLayers.length > 0 ? Math.max(12, padR_after) : 12;
    const mB = bgLayers.length > 0 ? Math.max(10, padB_after) : 10;
    const mL = bgLayers.length > 0 ? Math.max(12, padL_after) : 12;

    const afterSel = sel.split(",").map((s) => s.trim() + "::after").filter(Boolean).join(", ");
    const afterRule =
      bgLayers.length > 0
        ? `
${afterSel} {
  content: "";
  position: absolute;
  inset: ${-padT_after}px ${-padR_after}px ${-padB_after}px ${-padL_after}px;
  pointer-events: none;
  background-image: ${bgLayers.join(", ")};
  background-position: ${bgPos.join(", ")};
  background-size: ${bgSizes.join(", ")};
  background-repeat: no-repeat;
}`
        : "";

    return `/* FlexBubbles 开源通用版 · 酒馆 / 小手机 自适应简化纯 CSS (${r.name} · 框型: ${r.silhouette.shape}) */
/* 提示：如需 100% 像素一致的异形外框（猫耳/云朵/趴趴动物等），请使用导出包内 render.cjs 的 snapshotCSS 或动态 JS 挂载 */
${sel} {
  box-sizing: border-box;
  position: relative;
  display: inline-block;
  margin: ${mT}px ${mR}px ${mB}px ${mL}px;
  min-height: ${sp.minHeight}px;
  padding: ${sp.top}px ${sp.right}px ${sp.bottom}px ${sp.left}px !important;
  color: ${r.text.color} !important;
  background: ${fillCss} !important;
  border: ${borderCss} !important;
  border-radius: ${effRadius}px !important;
  box-shadow: ${shadowCss};
  overflow: visible !important;
}${afterRule}`;
  }

  function renderCharmSVG(raw, slot) {
    const r = normalizeRecipe(raw);
    const c = r.charms;
    const cid = c[slot];
    const charm = CHARMS[cid];
    if (!charm || cid === "none" || !charm.render) return null;
    const eyeVal = c[slot + "Eye"];
    const palette = {
      strokeMain: r.border.color || "#9E8D93",
      accentPink: r.silhouette.innerEarColor || "#F4BAC9",
      accentGold: r.border.secondaryColor || "#8C704D",
      accentViolet: r.fill.color.toLowerCase().startsWith("#0") ? "#BD96E0" : "#7A5496",
      fillBg: r.fill.color || "#FFF6F8",
      metallicSilver: !!r.border.metallicSilver,
      silverGradId: "silver",
      eyeStyle: eyeVal && eyeVal !== "inherit" ? eyeVal : (c.eyeStyle || "auto"),
      customText: c.customText || "乖~",
      customTextColor: c.customTextColor || r.border.color || "#9E8D93",
      customTextBgColor: c.customTextBgColor || "#FFFFFF"
    };
    const rendered = charm.render(palette);
    const bounds = cid.startsWith("custom-") ? [-68, -22, 136, 44] : [-24, -24, 48, 48];
    const stops = [["0%", "#8F9AA8"], ["28%", "#F6F9FC"], ["54%", "#AEBAC8"], ["78%", "#EEF3F8"], ["100%", "#85909E"]];
    return `<svg xmlns="${SVG_NS}" width="${bounds[2]}" height="${bounds[3]}" viewBox="${bounds.join(" ")}"><defs><linearGradient id="silver" x1="0%" y1="0%" x2="100%" y2="100%">${stops.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join("")}</linearGradient></defs>${rendered.art || ""}</svg>`;
  }

  function snapshotCSS(selector, width, height, raw, isSender = false) {
    const r = normalizeRecipe(raw);
    const sp = computeSafePadding(r, isSender, true);
    const ov = computeVisibleOverhang(r, isSender, true);
    const w = Math.max(44, width);
    const h = Math.max(sp.minHeight, height);
    const svg = buildBubbleSVGString(w, h, r, { isSender, mirrorForSender: true, tightBleed: ov });
    const style = `box-sizing:border-box;display:inline-block;margin:${Math.max(8, ov.top)}px ${Math.max(10, ov.right)}px ${Math.max(8, ov.bottom)}px ${Math.max(10, ov.left)}px;width:${w}px;min-height:${h}px;color:${r.text.color};padding:${sp.top}px ${sp.right}px ${sp.bottom}px ${sp.left}px;`;
    const target = selector.split(",").map((s) => s.trim() + "::before").join(", ");
    const image = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    return `${selector} {position:relative;isolation:isolate;${style}}\n${target} {content:' ';position:absolute;pointer-events:none;z-index:-1;left:${-ov.left}px;top:${-ov.top}px;width:${w + ov.left + ov.right}px;height:${h + ov.top + ov.bottom}px;background:${image} no-repeat center/100% 100%;}`;
  }

  return {
    CHARMS,
    PRESETS,
    CUTE_FONT_STACK,
    renderMochiEyes,
    normalizeRecipe,
    buildBubbleSVGString,
    renderBubbleSVG: buildBubbleSVGString,
    renderCharmSVG,
    snapshotCSS,
    mountBubble,
    observeChatContainer,
    generatePureCssForTavern
  };
});
