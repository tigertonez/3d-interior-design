import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') throw new Error('Das App-Bundle wird unter macOS gebaut.')

const root = fileURLToPath(new URL('.', import.meta.url))
const dist = join(root, 'dist')
const source = join(root, 'src', 'macos')
const name = 'First Floor Studio.app'
const temp = mkdtempSync(join(dist, 'mac-build-'))
const bundle = join(temp, name)
const executable = join(bundle, 'Contents', 'MacOS', 'FirstFloorStudio')
const resources = join(bundle, 'Contents', 'Resources')
const archiveName = 'First-Floor-Studio.zip'
const portableArchive = 'First-Floor-Studio-Portable.zip'
const cache = join(dist, 'swift-cache')
const target = (process.arch === 'arm64' ? 'arm64' : 'x86_64') + '-apple-macos13.0'
const run = (command, args) => execFileSync(command, args, { stdio: 'inherit' })

try {
  mkdirSync(join(bundle, 'Contents', 'MacOS'), { recursive: true })
  mkdirSync(resources)
  copyFileSync(join(dist, 'index.html'), join(resources, 'index.html'))
  copyFileSync(join(source, 'Info.plist'), join(bundle, 'Contents', 'Info.plist'))
  run('swiftc', ['-target', target, '-module-cache-path', cache, '-O', '-parse-as-library', join(source, 'Studio.swift'), '-o', executable])
  const icon = join(temp, 'draw-icon')
  run('swiftc', ['-target', target, '-module-cache-path', cache, '-O', join(source, 'AppIcon.swift'), '-o', icon])
  run(icon, [join(resources, 'Studio.icns')])
  // Assemble the redistributable app from a clean resource directory. Only
  // the executable and icon are shared. Its WebKit store has its own identity.
  const portable = join(temp, 'First Floor Studio Portable.app')
  const contents = join(portable, 'Contents')
  mkdirSync(join(contents, 'MacOS'), { recursive: true })
  mkdirSync(join(contents, 'Resources'))
  copyFileSync(executable, join(contents, 'MacOS', 'FirstFloorStudio'))
  copyFileSync(join(resources, 'Studio.icns'), join(contents, 'Resources', 'Studio.icns'))
  copyFileSync(join(dist, 'First-Floor-Studio.html'), join(contents, 'Resources', 'index.html'))
  const info = join(contents, 'Info.plist')
  copyFileSync(join(source, 'Info.plist'), info)
  run('plutil', ['-replace', 'CFBundleIdentifier', '-string', 'studio.firstfloor.portable', info])
  run('plutil', ['-replace', 'CFBundleDisplayName', '-string', 'First Floor Studio Portable', info])
  run('codesign', ['--force', '--sign', '-', portable])
  run('codesign', ['--verify', '--strict', portable])
  run('ditto', ['-c', '-k', '--keepParent', portable, join(temp, portableArchive)])

  run('codesign', ['--force', '--sign', '-', bundle])
  run('codesign', ['--verify', '--strict', bundle])
  run('ditto', ['-c', '-k', '--keepParent', bundle, join(temp, archiveName)])

  const published = join(dist, name)
  const previous = join(temp, 'previous.app')
  if (existsSync(published)) renameSync(published, previous)
  try {
    renameSync(bundle, published)
  } catch (error) {
    if (existsSync(previous)) renameSync(previous, published)
    throw error
  }
  renameSync(join(temp, archiveName), join(dist, archiveName))
  renameSync(join(temp, portableArchive), join(dist, portableArchive))
  console.log(`Built dist/${name}, dist/${archiveName}, dist/${portableArchive}`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
