# -*- coding: utf-8 -*-
"""Anthropic 六团队评测中文图解版：官方陶土橙风格图标与封面生成器。

用法：
  python ms-research/make_anthropic_assets.py

设计原则（对齐 anthropic.com / claude.com 官网视觉语言）：
- 米白纸感底 #FAF9F5 / #F0EEE6，陶土橙 #D97757 单一主强调色，深炭字 #141413。
- 衬线中文标题（Source Han Serif SC Heavy），大量留白，细线分隔，不堆渐变重阴影。
- 图标符号：Claude 式星芒 sunburst + 环绕六点（代表六家团队），不复制官方 Logo。
- 封面构图：六团队磁贴 2×3 排布 + 中央星芒，与课程主题强绑定。
"""
import math
import os
import sys
import zipfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = ROOT

FONT_SERIF = 'C:/Windows/Fonts/Source Han Serif SC Heavy (TrueType).ttf'
FONT_CN = 'C:/Windows/Fonts/Noto Sans SC Medium (TrueType).otf'
FONT_CN_B = 'C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf'
FONT_SE = 'C:/Windows/Fonts/seguisb.ttf'
FONT_SE_R = 'C:/Windows/Fonts/segoeui.ttf'
FONT_MONO = 'C:/Windows/Fonts/consola.ttf'

PAPER = (250, 249, 245)
PAPER2 = (240, 238, 230)
CLAY = (217, 119, 87)
CLAY_D = (139, 62, 32)
CLAY_L = (224, 138, 107)
INK = (20, 20, 19)
INK2 = (92, 90, 85)
LINE = (227, 223, 213)
TEAM_COLORS = [CLAY, (98, 154, 144), (106, 155, 204), (212, 162, 127), (144, 125, 143), (191, 78, 67)]

TEAMS = ['Optiver', 'Rogo', 'Deloitte', 'Walleye', 'Factory', 'Box']


def font(path, size):
    return ImageFont.truetype(path, size)


def tw(d, text, f):
    b = d.textbbox((0, 0), text, font=f)
    return b[2] - b[0], b[3] - b[1]


def shadow_rect(im, box, radius, fill, shadow=(20, 16, 12, 46), offset=(0, 10), blur=16):
    x0, y0, x1, y1 = box
    pad = blur * 3
    layer = Image.new('RGBA', (x1 - x0 + pad * 2, y1 - y0 + pad * 2), (0, 0, 0, 0))
    dl = ImageDraw.Draw(layer)
    dl.rounded_rectangle((pad, pad, pad + (x1 - x0), pad + (y1 - y0)), radius, fill=shadow)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    im.alpha_composite(layer, (x0 - pad + offset[0], y0 - pad + offset[1]))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box, radius, fill=fill)


