#!/usr/bin/env python3
"""
Генератор точных векторных PDF-выкроек A4 (масштаб 1:1) для подушки
«Подушки с объёмными сердечками и рюшей» (hearts-pillow) — CraftyNook Home.

Создаёт 3 векторных PDF-файла (по 2 листа A4 каждый) в папке patterns/:
  - patterns/hearts-pillow-30cm.pdf — для подушки 30×30 см (12×12")
  - patterns/hearts-pillow-40cm.pdf — для подушки 40×40 см (16×16")
  - patterns/hearts-pillow-45cm.pdf — для подушки 45×45 см (18×18")

Стандарты:
  - Размер листа: ровно A4 (210 × 297 мм), поля ≥ 14 мм со всех сторон (рамка 14..196 × 14..283 мм)
  - Контрольный квадрат 50 × 50 мм (5 × 5 см) на обоих листах с делениями по 10 мм
  - Математически симметричные сердца (зеркальный кубический Безье)
  - Гладкие скруглённые ручки-капсулы (без «варежек» и большого пальца)
  - Глазки 1:1 в точных диаметрах для большого и маленького сердца
  - Автоматическая проверка геометрии, симметрии, полей и MediaBox

Запуск: python3 scripts/generate_patterns.py
"""

from __future__ import annotations

import math
import os
import re
import tempfile
from pathlib import Path
from typing import Iterable, List, Tuple

from playwright.sync_api import sync_playwright

VERSION = "v1.0.1"
SITE_DOMAIN = "vika01083515559.github.io/hearts-pillow"

BASE_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = BASE_DIR / "patterns"
CHECK_DIR = Path("/tmp/hearts_pdf_check")

# Размеры листа и безопасные поля (мм)
PAGE_W = 210.0
PAGE_H = 297.0
MARGIN = 14.0  # ≥ 12 мм со всех сторон
SAFE_X_MIN = MARGIN
SAFE_X_MAX = PAGE_W - MARGIN  # 196.0 мм
SAFE_Y_MIN = MARGIN
SAFE_Y_MAX = PAGE_H - MARGIN  # 283.0 мм

SEAM_MM = 7.0  # припуск на детали сердечек и ручек (7 мм)

# Палитра CraftyNook Home
COL_INK = "#2D2424"
COL_MUTED = "#6E5D55"
COL_LIGHT_TEXT = "#8B756B"
COL_FRAME = "#D4C6B6"
COL_DIVIDER = "#E6DCD0"
COL_FILL_WARM = "#FAF6F0"
COL_FILL_HEART_BIG = "#F6E9EB"
COL_FILL_HEART_SMALL = "#F7F1E7"
COL_FILL_ARM = "#FBF8F3"
COL_STITCH = "#7B665A"
COL_ACCENT = "#8B623B"
COL_SAGE = "#4B7558"

Point = Tuple[float, float]

SIZES = [
    {
        "slug": "30cm",
        "pillow_cm": 30,
        "pillow_in": "12",
        "label_ru": "30 × 30 см (12 × 12\")",
        "role_ru": "Компактная детская или акцентная подушка",
        "big_heart_w": 120.0,
        "big_heart_h": 110.0,
        "small_heart_w": 94.0,
        "small_heart_h": 86.0,
        "arm_w": 60.0,
        "arm_h": 17.0,
        "arm_sag": 4.5,
        "eye_big_d": 9.0,
        "eye_small_d": 7.0,
        "front_cut": "32 × 32 см",
        "back_cut": "32 × 21 см (×2 дет.)",
        "ruffle_cut": "205 × 12 см (полоса, ×1)",
        "ruffle_fin": "≈ 5 см (сгиб пополам)",
        "zip_note": "Запах 10 см (без молнии)",
    },
    {
        "slug": "40cm",
        "pillow_cm": 40,
        "pillow_in": "16",
        "label_ru": "40 × 40 см (16 × 16\")",
        "role_ru": "Классический размер (как на обложке)",
        "big_heart_w": 152.0,
        "big_heart_h": 140.0,
        "small_heart_w": 120.0,
        "small_heart_h": 110.0,
        "arm_w": 76.0,
        "arm_h": 20.0,
        "arm_sag": 5.5,
        "eye_big_d": 11.0,
        "eye_small_d": 9.0,
        "front_cut": "42 × 42 см",
        "back_cut": "42 × 27 см (×2 дет.)",
        "ruffle_cut": "265 × 14 см (полоса, ×1)",
        "ruffle_fin": "≈ 6 см (сгиб пополам)",
        "zip_note": "Запах 12 см (без молнии)",
    },
    {
        "slug": "45cm",
        "pillow_cm": 45,
        "pillow_in": "18",
        "label_ru": "45 × 45 см (18 × 18\")",
        "role_ru": "Большая диванная подушка",
        "big_heart_w": 168.0,
        "big_heart_h": 154.0,
        "small_heart_w": 132.0,
        "small_heart_h": 122.0,
        "arm_w": 84.0,
        "arm_h": 22.0,
        "arm_sag": 6.0,
        "eye_big_d": 12.0,
        "eye_small_d": 10.0,
        "front_cut": "47 × 47 см",
        "back_cut": "47 × 30 см (×2 дет.)",
        "ruffle_cut": "295 × 15 см (полоса, ×1)",
        "ruffle_fin": "≈ 6,5 см (сгиб пополам)",
        "zip_note": "Запах 13 см (без молнии)",
    },
]


# ============================================================================
# Геометрия: симметричное сердце, смещение на припуск и проверка координат
# ============================================================================

def cubic_bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: float) -> Point:
    u = 1.0 - t
    x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
    y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
    return (x, y)


def build_heart_half_norm(steps_per_seg: int = 120) -> List[Point]:
    """
    Правая половина пухлого симметричного сердца (y направлен ВВЕРХ, как в локальной СК):
    верхний вырез (0, 0.77) -> правая доля -> острый (мягко скруглённый) низ (0, 0).
    """
    s1 = (
        (0.0, 0.77),
        (0.14, 1.04),
        (0.50, 1.02),
        (0.50, 0.62),
    )
    s2 = (
        (0.50, 0.62),
        (0.50, 0.34),
        (0.24, 0.15),
        (0.0, 0.0),
    )
    pts: List[Point] = []
    for i in range(steps_per_seg + 1):
        pts.append(cubic_bezier(*s1, i / steps_per_seg))
    for i in range(1, steps_per_seg + 1):
        pts.append(cubic_bezier(*s2, i / steps_per_seg))
    return pts


