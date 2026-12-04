const fs = require('fs')
const path = require('path')
const template = require('../template.json')
const Logger = new (require('./logger'))()
const args = require('args')
let flags = {}
try {
  flags = args.parse(process.argv)
} catch (error) {
  flags = {}
}

// The settings file holds the playlist URL, which for most providers embeds the
// subscriber's username and password. It is written owner-only instead of
// inheriting a world readable default.
const SETTINGS_FILE_MODE = 0o600

class Config {
  constructor () {
    // Declares
    this.filename = flags.settings || process.env.PLEXIPTV_SETTINGS || path.join(process.cwd(), 'settings.json')

    // Bindings
    this.init = this.init.bind(this)
    this.readSettings = this.readSettings.bind(this)
    this.mergeWriteSettings = this.mergeWriteSettings.bind(this)
  }

  init () {
    Logger.verbose('Getting settings...')
    return this.readSettings()
      .then(this.mergeWriteSettings)
      .then((settings) => {
        Logger.verbose('Has resolve settings')
        return settings
      })
      .catch(error => {
        Logger.error('Error happen during setting pulling:', error)
        process.exit(1)
      })
  }

  readSettings () {
    Logger.verbose('Reading file...')
    return new Promise((resolve, reject) => {
      fs.readFile(this.filename, 'utf8', (error, data) => {
        if (error) {
          if (error.code === 'ENOENT') {
            Logger.verbose("Didn't found file, injecting template...")
            resolve(template)
          } else {
            Logger.verbose('Error happen', error)
            reject(error)
          }
          return
        }
        Logger.verbose('Found file...')
        try {
          resolve(JSON.parse(data))
        } catch (error) {
          reject(error)
        }
      })
    })
  }

  mergeWriteSettings (userSettings) {
    return new Promise((resolve, reject) => {
      // Object.assign copies own enumerable properties only, so a "__proto__" key
      // in the settings file lands as a plain property instead of walking up the
      // prototype chain the way a deep merge would.
      const settings = Object.assign({}, template, userSettings)
      const json = JSON.stringify(settings, null, 2)
      fs.mkdirSync(path.dirname(this.filename), { recursive: true })
      fs.writeFile(this.filename, json, { encoding: 'utf8', mode: SETTINGS_FILE_MODE }, (error) => {
        if (error) {
          reject(error)
          return
        }
        // writeFile only applies mode when it creates the file, so an existing
        // file keeps whatever permissions it had. Tighten it explicitly.
        try {
          fs.chmodSync(this.filename, SETTINGS_FILE_MODE)
        } catch (chmodError) {
          Logger.warn(`Could not restrict permissions on ${this.filename}: ${chmodError.message}`)
        }
        resolve(settings)
      })
    })
  }
}

module.exports = Config
