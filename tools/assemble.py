from pathlib import Path
import json
import shutil

base = Path(__file__).resolve().parents[1]
web = base / "web"
p = web / "portable"

resources = {
    n: (base / "tools" / n).read_text(encoding="utf-8")
    for n in [
        "Export-Package.swift",
        "prepare-android.cjs",
        "preview.html",
        "使用说明.md",
        "render.cjs",
    ]
}
resources["bubble.css"] = (web / "flex-bubbles.css").read_text(encoding="utf-8")
if (base / "LICENSE").exists():
    resources["LICENSE"] = (base / "LICENSE").read_text(encoding="utf-8")

for n in ["GenSen-OFL.txt", "Quicksand-OFL.txt", "pako-LICENSE.txt", "page.html"]:
    resources[n] = (p / n).read_text(encoding="utf-8")

for f in sorted((base / "Sources/FlexBubbles").glob("*.swift")):
    resources["ios/" + f.relative_to(base).as_posix()] = f.read_text(encoding="utf-8")

for f in sorted((base / "android").rglob("*.kt")):
    resources[f.relative_to(base).as_posix()] = f.read_text(encoding="utf-8")

(p / "workshop-assets.js").write_text(
    "globalThis.FlexWorkshopFiles=" + json.dumps(resources, ensure_ascii=False) + ";\n",
    encoding="utf-8",
)

for dst in [
    base / "Sources/FlexBubbles/Resources/FlexSkin",
    base / "android/src/main/assets/FlexSkin",
]:
    dst.mkdir(parents=True, exist_ok=True)
    for src, n in [
        (p / "page.html", "page.html"),
        (p / "label-glyphs.js", "label-glyphs.js"),
        (web / "flex-bubbles.js", "renderer.js"),
    ]:
        shutil.copyfile(src, dst / n)

print("Assembled workshop-assets.js, iOS FlexSkin, and Android FlexSkin successfully.")