def build_symmetric_heart(width_mm: float, height_mm: float, steps_per_seg: int = 120) -> List[Point]:
    """
    Замкнутый полигон сердца в мм, ось симметрии x = 0, y=0 (верхний край = 0) .. y=height_mm (низ)
    в экранной/SVG системе координат (y растёт вниз).
    """
    half_norm = build_heart_half_norm(steps_per_seg)
    max_x = max(p[0] for p in half_norm)
    min_y = min(p[1] for p in half_norm)
    max_y = max(p[1] for p in half_norm)
    sx = (width_mm / 2.0) / max_x
    sy = height_mm / (max_y - min_y)

    # Переводим в SVG y-down: верх (max_y) -> y=0, низ (min_y) -> y=height_mm
    right = [(p[0] * sx, (max_y - p[1]) * sy) for p in half_norm]
    # Строго фиксируем концевые точки на оси x = 0
    right[0] = (0.0, right[0][1])
    right[-1] = (0.0, right[-1][1])
    # Зеркалим идеально точно
    left = [(-x, y) for (x, y) in reversed(right[1:-1])]
    return right + left


def offset_heart_half_outward(right_pts: List[Point], offset_mm: float) -> List[Point]:
    """
    Смещает правую половину сердца (y-down, от верхнего выреза к нижнему кончику)
    наружу на offset_mm. Концевые точки удерживаются строго на оси x = 0,
    чтобы внешняя линия кроя была математически симметричной.
    """
    n = len(right_pts)
    raw: List[Point] = []
    for i in range(n):
        if i == 0:
            # Верхняя ложбинка: сдвигаем строго вверх по оси симметрии
            raw.append((0.0, right_pts[0][1] - offset_mm * 0.88))
            continue
        if i == n - 1:
            # Нижний уголок: сдвигаем строго вниз (умеренный митр без «клюва»)
            raw.append((0.0, right_pts[-1][1] + offset_mm * 1.18))
            continue
        p_prev = right_pts[i - 1]
        p_next = right_pts[i + 1]
        tx = p_next[0] - p_prev[0]
        ty = p_next[1] - p_prev[1]
        length = math.hypot(tx, ty) or 1e-9
        # При движении от верха к низу по правой половине (SVG y-down)
        # касательная направлена вправо-вниз/влево-вниз, внешняя нормаль = (ty, -tx)
        nx, ny = ty / length, -tx / length
        ox = max(0.0, right_pts[i][0] + nx * offset_mm)
        oy = right_pts[i][1] + ny * offset_mm
        raw.append((ox, oy))

    # Лёгкое сглаживание (2 прохода) внутренних точек для безупречно плавной дуги без заломов
    pts = raw[:]
    for _ in range(2):
        nxt = [pts[0]]
        for i in range(1, n - 1):
            px = 0.22 * pts[i - 1][0] + 0.56 * pts[i][0] + 0.22 * pts[i + 1][0]
            py = 0.22 * pts[i - 1][1] + 0.56 * pts[i][1] + 0.22 * pts[i + 1][1]
            nxt.append((max(0.0, px), py))
        nxt.append(pts[-1])
        pts = nxt

    return pts


def build_symmetric_heart_with_seam(
    width_mm: float, height_mm: float, seam_mm: float = SEAM_MM
) -> Tuple[List[Point], List[Point]]:
    """
    Возвращает (finished_pts, cut_pts) в локальных координатах:
    x = 0 (ось симметрии), y = 0 .. height_mm для готового сердца.
    Оба контура 100% математически симметричны.
    """
    half_norm = build_heart_half_norm(110)
    max_x = max(p[0] for p in half_norm)
    min_y = min(p[1] for p in half_norm)
    max_y = max(p[1] for p in half_norm)
    sx = (width_mm / 2.0) / max_x
    sy = height_mm / (max_y - min_y)

    right_fin = [(p[0] * sx, (max_y - p[1]) * sy) for p in half_norm]
    right_fin[0] = (0.0, right_fin[0][1])
    right_fin[-1] = (0.0, right_fin[-1][1])

    right_cut = offset_heart_half_outward(right_fin, seam_mm)

    # Нормализуем так, чтобы самая верхняя точка CUT была ровно y = 0, а нижняя = cut_h
    min_cut_y = min(p[1] for p in right_cut)
    right_fin = [(x, y - min_cut_y) for (x, y) in right_fin]
    right_cut = [(x, y - min_cut_y) for (x, y) in right_cut]

    fin_full = right_fin + [(-x, y) for (x, y) in reversed(right_fin[1:-1])]
    cut_full = right_cut + [(-x, y) for (x, y) in reversed(right_cut[1:-1])]
    return fin_full, cut_full


def assert_symmetry(pts: List[Point], label: str) -> None:
    n = len(pts)
    assert n % 2 == 0, f"{label}: expected even vertex count for exact symmetry, got {n}"
    half = n // 2
    assert abs(pts[0][0]) < 1e-9 and abs(pts[half][0]) < 1e-9, f"{label}: centerline points off x=0"
    max_err = 0.0
    for i in range(1, half):
        x_r, y_r = pts[i]
        x_l, y_l = pts[n - i]
        max_err = max(max_err, abs(x_r + x_l), abs(y_r - y_l))
    assert max_err < 1e-6, f"{label}: symmetry error {max_err} mm exceeds tolerance"


def pts_to_svg_d(pts: Iterable[Point], cx: float, top_y: float) -> str:
    arr = list(pts)
    parts = [f"M {cx + arr[0][0]:.3f} {top_y + arr[0][1]:.3f}"]
    for x, y in arr[1:]:
        parts.append(f"L {cx + x:.3f} {top_y + y:.3f}")
    parts.append("Z")
    return " ".join(parts)


def check_bbox(pts: Iterable[Point], cx: float, top_y: float, label: str) -> Tuple[float, float, float, float]:
    xs = [cx + p[0] for p in pts]
    ys = [top_y + p[1] for p in pts]
    mnx, mxx, mny, mxy = min(xs), max(xs), min(ys), max(ys)
    assert mnx >= SAFE_X_MIN - 1e-4, f"{label}: left overflow {mnx:.2f} < {SAFE_X_MIN}"
    assert mxx <= SAFE_X_MAX + 1e-4, f"{label}: right overflow {mxx:.2f} > {SAFE_X_MAX}"
    assert mny >= SAFE_Y_MIN - 1e-4, f"{label}: top overflow {mny:.2f} < {SAFE_Y_MIN}"
    assert mxy <= SAFE_Y_MAX + 1e-4, f"{label}: bottom overflow {mxy:.2f} > {SAFE_Y_MAX}"
    return (mnx, mny, mxx, mxy)


def fmt_ru(val: float, digits: int = 1) -> str:
    if abs(val - round(val)) < 1e-6:
        return str(int(round(val)))
    return f"{val:.{digits}f}".replace(".", ",")


