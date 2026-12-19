const fs = require("node:fs");
const path = require("node:path");
if (!process.argv[2]) throw Error("请传入使用 Jetpack Compose 的安卓模块目录");
const root = path.resolve(process.argv[2], "src/main");
const files = ["renderer.js", "label-glyphs.js", "page.html"].map((n) => [
  "skin/" + n,
  "assets/FlexSkin/" + n
]);
files.push([
  "android/src/main/kotlin/com/flexbubbles/FlexBubble.kt",
  "kotlin/com/flexbubbles/FlexBubble.kt"
]);
const work = files.map(([src, dst]) => [
  fs.readFileSync(path.join(__dirname, src)),
  path.join(root, dst)
]);
for (const [bytes, file] of work) {
  if (fs.existsSync(file) && !fs.readFileSync(file).equals(bytes)) {
    throw Error("请先核对已有文件 " + file);
  }
}
for (const [bytes, file] of work) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}
console.log("FlexBubbles Android Compose resources copied successfully.");
