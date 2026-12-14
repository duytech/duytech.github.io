// Draws the Phaser version's images and level maps in a headless browser and saves them to public/dario.
// Run with `npm run export:dario` after changing a drawing in scripts/darioAssets/darioDrawings.ts or a level.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

interface DarioAssets {
  images: Record<string, string>
  maps: Record<string, unknown>
}

const projectFolder = join(import.meta.dirname, '..')
const outputFolder = join(projectFolder, 'public', 'dario')

const server = await createServer({ root: projectFolder, logLevel: 'error', server: { port: 0 } })
await server.listen()
const browser = await chromium.launch()
try {
  const serverUrl = server.resolvedUrls!.local[0]
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.error(error))
  await page.goto(`${serverUrl}scripts/darioAssets/index.html`)
  const assetsHandle = await page.waitForFunction(() => (globalThis as unknown as { darioAssets?: DarioAssets }).darioAssets)
  const assets = (await assetsHandle.jsonValue()) as DarioAssets

  await mkdir(outputFolder, { recursive: true })
  for (const [fileName, dataUrl] of Object.entries(assets.images)) {
    const base64 = dataUrl.split(',')[1]
    const bytes = Buffer.from(base64, 'base64')
    await writeFile(join(outputFolder, fileName), bytes)
  }
  for (const [fileName, map] of Object.entries(assets.maps)) {
    const json = JSON.stringify(map)
    await writeFile(join(outputFolder, fileName), json)
  }
  const fileCount = Object.keys(assets.images).length + Object.keys(assets.maps).length
  console.log(`Wrote ${fileCount} files to ${outputFolder}`)
} finally {
  await browser.close()
  await server.close()
}