# ============================================================================
# SVG-блоки (всё строго в миллиметрах, viewBox="0 0 210 297")
# ============================================================================

def svg_frame_and_header(title: str, subtitle: str, badge: str) -> str:
    # Всё строго внутри x=[14, 196], y=[14, 283]
    return f"""
  <!-- Внешняя рамка безопасного поля 14 мм со всех сторон -->
  <rect x="{SAFE_X_MIN}" y="{SAFE_Y_MIN}" width="{SAFE_X_MAX - SAFE_X_MIN}" height="{SAFE_Y_MAX - SAFE_Y_MIN}"
        rx="2.5" fill="none" stroke="{COL_FRAME}" stroke-width="0.35"/>

  <!-- Шапка листа -->
  <text x="19" y="21.5" font-family="DejaVu Sans, Arial, sans-serif" font-size="3.1" font-weight="700" fill="{COL_ACCENT}" letter-spacing="0.2">CRAFTYNOOK HOME • ВЫКРОЙКА 1:1</text>
  <rect x="157" y="17.4" width="34" height="5.8" rx="2.9" fill="{COL_FILL_WARM}" stroke="{COL_FRAME}" stroke-width="0.3"/>
  <text x="174" y="21.3" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.6" font-weight="700" fill="{COL_INK}">{badge}</text>

  <text x="19" y="27.3" font-family="DejaVu Sans, Arial, sans-serif" font-size="4.3" font-weight="700" fill="{COL_INK}">{title}</text>
  <text x="19" y="31.5" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.55" fill="{COL_MUTED}">{subtitle}</text>
  <line x1="19" y1="34.2" x2="191" y2="34.2" stroke="{COL_DIVIDER}" stroke-width="0.35"/>
"""


def svg_footer(page_num: int, total_pages: int) -> str:
    return f"""
  <line x1="19" y1="274.2" x2="191" y2="274.2" stroke="{COL_DIVIDER}" stroke-width="0.35"/>
  <text x="19" y="279.0" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.45" fill="{COL_MUTED}">CraftyNook Home • {SITE_DOMAIN} • {VERSION}</text>
  <text x="191" y="279.0" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.45" font-weight="700" fill="{COL_INK}">Печать 100% (Реальный размер) • Лист {page_num}/{total_pages}</text>
"""


def svg_control_square(x: float, y: float) -> str:
    """Точный контрольный квадрат 50.0 × 50.0 мм (5 × 5 см)."""
    size = 50.0
    assert x >= SAFE_X_MIN and x + size <= SAFE_X_MAX, "Control square X overflow"
    assert y >= SAFE_Y_MIN and y + size <= SAFE_Y_MAX, "Control square Y overflow"

    ticks = []
    for k in range(1, 5):
        pos = k * 10.0
        # Верхние и нижние риски через 10 мм
        ticks.append(f'<line x1="{x + pos:.2f}" y1="{y}" x2="{x + pos:.2f}" y2="{y + 2.2}" stroke="{COL_ACCENT}" stroke-width="0.28"/>')
        ticks.append(f'<line x1="{x + pos:.2f}" y1="{y + size - 2.2}" x2="{x + pos:.2f}" y2="{y + size}" stroke="{COL_ACCENT}" stroke-width="0.28"/>')
        # Левые и правые риски через 10 мм
        ticks.append(f'<line x1="{x}" y1="{y + pos:.2f}" x2="{x + 2.2}" y2="{y + pos:.2f}" stroke="{COL_ACCENT}" stroke-width="0.28"/>')
        ticks.append(f'<line x1="{x + size - 2.2}" y1="{y + pos:.2f}" x2="{x + size}" y2="{y + pos:.2f}" stroke="{COL_ACCENT}" stroke-width="0.28"/>')

    cx = x + size / 2.0
    cy = y + size / 2.0
    return f"""
  <!-- Контрольный квадрат РОВНО 50.0 × 50.0 мм -->
  <g id="control-square-50mm">
    <rect x="{x:.3f}" y="{y:.3f}" width="50.000" height="50.000" fill="{COL_FILL_WARM}" stroke="{COL_INK}" stroke-width="0.45"/>
    <line x1="{x:.3f}" y1="{cy:.3f}" x2="{x + size:.3f}" y2="{cy:.3f}" stroke="{COL_DIVIDER}" stroke-width="0.28" stroke-dasharray="1.4,1.2"/>
    <line x1="{cx:.3f}" y1="{y:.3f}" x2="{cx:.3f}" y2="{y + size:.3f}" stroke="{COL_DIVIDER}" stroke-width="0.28" stroke-dasharray="1.4,1.2"/>
    {''.join(ticks)}
    <text x="{cx:.2f}" y="{cy - 4.2:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.75" font-weight="700" fill="{COL_INK}">Контрольный квадрат</text>
    <text x="{cx:.2f}" y="{cy + 1.0:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="4.0" font-weight="700" fill="{COL_ACCENT}">50 × 50 мм</text>
    <text x="{cx:.2f}" y="{cy + 5.6:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.4" fill="{COL_MUTED}">(5 × 5 см / 100% масштаб)</text>
    <text x="{cx:.2f}" y="{cy + 9.8:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.15" fill="{COL_LIGHT_TEXT}">Test square 50 × 50 mm</text>
  </g>
"""


