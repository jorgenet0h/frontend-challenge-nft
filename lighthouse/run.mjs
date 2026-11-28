// Auditoria Lighthouse: build, preview em porta própria, 3 medições por página/perfil, medianas.
// Uso: npm run lighthouse [-- --pages=home,detail --profiles=mobile,desktop --runs=3 --skip-build --out=reports --strict]
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import lighthouse from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'
import * as chromeLauncher from 'chrome-launcher'
import { baseUrlPort, categories, chromeFlags, defaultRuns, pages, settings, targets } from './lighthouse.config.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=')
    return [k, v ?? true]
  }),
)
const pageKeys = String(args.pages ?? Object.keys(pages).join(',')).split(',')
const profiles = String(args.profiles ?? 'mobile,desktop').split(',')
const runs = Number(args.runs ?? defaultRuns)
const outDir = path.resolve(root, 'lighthouse', String(args.out ?? 'reports'))
const tmpDir = path.join(root, 'lighthouse', '.tmp')
const origin = `http://localhost:${baseUrlPort}`

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function build() {
  console.log('> npm run build')
  const r = spawnSync('npm run build', { cwd: root, stdio: 'inherit', shell: true })
  if (r.status !== 0) throw new Error('build falhou')
}

async function waitFor(url, ms = 30000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`preview não respondeu em ${url}`)
}

function startPreview() {
  const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
  return spawn(process.execPath, [vite, 'preview', '--port', String(baseUrlPort), '--strictPort'], {
    cwd: root,
    stdio: 'ignore',
  })
}

/** Encerra só o processo iniciado aqui (por PID). */
function stopPreview(child) {
  if (!child || child.pid === undefined) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else child.kill('SIGTERM')
}

async function resolveChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  return undefined // chrome-launcher procura um Chrome instalado
}

