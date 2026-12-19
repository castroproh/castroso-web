#!/usr/bin/env node
/**
 * Contrato de privacidad del sitio estático.
 *
 * El sitio dejó de ser un formulario de captación: no hay formularios,
 * newsletter, API ni endpoints. Este chequeo impide que esas piezas vuelvan
 * por accidente y confirma que las compuertas de privacidad siguen cerradas.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const expect = (ok, message) => { if (!ok) errors.push(message); };
const read = (file, label) => {
  try { return fs.readFileSync(file, 'utf8'); }
  catch (e) { errors.push('No se pudo leer ' + label + ': ' + file + ' (' + e.code + ')'); return ''; }
};
const json = (file, label) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { errors.push(label + ' no es JSON válido: ' + e.message); return null; }
};

const site = json(path.join(root, 'data/site.json'), 'data/site.json');
const build = read(path.join(root, 'scripts/build.mjs'), 'scripts/build.mjs');
const client = read(path.join(root, 'public/assets/js/main.js'), 'main.js');
const workflow = read(path.join(root, '.github/workflows/deploy.yml'), 'deploy.yml');

// 1. La configuración editorial no puede contener captura de datos.
expect(!site?.contact, 'data/site.json todavía declara contact (formulario/endpoint).');
expect(!site?.newsletter, 'data/site.json todavía declara newsletter.');
const siteText = JSON.stringify(site || {});
expect(!/form_fields|honeypot|privacy_consent|formspree|api\/public\/prospects/i.test(siteText),
  'data/site.json contiene restos de formularios o endpoints.');

// 2. El generador no debe producir formularios ni cargar endpoints.
expect(!/<form\b/i.test(build), 'build.mjs genera un <form>.');
expect(!/contact\.form_fields|siteConfig\.contact/.test(build), 'build.mjs sigue leyendo siteConfig.contact.');
expect(!/name="privacy_consent"/.test(build), 'build.mjs todavía genera privacy_consent.');
expect(!/data-formspree|newsletter-form/.test(build), 'build.mjs todavía genera newsletter/formspree.');
expect(build.includes("process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true'"),
  'Falta el bloqueo PUBLIC_LEADS_PRIVACY_APPROVED.');
expect(build.includes("process.env.CONTACT_ENDPOINTS_ENABLED === 'true'"),
  'Falta el bloqueo CONTACT_ENDPOINTS_ENABLED.');

// 3. El JavaScript del sitio no puede enviar datos.
expect(!/fetch\s*\(/.test(client), 'main.js todavía usa fetch().');
expect(!/initContactForm|initNewsletterForm|initContactPrefill/.test(client),
  'main.js todavía inicializa manejadores de formulario.');
expect(!/honeypot|FormData|formspree/i.test(client), 'main.js contiene restos de formularios.');

// 4. El workflow sigue exigiendo aprobación manual; nunca publica por push.
expect(/workflow_dispatch\s*:/.test(workflow), 'El workflow no tiene workflow_dispatch.');
expect(!/^  push\s*:/m.test(workflow), 'El workflow contiene un trigger push.');
const deploy = workflow.split(/^  deploy\s*:\s*$/m)[1] || '';
expect(deploy.length > 0, 'No existe el job deploy.');
expect(deploy.includes('inputs.confirm_production_deploy == true'), 'El deploy no exige confirmación manual.');
expect(deploy.includes("vars.RELEASE_APPROVED == 'true'"), 'El deploy no exige RELEASE_APPROVED=true.');
expect(/pages:\s*write/.test(deploy), 'pages: write no está limitado al job deploy.');
expect(/id-token:\s*write/.test(deploy), 'id-token: write no está limitado al job deploy.');

// 5. Si existe dist, el HTML publicado tampoco puede capturar datos.
const dist = path.join(root, 'dist');
if (fs.existsSync(dist)) {
  const htmlFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  };
  walk(dist);
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const label = path.relative(dist, file);
    expect(!/<form\b/i.test(html), label + ': contiene un <form>.');
    expect(!/data-formspree|newsletter-form/i.test(html), label + ': contiene restos de newsletter.');
    expect(!/name="privacy_consent"|name="website_url"/.test(html), label + ': contiene campos de captación.');
    expect(!/api\/public\/prospects/i.test(html), label + ': menciona el endpoint de prospectos.');
  }

  const configFile = path.join(dist, 'assets/js/config.js');
  if (fs.existsSync(configFile)) {
    const match = fs.readFileSync(configFile, 'utf8').match(/window\.CASTROSO_CONFIG\s*=\s*(\{[\s\S]*\});\s*$/);
    expect(Boolean(match), 'assets/js/config.js no contiene JSON válido.');
    if (match) {
      const runtime = JSON.parse(match[1]);
      expect(runtime.contactEndpointsEnabled === false,
        'contactEndpointsEnabled debe ser false en el sitio estático.');
      expect(runtime.privacyApprovedForBuild === false,
        'privacyApprovedForBuild debe ser false sin aprobación legal registrada.');
      expect(!runtime.formspreeEndpoint && !runtime.mainLeadsEndpoint,
        'La configuración pública contiene un endpoint de contacto.');
      expect(runtime.newsletterEnabled === false && !runtime.newsletterEndpoint,
        'El newsletter debe permanecer desactivado.');
      expect(!runtime.contact, 'La configuración pública todavía expone contact.');
    }
  }
}

if (errors.length) {
  console.error('Contrato de privacidad: ' + errors.length + ' problema(s)');
  errors.forEach((error) => console.error('- ' + error));
  process.exit(1);
}
console.log('Contrato de privacidad comprobado: sitio estático sin formularios, newsletter ni endpoints.');