def svg_heart_piece(
    cx: float,
    top_y: float,
    width_mm: float,
    height_mm: float,
    fill_color: str,
    title: str,
    subtitle: str,
    eye_d_mm: float,
    arm_side: str,  # "right" или "left"
    label_below: bool = True,
) -> Tuple[str, Tuple[float, float, float, float]]:
    fin, cut = build_symmetric_heart_with_seam(width_mm, height_mm, SEAM_MM)
    assert_symmetry(fin, f"{title} (finished)")
    assert_symmetry(cut, f"{title} (cut)")
    bbox = check_bbox(cut, cx, top_y, title)

    fin_d = pts_to_svg_d(fin, cx, top_y)
    cut_d = pts_to_svg_d(cut, cx, top_y)

    # Высотные ориентиры внутри готового сердца
    fin_top = min(p[1] for p in fin) + top_y
    fin_bot = max(p[1] for p in fin) + top_y
    fin_h = fin_bot - fin_top
    fin_min_y = min(p[1] for p in fin)
    fin_max_y = max(p[1] for p in fin)

    # Ось симметрии и долевая нить
    axis_y1 = fin_top + fin_h * 0.14
    axis_y2 = fin_bot - fin_h * 0.10
    grain_x = cx
    grain_y1 = fin_top + fin_h * 0.65
    grain_y2 = fin_top + fin_h * 0.80

    # Симметричные ориентиры глазок
    eye_dx = width_mm * 0.16
    eye_y = fin_top + fin_h * 0.43
    eye_r = eye_d_mm / 2.0

    # Улыбка (строго симметричная кубическая кривая)
    smile_w = width_mm * 0.082
    smile_y = fin_top + fin_h * 0.50
    smile_dip = height_mm * 0.055

    # Метка крепления изогнутой ручки (на передней нижней части сердца, чуть повернута к паре)
    sign = 1.0 if arm_side == "right" else -1.0
    mark_cx = cx + sign * width_mm * 0.145
    mark_cy = fin_top + fin_h * 0.655
    mark_w = width_mm * 0.175
    mark_h = height_mm * 0.088
    mark_r = mark_h / 2.0
    mark_rot = 16.0 if arm_side == "right" else -16.0

    # Отверстие для выворачивания и набивки (внизу с противоположной стороны)
    turn_sign = -sign
    turn_x1 = cx + turn_sign * width_mm * 0.13
    turn_y1 = fin_top + fin_h * 0.81
    turn_x2 = cx + turn_sign * width_mm * 0.28
    turn_y2 = fin_top + fin_h * 0.67

    cut_w = max(p[0] for p in cut) - min(p[0] for p in cut)
    cut_h = max(p[1] for p in cut) - min(p[1] for p in cut)

    # Текст внутри сердца (высота в зависимости от размера)
    title_fs = 3.2 if width_mm >= 145 else (2.8 if width_mm >= 115 else 2.55)
    sub_fs = 2.25 if width_mm >= 145 else 2.05

    extra_label = ""
    if label_below:
        ly = bbox[3] + 5.0
        extra_label = f"""
    <text x="{cx:.2f}" y="{ly:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.65" font-weight="700" fill="{COL_INK}">
      Готовый размер: {fmt_ru(width_mm / 10.0)} × {fmt_ru(height_mm / 10.0)} см  •  С припуском 7 мм: {fmt_ru(cut_w / 10.0)} × {fmt_ru(cut_h / 10.0)} см
    </text>"""

    svg = f"""
  <g id="heart-{int(width_mm)}">
    <!-- Внешний контур кроя (+7 мм припуск) -->
    <path d="{cut_d}" fill="{fill_color}" stroke="{COL_INK}" stroke-width="0.5" stroke-linejoin="round"/>
    <!-- Внутренняя линия шва (готовый контур) -->
    <path d="{fin_d}" fill="none" stroke="{COL_STITCH}" stroke-width="0.32" stroke-dasharray="2.1,1.5"/>

    <!-- Ось симметрии / долевая нить -->
    <line x1="{cx:.2f}" y1="{axis_y1:.2f}" x2="{cx:.2f}" y2="{axis_y2:.2f}" stroke="{COL_LIGHT_TEXT}" stroke-width="0.22" stroke-dasharray="1.6,1.6" opacity="0.65"/>
    <line x1="{grain_x:.2f}" y1="{grain_y1:.2f}" x2="{grain_x:.2f}" y2="{grain_y2:.2f}" stroke="{COL_ACCENT}" stroke-width="0.3"/>
    <polygon points="{grain_x:.2f},{grain_y1 - 1.2:.2f} {grain_x - 0.9:.2f},{grain_y1 + 0.6:.2f} {grain_x + 0.9:.2f},{grain_y1 + 0.6:.2f}" fill="{COL_ACCENT}"/>
    <polygon points="{grain_x:.2f},{grain_y2 + 1.2:.2f} {grain_x - 0.9:.2f},{grain_y2 - 0.6:.2f} {grain_x + 0.9:.2f},{grain_y2 - 0.6:.2f}" fill="{COL_ACCENT}"/>

    <!-- Название детали (в верхней центральной части без перекрытия глазок) -->
    <text x="{cx:.2f}" y="{fin_top + fin_h * 0.285:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="{title_fs}" font-weight="700" fill="{COL_INK}">{title}</text>
    <text x="{cx:.2f}" y="{fin_top + fin_h * 0.34:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="{sub_fs}" fill="{COL_MUTED}">{subtitle}</text>

    <!-- Симметричные ориентиры глазок (Ø {fmt_ru(eye_d_mm)} мм) -->
    <circle cx="{cx - eye_dx:.2f}" cy="{eye_y:.2f}" r="{eye_r:.2f}" fill="none" stroke="{COL_INK}" stroke-width="0.3" stroke-dasharray="1.0,0.9"/>
    <circle cx="{cx - eye_dx:.2f}" cy="{eye_y:.2f}" r="0.65" fill="{COL_INK}"/>
    <circle cx="{cx + eye_dx:.2f}" cy="{eye_y:.2f}" r="{eye_r:.2f}" fill="none" stroke="{COL_INK}" stroke-width="0.3" stroke-dasharray="1.0,0.9"/>
    <circle cx="{cx + eye_dx:.2f}" cy="{eye_y:.2f}" r="0.65" fill="{COL_INK}"/>

    <!-- Деликатная улыбка -->
    <path d="M {cx - smile_w:.2f} {smile_y:.2f} C {cx - smile_w * 0.45:.2f} {smile_y + smile_dip:.2f}, {cx + smile_w * 0.45:.2f} {smile_y + smile_dip:.2f}, {cx + smile_w:.2f} {smile_y:.2f}"
          fill="none" stroke="{COL_INK}" stroke-width="0.4" stroke-linecap="round"/>

    <!-- Метка крепления изогнутой ручки (на передней нижней части под улыбкой) -->
    <g transform="rotate({mark_rot:.1f} {mark_cx:.2f} {mark_cy:.2f})">
      <rect x="{mark_cx - mark_w / 2:.2f}" y="{mark_cy - mark_h / 2:.2f}" width="{mark_w:.2f}" height="{mark_h:.2f}" rx="{mark_r:.2f}"
            fill="#FFFFFF" fill-opacity="0.76" stroke="{COL_ACCENT}" stroke-width="0.3" stroke-dasharray="1.2,1.0"/>
      <text x="{mark_cx:.2f}" y="{mark_cy + 0.8:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.95" font-weight="700" fill="{COL_ACCENT}">ручка</text>
    </g>

    <!-- Обозначение отверстия для набивки -->
    <line x1="{turn_x1:.2f}" y1="{turn_y1:.2f}" x2="{turn_x2:.2f}" y2="{turn_y2:.2f}" stroke="{COL_SAGE}" stroke-width="0.48" stroke-linecap="round"/>
    <text x="{cx + turn_sign * width_mm * 0.14:.2f}" y="{fin_top + fin_h * 0.72:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.85" fill="{COL_SAGE}" font-weight="700">набивка ~4 см</text>

    <!-- Подпись долевой -->
    <text x="{cx:.2f}" y="{grain_y2 + 4.3:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.8" fill="{COL_LIGHT_TEXT}">долевая ↑↓</text>
    {extra_label}
  </g>
"""
    return svg, bbox


