#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'social', 'carrusel-servicios');
const outputDir = path.join(root, 'social', 'exports', 'instagram');

const slides = [
    '01-portada.svg',
    '02-desarrollo-web.svg',
    '03-diseno-grafico.svg',
    '04-edicion-contenido.svg',
    '05-proceso.svg',
    '06-contacto.svg'
];

async function main() {
    fs.mkdirSync(outputDir, { recursive: true });

    for (const fileName of slides) {
        const input = path.join(sourceDir, fileName);
        if (!fs.existsSync(input)) {
            throw new Error(`No existe el recurso de origen: ${path.relative(root, input)}`);
        }

        const output = path.join(outputDir, fileName.replace(/\.svg$/i, '.jpg'));

        await sharp(input, { density: 144 })
            .resize(1080, 1350, { fit: 'fill' })
            .flatten({ background: '#08090B' })
            .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' })
            .toFile(output);

        const metadata = await sharp(output).metadata();
        if (metadata.width !== 1080 || metadata.height !== 1350 || metadata.format !== 'jpeg') {
            throw new Error(`Exportación no válida: ${path.relative(root, output)}`);
        }

        console.log(`OK  ${path.relative(root, output)}  —  ${metadata.width}×${metadata.height} JPEG`);
    }

    console.log(`\nCarrusel listo: ${slides.length} archivos en ${path.relative(root, outputDir)}`);
}

main().catch(error => {
    console.error(`Error al exportar el carrusel: ${error.message}`);
    process.exitCode = 1;
});
