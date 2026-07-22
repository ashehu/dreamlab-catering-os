import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const distDir = join(root, 'dist')

mkdirSync(join(distDir, '.openai'), { recursive: true })
copyFileSync(join(root, '.openai', 'hosting.json'), join(distDir, '.openai', 'hosting.json'))