def build_curved_capsule_path(cx: float, cy: float, a: float, s: float, r: float) -> Tuple[str, Tuple[float, float, float, float]]:
    """
    Строит аналитически точную дуговую изогнутую капсулу (форма мягкой улыбки ︶):
    - a: полухорда центральной дуги
    - s: прогиб (стрела дуги вниз)
    - r: полуширина капсулы (радиус скруглённых концов)
    Возвращает (svg_d, (min_x, min_y, max_x, max_y)) по всем точкам сэмплирования.
    """
    r_arc = (a * a + s * s) / (2.0 * s)
    assert r_arc > r + 2.0, f"Curvature too tight: r_arc={r_arc:.2f} <= r={r:.2f}"
    # Центр окружности над капсулой так, чтобы центральная дуга прогибалась вниз
    # Верхние точки концов (y = cy - s/2), нижняя точка дуги (y = cy + s/2)
    cy_c = cy - r_arc + s / 2.0
    alpha = math.asin(a / r_arc)

    r_out = r_arc + r  # нижняя (внешняя) дуга
    r_in = r_arc - r   # верхняя (внутренняя) дуга

    # Концы дуг по углам alpha (измеряется от вертикальной оси вниз +Y)
    sin_a = math.sin(alpha)
    cos_a = math.cos(alpha)

    x_out_r = cx + r_out * sin_a
    y_out_r = cy_c + r_out * cos_a
    x_out_l = cx - r_out * sin_a
    y_out_l = y_out_r

    x_in_l = cx - r_in * sin_a
    y_in_l = cy_c + r_in * cos_a
    x_in_r = cx + r_in * sin_a
    y_in_r = y_in_l

    # В SVG (y вниз): от (x_out_r, y_out_r) через низ к (x_out_l, y_out_l) — sweep=1
    # Левый полукруг от out_l к in_l через левую точку — sweep=1
    # Внутренняя дуга от in_l к in_r через нижнюю (центр) — sweep=0
    # Правый полукруг от in_r к out_r через правую точку — sweep=1
    d = (
        f"M {x_out_r:.3f} {y_out_r:.3f} "
        f"A {r_out:.3f} {r_out:.3f} 0 0 1 {x_out_l:.3f} {y_out_l:.3f} "
        f"A {r:.3f} {r:.3f} 0 0 1 {x_in_l:.3f} {y_in_l:.3f} "
        f"A {r_in:.3f} {r_in:.3f} 0 0 0 {x_in_r:.3f} {y_in_r:.3f} "
        f"A {r:.3f} {r:.3f} 0 0 1 {x_out_r:.3f} {y_out_r:.3f} Z"
    )

    # Проверяем реальный bbox по точкам обеих дуг и обоих полукругов
    pts: List[Point] = []
    for k in range(33):
        ang = -alpha + (2.0 * alpha) * (k / 32.0)
        pts.append((cx + r_out * math.sin(ang), cy_c + r_out * math.cos(ang)))
        pts.append((cx + r_in * math.sin(ang), cy_c + r_in * math.cos(ang)))
    for side in (-1.0, 1.0):
        ex = cx + side * a
        ey = cy_c + r_arc * cos_a
        base_ang = math.atan2(side * sin_a, cos_a)
        for k in range(17):
            th = base_ang - math.pi / 2.0 + math.pi * (k / 16.0)
            pts.append((ex + r * math.sin(th), ey + r * math.cos(th)))
            pts.append((ex - r * math.sin(th), ey - r * math.cos(th)))

    mnx = min(p[0] for p in pts)
    mxx = max(p[0] for p in pts)
    mny = min(p[1] for p in pts)
    mxy = max(p[1] for p in pts)
    return d, (mnx, mny, mxx, mxy)


def svg_smooth_arm_capsule(cx: float, cy: float, fin_w: float, fin_h: float, sag_mm: float, label: str) -> str:
    """
    Плавная изогнутая скруглённая ручка-капсула (как на фото пользователя):
    одинаковая ширина по всей длине, полукруглые концы, без пальцев и без «варежек».
    """
    a = (fin_w - fin_h) / 2.0
    r_fin = fin_h / 2.0
    r_cut = r_fin + SEAM_MM
    r_arc = (a * a + sag_mm * sag_mm) / (2.0 * sag_mm)
    cy_c = cy - r_arc + sag_mm / 2.0

    cut_d, cut_bbox = build_curved_capsule_path(cx, cy, a, sag_mm, r_cut)
    fin_d, _ = build_curved_capsule_path(cx, cy, a, sag_mm, r_fin)

    assert cut_bbox[0] >= SAFE_X_MIN + 1.0 and cut_bbox[2] <= SAFE_X_MAX - 1.0, (
        f"Curved arm X overflow: {cut_bbox[0]:.1f}..{cut_bbox[2]:.1f}"
    )
    assert cut_bbox[1] >= SAFE_Y_MIN + 1.0 and cut_bbox[3] <= SAFE_Y_MAX - 1.0, (
        f"Curved arm Y overflow: {cut_bbox[1]:.1f}..{cut_bbox[3]:.1f}"
    )

    cut_w = cut_bbox[2] - cut_bbox[0]
    cut_h = cut_bbox[3] - cut_bbox[1]

    # Зелёная дуга-маркер отверстия для набивки (~2.5 см) на нижней линии шва по центру
    r_out_fin = r_arc + r_fin
    open_half_ang = min(0.28, 11.5 / r_out_fin)
    ox1 = cx + r_out_fin * math.sin(open_half_ang)
    oy1 = cy_c + r_out_fin * math.cos(open_half_ang)
    ox2 = cx - r_out_fin * math.sin(open_half_ang)
    oy2 = oy1

    # Подписи по центру центральной дуги (y = cy + sag_mm / 2)
    mid_y = cy + sag_mm / 2.0

    return f"""
  <g>
    <!-- Внешний контур кроя (+7 мм) — изогнутая гладкая капсула БЕЗ варежек -->
    <path d="{cut_d}" fill="{COL_FILL_ARM}" stroke="{COL_INK}" stroke-width="0.48" stroke-linejoin="round"/>
    <!-- Внутренняя линия шва (и чистый крой для фетра без припусков) -->
    <path d="{fin_d}" fill="none" stroke="{COL_STITCH}" stroke-width="0.3" stroke-dasharray="1.8,1.3"/>
    <!-- Отверстие для выворачивания / набивки на нижней дуге -->
    <path d="M {ox1:.2f} {oy1:.2f} A {r_out_fin:.2f} {r_out_fin:.2f} 0 0 1 {ox2:.2f} {oy2:.2f}"
          fill="none" stroke="{COL_SAGE}" stroke-width="0.62" stroke-linecap="round"/>
    <text x="{cx:.2f}" y="{mid_y - 1.1:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.25" font-weight="700" fill="{COL_INK}">{label}</text>
    <text x="{cx:.2f}" y="{mid_y + 2.1:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.85" fill="{COL_MUTED}">гот. {fmt_ru(fin_w / 10.0)}×{fmt_ru(fin_h / 10.0)} • крой {fmt_ru(cut_w / 10.0)}×{fmt_ru(cut_h / 10.0)} см</text>
    <text x="{cx:.2f}" y="{oy1 + 3.2:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.7" font-weight="700" fill="{COL_SAGE}">набивка ~2,5 см</text>
  </g>
"""


