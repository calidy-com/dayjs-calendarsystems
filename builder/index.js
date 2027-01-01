const rollup = require('rollup')
const configFactory = require('./rollup.config')
const fs = require('fs')
const util = require('util')
const path = require('path')
const { ncp } = require('ncp')

const { promisify } = util

const promisifyReadDir = promisify(fs.readdir)

const formatName = n => n.replace(/\.js/, '').replace('-', '_')

async function build(option) {
  const bundle = await rollup.rollup(option.input)
  await bundle.write(option.output)
}

// Every file of these folders is an import of its own.
const FOLDERS = ['calendarUtils', 'calendarSystems', 'helpers']

/** ES modules for the `import` condition. They share code, unlike the single files. */
async function buildModules(files) {
  const { input, output } = configFactory({ input: files, format: 'esm' })
  const bundle = await rollup.rollup(input)
  await bundle.write({
    ...output,
    file: undefined,
    dir: './esm',
    preserveModules: true,
    preserveModulesRoot: 'src',
    entryFileNames: '[name].mjs'
  })
}

/** Types of the ES modules: the same, with the file extensions that they need. */
async function writeModuleTypes(folder = '') {
  const source = path.join(__dirname, '../types', folder)
  const target = path.join(__dirname, '../esm', folder)
  const entries = fs.readdirSync(source, { withFileTypes: true })
  for (const entry of entries) {
    const name = path.join(folder, entry.name)
    if (entry.isDirectory()) {
      fs.mkdirSync(path.join(target, entry.name), { recursive: true })
      await writeModuleTypes(name)
    } else {
      const types = fs.readFileSync(path.join(source, entry.name), 'utf8')
        .replace(/from '(\.[^']+)'/g, "from '$1.mjs'")
        .replace(
          /export = (\w+);/,
          'export default $1;\nexport type CalendarSystem = $1.CalendarSystem;'
        )
      fs.writeFileSync(path.join(target, entry.name.replace(/\.d\.ts$/, '.d.mts')), types)
    }
  }
}

(async () => {
  try {
    /* eslint-disable no-restricted-syntax, no-await-in-loop */
    const modules = ['./src/index.js']
    for (const folder of FOLDERS) {
      const files = await promisifyReadDir(path.join(__dirname, '../src', folder))
      for (const file of files) {
        modules.push(`./src/${folder}/${file}`)
        const prefix = folder === 'calendarSystems' ? '' : `${folder.toLowerCase()}_`
        // run builds sequentially to limit RAM usage
        await build(configFactory({
          input: `./src/${folder}/${file}`,
          fileName: `./${folder}/${file}`,
          name: `dayjs_calendarsystems_${prefix}${formatName(file)}`
        }))
      }
    }
    await buildModules(modules)
    await writeModuleTypes()

    await build(configFactory({
      input: './src/index.js',
      fileName: './dayjs-calendarsystems.min.js',
      format: 'umd',
      name: 'dayjs_calendarsystems'
    }))

    await build(configFactory({
      input: './src/index.js',
      fileName: './dayjs-calendarsystems.esm.min.js',
      format: 'esm'
    }))
    await build(configFactory({
      input: './src/index.js',
      fileName: './dayjs-calendarsystems.cjs.min.js',
      format: 'cjs'
    }))
    await build(configFactory({
      input: './src/index.js',
      fileName: './dayjs-calendarsystems.umd.min.js',
      format: 'umd',
      name: 'dayjs_calendarsystems'
    }))

    await promisify(ncp)('./types/', './')

  } catch (e) {
    console.error(e) // eslint-disable-line no-console
    process.exitCode = 1
  }
})()
