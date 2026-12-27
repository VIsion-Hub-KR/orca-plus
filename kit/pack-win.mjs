// Orca+ for Windows: the official app of the same version with this build's screens. The changes are in the shared
// JavaScript only, and the official Mac and Windows apps carry the same JavaScript, so nothing is compiled for Windows.
// node pack-win.mjs <official orca-windows-setup.exe> <build folder with source/ and dist/> <output folder>
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const [installer, build, out] = process.argv.slice(2).map((p) => resolve(p))
const kit = import.meta.dirname
const source = join(build, 'source')
const mac = join(build, 'dist/mac-arm64/Orca+.app/Contents/Resources')
const app = join(out, 'app')
const res = join(app, 'resources')
const need = (ok, what) => { if (!ok) throw new Error(what) }
const pkgs = createRequire(join(source, 'node_modules/.pnpm/node_modules/'))

need(!existsSync(app), `${app} exists`)
mkdirSync(app, { recursive: true })
const exe = readFileSync(installer)
const at = exe.indexOf(Buffer.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]))
need(at > 0, 'no app in the installer')
const end = at + 32 + Number(exe.readBigUInt64LE(at + 12)) + Number(exe.readBigUInt64LE(at + 20))
writeFileSync(join(out, 'app.7z'), exe.subarray(at, end))
execFileSync('bsdtar', ['-xf', join(out, 'app.7z'), '-C', app])
rmSync(join(out, 'app.7z'))

// app.asar: ours, with the entries only the Windows app lists. Files kept outside it need no bytes in it.
function readAsar(path) {
  const data = readFileSync(path)
  const size = data.readUInt32LE(4)
  return { header: JSON.parse(data.subarray(16, 16 + data.readUInt32LE(12)).toString()), body: data.subarray(8 + size) }
}
function writeAsar(path, header, body) {
  const json = Buffer.from(JSON.stringify(header))
  const padded = (json.length + 3) & ~3
  const head = Buffer.alloc(16 + padded)
  head.writeUInt32LE(4, 0); head.writeUInt32LE(padded + 8, 4); head.writeUInt32LE(padded + 4, 8); head.writeUInt32LE(json.length, 12)
  json.copy(head, 16)
  writeFileSync(path, Buffer.concat([head, body]))
}
const version = JSON.parse(pkgs('@electron/asar').extractFile(join(res, 'app.asar'), 'package.json')).version
const ours = JSON.parse(pkgs('@electron/asar').extractFile(join(mac, 'app.asar'), 'package.json')).version
need(ours.startsWith(`${version}-local.`), `versions differ: ${version} ${ours}`)
const win = readAsar(join(res, 'app.asar'))
const { header, body } = readAsar(join(mac, 'app.asar'))
cpSync(join(res, 'app.asar.unpacked'), join(out, 'official-unpacked'), { recursive: true })
rmSync(join(res, 'app.asar.unpacked'), { recursive: true })
cpSync(join(mac, 'app.asar.unpacked'), join(res, 'app.asar.unpacked'), { recursive: true })
const added = []
function addMissing(from, to, path) {
  for (const [name, node] of Object.entries(from.files)) {
    const p = path ? `${path}/${name}` : name
    if (node.files) { addMissing(node, (to.files[name] ??= { files: {} }), p); continue }
    if (to.files[name] || !p.startsWith('resources/')) continue
    need(node.unpacked, `${p} is inside the archive`)
    to.files[name] = node
    cpSync(join(out, 'official-unpacked', p), join(res, 'app.asar.unpacked', p))
    added.push(p)
  }
}
addMissing(win.header, header, '')
console.log('added', added.join(' '))
writeAsar(join(res, 'app.asar'), header, body)
rmSync(join(out, 'official-unpacked'), { recursive: true })
// Every file inside the archive still has its own bytes after the list grew.
let checked = 0
const hash = (b) => createHash('sha256').update(b).digest('hex')
;(function check(node, path) {
  for (const [name, n] of Object.entries(node.files)) {
    const p = path ? `${path}/${name}` : name
    if (n.files) { check(n, p); continue }
    if (n.unpacked) continue
    const bytes = body.subarray(Number(n.offset), Number(n.offset) + n.size)
    need(bytes.length === n.size && (!n.integrity || hash(bytes) === n.integrity.hash), `${p} differs`)
    checked += 1
  }
})(readAsar(join(res, 'app.asar')).header, '')
console.log('files', checked)