def svg_mini_assembly_diagram(x: float, y: float, w: float, h: float, spec: dict) -> str:
    """Уменьшенная схема сборки готовой подушки (изогнутые перехлёстывающиеся ручки как на фото)."""
    cx = x + w / 2.0
    cy = y + h / 2.0 + 0.5
    p_side = 27.0
    ruffle_pad = 3.2
    px = cx - p_side / 2.0
    py = cy - p_side / 2.0

    # Мини-сердечки внутри схемы
    bh_fin, _ = build_symmetric_heart_with_seam(11.6, 10.5, 0.0)
    sh_fin, _ = build_symmetric_heart_with_seam(9.2, 8.4, 0.0)
    bh_d = pts_to_svg_d(bh_fin, cx - 5.2, cy - 5.2)
    sh_d = pts_to_svg_d(sh_fin, cx + 5.4, cy - 3.3)

    # Две изогнутые гладкие ручки, где правая (молочная) мягко ложится поверх левой (розовой)
    arm_l_d = f"M {cx - 5.0:.2f} {cy + 2.0:.2f} Q {cx - 1.8:.2f} {cy + 4.3:.2f} {cx + 1.5:.2f} {cy + 3.8:.2f}"
    arm_r_d = f"M {cx + 5.5:.2f} {cy + 2.2:.2f} Q {cx + 2.5:.2f} {cy + 4.4:.2f} {cx - 0.5:.2f} {cy + 4.0:.2f}"

    return f"""
  <g>
    <rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="2.5" fill="{COL_FILL_WARM}" stroke="{COL_FRAME}" stroke-width="0.3"/>
    <text x="{cx:.2f}" y="{y + 5.0:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.6" font-weight="700" fill="{COL_INK}">Схема сборки наволочки ({spec['pillow_cm']}×{spec['pillow_cm']} см)</text>

    <!-- Рюша (внешний контур) -->
    <rect x="{px - ruffle_pad:.2f}" y="{py - ruffle_pad:.2f}" width="{p_side + 2 * ruffle_pad:.2f}" height="{p_side + 2 * ruffle_pad:.2f}" rx="4"
          fill="#EDE3D5" stroke="{COL_FRAME}" stroke-width="0.35" stroke-dasharray="1.6,0.9"/>
    <!-- Квадратная передняя панель -->
    <rect x="{px:.2f}" y="{py:.2f}" width="{p_side:.2f}" height="{p_side:.2f}" rx="1.8"
          fill="#FFFFFF" stroke="{COL_INK}" stroke-width="0.38"/>

    <!-- Большое и маленькое сердца -->
    <path d="{bh_d}" fill="{COL_FILL_HEART_BIG}" stroke="{COL_INK}" stroke-width="0.28"/>
    <path d="{sh_d}" fill="{COL_FILL_HEART_SMALL}" stroke="{COL_INK}" stroke-width="0.28"/>

    <!-- Глазки и улыбки -->
    <circle cx="{cx - 7.0:.2f}" cy="{cy - 0.5:.2f}" r="0.52" fill="{COL_INK}"/>
    <circle cx="{cx - 3.4:.2f}" cy="{cy - 0.5:.2f}" r="0.52" fill="{COL_INK}"/>
    <path d="M {cx - 6.1:.2f} {cy + 0.7:.2f} Q {cx - 5.2:.2f} {cy + 1.8:.2f} {cx - 4.3:.2f} {cy + 0.7:.2f}" fill="none" stroke="{COL_INK}" stroke-width="0.24"/>

    <circle cx="{cx + 3.9:.2f}" cy="{cy + 0.5:.2f}" r="0.45" fill="{COL_INK}"/>
    <circle cx="{cx + 6.9:.2f}" cy="{cy + 0.5:.2f}" r="0.45" fill="{COL_INK}"/>
    <path d="M {cx + 4.6:.2f} {cy + 1.5:.2f} Q {cx + 5.4:.2f} {cy + 2.4:.2f} {cx + 6.2:.2f} {cy + 1.5:.2f}" fill="none" stroke="{COL_INK}" stroke-width="0.22"/>

    <!-- Изогнутые ручки: левая розовая под низом, правая молочная поверх -->
    <path d="{arm_l_d}" fill="none" stroke="#B77E86" stroke-width="2.15" stroke-linecap="round"/>
    <path d="{arm_l_d}" fill="none" stroke="#D5A0A7" stroke-width="1.65" stroke-linecap="round"/>
    <path d="{arm_r_d}" fill="none" stroke="#BFAEA0" stroke-width="2.15" stroke-linecap="round"/>
    <path d="{arm_r_d}" fill="none" stroke="#F4ECE0" stroke-width="1.65" stroke-linecap="round"/>

    <text x="{cx:.2f}" y="{y + h - 2.6:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.0" fill="{COL_MUTED}">Запах на спинке • Изогнутые ручки внахлёст по центру</text>
  </g>
"""


