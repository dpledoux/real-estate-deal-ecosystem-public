/**
 * REA-42 AC2 — the stale comment in design-system/vite.lib.config.ts claiming
 * lib-dist is "committed" must be reconciled with reality (it is gitignored).
 *
 * These are source-of-truth assertions: the config comment must no longer make
 * the false "committed" claim, and .gitignore must actually ignore lib-dist.
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const dsRoot = path.resolve(__dirname, '..', '..')
const viteLibConfigPath = path.resolve(dsRoot, 'vite.lib.config.ts')
const gitignorePath = path.resolve(dsRoot, '.gitignore')

describe('REA-42 AC2 — vite.lib.config.ts comment reconciled with gitignore reality', () => {
  it('Test 4 (Scorer 4): the config comment no longer claims lib-dist is committed, and states the truth', () => {
    const text = fs.readFileSync(viteLibConfigPath, 'utf8')
    // The false claim must be gone.
    expect(text).not.toMatch(/lib-dist is committed/i)
    // The truthful statement must be present.
    expect(text).toMatch(/gitignored|never committed/i)
  })

  it('Test 5 (AC2 cross-check): .gitignore is the source of truth — lib-dist is actually ignored', () => {
    const text = fs.readFileSync(gitignorePath, 'utf8')
    expect(text).toMatch(/(^|\n)\s*lib-dist\s*(\n|$)/)
  })
})
