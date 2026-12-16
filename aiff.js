// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 HEL'RMAN
'use strict';

// Read only the required headers; cover art and metadata chunks can be large.
async function prepararAudio(file, progreso = () => {}) {
    const leer = async (inicio, n) => new DataView(await file.slice(inicio,inicio+n).arrayBuffer());
    const texto = (v, i) => String.fromCharCode(...new Uint8Array(v.buffer,i,4));
    const cab = await leer(0,12);
    const tipo = cab.byteLength === 12 && texto(cab,0) === 'FORM' ? texto(cab,8) : '';
    if (tipo !== 'AIFF' && tipo !== 'AIFC') {
        if (/\.aif[fc]?$/i.test(file.name)) throw Error('Cabecera AIFF no válida.');
        return file;
    }
    const fin = Math.min(file.size,8+cab.getUint32(4));
    let comm, inicio, limite;
    for (let i=12; i+8<=fin; ) {
        const chunk = await leer(i,8);
        const id = texto(chunk,0), n = chunk.getUint32(4);
        i += 8;
        if (id === 'COMM' && n >= (tipo === 'AIFC' ? 22 : 18)) {
            comm = await leer(i,Math.min(n,22));
        }
        if (id === 'SSND' && n >= 8) {
            inicio = i+8+(await leer(i,8)).getUint32(0);
            limite = Math.min(fin,i+n);
        }
        if (comm && inicio) break;
        i += n+(n%2);
    }
    if (!comm || !inicio) throw Error('Faltan datos de audio en el AIFF.');
    const canales = comm.getUint16(0), frames = comm.getUint32(2), bits = comm.getUint16(6);
    // Decode the 80-bit extended floating-point sample rate.
    const hz = Math.round((comm.getUint32(10)+comm.getUint32(14)/2**32) *
        2**(comm.getUint16(8)-16383-31));
    const codec = tipo === 'AIFC' ? texto(comm,18) : 'NONE';
    const flotante = ['fl32','FL32'].includes(codec);
    if (!['NONE','twos','sowt'].includes(codec) && !flotante)
        throw Error('Compresión AIFC no compatible ('+codec+').');
    if (![1,2].includes(canales) || ![8,16,24,32].includes(bits) ||
        (flotante && bits !== 32) || !(hz>0 && hz<=384000))
        throw Error('Formato AIFF no compatible. Usa PCM mono o estéreo.');
    const ancho = bits/8, bloque = ancho*canales, total = frames*bloque;
    if (!frames || inicio+total>limite) throw Error('El AIFF está vacío o incompleto.');
    if (total>0xffffffff-37) throw Error('La pista supera el límite WAV de 4 GB.');
    const h = new DataView(new ArrayBuffer(44));
    const marca = (i,s) => [...s].forEach((c,j)=>h.setUint8(i+j,c.charCodeAt(0)));
    marca(0,'RIFF');
    h.setUint32(4,36+total+total%2,true);
    marca(8,'WAVEfmt ');
    h.setUint32(16,16,true);
    h.setUint16(20,flotante ? 3 : 1,true);
    h.setUint16(22,canales,true);
    h.setUint32(24,hz,true);
    h.setUint32(28,hz*bloque,true);
    h.setUint16(32,bloque,true);
    h.setUint16(34,bits,true);
    marca(36,'data');
    h.setUint32(40,total,true);
    const partes = [h];
    // Decode complete sample frames without resampling or normalization.
    for (let i=0; i<total;) {
        const n = Math.min(total-i,262144*bloque);
        const bytes = new Uint8Array(await file.slice(inicio+i,inicio+i+n).arrayBuffer());
        if (ancho === 1) {
            for (let j=0;j<n;j++) bytes[j] ^= 128;
        } else if (codec !== 'sowt') {
            for (let j=0;j<n;j+=ancho) {
                const b = bytes[j];
                bytes[j] = bytes[j+ancho-1];
                bytes[j+ancho-1] = b;
                if (ancho === 4) {
                    const c = bytes[j+1];
                    bytes[j+1] = bytes[j+2];
                    bytes[j+2] = c;
                }
            }
        }
        partes.push(new Blob([bytes]));
        i += n;
        progreso(Math.floor(100*i/total));
    }
    if (total%2) partes.push(new Uint8Array(1));
    return new Blob(partes,{type:'audio/wav'});
}
