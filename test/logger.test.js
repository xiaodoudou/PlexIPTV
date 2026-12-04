const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

// A fresh process, because the bug is in what loads debug first.
test('logging is on by default even when express loads debug before the logger', () => {
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'plexiptv-logger-'))
  const env = { ...process.env, PLEXIPTV_LOGDIR: logDir }
  delete env.DEBUG
  const script = "require('express'); new (require('./src/logger'))().info('logger smoke line')"
  const result = spawnSync(process.execPath, ['-e', script], {
    cwd: path.join(__dirname, '..'),
    env,
    encoding: 'utf8'
  })
  assert.strictEqual(result.status, 0, result.stderr)
  assert.match(result.stderr, /logger smoke line/)
})
