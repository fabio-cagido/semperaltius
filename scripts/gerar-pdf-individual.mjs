import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import http from 'http';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

function checkServerReady(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(10000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureServerRunning() {
  const alreadyUp = await checkServerReady(`${BASE_URL}`);
  if (alreadyUp) {
    console.log(`[Servidor] Next.js já está rodando em ${BASE_URL}`);
    return null;
  }

  console.log(`[Servidor] Iniciando servidor Next.js local na porta ${PORT}...`);
  const nextBin = path.join(ROOT_DIR, 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, 'dev', '-p', String(PORT)], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'development' }
  });

  let serverReadySignal = false;
  child.stdout.on('data', (chunk) => {
    const text = chunk.toString();
    if (text.includes('Ready in') || text.includes('localhost:3000')) {
      serverReadySignal = true;
    }
  });
  child.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) console.error('[Next.js stderr]', text);
  });

  for (let attempt = 1; attempt <= 60; attempt++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (serverReadySignal) {
      console.log(`[Servidor] Next.js pronto após ${attempt}s!`);
      return child;
    }
  }

  child.kill();
  throw new Error('Timeout ao aguardar o servidor Next.js iniciar em http://localhost:3000');
}

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function main() {
  const targetId = process.argv[2];
  const relativeOutPath = process.argv[3];

  if (!targetId || !relativeOutPath) {
    console.error('Uso: node scripts/gerar-pdf-individual.mjs <id> <caminho_relativo_em_exportacao_2026>');
    process.exit(1);
  }

  const fullOutPath = path.join(ROOT_DIR, 'exportacao_2026', relativeOutPath);
  fs.mkdirSync(path.dirname(fullOutPath), { recursive: true });

  let serverProc = null;
  let browser = null;

  try {
    serverProc = await ensureServerRunning();
    const executablePath = findBrowserExecutable();
    browser = await chromium.launch({ executablePath, headless: true });
    const context = await browser.newContext({ viewport: { width: 1120, height: 1580 } });
    const page = await context.newPage();

    const url = `${BASE_URL}/print/${encodeURIComponent(targetId)}`;
    console.log(`[Playwright] Renderizando ${url} ...`);
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

    await page.pdf({
      path: fullOutPath,
      format: 'A4',
      landscape: false,
      scale: 0.85,
      printBackground: true,
      preferCSSPageSize: false,
      margin: {
        top: '6mm',
        right: '6mm',
        bottom: '6mm',
        left: '6mm'
      }
    });

    console.log(`[SUCESSO] PDF individual salvo em: ${fullOutPath}`);
  } finally {
    if (browser) await browser.close();
    if (serverProc) serverProc.kill();
  }
}

main().catch((err) => {
  console.error('Erro ao gerar PDF individual:', err);
  process.exit(1);
});