async function measure(url, profile, chromePath) {
  const userDataDir = path.join(tmpDir, `profile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  await mkdir(userDataDir, { recursive: true })
  const chrome = await chromeLauncher.launch({ chromeFlags, chromePath, userDataDir })
  try {
    const flags = { ...settings, port: chrome.port, logLevel: 'error' }
    const config = profile === 'desktop' ? desktopConfig : undefined
    const result = await lighthouse(url, flags, config)
    if (!result) throw new Error('Lighthouse sem resultado')
    return result
  } finally {
    await chrome.kill()
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {})
  }
}

const metricIds = {
  lcp: 'largest-contentful-paint',
  cls: 'cumulative-layout-shift',
  tbt: 'total-blocking-time',
  fcp: 'first-contentful-paint',
  si: 'speed-index',
  tti: 'interactive',
}

async function main() {
  if (!args['skip-build']) build()
  await rm(outDir, { recursive: true, force: true }).catch(() => {})
  await mkdir(outDir, { recursive: true })
  const preview = startPreview()
  process.on('exit', () => stopPreview(preview))
  process.on('SIGINT', () => process.exit(130))
  const chromePath = await resolveChrome()
  const combos = []
  let chromeVersion = ''
  let lhVersion = ''
  try {
    await waitFor(origin)
    for (const key of pageKeys) {
      for (const profile of profiles) {
        const samples = []
        for (let i = 1; i <= runs; i++) {
          const url = origin + pages[key].path
          console.log(`> ${key} / ${profile} / medição ${i} de ${runs}: ${url}`)
          const { lhr, report } = await measure(url, profile, chromePath)
          chromeVersion = lhr.environment.hostUserAgent
          lhVersion = lhr.lighthouseVersion
          const base = `${key}-${profile}-${i}`
          const [json, html] = report
          await writeFile(path.join(outDir, `${base}.json`), json)
          await writeFile(path.join(outDir, `${base}.html`), html)
          const scores = Object.fromEntries(categories.map((c) => [c, Math.round((lhr.categories[c].score ?? 0) * 100)]))
          const metrics = Object.fromEntries(Object.entries(metricIds).map(([k, id]) => [k, lhr.audits[id]?.numericValue ?? null]))
          samples.push({ run: i, scores, metrics, runWarnings: lhr.runWarnings })
          console.log('  ', JSON.stringify(scores), `LCP=${Math.round(metrics.lcp)}ms CLS=${metrics.cls?.toFixed(3)} TBT=${Math.round(metrics.tbt)}ms`)
        }
        const medians = {
          scores: Object.fromEntries(categories.map((c) => [c, median(samples.map((s) => s.scores[c]))])),
          metrics: Object.fromEntries(Object.keys(metricIds).map((k) => [k, median(samples.map((s) => s.metrics[k]))])),
        }
        combos.push({ page: key, label: pages[key].label, path: pages[key].path, profile, samples, medians })
      }
    }
  } finally {
    stopPreview(preview)
  }

  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  const cpus = os.cpus()
  const environment = {
    generatedAt: new Date().toISOString(),
    lighthouse: lhVersion,
    chrome: chromeVersion,
    chromeChannel: chromePath ? path.basename(chromePath) : 'Chrome do sistema (chrome-launcher)',
    node: process.version,
    os: `${os.type()} ${os.release()} (${os.platform()} ${os.arch()})`,
    cpu: `${cpus[0]?.model.trim()} x${cpus.length}`,
    memoryGB: Math.round(os.totalmem() / 1024 ** 3),
    dependencies: { lighthouse: pkg.devDependencies.lighthouse, 'chrome-launcher': pkg.devDependencies['chrome-launcher'] },
    conditions: {
      build: 'npm run build (VITE_MOCKS=on), servido por vite preview',
      scenario: 'default (?reset=1), latência normal do mock',
      throttling: 'simulado (padrão Lighthouse): mobile = 4G lenta + CPU 4x; desktop = preset desktop',
      runs,
      aggregate: 'mediana por categoria e por métrica',
      browser: 'headless, perfil novo a cada medição',
    },
  }
  const summary = { environment, targets, combos }
  await writeFile(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
  const md = renderMarkdown(summary)
  await writeFile(path.join(outDir, 'SUMMARY.md'), md)
  console.log('\n' + md)
  const failed = combos.flatMap((c) => categories.filter((k) => c.medians.scores[k] < targets[k]).map((k) => `${c.label}/${c.profile}/${k}`))
  if (failed.length) console.log(`Abaixo da meta: ${failed.join(', ')}`)
  if (args.strict && failed.length) process.exitCode = 1
}

const names = { performance: 'Performance', accessibility: 'Acessibilidade', 'best-practices': 'Boas práticas', seo: 'SEO' }
const ms = (v) => (v == null ? '-' : `${Math.round(v)} ms`)

function renderMarkdown({ environment: e, targets, combos }) {
  const rows = combos.map((c) => {
    const s = c.medians.scores
    const m = c.medians.metrics
    return `| ${c.label} | ${c.profile} | ${categories.map((k) => `${s[k]}${s[k] >= targets[k] ? '' : ' (abaixo)'}`).join(' | ')} | ${ms(m.lcp)} | ${m.cls?.toFixed(3)} | ${ms(m.tbt)} | ${ms(m.fcp)} | ${ms(m.si)} | ${ms(m.tti)} |`
  })
  const runsRows = combos.flatMap((c) =>
    c.samples.map((s) => `| ${c.label} | ${c.profile} | ${s.run} | ${categories.map((k) => s.scores[k]).join(' / ')} | ${ms(s.metrics.lcp)} | ${s.metrics.cls?.toFixed(3)} | ${ms(s.metrics.tbt)} |`),
  )
  return `# Lighthouse: medianas de ${e.conditions.runs} medições

Metas: ${categories.map((k) => `${names[k]} >= ${targets[k]}`).join(', ')}.

| Página | Perfil | ${categories.map((k) => names[k]).join(' | ')} | LCP | CLS | TBT | FCP | SI | TTI |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

## Medições individuais (Perf / A11y / BP / SEO)

| Página | Perfil | Execução | Notas | LCP | CLS | TBT |
| --- | --- | ---: | --- | ---: | ---: | ---: |
${runsRows.join('\n')}

## Ambiente e condições

- Gerado em: ${e.generatedAt}
- Lighthouse: ${e.lighthouse} (pacote ${e.dependencies.lighthouse}); chrome-launcher ${e.dependencies['chrome-launcher']}
- Navegador: ${e.chrome} (${e.chromeChannel})
- Node: ${e.node}
- SO: ${e.os}
- CPU: ${e.cpu}; RAM aproximada: ${e.memoryGB} GB
- Build: ${e.conditions.build}
- Cenário: ${e.conditions.scenario}
- Throttling: ${e.conditions.throttling}
- Execução: ${e.conditions.browser}
- Agregação: ${e.conditions.aggregate}
`
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
