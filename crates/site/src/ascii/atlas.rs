//! Glyph atlas rasterized once, then blitted in Rust so a frame is one `putImageData`.

use wasm_bindgen::Clamped;
use wasm_bindgen::JsCast;
use wasm_bindgen::JsValue;
use web_sys::{CanvasRenderingContext2d, HtmlCanvasElement, ImageData};

use crate::motion::dom::{self, ctx2d};

use super::sample::{RAMP, PALETTE};

pub struct GlyphAtlas {
    pub cell_w: u32,
    pub cell_h: u32,
    pub width: u32,
    #[allow(dead_code)]
    pub height: u32,
    pub pixels: Vec<u8>,
}

pub fn rasterize_palette(cell_w: u32, cell_h: u32) -> Result<GlyphAtlas, JsValue> {
    rasterize(
        "500 12px \"DM Mono\", ui-monospace, monospace",
        cell_w,
        cell_h,
        &PALETTE,
        1.0,
        2.0,
    )
}

pub fn rasterize_white(cell_w: u32, cell_h: u32, font_px: u32) -> Result<GlyphAtlas, JsValue> {
    let font = format!("700 {font_px}px \"DM Mono\", ui-monospace, monospace");
    rasterize(&font, cell_w, cell_h, &["#ffffff"], 0.0, 0.0)
}

fn rasterize(
    font: &str,
    cell_w: u32,
    cell_h: u32,
    colors: &[&str],
    origin_x: f64,
    origin_y: f64,
) -> Result<GlyphAtlas, JsValue> {
    let canvas: HtmlCanvasElement = dom::document()?.create_element("canvas")?.dyn_into()?;
    let cols = RAMP.len() as u32;
    let rows = colors.len() as u32;
    let width = (cols * cell_w).max(1);
    let height = (rows * cell_h).max(1);
    canvas.set_width(width);
    canvas.set_height(height);
    let ctx = ctx2d(&canvas, true)?;
    ctx.set_font(font);
    ctx.set_text_baseline("top");
    ctx.set_text_align("left");
    for (row, color) in colors.iter().enumerate() {
        ctx.set_fill_style_str(color);
        let y = row as f64 * cell_h as f64 + origin_y;
        for (col, ch) in RAMP.char_indices() {
            let glyph = &RAMP[col..col + ch.len_utf8()];
            let x = (col as u32 / 1) as f64;
            let _ = x;
            ctx.fill_text(
                glyph,
                (RAMP[..col].chars().count() as f64) * cell_w as f64 + origin_x,
                y,
            )?;
        }
    }
    let image = ctx.get_image_data(0.0, 0.0, width as f64, height as f64)?;
    let pixels = image.data().to_vec();
    Ok(GlyphAtlas {
        cell_w,
        cell_h,
        width,
        height,
        pixels,
    })
}

pub fn present(
    ctx: &CanvasRenderingContext2d,
    pixels: &[u8],
    width: u32,
    height: u32,
) -> Result<(), JsValue> {
    if width == 0 || height == 0 || pixels.len() < (width as usize * height as usize * 4) {
        return Ok(());
    }
    let image = ImageData::new_with_u8_clamped_array_and_sh(Clamped(pixels), width, height)?;
    ctx.put_image_data(&image, 0.0, 0.0)
}

#[inline]
pub fn blit_cell(
    frame: &mut [u8],
    frame_w: i32,
    frame_h: i32,
    atlas: &GlyphAtlas,
    col: u32,
    row: u32,
    dx: i32,
    dy: i32,
) {
    blit_span(frame, frame_w, frame_h, atlas, col, row, dx, dy, None);
}

#[inline]
pub fn blit_tinted(
    frame: &mut [u8],
    frame_w: i32,
    frame_h: i32,
    atlas: &GlyphAtlas,
    col: u32,
    dx: i32,
    dy: i32,
    color: [u8; 4],
) {
    blit_span(frame, frame_w, frame_h, atlas, col, 0, dx, dy, Some(color));
}

fn blit_span(
    frame: &mut [u8],
    frame_w: i32,
    frame_h: i32,
    atlas: &GlyphAtlas,
    col: u32,
    row: u32,
    dx: i32,
    dy: i32,
    tint: Option<[u8; 4]>,
) {
    let cw = atlas.cell_w as i32;
    let ch = atlas.cell_h as i32;
    let aw = atlas.width as i32;
    if cw <= 0 || ch <= 0 || aw <= 0 {
        return;
    }
    let sx0 = col as i32 * cw;
    let sy0 = row as i32 * ch;
    for row_i in 0..ch {
        let y = dy + row_i;
        if y < 0 || y >= frame_h {
            continue;
        }
        let sy = sy0 + row_i;
        for col_i in 0..cw {
            let x = dx + col_i;
            if x < 0 || x >= frame_w {
                continue;
            }
            let si = ((sy * aw + (sx0 + col_i)) as usize) * 4;
            if si + 3 >= atlas.pixels.len() {
                continue;
            }
            let coverage = atlas.pixels[si + 3];
            if coverage == 0 {
                continue;
            }
            let (sr, sg, sb, sa) = if let Some(color) = tint {
                let alpha = ((coverage as u16 * color[3] as u16) / 255) as u8;
                (color[0], color[1], color[2], alpha)
            } else {
                (
                    atlas.pixels[si],
                    atlas.pixels[si + 1],
                    atlas.pixels[si + 2],
                    coverage,
                )
            };
            if sa == 0 {
                continue;
            }
            let di = ((y * frame_w + x) as usize) * 4;
            if di + 3 >= frame.len() {
                continue;
            }
            over(&mut frame[di..di + 4], sr, sg, sb, sa);
        }
    }
}

#[inline]
fn over(dst: &mut [u8], sr: u8, sg: u8, sb: u8, sa: u8) {
    let dest_a = dst[3];
    if dest_a == 0 || sa == 255 {
        dst[0] = sr;
        dst[1] = sg;
        dst[2] = sb;
        dst[3] = sa;
        return;
    }
    let sa = sa as u32;
    let da = dest_a as u32;
    let inv = 255 - sa;
    let out_a = sa + da * inv / 255;
    if out_a == 0 {
        return;
    }
    dst[0] = ((sr as u32 * sa + dst[0] as u32 * da * inv / 255) / out_a) as u8;
    dst[1] = ((sg as u32 * sa + dst[1] as u32 * da * inv / 255) / out_a) as u8;
    dst[2] = ((sb as u32 * sa + dst[2] as u32 * da * inv / 255) / out_a) as u8;
    dst[3] = out_a as u8;
}
