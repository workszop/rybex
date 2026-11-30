# Adds the "messy data" photos to the vision training pool: blurry shots, duplicates of practice-set photos (a leak),
# photos with the wrong operator label and shots of another product from another line. They are new WebP files next to
# the generated photos and entries in manifest.json (split "train", field "trap"), placed among the clean training photos
# so that every photo count in the lab picks some of them up. The lab offers them like any other photo; the team finds them.
# Usage: python3 tools/vision-traps.py   (idempotent: old trap entries and files are replaced), then node tools/vision-bundle.mjs
import json
import os
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, '..', 'assets', 'vision-generated', 'web')
PRODUCTS = os.path.join(HERE, '..', 'assets', 'products')
W, H = 320, 400

with open(os.path.join(DIR, 'manifest.json'), encoding='utf-8') as f:
    manifest = json.load(f)
images = [e for e in manifest['images'] if 'trap' not in e]
for name in os.listdir(DIR):
    if name.startswith('train_') and name.endswith('.webp') and int(name[6:9]) > 90:
        os.remove(os.path.join(DIR, name))

train = [e for e in images if e['split'] == 'train']
val = [e for e in images if e['split'] == 'val']
nth = lambda rows, t, i: [e for e in rows if e['type'] == t][i]
load = lambda e: Image.open(os.path.join(DIR, e['file'])).convert('RGB')


def zoom(im, f):
    # A slightly closer shot of the same can: crop the centre and scale back, so the file is not byte-identical.
    w, h = im.size
    dw, dh = int(w * (1 - 1 / f) / 2), int(h * (1 - 1 / f) / 2)
    return im.crop((dw, dh, w - dw, h - dh)).resize((w, h), Image.LANCZOS)


def other_line(name):
    # A packshot of another product, framed like the line camera: the can scaled into 320x400 on the camera's backdrop.
    src = Image.open(os.path.join(PRODUCTS, name)).convert('RGB')
    bg = load(train[2]).getpixel((6, 6))
    out = Image.new('RGB', (W, H), bg)
    src.thumbnail((W - 24, H - 24), Image.LANCZOS)
    out.paste(src, ((W - src.width) // 2, (H - src.height) // 2))
    return out


# [kind, operator label, image, inserted after the n-th clean training photo of that label, extra fields]
TRAPS = [
    ['line', 'ok', other_line('makrela-w-pomidorach.webp'), ('ok', 1), {'line': 3}],
    ['blur', 'dent', load(nth(train, 'dent', 1)).filter(ImageFilter.GaussianBlur(7)), ('dent', 0), {}],
    ['mislabel', 'label', zoom(load(nth(train, 'ok', 20)), 1.04), ('label', 0), {'truth': 'ok'}],
    ['dup', 'code', load(nth(val, 'code', 1)), ('code', 1), {'dupOf': nth(val, 'code', 1)['id']}],
    ['mislabel', 'ok', zoom(load(nth(train, 'dent', 4)), 1.03), ('ok', 4), {'truth': 'dent'}],
    ['blur', 'ok', load(nth(train, 'ok', 30)).filter(ImageFilter.GaussianBlur(6)), ('ok', 11), {}],
    ['dup', 'dent', load(nth(val, 'dent', 2)), ('dent', 3), {'dupOf': nth(val, 'dent', 2)['id']}],
    ['line', 'ok', other_line('tunczyk-w-sosie-wlasnym.webp'), ('ok', 29), {'line': 3}],
]

order = list(train)
for i, (kind, label, im, (after_t, after_n), extra) in enumerate(TRAPS):
    tid = 'train_%03d' % (91 + i)
    im.save(os.path.join(DIR, tid + '.webp'), 'WEBP', quality=72, method=6)
    anchor = nth(train, after_t, after_n)
    order.insert(order.index(anchor) + 1, {'id': tid, 'split': 'train', 'type': label, 'file': tid + '.webp', 'trap': kind, **extra})

manifest['images'] = order + [e for e in images if e['split'] != 'train']
with open(os.path.join(DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
    f.write('\n')
print('manifest.json: %d photos, %d traps' % (len(manifest['images']), len(TRAPS)))