def build_page_1_svg(spec: dict) -> str:
    """Лист 1/2: Большое сердце (1:1) + таблица раскроя основы + контрольный квадрат 50×50 мм."""
    heart_svg, heart_bbox = svg_heart_piece(
        cx=105.0,
        top_y=37.5,
        width_mm=spec["big_heart_w"],
        height_mm=spec["big_heart_h"],
        fill_color=COL_FILL_HEART_BIG,
        title="БОЛЬШОЕ СЕРДЦЕ",
        subtitle="2 дет. (осн. ткань / лён) • припуск 7 мм",
        eye_d_mm=spec["eye_big_d"],
        arm_side="right",
        label_below=True,
    )
    assert heart_bbox[3] + 8.0 <= 217.0, f"Big heart overlaps footer area: {heart_bbox[3]}"

    # Нижний блок (y = 221 .. 271 мм): таблица раскроя слева + контрольный квадрат 50×50 мм справа
    box_x = 19.0
    box_y = 221.0
    box_w = 114.0
    box_h = 50.0

    table_svg = f"""
  <line x1="19" y1="217.0" x2="191" y2="217.0" stroke="{COL_DIVIDER}" stroke-width="0.3" stroke-dasharray="1.8,1.5"/>

  <g id="cutting-table">
    <rect x="{box_x}" y="{box_y}" width="{box_w}" height="{box_h}" rx="2.5" fill="{COL_FILL_WARM}" stroke="{COL_FRAME}" stroke-width="0.3"/>
    <text x="{box_x + 4.5}" y="{box_y + 6.5}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.75" font-weight="700" fill="{COL_INK}">Раскрой наволочки по линейке (припуск 1 см учтён):</text>
    <line x1="{box_x + 4}" y1="{box_y + 9.0}" x2="{box_x + box_w - 4}" y2="{box_y + 9.0}" stroke="{COL_DIVIDER}" stroke-width="0.28"/>

    <text x="{box_x + 4.5}" y="{box_y + 15.0}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" font-weight="700" fill="{COL_INK}">• Передняя панель (×1):</text>
    <text x="{box_x + box_w - 4.5}" y="{box_y + 15.0}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" fill="{COL_ACCENT}" font-weight="700">{spec['front_cut']}</text>

    <text x="{box_x + 4.5}" y="{box_y + 21.5}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" font-weight="700" fill="{COL_INK}">• Спинка с запахом:</text>
    <text x="{box_x + box_w - 4.5}" y="{box_y + 21.5}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" fill="{COL_ACCENT}" font-weight="700">{spec['back_cut']}</text>

    <text x="{box_x + 4.5}" y="{box_y + 28.0}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" font-weight="700" fill="{COL_INK}">• Рюша по периметру:</text>
    <text x="{box_x + box_w - 4.5}" y="{box_y + 28.0}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.35" fill="{COL_ACCENT}" font-weight="700">{spec['ruffle_cut']}</text>

    <text x="{box_x + 4.5}" y="{box_y + 34.5}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.2" fill="{COL_MUTED}">Готовая рюша: {spec['ruffle_fin']} • {spec['zip_note']}</text>
    <line x1="{box_x + 4}" y1="{box_y + 38.0}" x2="{box_x + box_w - 4}" y2="{box_y + 38.0}" stroke="{COL_DIVIDER}" stroke-width="0.25"/>
    <text x="{box_x + 4.5}" y="{box_y + 43.2}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.15" fill="{COL_INK}">1. Печатайте строго «100% / Реальный размер» (Actual Size).</text>
    <text x="{box_x + 4.5}" y="{box_y + 47.0}" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.15" fill="{COL_INK}">2. Проверьте линейкой квадрат справа — ровно 50 × 50 мм.</text>
  </g>
"""

    sq_svg = svg_control_square(141.0, 221.0)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <rect x="0" y="0" width="210" height="297" fill="#FFFFFF"/>
  {svg_frame_and_header(
      f"Подушка с объёмными сердечками и рюшей — {spec['label_ru']}",
      f"{spec['role_ru']} • Сплошная — крой (+7 мм) • Пунктир — шов",
      f"РАЗМЕР {spec['pillow_cm']} СМ",
  )}
  {heart_svg}
  {table_svg}
  {sq_svg}
  {svg_footer(1, 2)}
</svg>"""


def build_page_2_svg(spec: dict) -> str:
    """Лист 2/2: Маленькое сердце (1:1) + гладкая скруглённая ручка (1:1) + глазки (1:1) + схема сборки + квадрат 50×50 мм."""
    fin_w_cm = fmt_ru(spec["small_heart_w"] / 10.0)
    fin_h_cm = fmt_ru(spec["small_heart_h"] / 10.0)
    cut_w_cm = fmt_ru((spec["small_heart_w"] + 2 * SEAM_MM) / 10.0)
    cut_h_cm = fmt_ru((spec["small_heart_h"] + 2 * SEAM_MM) / 10.0)

    heart_svg, heart_bbox = svg_heart_piece(
        cx=105.0,
        top_y=35.5,
        width_mm=spec["small_heart_w"],
        height_mm=spec["small_heart_h"],
        fill_color=COL_FILL_HEART_SMALL,
        title="МАЛЕНЬКОЕ СЕРДЦЕ",
        subtitle=f"2 дет. • гот. {fin_w_cm}×{fin_h_cm} • крой {cut_w_cm}×{cut_h_cm} см",
        eye_d_mm=spec["eye_small_d"],
        arm_side="left",
        label_below=False,
    )

    arm_w = spec["arm_w"]
    arm_h = spec["arm_h"]
    arm_sag = spec["arm_sag"]
    arm_cut_h = arm_h + 2 * SEAM_MM + arm_sag

    # Строгий коридор для средней полосы (ручка + глазки)
    bottom_div_y = 220.0
    mid_div_y = heart_bbox[3] + 2.5
    band_h = bottom_div_y - mid_div_y
    heart_label_svg = ""

    # Левая зона для изогнутой ручки (19..122), правая — блок глазок (125..191)
    left_box_left = 19.0
    eyes_box_x = 125.0
    eyes_box_w = 66.0
    arm_cx = 70.5

    # Вертикальный центр ручки и блока глазок
    if band_h >= 54.0:
        arms_title_y = mid_div_y + 4.8
        item_cy = (arms_title_y + 3.0 + bottom_div_y) / 2.0
        header_svg = f"""
  <text x="105" y="{arms_title_y:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.75" font-weight="700" fill="{COL_INK}">
    ИЗОГНУТАЯ СКРУГЛЁННАЯ РУЧКА (без «варежек») • 4 дет. (2 осн. + 2 контр.) и ГЛАЗКИ 1:1
  </text>"""
    else:
        item_cy = (mid_div_y + bottom_div_y) / 2.0
        header_svg = ""

    assert item_cy - arm_cut_h / 2.0 >= mid_div_y + 0.5, (
        f"Arm top overlaps divider on {spec['slug']}: {item_cy - arm_cut_h/2.0:.1f} < {mid_div_y + 0.5:.1f}"
    )
    assert item_cy + arm_cut_h / 2.0 <= bottom_div_y - 0.5, (
        f"Arm bottom overlaps bottom band on {spec['slug']}: {item_cy + arm_cut_h/2.0:.1f} > {bottom_div_y - 0.5:.1f}"
    )

    eyes_box_h = 33.0
    eyes_box_y = item_cy - eyes_box_h / 2.0

    arm_section_svg = f"""
  {header_svg}
  {svg_smooth_arm_capsule(arm_cx, item_cy, arm_w, arm_h, arm_sag, "РУЧКА (×4 дет.)")}

  <g>
    <rect x="{eyes_box_x:.2f}" y="{eyes_box_y:.2f}" width="{eyes_box_w:.2f}" height="{eyes_box_h:.2f}" rx="2.5" fill="{COL_FILL_WARM}" stroke="{COL_FRAME}" stroke-width="0.3"/>
    <text x="{eyes_box_x + eyes_box_w / 2:.2f}" y="{eyes_box_y + 5.2:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="2.5" font-weight="700" fill="{COL_INK}">ГЛАЗКИ 1:1 (фетр / вышивка)</text>
    <text x="{eyes_box_x + eyes_box_w / 2:.2f}" y="{eyes_box_y + 8.6:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.8" fill="{COL_MUTED}">Ручки: 2 осн. + 2 контр. (+7 мм)</text>

    <circle cx="{eyes_box_x + 14.5:.2f}" cy="{eyes_box_y + 18.0:.2f}" r="{spec['eye_big_d'] / 2.0:.2f}" fill="{COL_INK}"/>
    <circle cx="{eyes_box_x + 28.0:.2f}" cy="{eyes_box_y + 18.0:.2f}" r="{spec['eye_big_d'] / 2.0:.2f}" fill="{COL_INK}"/>
    <text x="{eyes_box_x + 21.2:.2f}" y="{eyes_box_y + 28.8:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.95" fill="{COL_MUTED}">Большое Ø {fmt_ru(spec['eye_big_d'])} мм (×2)</text>

    <line x1="{eyes_box_x + 37.0:.2f}" y1="{eyes_box_y + 11.2:.2f}" x2="{eyes_box_x + 37.0:.2f}" y2="{eyes_box_y + 29.5:.2f}" stroke="{COL_DIVIDER}" stroke-width="0.28"/>

    <circle cx="{eyes_box_x + 45.5:.2f}" cy="{eyes_box_y + 18.0:.2f}" r="{spec['eye_small_d'] / 2.0:.2f}" fill="{COL_INK}"/>
    <circle cx="{eyes_box_x + 57.5:.2f}" cy="{eyes_box_y + 18.0:.2f}" r="{spec['eye_small_d'] / 2.0:.2f}" fill="{COL_INK}"/>
    <text x="{eyes_box_x + 51.5:.2f}" y="{eyes_box_y + 28.8:.2f}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="1.95" fill="{COL_MUTED}">Малое Ø {fmt_ru(spec['eye_small_d'])} мм (×2)</text>
  </g>
