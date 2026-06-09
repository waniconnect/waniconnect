"""Crop brand_image_asset.png sprite sheet into web-ready assets."""
from PIL import Image
import os

BASE = os.path.join(os.path.dirname(__file__), '..', 'public')
SRC = os.path.join(BASE, 'brand_image_asset.png')


def maroon_pixel(px):
    r, g, b = px[:3]
    return r > 95 and g < 60 and b < 60 and r > g + 25


def clean_app_icon(img):
    w, h = img.size
    # Drop "512x512" caption under the tile
    content_h = max(1, h - 72)
    top = img.crop((0, 0, w, content_h))
    side = min(top.size)
    left = max(0, (top.size[0] - side) // 2)
    return top.crop((left, 0, left + side, side))


def trim_content(img, pad=4):
    pixels = img.load()
    cw, ch = img.size

    def is_content(px):
        r, g, b = px[:3]
        return not (r > 248 and g > 245 and b > 235)

    xs, ys = [], []
    for y in range(ch):
        for x in range(cw):
            if is_content(pixels[x, y]):
                xs.append(x)
                ys.append(y)
    if not xs:
        return img
    bbox = (
        max(0, min(xs) - pad),
        max(0, min(ys) - pad),
        min(cw, max(xs) + pad),
        min(ch, max(ys) + pad),
    )
    return img.crop(bbox)


def find_app_icon_box(im):
    px = im.load()
    pts = []
    for y in range(120, 620):
        for x in range(40, 500):
            if maroon_pixel(px[x, y]):
                pts.append((x, y))
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    # Keep the left maroon tile (512); ignore the 1024 preview on the right.
    xmax = min(max(xs), 478)
    return (min(xs) - 2, min(ys) - 2, xmax + 2, max(ys) + 2)


def main():
    im = Image.open(SRC)
    app_box = find_app_icon_box(im)
    crops = {
        'brand-app-icon.png': app_box,
        'brand-favicon.png': (48, 648, 310, 868),
        'brand-full-logo.png': (700, 148, 1210, 628),
        'brand-horizontal-logo.png': (48, 708, 1210, 848),
        'brand-logo-mark.png': (738, 1055, 1195, 1235),
    }
    for name, box in crops.items():
        cropped = im.crop(box)
        if name == 'brand-app-icon.png':
            cropped = clean_app_icon(cropped)
        else:
            cropped = trim_content(cropped)
        path = os.path.join(BASE, name)
        cropped.save(path, optimize=True)
        print(f'{name}: box={box} -> {cropped.size}')


if __name__ == '__main__':
    main()
