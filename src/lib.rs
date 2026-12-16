// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 HEL'RMAN
#![cfg_attr(target_arch = "wasm32", no_std)]

#[cfg(target_arch = "wasm32")]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

const MAX: usize = 50_000;
// Each particle stores x, y, dx, dy, z, phase and audio response.
static mut POINTS: [[f64; 7]; MAX] = [[0.0; 7]; MAX];
// Each projected particle stores canvas x/y, side length and opacity.
static mut OUTPUT: [[f64; 4]; MAX] = [[0.0; 4]; MAX];
static mut SPECTRUM: [u8; 2048] = [0; 2048];

#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "math")]
extern "C" {
    fn sin(x: f64) -> f64;
    fn cos(x: f64) -> f64;
    fn sqrt(x: f64) -> f64;
}

#[cfg(not(target_arch = "wasm32"))]
extern "C" {
    fn sin(x: f64) -> f64;
    fn cos(x: f64) -> f64;
    fn sqrt(x: f64) -> f64;
}

#[no_mangle]
pub extern "C" fn puntos() -> usize {
    core::ptr::addr_of_mut!(POINTS) as usize
}

#[no_mangle]
pub extern "C" fn salida() -> usize {
    core::ptr::addr_of_mut!(OUTPUT) as usize
}

#[no_mangle]
pub extern "C" fn espectro() -> usize {
    core::ptr::addr_of_mut!(SPECTRUM) as usize
}

#[no_mangle]
pub extern "C" fn proyectar(
    n: usize,
    t: f64,
    mix: f64,
    depth: f64,
    width: f64,
    height: f64,
    radius: f64,
    rotation: f64,
    hit: f64,
    bass: f64,
    treble: f64,
) {
    let n = n.min(MAX);
    unsafe {
        let angle = rotation + 0.24 * sin(t * 0.58);
        let (c, s) = (cos(angle), sin(angle));
        for i in 0..n {
            let [x0, y0, dx, dy, z0, phase, strength] = POINTS[i];
            let pulse = hit * strength;
            let x = (x0 + dx * mix) * (1.0 + pulse) + 0.018 * cos(t + phase);
            let y = (y0 + dy * mix) * (1.0 + pulse) + 0.018 * sin(t + phase);
            let z = depth * (z0 * (0.32 + pulse) + 0.13 * sin(4.0 * x + t));
            let distance = (4.0 + x * s - z * c).max(1.6);
            let zoom = 4.0 / distance;
            OUTPUT[i] = [
                width * 0.5 + radius * zoom * (x * c + z * s),
                height * 0.52 + radius * zoom * y,
                (radius * 0.004 * zoom * (1.0 + treble)).max(1.0),
                (0.42 * zoom + pulse * 0.42 + bass * 0.08).min(1.0),
            ];
        }
    }
}

#[no_mangle]
pub extern "C" fn energia(start: usize, end: usize) -> f64 {
    let start = start.min(2048);
    let end = end.min(2048);
    if start >= end {
        return 0.0;
    }
    let mut sum = 0.0;
    for i in start..end {
        let value = unsafe { SPECTRUM[i] as f64 };
        sum += value * value;
    }
    unsafe { sqrt(sum / (end - start) as f64) / 255.0 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_particle_count_and_writes_projection() {
        unsafe {
            POINTS[0] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.5];
        }
        proyectar(1, 0.0, 0.0, 1.0, 960.0, 720.0, 240.0, 0.0, 0.0, 0.0, 0.0);
        let output = unsafe { OUTPUT[0] };
        assert!((output[0] - (480.0 + 0.018 * 240.0)).abs() < 0.02);
        assert!(output.iter().all(|value| value.is_finite()));
    }

    #[test]
    fn computes_spectrum_energy() {
        unsafe { SPECTRUM[4] = 255; }
        assert_eq!(energia(4, 5), 1.0);
        assert_eq!(energia(2048, 4096), 0.0);
    }
}
