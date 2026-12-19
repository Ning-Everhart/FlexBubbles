(function (root) {
  const slots = ["topLeft", "topRight", "bottomLeft", "bottomRight"];
  const slotNames = ["左上", "右上", "左下", "右下"];

  function filesFor(raw) {
    const kit = root.FlexBubbles;
    const files = {};
    const art = root.FlexWorkshopFiles || {};
    const recipe = kit.normalizeRecipe(raw);
    const selected = slots.filter((k) => recipe.charms[k] && recipe.charms[k] !== "none");
    const withText = selected.some((k) => recipe.charms[k].startsWith("custom-"));

    files["recipe.json"] = JSON.stringify(recipe, null, 2);
    files["Package.swift"] = art["Export-Package.swift"];
    files["package.json"] = JSON.stringify(
      { name: "flex-bubbles-selection", private: true, optionalDependencies: { sharp: "0.35.5" } },
      null,
      2
    );
    files["prepare-android.cjs"] = art["prepare-android.cjs"];
    files["skin/renderer.js"] = kit.selectedSource(recipe);
    files["skin/page.html"] = art["page.html"];
    files["skin/bubble.css"] = art["bubble.css"];
    files["skin/label-glyphs.js"] =
      withText && typeof root.FriendsGlyphSource === "function"
        ? root.FriendsGlyphSource()
        : "// This selection contains no text charms.";
    files["skin/default.js"] =
      "globalThis.flexBubbleRecipe=" + JSON.stringify(recipe).replace(/</g, "\\u003c") + ";";

    if (withText) {
      for (const name of ["GenSen-OFL.txt", "Quicksand-OFL.txt", "pako-LICENSE.txt"]) {
        if (art[name]) files["licenses/" + name] = art[name];
      }
    }
    if (art["LICENSE"]) files["licenses/FlexBubbles-MIT.txt"] = art["LICENSE"];

    for (const key of selected) {
      const svg = kit.renderCharmSVG(recipe, key);
      if (svg) files["elements/" + key + "-" + recipe.charms[key] + ".svg"] = svg;
    }
    const bare = kit.normalizeRecipe(recipe);
    slots.forEach((k) => (bare.charms[k] = "none"));
    bare.charms.accentScatter = "none";
    files["elements/bubble.svg"] = kit.renderBubbleSVG(220, 64, bare);
    files["preview.html"] = art["preview.html"];
    files["render.cjs"] = art["render.cjs"];
    files["使用说明.md"] = art["使用说明.md"];

    for (const name of Object.keys(art)) {
      if (name.startsWith("ios/") || name.startsWith("android/")) {
        files[name] = art[name];
      }
    }
    return files;
  }

  function download(data, filename, type) {
    const anchor = document.createElement("a");
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function attach(state, refresh, visible = state) {
    const holder = document.getElementById("slotOffsets");
    const key = document.getElementById("singleSlot");
    if (!holder || !key) return () => {};
    const controls = [];
    for (const [i, slot] of slots.entries()) {
      const opt = new Option(slotNames[i] + "挂件", slot);
      key.add(opt);
      const group = document.createElement("div");
      group.className = "offset-row";
      const title = document.createElement("span");
      title.className = "offset-title";
      title.textContent = slotNames[i];
      group.append(title);
      for (const axis of ["x", "y"]) {
        const label = document.createElement("label");
        label.textContent = axis === "x" ? "横移 " : "纵移 ";
        const input = document.createElement("input");
        input.type = "number";
        input.min = "-24";
        input.max = "24";
        input.step = "1";
        input.value = "0";
        input.setAttribute("aria-label", slotNames[i] + (axis === "x" ? "横移" : "纵移"));
        input.addEventListener("input", () => {
          const c = state().charms;
          c.offsets = c.offsets || {};
          c.offsets[slot] = c.offsets[slot] || { x: 0, y: 0 };
          c.offsets[slot][axis] = Math.max(-24, Math.min(24, Number(input.value) || 0));
          refresh();
        });
        controls.push({ slot, axis, input });
        label.append(input);
        group.append(label);
      }
      holder.append(group);
    }

    const status = document.getElementById("selectionStatus");
    document.getElementById("saveSingle").onclick = () => {
      const r = visible();
      const svg =
        key.value === "bubble"
          ? (() => {
              const v = root.FlexBubbles.normalizeRecipe(r);
              slots.forEach((s) => (v.charms[s] = "none"));
              v.charms.accentScatter = "none";
              return root.FlexBubbles.renderBubbleSVG(220, 64, v);
            })()
          : root.FlexBubbles.renderCharmSVG(r, key.value);
      if (svg) {
        download(svg, (key.value === "bubble" ? "bubble" : r.charms[key.value]) + ".svg", "image/svg+xml");
        status.textContent = "已下载独立矢量 SVG。";
      } else {
        status.textContent = "这个角还没有挂件。";
      }
    };

    async function savePackage(button, single) {
      const r = root.FlexBubbles.normalizeRecipe(visible());
      if (single && key.value !== "bubble" && r.charms[key.value] === "none") {
        status.textContent = "这个角还没有挂件。";
        return;
      }
      if (single) {
        for (const slot of slots) if (slot !== key.value) r.charms[slot] = "none";
        r.charms.accentScatter = "none";
      }
      button.disabled = true;
      status.textContent = "正在整理所选气泡与挂件…";
      try {
        const zip = new root.JSZip();
        for (const [name, data] of Object.entries(filesFor(r))) {
          if (data !== undefined) zip.file(name, data);
        }
        const blob = await zip.generateAsync({
          type: "blob",
          compression: "DEFLATE",
          compressionOptions: { level: 3 }
        });
        download(blob, (r.id || "flex-bubble") + (single ? "-" + key.value : "") + "-所选气泡.zip");
        status.textContent = "已导出，解压后直接打开包里的 preview.html 即可试改。";
      } catch (error) {
        status.textContent = "导出失败：" + error.message;
      } finally {
        button.disabled = false;
      }
    }

    document.getElementById("exportSet").onclick = (e) => savePackage(e.currentTarget, false);
    document.getElementById("singlePack").onclick = (e) => savePackage(e.currentTarget, true);

    return function sync(r) {
      for (const { slot, axis, input } of controls) {
        if (input !== document.activeElement) {
          input.value = (r.charms.offsets && r.charms.offsets[slot] && r.charms.offsets[slot][axis]) || 0;
        }
      }
    };
  }

  root.FlexExport = { filesFor, attach };
})(globalThis);
