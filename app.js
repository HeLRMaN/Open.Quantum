// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 HEL'RMAN
'use strict';
const el = id => document.getElementById(id);
const canvas = el('view'), ctx = canvas.getContext('2d');
const player = el('player'), mix = el('mix');
const controlCantidad = el('cantidad'), cantidadValor = el('cantidadValor');
let cantidad = +controlCantidad.value;
let nube = [];
const entradas = formas.slice();
let nombres = ['01.png', '02.png'];
let context, analizador, datos, url, objetivo = null;
let pulso = 0, previo = 0, giro = 0, ultimo = 0, demo = -1, arrastre = null;

function actualizarNube() {
    nube = construirNube(entradas, cantidad);
    rust.puntos().set(nube.map(p => [p.x, p.y, p.dx, p.dy, p.z, p.fase, p.fuerza]).flat());
}
actualizarNube();
controlCantidad.oninput = () => {
    cantidadValor.value = (+controlCantidad.value).toLocaleString('es-ES');
};
controlCantidad.onchange = () => {
    cantidad = +controlCantidad.value;
    actualizarNube();
};

el('swap').onclick = () => objetivo = +mix.value < .5 ? 1 : 0;
mix.oninput = () => objetivo = null;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); arrastre = e.clientX; };
canvas.onpointermove = e => {
    if (arrastre === null) return;
    giro += (e.clientX - arrastre) * .008;
    arrastre = e.clientX;
};
canvas.onlostpointercapture = () => arrastre = null;
document.onkeydown = e => {
    if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); pulso = 1; }
};

let carga = 0;
el('track').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const id = ++carga;
    e.target.value = '';
    el('info').textContent = 'Leyendo ' + file.name;
    try {
        if (!context) {
            context = new AudioContext();
            analizador = context.createAnalyser();
            analizador.fftSize = 4096;
            analizador.smoothingTimeConstant = .25;
            datos = new Uint8Array(analizador.frequencyBinCount);
            context.createMediaElementSource(player).connect(analizador);
            analizador.connect(context.destination);
        }
        await context.resume();
        const audio = await prepararAudio(file, porcentaje => {
            if (id !== carga) throw Error('Carga cancelada');
            el('info').textContent = 'Preparando AIFF · ' + porcentaje + ' %';
        });
        if (id !== carga) return;
        player.pause();
        if (url) URL.revokeObjectURL(url);
        player.src = url = URL.createObjectURL(audio);
        el('info').textContent = file.name;
        await player.play();
    } catch (error) {
        if (id !== carga) return;
        el('info').textContent = error.name === 'NotAllowedError'
            ? 'Pulsa reproducir para escuchar ' + file.name
            : 'No se pudo cargar la pista. ' + error.message;
    }
};
player.onerror = () => el('info').textContent = 'No se pudo leer esta pista.';

function ajustar() {
    const escala = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * escala);
    canvas.height = Math.round(canvas.clientHeight * escala);
}
new ResizeObserver(ajustar).observe(canvas);
ajustar();

function pintar(ms) {
    const t = ms / 1000, dt = Math.min(.1, t - ultimo);
    ultimo = t;
    if (objetivo !== null) {
        const delta = objetivo - Number(mix.value);
        mix.value = +mix.value + Math.sign(delta) * Math.min(Math.abs(delta), Math.max(.01, dt * .8));
        if (+mix.value === objetivo) objetivo = null;
    }
    let bajo = 0, brillo = 0;
    if (!url && Math.floor(t * 1.6) !== demo) { demo = Math.floor(t * 1.6); pulso = .52; }
    else if (url && !player.paused) {
        analizador.getByteFrequencyData(datos);
        bajo = energia(datos, context.sampleRate, 4096, 30, 145);
        brillo = energia(datos, context.sampleRate, 4096, 4000, 10000);
        pulso = Math.max(pulso, Math.min(1, (bajo - previo) * 3));
    }
    previo = bajo;
    pulso *= Math.exp(-dt * 6);
    const golpe = Math.min(1, (pulso + .22 * bajo) * 1.2);
    el('level').value = golpe;
    const m = +mix.value, w = canvas.width, h = canvas.height;
    rust.proyectar(cantidad, t, m, .6, w, h, Math.min(w, h) * .343, giro, golpe, bajo, brillo);
    const pantalla = rust.salida();
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const colores = [[82,212,195],[121,173,255],[206,137,255],[255,153,116]];
    for (let i = 0; i < cantidad; i++) {
        const p = nube[i], k = i * 4;
        const a = p.colorA || colores[i % 10 < 7 ? 0 : (i % 2 ? 1 : 3)];
        const b = p.colorB || colores[i % 10 < 7 ? 2 : (i % 2 ? 1 : 3)];
        ctx.fillStyle = 'rgb(' + a.map((v, j) => Math.round(v + (b[j] - v) * m)).join(',') + ')';
        ctx.globalAlpha = Math.min(1, pantalla[k + 3]);
        ctx.fillRect(pantalla[k], pantalla[k + 1], pantalla[k + 2] * (1 + brillo), pantalla[k + 2] * (1 + brillo));
    }
    requestAnimationFrame(pintar);
}
requestAnimationFrame(pintar);

function actualizarForma(indice) {
    actualizarNube();
    objetivo = null;
    mix.value = indice;
    giro = 0;
    el('nombres').textContent = 'A · ' + nombres[0] + ' → B · ' + nombres[1];
    el('aviso').textContent = '';
}
let revision = 0;
for (const [indice, id] of ['fotoA', 'fotoB'].entries()) {
    el(id).onchange = async evento => {
        const file = evento.target.files[0];
        if (!file) return;
        evento.target.value = '';
        const turno = ++revision;
        try {
            const forma = await leerForma(file);
            if (turno !== revision) return;
            entradas[indice] = forma;
            nombres[indice] = file.name;
            actualizarForma(indice);
        } catch (error) {
            if (turno === revision) el('aviso').textContent = error.name === 'Error'
                ? error.message : 'No se pudo leer la imagen. Usa PNG, JPG o WebP.';
        }
    };
}
el('restaurar').onclick = () => {
    revision++;
    entradas.splice(0, 2, ...formas);
    nombres = ['01.png', '02.png'];
    actualizarForma(0);
};
