import { expect, test } from 'vitest'
import { hasNewVersion } from '../../src/newVersion/newVersion'

const runningHtml = '<script src="/assets/index-DUa_gXFT.js"></script><link href="/assets/index-B49E6g1X.css">'

test('the same build files mean no new version', () => {
  const isNewVersion = hasNewVersion(runningHtml, runningHtml)

  expect(isNewVersion).toBe(false)
})

test('a changed JS file means a new version', () => {
  const newScriptHtml = runningHtml.replace('DUa_gXFT', 'NewCode-1')

  const isNewVersion = hasNewVersion(newScriptHtml, runningHtml)

  expect(isNewVersion).toBe(true)
})

test('a changed CSS file means a new version', () => {
  const newStyleHtml = runningHtml.replace('B49E6g1X', 'NewStyle')

  const isNewVersion = hasNewVersion(newStyleHtml, runningHtml)

  expect(isNewVersion).toBe(true)
})

test('a page without build files, such as a Wi-Fi login page, is not a new version', () => {
  const isNewVersion = hasNewVersion('<h1>Sign in to Wi-Fi</h1>', runningHtml)

  expect(isNewVersion).toBe(false)
})
