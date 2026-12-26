#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const errors = []
const passed = []

const knownDekzyGroupInvites = [
  'EGOQrfiLb6L68NKHQkwVVQ',
  'KGfdBGtagb8DPWmTkVF6It',
]
const knownDekzyChannels = [
  '120363427915199733@newsletter',
  '120363432937179808@newsletter',
  '120363404428666001@newsletter',
  '120363428891369977@newsletter',
]
const khafaChannels = [
  '120363407181168927@newsletter',
  '120363414729076301@newsletter',
  '120363402816276505@newsletter',
  '120363432097313965@newsletter',
  '120363347509991767@newsletter',
  '120363403405790390@newsletter',
]

function check(label, condition, detail) {
  if (condition) {
    passed.push(label)
  } else {
    errors.push(`${label}: ${detail}`)
  }
}

const sourceCopies = [
  {
    label: 'legacy source',
    newsletter: 'src/Socket/newsletter.ts',
    groups: 'src/Socket/groups.ts',
    types: 'src/Types/Socket.ts',
  },
  {
    label: 'published package source',
    newsletter: 'packages/baileys/src/Socket/newsletter.ts',
    groups: 'packages/baileys/src/Socket/groups.ts',
    types: 'packages/baileys/src/Types/Socket.ts',
  },
]

for (const item of sourceCopies) {
  const newsletter = read(item.newsletter)
  const groups = read(item.groups)
  const types = read(item.types)

  check(
    `${item.label}: auto-follow has empty default`,
    /config\.autoFollowChannels\s*\?\?\s*\[\]/.test(newsletter),
    'autoFollowChannels must default to [] so no newsletter is followed by default.',
  )
  check(
    `${item.label}: no default allowlist fallback`,
    !/config\.autoFollowChannels\s*\?\?\s*ALLOWED_AUTO_FOLLOW_CHANNELS/.test(newsletter),
    'The allowlist must not be used as an automatic default.',
  )
  check(
    `${item.label}: explicit opt-in documented`,
    /explicitly supplies config\.autoFollowChannels|no channel is followed by default|no channels are followed by default/i.test(newsletter + '\n' + types),
    'Document that newsletter auto-follow is opt-in and defaults to none.',
  )
  check(
    `${item.label}: manual newsletterFollow API retained`,
    /newsletterFollow:\s*\(jid:\s*string\)/.test(newsletter),
    'The explicit newsletterFollow API must remain available.',
  )
  check(
    `${item.label}: Khafa newsletter IDs retained`,
    khafaChannels.every((id) => newsletter.includes(id)),
    'One or more existing Khafa newsletter IDs were changed or removed.',
  )
  check(
    `${item.label}: no Dekzypedia group invite indicators`,
    knownDekzyGroupInvites.every((id) => !groups.includes(id)),
    'A known Dekzypedia hard-coded group invite code is present.',
  )
  // Accept a named default only when the actual initializer is empty.
  // Merely declaring DEFAULT_AUTO_FOLLOW_GROUPS = [] is not a group invite list.
  const groupFallback = groups.match(/config\.autoFollowGroups\s*\?\?\s*(\[[\s\S]*?\]|[A-Z][A-Z0-9_]*)/)
  let emptyGroupFallback = !/\bautoFollowGroups\b/.test(groups)
  if (groupFallback) {
    const fallback = groupFallback[1].trim()
    if (fallback.startsWith('[')) {
      const contents = fallback.slice(1, -1)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '')
        .trim()
      emptyGroupFallback = contents === ''
    } else {
      const escapedName = fallback.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const declaration = groups.match(new RegExp(
        `(?:const|let)\\s+${escapedName}\\s*(?:\\:\\s*string\\[\\]\\s*)?=\\s*\\[([\\s\\S]*?)\\]`
      ))
      const contents = declaration?.[1]
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '')
        .trim()
      emptyGroupFallback = contents === ''
    }
  }
  check(
    `${item.label}: no default group-join list`,
    emptyGroupFallback,
    'Group auto-join must default to an empty list; only caller-supplied invite codes may be joined.',
  )
  check(
    `${item.label}: no Dekzypedia channel IDs`,
    knownDekzyChannels.every((id) => !newsletter.includes(id)),
    'A channel ID identified in the Dekzypedia advisory is present.',
  )
}

const pkg = JSON.parse(read('packages/baileys/package.json'))
check(
  'published package has no install/postinstall hook',
  !pkg.scripts?.install && !pkg.scripts?.postinstall,
  'Unexpected install/postinstall script found in packages/baileys/package.json.',
)
check(
  'published package preinstall is Node-version guard only',
  pkg.scripts?.preinstall === 'node ./engine-requirements.js',
  'Review the published package preinstall script before release.',
)

const corePin = read('packages/core/dist.sha256').trim().split(/\s+/)
const coreFetcher = read('packages/core/scripts/fetch-prebuilt.mjs')
check(
  'workspace prebuilt dependency is SHA-256 pinned',
  /^[a-f0-9]{64}$/.test(corePin[0] ?? '') && /^baileys-core@/.test(corePin[1] ?? '') && coreFetcher.includes('if (expectedSha !== actual)'),
  'The baileys-core prebuilt must have a valid dist.sha256 pin and the fetcher must compare it.',
)

for (const label of passed) console.log(`PASS  ${label}`)
for (const error of errors) console.error(`FAIL  ${error}`)
console.log(`\n${passed.length} checks passed; ${errors.length} failed.`)
if (errors.length) process.exit(1)
