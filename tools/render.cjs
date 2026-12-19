// Imported by your backend or invoked as: node render.cjs recipe.json 220 64 received [--png]
require("./skin/label-glyphs.js");
const kit = require("./skin/renderer.js");

function render(recipe, width, height, sender = false) {
  if (![width, height].every((n) => Number.isFinite(n) && n > 0 && n <= 8192)) {
    throw Error("Invalid bubble size");
  }
  return kit.renderBubbleSVG(width, height, recipe, { isSender: sender, mirrorForSender: true });
}

async function png(recipe, width, height, sender = false, scale = 1) {
  if (![1, 2, 3].includes(scale)) throw Error("Use scale 1, 2 or 3");
  const svg = render(recipe, width, height, sender);
  return require("sharp")(Buffer.from(svg), { density: 72 * scale }).png().toBuffer();
}

module.exports = { render, png, renderCharm: kit.renderCharmSVG, css: kit.snapshotCSS };

if (require.main === module) {
  const [file = "recipe.json", w = "220", h = "64", side = "received"] = process.argv.slice(2);
  const recipe = JSON.parse(require("node:fs").readFileSync(file, "utf8"));
  if (process.argv.includes("--png")) {
    png(recipe, Number(w), Number(h), side === "sent")
      .then((bytes) => process.stdout.write(bytes))
      .catch((e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
  } else {
    process.stdout.write(render(recipe, Number(w), Number(h), side === "sent"));
  }
}
