// The page of electron/electron#56405: reading a style while part of the page is skipped must not end the page process.
const { app, BrowserWindow } = require('electron')
const fs = require('fs'), os = require('os'), path = require('path')
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ow-electron-'))
app.setPath('userData', home)
const page = `<!DOCTYPE html><title>loading</title>
<style>.c { container-type: inline-size; display: inline-block; content-visibility: auto; }</style>
<body><script>
const read = (one) => getComputedStyle(one).width;
const all = [0, 1, 2].map(() => {
  const box = document.createElement('span'); box.className = 'c';
  const child = document.createElement('span'); box.append(child); document.body.append(box); return child;
});
all.forEach(read); document.body.style.fontSize = '14px'; all.forEach(read); document.title = 'survived';
</script></body>`
const end = (code, text) => { clearTimeout(watchdog); console.log(text, process.versions.electron); fs.rmSync(home, { recursive: true, force: true }); app.exit(code) }
const watchdog = setTimeout(() => end(3, 'ELECTRON_FAIL no answer'), 60000)
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false })
  window.webContents.on('render-process-gone', (_event, detail) => end(1, 'ELECTRON_FAIL ' + detail.reason))
  fs.writeFileSync(path.join(home, 'page.html'), page)
  await window.loadFile(path.join(home, 'page.html'))
  if ((await window.webContents.executeJavaScript('document.title')) === 'survived') end(0, 'ELECTRON_PASS')
  else end(2, 'ELECTRON_FAIL title')
})