"""

    assembly_svg = svg_mini_assembly_diagram(19.0, 222.0, 114.0, 50.0, spec)
    sq_svg = svg_control_square(141.0, 222.0)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <rect x="0" y="0" width="210" height="297" fill="#FFFFFF"/>
  {svg_frame_and_header(
      f"Малое сердце, ручки и глазки — {spec['label_ru']}",
      "Все детали 1:1 (без масштабирования) • Ручки гладкие скруглённые (без «варежек»)",
      f"ЛИСТ 2/2 • {spec['pillow_cm']} СМ",
  )}
  {heart_svg}
  {heart_label_svg}
  <line x1="19" y1="{mid_div_y:.2f}" x2="191" y2="{mid_div_y:.2f}" stroke="{COL_DIVIDER}" stroke-width="0.3" stroke-dasharray="1.8,1.5"/>
  {arm_section_svg}
  <line x1="19" y1="{bottom_div_y:.2f}" x2="191" y2="{bottom_div_y:.2f}" stroke="{COL_DIVIDER}" stroke-width="0.3" stroke-dasharray="1.8,1.5"/>
  {assembly_svg}
  {sq_svg}
  {svg_footer(2, 2)}
</svg>"""


def build_pdf_html(spec: dict) -> str:
    p1 = build_page_1_svg(spec)
    p2 = build_page_2_svg(spec)
    return f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8" />
<style>
  @page {{
    size: 210mm 297mm;
    margin: 0;
  }}
  * {{
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }}
  html, body {{
    width: 210mm;
    background: #ffffff;
    font-family: "DejaVu Sans", Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .sheet {{
    width: 210mm;
    height: 297mm;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }}
  .sheet:last-child {{
    page-break-after: auto;
    break-after: auto;
  }}
  .sheet svg {{
    display: block;
    width: 210mm;
    height: 297mm;
  }}
</style>
</head>
<body>
  <section class="sheet">{p1}</section>
  <section class="sheet">{p2}</section>
</body>
</html>"""


def verify_pdf_file(pdf_path: Path) -> dict:
    raw = pdf_path.read_bytes()
    media_boxes = re.findall(
        rb"/MediaBox\s*\[\s*([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s*\]",
        raw,
    )
    pages = re.findall(rb"/Type\s*/Page(?![sA-Za-z])", raw)
    assert len(pages) == 2, f"{pdf_path.name}: expected 2 pages, got {len(pages)}"
    assert media_boxes, f"{pdf_path.name}: missing MediaBox"
    x0, y0, x1, y1 = (float(v) for v in media_boxes[0])
    w_mm = round((x1 - x0) * 25.4 / 72.0, 2)
    h_mm = round((y1 - y0) * 25.4 / 72.0, 2)
    assert abs(w_mm - 210.0) <= 0.4 and abs(h_mm - 297.0) <= 0.4, (
        f"{pdf_path.name}: invalid page size {w_mm}×{h_mm} mm"
    )
    return {"file": pdf_path.name, "bytes": len(raw), "pages": len(pages), "size_mm": (w_mm, h_mm)}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHECK_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for spec in SIZES:
            out_pdf = OUT_DIR / f"hearts-pillow-{spec['slug']}.pdf"
            html = build_pdf_html(spec)
            # Контрольная проверка присутствия точного квадрата 50×50 мм в SVG
            assert 'width="50.000" height="50.000"' in html, "Missing exact 50x50 mm control square!"

            with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
                tmp.write(html)
                tmp_path = tmp.name
            try:
                page = browser.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=1.5)
                page.goto(f"file://{tmp_path}", wait_until="load")
                page.pdf(
                    path=str(out_pdf),
                    width="210mm",
                    height="297mm",
                    margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                    print_background=True,
                    prefer_css_page_size=True,
                )
                # Сохраняем PNG-превью страниц для визуальной проверки
                for idx in range(2):
                    page.locator(".sheet").nth(idx).screenshot(
                        path=str(CHECK_DIR / f"hearts_{spec['slug']}_p{idx + 1}.png")
                    )
                page.close()
            finally:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)

            info = verify_pdf_file(out_pdf)
            print(f"OK: {info['file']} — {info['pages']} стр. A4 {info['size_mm'][0]}×{info['size_mm'][1]} мм ({info['bytes']} байт)")
        browser.close()

    print(f"\nВсе 3 PDF-выкройки успешно сгенерированы ({VERSION}). Превью: {CHECK_DIR}")


if __name__ == "__main__":
    main()