rmSync(join(res, 'app-update.yml'))
// The Mac build has no separate Bun runtime either; the official one would run without these changes.
rmSync(join(res, 'runtime'), { recursive: true })
rmSync(join(res, 'node-compile-cache'), { recursive: true })
cpSync(join(source, 'LICENSE'), join(res, 'LICENSE-Orca.txt'))
cpSync(join(kit, 'PretendardVariable-LICENSE.txt'), join(res, 'LICENSE-Pretendard.txt'))

// The changed app does not go out under the official maker's name or signature.
const maker = 'Orca+ (unofficial build of Orca)'
const { NtExecutable, NtExecutableResource, Resource } = await import(pkgs.resolve('resedit'))
const main = join(app, 'Orca.exe')
const official = NtExecutable.from(readFileSync(main), { ignoreCert: true })
// The Mac build moves off an Electron that ends its own window (electron.sh); this one follows it. The official app
// is Electron's own files with its icon and name on the executable, so those two are all that has to be carried over.
const electron = JSON.parse(readFileSync(join(source, 'node_modules/electron/package.json'))).version
const electronIn = (file) => readFileSync(file).toString('latin1').match(/Electron\/(\d+\.\d+\.\d+)/)?.[1]
const fuses = (file) => { const b = readFileSync(file); const i = b.indexOf('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX'); need(i > 0, 'no fuses'); return b.subarray(i + 32, i + 34 + b[i + 33]).toString('hex') }
const was = electronIn(main)
need(was, 'no Electron version in the official app')
if (was !== electron) {
  const from = join(realpathSync(join(source, 'node_modules/electron')), 'package.json')
  const { downloadArtifact } = await import(createRequire(from).resolve('@electron/get'))
  const zip = await downloadArtifact({ version: electron, artifactName: 'electron', platform: 'win32', arch: 'x64',
    checksums: JSON.parse(readFileSync(join(source, 'node_modules/electron/checksums.json'))) })
  const fresh = join(out, 'electron')
  mkdirSync(fresh)
  execFileSync('bsdtar', ['-xf', zip, '-C', fresh])
  need(fuses(join(fresh, 'electron.exe')) === fuses(main), 'the official app has other Electron switches')
  const names = { 'electron.exe': 'Orca.exe', 'electron_wer.dll': 'Orca_wer.dll', LICENSE: 'LICENSE.electron.txt' }
  const inResources = (f) => f === 'resources' || f.startsWith('resources/')
  const moved = new Set()
  for (const f of readdirSync(fresh, { recursive: true })) {
    if (statSync(join(fresh, f)).isDirectory() || f === 'version' || inResources(f)) continue
    const to = names[f] ?? f
    need(existsSync(join(app, to)), `the official app has no ${to}`)
    cpSync(join(fresh, f), join(app, to))
    moved.add(to)
  }
  for (const f of readdirSync(app, { recursive: true })) {
    if (!inResources(f) && !statSync(join(app, f)).isDirectory()) need(moved.has(f), `${f} is not from Electron ${electron}`)
  }
  rmSync(fresh, { recursive: true })
  need(electronIn(main) === electron, 'the executable was not replaced')
  console.log('electron', was, '->', electron, moved.size)
}
const pe = NtExecutable.from(readFileSync(main), { ignoreCert: true })
const rsrc = NtExecutableResource.from(pe)
if (was !== electron) rsrc.entries = NtExecutableResource.from(official).entries
for (const info of Resource.VersionInfo.fromEntries(rsrc.entries)) {
  for (const lang of info.getAllLanguagesForStringValues()) {
    info.setStringValues(lang, { ProductName: 'Orca+', FileDescription: 'Orca+', CompanyName: maker, ProductVersion: ours })
  }
  info.outputToResourceEntries(rsrc.entries)
}
rsrc.outputResource(pe)
writeFileSync(main, Buffer.from(pe.generate()))

