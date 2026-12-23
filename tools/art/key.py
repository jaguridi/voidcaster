"""Turn generated PNGs into game-ready WebP. Imported by finish.py."""
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def key_green(img):
    """Chroma key: returns straight-alpha RGBA float image, despilled."""
    c = np.asarray(img.convert("RGB")).astype(np.float32) / 255
    border = np.concatenate([c[:8].reshape(-1, 3), c[:, :8].reshape(-1, 3), c[:, -8:].reshape(-1, 3)])
    key = np.median(border, 0)
    mx = np.maximum(c[..., 0], c[..., 2])
    e = c[..., 1] - mx
    r = e / (c[..., 1] + 1e-3)
    bg = smooth(r, .18, .58) * smooth(e, .05, .20)
    a = 1 - bg
    lab, n = ndi.label(a > .5)
    if n > 1:                                    # drop floating specks, keep real parts
        size = ndi.sum(a > .5, lab, range(1, n + 1))
        keep = [i + 1 for i, s in enumerate(size) if s > .0015 * a.size]
        near = ndi.binary_dilation(np.isin(lab, keep), iterations=4)
        a = np.where(near, a, 0)
    a3 = a[..., None]
    lum_key = key * np.clip(c.sum(-1) / key.sum(), 0, 1)[..., None]
    f = np.where(a3 > .02, (c - (1 - a3) * lum_key) / np.maximum(a3, .05), c)
    f = np.clip(f, 0, 1)
    lim = .7 * np.maximum(f[..., 0], f[..., 2]) + .3 * (f[..., 0] + f[..., 2]) / 2
    f[..., 1] = np.minimum(f[..., 1], lim * 1.03)  # despill, including olive spill on browns
    a = np.clip(cv2.GaussianBlur(a, (0, 0), .6) * 1.12 - .08, 0, 1)
    return np.dstack([f, a])

def key_black(img, lo=.035, hi=.30):
    """Emissive subjects on black: alpha from brightness, plus a solid core."""
    c = np.asarray(img.convert("RGB")).astype(np.float32) / 255
    m = c.max(-1)
    a = smooth(cv2.GaussianBlur(m, (0, 0), 1.2), lo, hi)
    a = np.maximum(a, np.clip(m * 1.5, 0, 1) * smooth(m, lo, hi))
    solid = ndi.binary_fill_holes(cv2.GaussianBlur(m, (0, 0), 5) > .10)
    solid = cv2.GaussianBlur(ndi.binary_erosion(solid, iterations=7).astype(np.float32), (0, 0), 6)
    a = np.maximum(a, solid)
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / (min(h, w) * .07)
    a *= np.clip(edge, 0, 1)
    f = np.clip(c / np.maximum(a, .15)[..., None], 0, 1)
    f = np.where(a[..., None] > .6, c, f)
    return np.dstack([f, a])

def grade(rgba, gain=1.0, contrast=1.08):
    f = rgba[..., :3]
    f = np.clip((f - .5) * contrast + .5, 0, 1) * gain
    return np.dstack([np.clip(f, 0, 1), rgba[..., 3]])

def crop(rgba, pad=10):
    ys, xs = np.where(rgba[..., 3] > .04)
    h, w = rgba.shape[:2]
    y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad)
    return rgba[y0:y1, x0:x1]

def to_image(rgba):
    return Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8), "RGBA")
