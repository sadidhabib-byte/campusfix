"""Slide-building helpers shared by the deck builders (python-pptx on the proposal deck's theme)."""
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = Path(__file__).resolve().parent
ASSETS = HERE / "assets"
p = None
LAYOUT = None


def start():
    """Open the template, drop its slides and return the presentation every helper draws into."""
    global p, LAYOUT
    p = Presentation(HERE / "template.pptx")
    sld_ids = p.slides._sldIdLst
    for sid in list(sld_ids):
        p.part.drop_rel(sid.rId)
        sld_ids.remove(sid)
    LAYOUT = p.slide_layouts[1]
    return p


def number_and_save(out):
    for i, sl in enumerate(p.slides, 1):
        text(sl, 12.2, 7.1, 1.0, 0.3, str(i), size=9, color=GRAY, align=PP_ALIGN.RIGHT)
    p.save(out)
    print("saved", out, len(p.slides), "slides")


TEAL, INK, MUTED, BODY = "0F9D8A", "0F172A", "64748B", "334155"
RED, BLUE, AMBER, SLATE, BORDER, TINT = "DC2626", "2563EB", "D97706", "334155", "E2E8F0", "DDF7F1"
AMBER_TINT, WHITE, GRAY, LIGHT = "FEF3C7", "FFFFFF", "94A3B8", "F1F5F9"
NAVY = "0F172A"
MOSCOW_COLOR = {"Must": RED, "Should": AMBER, "Could": BLUE, "Won't": GRAY}


def rgb(h):
    return RGBColor.from_string(h)


