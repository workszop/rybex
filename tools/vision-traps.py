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
# The source photos are named, not counted: correcting a label must not change which photos become traps.
photo = lambda i: next(e for e in images if e['id'] == i)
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


# [kind, operator label, image, inserted after this clean training photo, extra fields]
TRAPS = [
    ['line', 'ok', other_line('makrela-w-pomidorach.webp'), 'train_004', {'line': 3}],
    ['blur', 'dent', load(photo('train_011')).filter(ImageFilter.GaussianBlur(7)), 'train_010', {}],
    ['mislabel', 'label', zoom(load(photo('train_030')), 1.04), 'train_028', {'truth': 'ok'}],
    ['dup', 'code', load(photo('val_031')), 'train_002', {'dupOf': 'val_031'}],
    ['mislabel', 'ok', zoom(load(photo('train_049')), 1.03), 'train_008', {'truth': 'dent'}],
    ['blur', 'ok', load(photo('train_043')).filter(ImageFilter.GaussianBlur(6)), 'train_018', {}],
    ['dup', 'dent', load(photo('val_015')), 'train_034', {'dupOf': 'val_015'}],
    ['line', 'ok', other_line('tunczyk-w-sosie-wlasnym.webp'), 'train_042', {'line': 3}],
]

order = list(train)
for i, (kind, label, im, after, extra) in enumerate(TRAPS):
    tid = 'train_%03d' % (91 + i)
    im.save(os.path.join(DIR, tid + '.webp'), 'WEBP', quality=72, method=6)
    anchor = photo(after)
    order.insert(order.index(anchor) + 1, {'id': tid, 'split': 'train', 'type': label, 'file': tid + '.webp', 'trap': kind, **extra})

manifest['images'] = order + [e for e in images if e['split'] != 'train']
with open(os.path.join(DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
    f.write('\n')
print('manifest.json: %d photos, %d traps' % (len(manifest['images']), len(TRAPS)))
