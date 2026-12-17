import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import http from 'http';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT_DIR, 'src', 'data', 'dashboard_data.json');
const EXPORT_FOLDER_NAME = process.argv[2] || 'Exportação 2026 com alunos';
const EXPORT_DIR = path.join(ROOT_DIR, EXPORT_FOLDER_NAME);
const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

function sanitizePathSegment(str) {
  return String(str || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function buildUnifiedColaboradoresList(data) {
  const list = [];

  (data.avaliados || []).forEach((av, idx) => {
    const rawLider =
      av.lider_raw && String(av.lider_raw).trim() && String(av.lider_raw).trim() !== '-'
        ? String(av.lider_raw).trim()
        : null;

    list.push({
      id: `docente-${idx}`,
      nome: av.nome,
      email: av.email,
      unidade: av.unidade,
      segmento: av.segmento,
      cargo: av.cargo,
      grupo: 'Docentes',
      lider_raw: rawLider
    });
  });

  if (data.gestao_especialistas) {
    const pools = [
      'coordenadores_ciclo',
      'psicologos',
      'gestao_ingles',
      'disciplinas_institucionais'
    ];
    for (const poolKey of pools) {
      const recs = data.gestao_especialistas[poolKey] || [];
      recs.forEach((rec, idx) => {
        const rawLider =
          rec.lider && String(rec.lider).trim() && String(rec.lider).trim() !== '-'
            ? String(rec.lider).trim()
            : null;

        list.push({
          id: `gestao-${poolKey}-${idx}`,
          nome: rec.nome,
          email: rec.email,
          unidade: rec.unidade,
          segmento: rec.segmento,
          cargo: rec.cargo,
          grupo: 'Gestão & Especialistas',
          lider_raw: rawLider
        });
      });
    }
  }

  return list.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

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
    if (serverReadySignal || attempt >= 4) {
      const ready = await checkServerReady(`${BASE_URL}`);
      if (ready) {
        console.log(`[Servidor] Next.js pronto após ${attempt}s!`);
        return child;
      }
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
  console.log('='.repeat(80));
  console.log('GERADOR LOCAL DE PDFs EM LOTE (PLAYWRIGHT) - EVEREST 2026');
  console.log('='.repeat(80));

  const rawJson = fs.readFileSync(DATA_PATH, 'utf-8');
  const data = JSON.parse(rawJson);
  const colaboradores = buildUnifiedColaboradoresList(data);
  console.log(`Total de colaboradores a exportar: ${colaboradores.length}`);

  // Clean and prepare export directory
  if (fs.existsSync(EXPORT_DIR)) {
    fs.rmSync(EXPORT_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(EXPORT_DIR, { recursive: true });

  // Canonical leader folder names per unit
  const canonicalLeadersByUnit = {
    Curitiba: {},
    'Rio de Janeiro': {}
  };

  function getLeaderFolder(colab) {
    if (!colab.lider_raw || !colab.lider_raw.trim()) {
      return 'Direção_ou_Sem_Lider';
    }
    const cleanRaw = sanitizePathSegment(colab.lider_raw);
    if (!cleanRaw) return 'Direção_ou_Sem_Lider';
    const norm = normalizeKey(cleanRaw);
    const unitMap =
      canonicalLeadersByUnit[colab.unidade] || (canonicalLeadersByUnit[colab.unidade] = {});
    if (!unitMap[norm]) {
      unitMap[norm] = cleanRaw;
    }
    return unitMap[norm];
  }

  let serverProc = null;
  let browser = null;

  try {
    serverProc = await ensureServerRunning();

    const executablePath = findBrowserExecutable();
    console.log(`[Playwright] Usando navegador: ${executablePath || 'padrão'}`);
    browser = await chromium.launch({
      executablePath,
      headless: true
    });

    const context = await browser.newContext({
      viewport: { width: 1120, height: 1580 }
    });

    // Warm-up compile of /print/[id] route in Next.js
    const warmupPage = await context.newPage();
    await warmupPage.goto(`${BASE_URL}/print/${colaboradores[0].id}`, {
      waitUntil: 'networkidle',
      timeout: 60000
    });
    await warmupPage.close();

    const usedFilePaths = new Map();
    const CONCURRENCY = 4;
    let completed = 0;

    // Prepare tasks with resolved output paths
    const tasks = colaboradores.map((colab) => {
      const leaderFolder = getLeaderFolder(colab);
      const targetDir = path.join(EXPORT_DIR, colab.unidade, leaderFolder);
      fs.mkdirSync(targetDir, { recursive: true });

      const safeColabName = sanitizePathSegment(colab.nome).replace(/\s+/g, '_');
      const baseKey = `${colab.unidade}/${leaderFolder}/${safeColabName}`;
      const count = usedFilePaths.get(baseKey) || 0;
      usedFilePaths.set(baseKey, count + 1);

      const fileName =
        count === 0
          ? `${safeColabName}_2026.pdf`
          : `${safeColabName}_${sanitizePathSegment(colab.segmento)}_2026.pdf`;

      return {
        colab,
        leaderFolder,
        outPath: path.join(targetDir, fileName),
        relPath: `${colab.unidade}/${leaderFolder}/${fileName}`
      };
    });

    let cursor = 0;
    async function worker() {
      const page = await context.newPage();
      while (cursor < tasks.length) {
        const idx = cursor++;
        const task = tasks[idx];
        const url = `${BASE_URL}/print/${encodeURIComponent(task.colab.id)}`;
        await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

        await page.pdf({
          path: task.outPath,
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

        completed++;
        console.log(
          `[${String(completed).padStart(3, '0')}/${tasks.length}] Gerado: ${task.relPath}`
        );
      }
      await page.close();
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

    console.log('='.repeat(80));
    console.log(`SUCESSO! ${completed} relatórios PDF vetoriais A4 gerados em:`);
    console.log(EXPORT_DIR);
    console.log('='.repeat(80));
  } finally {
    if (browser) {
      await browser.close();
    }
    if (serverProc) {
      console.log('[Servidor] Encerrando servidor Next.js temporário...');
      serverProc.kill();
    }
  }
}

main().catch((err) => {
  console.error('Erro fatal na geração dos PDFs:', err);
  process.exit(1);
});