def text(slide, x, y, w, h, runs, size=10.5, color=BODY, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, spc=None, italic=False, gap=4):
    """runs: str, or list of paragraphs; each paragraph a str or list of (text, opts) tuples."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = [runs] if isinstance(runs, str) else runs
    for i, para in enumerate(paras):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.alignment = align
        if i:
            par.space_before = Pt(gap)
        for t, o in ([(para, {})] if isinstance(para, str) else para):
            r = par.add_run()
            r.text = t
            f = r.font
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.italic = o.get("italic", italic)
            f.color.rgb = rgb(o.get("color", color))
            if spc:
                r._r.get_or_add_rPr().set("spc", str(spc))
    return tb


def box(slide, x, y, w, h, fill=WHITE, line=BORDER, shape=MSO_SHAPE.ROUNDED_RECTANGLE, lw=0.75, dash=False, adj=0.08):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = rgb(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(lw)
        if dash:
            s.line.dash_style = 4
    else:
        s.line.fill.background()
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = adj
    s.shadow.inherit = False
    return s


def line(slide, x1, y1, x2, y2, color=GRAY, width=1.25, dash=False, head=True):
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = rgb(color)
    c.line.width = Pt(width)
    if dash:
        c.line.dash_style = 4
    if head:
        tail = etree.SubElement(c.line._get_or_add_ln(), qn("a:tailEnd"))
        tail.set("type", "triangle")
        tail.set("w", "med")
        tail.set("h", "med")
    return c


def card(slide, x, y, w, h, accent, title, body, title_size=13, body_size=10.5):
    box(slide, x, y, w, h)
    box(slide, x, y, 0.06, h, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    text(slide, x + 0.22, y + 0.18, w - 0.4, 0.3, title, size=title_size, color=INK, bold=True)
    text(slide, x + 0.22, y + 0.58, w - 0.4, h - 0.7, body, size=body_size)


def band(slide, y, h, runs, size=11):
    box(slide, 0.7, y, 11.93, h, fill=TINT, line=None)
    text(slide, 0.95, y, 11.45, h, runs, size=size, anchor=MSO_ANCHOR.MIDDLE)


def header(slide, kicker, title, sub):
    text(slide, 0.65, 0.48, 8, 0.2, kicker, size=10, color=TEAL, bold=True, spc=140)
    text(slide, 0.65, 0.78, 12, 0.5, title, size=27, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, 0.65, 1.36, 11.8, 0.4, sub, size=13, color=MUTED)


def slide_(dark=False):
    s = p.slides.add_slide(LAYOUT)
    if dark:
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = rgb(NAVY)
    return s


def table(slide, x, y, widths, rows, header_row, size=9.5, header_size=9.5, row_fills=None, row_h=0.3, pad=0.04):
    shape = slide.shapes.add_table(len(rows) + 1, len(widths), Inches(x), Inches(y),
                                   Inches(sum(widths)), Inches(0.3 * (len(rows) + 1)))
    tbl = shape.table
    tblPr = tbl._tbl.tblPr
    for attr in ("firstRow", "bandRow"):
        tblPr.set(attr, "0")
    style = tblPr.find(qn("a:tableStyleId"))
    if style is not None:
        style.text = "{5940675A-B579-460E-94D1-54222C63F5DA}"  # "No Style, Table Grid"
    for i, w in enumerate(widths):
        tbl.columns[i].width = Inches(w)
    for r, row in enumerate([header_row] + rows):
        tbl.rows[r].height = Inches(row_h)
        for c, val in enumerate(row):
            cell = tbl.cell(r, c)
            cell.margin_left = cell.margin_right = Inches(0.07)
            cell.margin_top = cell.margin_bottom = Inches(pad)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE if r == 0 else MSO_ANCHOR.TOP
            cell.fill.solid()
            cell.fill.fore_color.rgb = rgb(LIGHT if r == 0 else (row_fills or {}).get(r - 1, WHITE))
            tf = cell.text_frame
            tf.word_wrap = True
            # str = one paragraph; [(text, opts), ...] = one paragraph of runs; otherwise a list of paragraphs
            paras = [val] if isinstance(val, str) or (val and isinstance(val[0], tuple)) else val
            for i, para in enumerate(paras):
                par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
                if i:
                    par.space_before = Pt(2)
                for t, o in ([(para, {})] if isinstance(para, str) else para):
                    run = par.add_run()
                    run.text = t
                    run.font.size = Pt(o.get("size", header_size if r == 0 else size))
                    run.font.bold = o.get("bold", r == 0)
                    run.font.color.rgb = rgb(o.get("color", MUTED if r == 0 else BODY))
            # thin grey grid; borders must come before the fill inside tcPr
            tcPr = cell._tc.get_or_add_tcPr()
            for k, edge in enumerate(("a:lnL", "a:lnR", "a:lnT", "a:lnB")):
                ln = etree.Element(qn(edge), w="6350")
                sf = etree.SubElement(ln, qn("a:solidFill"))
                etree.SubElement(sf, qn("a:srgbClr"), val=BORDER)
                tcPr.insert(k, ln)
    return shape


def style_chart(chart, colors, legend=True, size=10):
    chart.font.size = Pt(size)
    chart.font.color.rgb = rgb(MUTED)
    chart.has_legend = legend
    if legend:
        chart.legend.position = XL_LEGEND_POSITION.TOP
        chart.legend.include_in_layout = False
        chart.legend.font.size = Pt(size)
    for s, col in zip(chart.plots[0].series, colors):
        fmt = s.format
        if chart.chart_type in (XL_CHART_TYPE.LINE, XL_CHART_TYPE.LINE_MARKERS):
            fmt.line.color.rgb = rgb(col)
            fmt.line.width = Pt(2.25)
        else:
            fmt.fill.solid()
            fmt.fill.fore_color.rgb = rgb(col)
    va = chart.value_axis
    va.major_gridlines.format.line.color.rgb = rgb(BORDER)
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(size)
    ca = chart.category_axis
    ca.format.line.color.rgb = rgb("CBD5E1")
    ca.tick_labels.font.size = Pt(size)


def color_markers(chart, colors):
    for ser, col in zip(chart.plots[0].series, colors):
        ser.marker.format.fill.solid()
        ser.marker.format.fill.fore_color.rgb = rgb(col)
        ser.marker.format.line.color.rgb = rgb(col)


def chart_title(slide, x, y, t, sub):
    text(slide, x, y, 5.8, 0.3, t, size=13, color=INK, bold=True)
    text(slide, x, y + 0.32, 5.8, 0.25, sub, size=10, color=MUTED)


def stick(slide, cx, y, label, color=INK):
    """UML actor: head, body, arms, legs, name underneath."""
    box(slide, cx - 0.1, y, 0.2, 0.2, fill=WHITE, line=color, shape=MSO_SHAPE.OVAL, lw=1.25)
    for x1, y1, x2, y2 in [(cx, y + 0.2, cx, y + 0.45), (cx - 0.18, y + 0.28, cx + 0.18, y + 0.28),
                           (cx, y + 0.45, cx - 0.15, y + 0.65), (cx, y + 0.45, cx + 0.15, y + 0.65)]:
        line(slide, x1, y1, x2, y2, color=color, width=1.25, head=False)
    text(slide, cx - 0.75, y + 0.7, 1.5, 0.25, label, size=10, color=INK, bold=True, align=PP_ALIGN.CENTER)


def ellipse(slide, cx, cy, w, h, label, fill=WHITE, line_color="64748B"):
    box(slide, cx - w / 2, cy - h / 2, w, h, fill=fill, line=line_color, shape=MSO_SHAPE.OVAL, lw=1)
    text(slide, cx - w / 2 + 0.1, cy - h / 2, w - 0.2, h, label, size=9.5, color=INK, align=PP_ALIGN.CENTER,
         anchor=MSO_ANCHOR.MIDDLE)


def shot(slide, name, x, y, w, h, caption):
    box(slide, x - 0.03, y - 0.03, w + 0.06, h + 0.06, fill=WHITE, line="CBD5E1", lw=0.75, shape=MSO_SHAPE.RECTANGLE)
    slide.shapes.add_picture(str(ASSETS / name), Inches(x), Inches(y), Inches(w), Inches(h))
    text(slide, x, y + h + 0.08, w, 0.25, caption, size=10, color=INK, bold=True)


