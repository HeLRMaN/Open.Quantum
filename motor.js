// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 HEL'RMAN
'use strict';
const bytesMotor = Uint8Array.from(atob(binarioMotor), c => c.charCodeAt(0));
const moduloMotor = new WebAssembly.Module(bytesMotor);
const wasm = new WebAssembly.Instance(moduloMotor, {math: Math}).exports;
const maximo = 50000;
const rust = {
    ...wasm,
    puntos: () => new Float64Array(wasm.memory.buffer, wasm.puntos(), maximo * 7),
    salida: () => new Float64Array(wasm.memory.buffer, wasm.salida(), maximo * 4)
};

function construirNube(formas, cantidad, semilla = 713) {
    const mapas = formas.map(f => typeof f === 'string' ? {xy: atob(f)} : f);
    function azar() {
        semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
        return semilla / 4294967296;
    }
    function puntos(mapa) {
        const lista = [];
        for (let i = 0; i < cantidad; i++) {
            const j = 2 * Math.floor(azar() * mapa.xy.length / 2);
            const x = (mapa.xy.charCodeAt(j) + azar()) / 128 - 1;
            const y = (mapa.xy.charCodeAt(j + 1) + azar()) / 128 - 1;
            lista.push({x, y, color: mapa.colores?.[j / 2], angulo: Math.atan2(y, x)});
        }
        return lista.sort((a, b) => a.angulo - b.angulo);
    }
    const [a, b] = mapas.map(puntos);
    return a.map((p, i) => ({
        colorA: p.color, colorB: b[i].color, x: p.x, y: p.y,
        dx: b[i].x - p.x, dy: b[i].y - p.y,
        z: azar() - 0.5, fase: azar() * 6.283, fuerza: 0.12 + 0.7 * azar()
    }));
}

function energia(datos, tasa, fft, desde, hasta) {
    const inicio = Math.max(0, Math.ceil(desde * fft / tasa));
    const fin = Math.min(2048, datos.length, Math.ceil(hasta * fft / tasa));
    const entrada = new Uint8Array(rust.memory.buffer, rust.espectro(), 2048);
    entrada.set(datos.subarray(0, 2048));
    return rust.energia(inicio, fin);
}

function formaDePixeles(rgba) {
    const xy = [], colores = [];
    for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i + 3] < 32) continue;
        const pixel = i / 4;
        xy.push(String.fromCharCode(pixel % 256, pixel >> 8));
        colores.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
    }
    if (!xy.length) throw Error('La imagen es transparente. Prueba otra.');
    return {xy: xy.join(''), colores};
}

async function leerForma(file) {
    const imagen = await createImageBitmap(file);
    try {
        const lienzo = document.createElement('canvas');
        lienzo.width = lienzo.height = 256;
        const g = lienzo.getContext('2d');
        const escala = 256 / Math.max(imagen.width, imagen.height);
        const w = Math.max(1, Math.round(imagen.width * escala));
        const h = Math.max(1, Math.round(imagen.height * escala));
        g.drawImage(imagen, Math.floor((256 - w) / 2), Math.floor((256 - h) / 2), w, h);
        return formaDePixeles(g.getImageData(0, 0, 256, 256).data);
    } finally {
        imagen.close();
    }
}