def paper_bg(w, h, grain=True):
    im = Image.new('RGBA', (w, h), PAPER + (255,))
    d = ImageDraw.Draw(im)
    for gy in range(0, h, 96):
        d.line([(0, gy), (w, gy)], fill=LINE + (70,), width=1)
    if grain:
        d2 = ImageDraw.Draw(im)
        for gy in range(0, h, 8):
            for gx in range(0, w, 8):
                if (gx // 8 + gy // 8) % 23 == 0:
                    d2.point((gx, gy), fill=(210, 200, 188, 40))
    return im


def sunburst(d, cx, cy, r, color, rays=12, width=None, inner=0.42):
    """Claude 式星芒：12 条放射短线。"""
    if width is None:
        width = max(3, r // 9)
    for i in range(rays):
        a = math.pi * 2 * i / rays - math.pi / 2
        x1 = cx + math.cos(a) * r * inner
        y1 = cy + math.sin(a) * r * inner
        x2 = cx + math.cos(a) * r
        y2 = cy + math.sin(a) * r
        d.line([(x1, y1), (x2, y2)], fill=color, width=width)
    d.ellipse((cx - r * 0.16, cy - r * 0.16, cx + r * 0.16, cy + r * 0.16), fill=color)


def icon(dark=False):
    S = 1024
    bg = (24, 23, 22) if dark else PAPER
    fg = CLAY if not dark else CLAY
    im = Image.new('RGBA', (S, S), bg + (255,))
    d = ImageDraw.Draw(im)
    pad = 148
    d.rounded_rectangle((pad // 3, pad // 3, S - pad // 3, S - pad // 3), 208,
                        outline=(LINE if not dark else (70, 66, 62)), width=6)
    cx, cy, r = S // 2, S // 2 - 60, 236
    sunburst(d, cx, cy, r, fg, rays=12)
    # 六点环绕：代表六家团队
    orbit = r + 96
    for i, col in enumerate(TEAM_COLORS):
        a = math.pi * 2 * i / 6 - math.pi / 2
        px, py = cx + math.cos(a) * orbit, cy + math.sin(a) * orbit
        d.ellipse((px - 34, py - 34, px + 34, py + 34), fill=col)
    f = font(FONT_SERIF, 120)
    t = '评测'
    w_, _h = tw(d, t, f)
    d.text((cx - w_ / 2, cy + r + 120), t, font=f, fill=(INK if not dark else PAPER))
    return im


def kicker(im, text, y, color=INK2):
    d = ImageDraw.Draw(im)
    f = font(FONT_CN, 40)
    w_, _h = tw(d, text, f)
    x = (im.size[0] - w_) // 2
    d.text((x, y), text, font=f, fill=color)
    d.line([(x - 88, y + 30), (x - 24, y + 30)], fill=CLAY, width=6)
    d.line([(x + w_ + 24, y + 30), (x + w_ + 88, y + 30)], fill=CLAY, width=6)


def team_grid(im, cx, top):
    """2×3 六团队磁贴。"""
    d = ImageDraw.Draw(im)
    cw, ch, gap = 340, 168, 26
    x0 = cx - (cw * 3 + gap * 2) // 2
    for i, name in enumerate(TEAMS):
        r_, c_ = divmod(i, 3)
        x = x0 + c_ * (cw + gap)
        y = top + r_ * (ch + gap)
        shadow_rect(im, (x, y, x + cw, y + ch), 22, (255, 255, 255, 252))
        d = ImageDraw.Draw(im)
        col = TEAM_COLORS[i]
        d.ellipse((x + 30, y + ch // 2 - 12, x + 54, y + ch // 2 + 12), fill=col)
        f = font(FONT_SE, 52)
        d.text((x + 78, y + ch // 2 - 34), name, font=f, fill=INK)
    return d


def cover_a():
    """封面 A：大标题 + 六团队磁贴 + 中央星芒。"""
    W, H = 1536, 2048
    im = paper_bg(W, H)
    d = ImageDraw.Draw(im)
    # 顶部官方栏目条
    d.rectangle((0, 0, W, 12), fill=CLAY)
    kicker(im, 'ANTHROPIC 官方文章 · 中文图解版', 128)
    # 衬线大标题
    f1 = font(FONT_SERIF, 168)
    t1 = 'Anthropic 教你'
    w_, _h = tw(d, t1, f1)
    d.text(((W - w_) / 2, 236), t1, font=f1, fill=INK)
    f2 = font(FONT_SERIF, 190)
    t2 = '评测新模型'
    w_, _h = tw(d, t2, f2)
    x2 = (W - w_) / 2
    d.rounded_rectangle((x2 - 36, 452, x2 + w_ + 36, 692), 28, fill=CLAY + (255,))
    d.text((x2, 468), t2, font=f2, fill=PAPER)
    # 英文原题
    f3 = font(FONT_SE_R, 40)
    t3 = 'How to evaluate new models'
    w_, _h = tw(d, t3, f3)
    d.text(((W - w_) / 2, 736), t3, font=f3, fill=INK2)
    f3b = font(FONT_SE_R, 34)
    t3b = 'four best practices from six teams · by Sara Mote'
    w_, _h = tw(d, t3b, f3b)
    d.text(((W - w_) / 2, 794), t3b, font=f3b, fill=INK2)
    # 中央星芒
    sunburst(d, W // 2, 1010, 120, CLAY, rays=12)
    # 六团队磁贴
    team_grid(im, W // 2, 1180)
    # 底部数据条
    stats = [('4 大', '官方实践'), ('14 节', '中文图解'), ('48 张', '术语卡')]
    y = 1668
    d.line([(W // 2 - 560, y - 26), (W // 2 + 560, y - 26)], fill=LINE, width=3)
    seg = 1120 // 3
    for i, (num, lab) in enumerate(stats):
        sx = W // 2 - 560 + i * seg + seg // 2
        f5 = font(FONT_SERIF, 84)
        w_, _h = tw(d, num, f5)
        d.text((sx - w_ / 2, y), num, font=f5, fill=(CLAY if i == 0 else INK))
        f6 = font(FONT_CN, 36)
        w_, _h = tw(d, lab, f6)
        d.text((sx - w_ / 2, y + 108), lab, font=f6, fill=INK2)
    d.line([(W // 2 - 560, y + 196), (W // 2 + 560, y + 196)], fill=LINE, width=3)
    f7 = font(FONT_CN, 40)
    t7 = '六家顶尖团队怎么考 AI · 零基础也能看懂'
    w_, _h = tw(d, t7, f7)
    d.text(((W - w_) / 2, H - 128), t7, font=f7, fill=INK2)
    return im


def cover_b():
    """封面 B：四大实践步骤条 + 星芒，纸感米白。"""
    W, H = 1536, 2048
    im = paper_bg(W, H)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 12), fill=CLAY)
    kicker(im, 'ANTHROPIC 官方文章 · 中文图解版', 128)
    f1 = font(FONT_SERIF, 140)
    t1 = '不用跑分表'
    w_, _h = tw(d, t1, f1)
    d.text(((W - w_) / 2, 240), t1, font=f1, fill=INK)
    t2 = '也能看懂模型评测'
    w_, _h = tw(d, t2, f1)
    x2 = (W - w_) / 2
    d.text((x2, 424), t2, font=f1, fill=CLAY_D)
    # 四大实践步骤
    steps = [
        ('01', '真实工作出考卷', 'Rogo · Walleye Capital'),
        ('02', '扫遍每个档位', 'Optiver · Deloitte · Factory'),
        ('03', '评分不止过/挂', 'Box · Deloitte'),
        ('04', '给考卷本身体检', 'Optiver · Rogo'),
    ]
    y0 = 640
    for i, (no, tt, who) in enumerate(steps):
        y = y0 + i * 210
        shadow_rect(im, (150, y, W - 150, y + 168), 24, (255, 255, 255, 250))
        d = ImageDraw.Draw(im)
        col = TEAM_COLORS[i]
        d.rounded_rectangle((150 + 28, y + 28, 150 + 128, y + 140), 20, fill=col + (255,))
        f0 = font(FONT_SE, 64)
        d.text((150 + 50, y + 46), no, font=f0, fill=PAPER)
        f_t = font(FONT_CN_B, 62)
        d.text((318, y + 30), tt, font=f_t, fill=INK)
        f_w = font(FONT_SE_R, 36)
        d.text((318, y + 106), who, font=f_w, fill=INK2)
    # 底部星芒收尾
    sunburst(d, W // 2, 1640, 96, CLAY, rays=12)
    f7 = font(FONT_CN, 42)
    t7 = '四大实践 + 官方 checklist，14 节讲完'
    w_, _h = tw(d, t7, f7)
    d.text(((W - w_) / 2, 1790), t7, font=f7, fill=INK2)
    f8 = font(FONT_CN, 34)
    t8 = 'Optiver · Rogo · Deloitte · Walleye Capital · Factory · Box'
    w_, _h = tw(d, t8, f8)
    d.text(((W - w_) / 2, H - 116), t8, font=f8, fill=INK2)
    return im


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    icon(False).convert('RGB').save(os.path.join(OUT_DIR, '图标-Anthropic评测-星芒-米白.png'))
    icon(True).convert('RGB').save(os.path.join(OUT_DIR, '图标-Anthropic评测-星芒-深色.png'))
    cover_a().convert('RGB').save(os.path.join(OUT_DIR, '封面-Anthropic评测-A-六团队.png'))
    cover_b().convert('RGB').save(os.path.join(OUT_DIR, '封面-Anthropic评测-B-零基础.png'))
    zpath = os.path.join(OUT_DIR, 'Anthropic评测-icon与封面.zip')
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in ['图标-Anthropic评测-星芒-米白.png', '图标-Anthropic评测-星芒-深色.png',
                  '封面-Anthropic评测-A-六团队.png', '封面-Anthropic评测-B-零基础.png']:
            z.write(os.path.join(OUT_DIR, n), n)
    print('assets written to', OUT_DIR)


if __name__ == '__main__':
    main()
