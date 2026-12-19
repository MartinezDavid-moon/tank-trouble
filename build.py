"""将拆分版源码 (index.html + style.css + game.js) 打包为单文件分发版 D:\\Antigravity\\tank-trouble\\index.html。"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST_FILE = ROOT.parent / "tank-trouble" / "index.html"


def indent_block(text: str, spaces: int = 4) -> str:
    prefix = " " * spaces
    return "\n".join((prefix + line) if line else "" for line in text.rstrip("\n").splitlines())


def build() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "style.css").read_text(encoding="utf-8")
    js = (ROOT / "game.js").read_text(encoding="utf-8")

    css_tag = '  <link rel="stylesheet" href="style.css" />'
    js_tag = '  <script src="game.js"></script>'

    if css_tag not in html:
        raise RuntimeError(f"Missing expected stylesheet link tag: {css_tag}")
    if js_tag not in html:
        raise RuntimeError(f"Missing expected script tag: {js_tag}")

    bundled_css = f"  <style>\n{indent_block(css, 4)}\n  </style>"
    bundled_js = f"  <script>\n{indent_block(js, 4)}\n  </script>"

    output = html.replace(css_tag, bundled_css, 1).replace(js_tag, bundled_js, 1)

    DIST_FILE.parent.mkdir(parents=True, exist_ok=True)
    DIST_FILE.write_text(output, encoding="utf-8", newline="\n")
    print(f"Built single-file bundle: {DIST_FILE} ({len(output.encode('utf-8'))} bytes)")


if __name__ == "__main__":
    build()