// Its own registration beside the official one, which its uninstaller has to leave working.
const nsis = join(out, 'nsis')
cpSync(join(source, 'config/nsis'), nsis, { recursive: true })
const { UUID } = pkgs('builder-util-runtime')
const officialKey = `Software\\${UUID.v5('com.stablyai.orca', UUID.parse('50e065bc-3134-11e6-9bab-38c9862bdaf3'))}`
function edit(name, pairs) {
  let text = readFileSync(join(nsis, name), 'utf8')
  for (const [from, to] of pairs) {
    need(text.split(from).length === 2, `${name}: ${from}`)
    text = text.replace(from, () => to)
  }
  writeFileSync(join(nsis, name), text)
}
const hklm = '  !insertmacro ORCA_CHECK_ONE_REGISTRATION ${ORCA_OTHER_INSTALL_HKLM} HKLM ${OUT}\n'
const officialCheck = ['HKCU', 'HKLM'].map((hive) => `  \${if} \${OUT} == "none"
    ReadRegStr $R5 ${hive} "${officialKey}" InstallLocation
    \${if} $R5 != ""
      StrCpy \${OUT} "other"
    \${endIf}
  \${endIf}
`).join('')
edit('orca-other-install-check.nsh', [[hklm, hklm + officialCheck]])
const kill = `    nsExec::Exec 'taskkill /F /IM "\${APP_EXECUTABLE_FILENAME}" $2'
    Pop $0
    nsExec::Exec 'taskkill /F /IM "orca-terminal-daemon.exe" $2'
    Pop $0
`
// The executable stays Orca.exe, which also names the official install folder.
const subfolder = 'StrCpy $orcaTargetDir "$orcaTargetDir\\${PRODUCT_FILENAME}"'
const dirs = join(nsis, 'orca-install-directory.nsh')
const dirsText = readFileSync(dirs, 'utf8')
need(dirsText.split(subfolder).length === 3, 'install folder fallback')
writeFileSync(dirs, dirsText.replaceAll(subfolder, () => subfolder.replace('PRODUCT_FILENAME', 'APP_FILENAME')))
edit('orca-installer-hooks.nsh', [
  ['!include "${__FILEDIR__}\\orca-process-check.nsh"', '!define /redef APP_FILENAME "Orca+"\n!include "${__FILEDIR__}\\orca-process-check.nsh"'],
  ['"Orca.Markdown"', '"OrcaPlus.Markdown"'],
  ['"Orca.Tabular"', '"OrcaPlus.Tabular"'],
  [kill, `    !insertmacro ORCA_OTHER_INSTALL_STATE $0\n    \${if} $0 == "none"\n${kill}    \${endIf}\n`]
])
writeFileSync(join(out, 'builder.cjs'), `module.exports = {
  appId: 'com.visionhub.orca-widths', productName: 'Orca+', directories: { output: ${JSON.stringify(join(out, 'dist'))}, buildResources: ${JSON.stringify(join(source, 'resources/build'))} },
  electronVersion: ${JSON.stringify(electron)},
  npmRebuild: false, publish: null, compression: ${JSON.stringify(process.env.ORCA_PACK_COMPRESSION ?? 'normal')},
  win: { executableName: 'Orca', target: [{ target: 'nsis', arch: ['x64'] }], icon: ${JSON.stringify(join(source, 'resources/build/icon.ico'))} },
  nsis: { oneClick: false, artifactName: 'Orca+-${version}-windows.exe', shortcutName: 'Orca+', uninstallDisplayName: 'Orca+', createDesktopShortcut: 'always',
    differentialPackage: false, include: ${JSON.stringify(join(nsis, 'orca-installer-hooks.nsh'))} }
}
`)
// Its own project folder: asked about the source tree, pnpm installs that tree's packages again.
const project = join(out, 'project')
mkdirSync(project)
const { name, description } = JSON.parse(readFileSync(join(source, 'package.json')))
writeFileSync(join(project, 'package.json'), JSON.stringify({ name, productName: 'Orca+', version: ours, description, author: maker, homepage: 'https://github.com/VIsion-Hub-KR/orca-plus', private: true }))
writeFileSync(join(project, 'package-lock.json'), JSON.stringify({ name, version: ours, lockfileVersion: 3, packages: {} }))
// The installer leaves out, without a word, files packed with 7-Zip's own ARM64 filter; Orca packs and checks its own the same way.
const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false', ELECTRON_BUILDER_CACHE: join(out, 'cache'), ELECTRON_BUILDER_7Z_FILTER: 'BCJ2' }
execFileSync(join(source, 'node_modules/.bin/electron-builder'), ['--projectDir', project, '--config', join(out, 'builder.cjs'), '--win', 'nsis', '--x64', '--prepackaged', app, '--publish', 'never'], { cwd: project, env, stdio: 'inherit' })
for (const f of readdirSync(join(out, 'dist'))) {
  if (!f.endsWith('.exe')) continue
  execFileSync(process.execPath, [join(source, 'config/scripts/desktop-distribution/windows/verify-windows-installer-archive.cjs'), join(out, 'dist', f)], { cwd: source, stdio: 'inherit' })
  console.log('made', f, statSync(join(out, 'dist', f)).size)
}
