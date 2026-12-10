"""Download Phaser 3.80.1 and Google Fonts (.woff2) into vendor/ for 100% offline use."""

import os
import re
import urllib.request


PHASER_URL = "https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js"
FONTS_CSS_URL = (
    "https://fonts.googleapis.com/css2?"
    "family=Pixelify+Sans:wght@400;600;700&"
    "family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap"
)
# Modern browser UA ensures Google Fonts returns woff2 URLs instead of legacy ttf/eot.
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def download_phaser(vendor_dir: str) -> None:
    os.makedirs(vendor_dir, exist_ok=True)
    out_path = os.path.join(vendor_dir, "phaser.min.js")
    data = fetch_bytes(PHASER_URL)
    with open(out_path, "wb") as fh:
        fh.write(data)
    print(f"Downloaded phaser.min.js ({len(data) / 1024.0:.1f} KB)")


def download_fonts(fonts_dir: str) -> None:
    os.makedirs(fonts_dir, exist_ok=True)
    css_text = fetch_bytes(FONTS_CSS_URL).decode("utf-8")

    # Parse @font-face blocks and keep only the latin subset to keep APK size small.
    blocks = re.findall(r"/\*\s*([^*]+?)\s*\*/\s*(@font-face\s*\{[^}]+\})", css_text)
    local_rules: list[str] = []
    downloaded_urls: dict[str, str] = {}

    for subset, block in blocks:
        if subset.strip() != "latin":
            continue
        family_m = re.search(r"font-family:\s*'([^']+)'", block)
        weight_m = re.search(r"font-weight:\s*([^;]+);", block)
        url_m = re.search(r"url\((https://[^)]+\.woff2)\)", block)
        if not (family_m and weight_m and url_m):
            continue

        family = family_m.group(1)
        weight = weight_m.group(1).strip().replace(" ", "-")
        font_url = url_m.group(1)

        if font_url not in downloaded_urls:
            slug = family.lower().replace(" ", "-")
            filename = f"{slug}-{weight}.woff2"
            out_path = os.path.join(fonts_dir, filename)
            raw = fetch_bytes(font_url)
            with open(out_path, "wb") as fh:
                fh.write(raw)
            downloaded_urls[font_url] = filename
            print(f"Downloaded {filename} ({len(raw) / 1024.0:.1f} KB)")

        local_filename = downloaded_urls[font_url]
        local_block = block.replace(font_url, f"../vendor/fonts/{local_filename}")
        local_rules.append(local_block)

    manifest_path = os.path.join(fonts_dir, "fonts.css")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        fh.write("\n\n".join(local_rules) + "\n")
    print(f"Wrote {len(local_rules)} local @font-face rule(s) to vendor/fonts/fonts.css")


def main() -> None:
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    vendor_dir = os.path.join(root_dir, "vendor")
    download_phaser(vendor_dir)
    download_fonts(os.path.join(vendor_dir, "fonts"))


if __name__ == "__main__":
    main()
