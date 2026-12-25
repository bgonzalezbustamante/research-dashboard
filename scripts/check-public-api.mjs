import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.resolve(__dirname, '..')

const contractPath = path.join(root, 'lib', 'academic-api-contract.json')
const migrationsDir = path.join(root, 'supabase', 'migrations')

function fail(message) {
  throw new Error(message)
}

function sameArray(actual, expected) {
  return (
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  )
}

function unique(values) {
  return [...new Set(values)]
}

function fieldNames(operation) {
  return operation.fields.map((field) => field.name)
}

function loadContract() {
  return JSON.parse(fs.readFileSync(contractPath, 'utf8'))
}

function loadMigrationCorpus() {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  return files
    .map((file) => {
      const content = fs.readFileSync(
        path.join(migrationsDir, file),
        'utf8'
      )
      return '-- FILE: ' + file + '\n' + content
    })
    .join('\n\n')
}

function lastMatchIndex(corpus, regex) {
  let index = -1
  let match
  regex.lastIndex = 0

  while ((match = regex.exec(corpus))) {
    index = match.index
  }

  return index
}

function latestFunctionBlock(corpus, functionName) {
  const start = lastMatchIndex(
    corpus,
    new RegExp(
      'create(?:\\s+or\\s+replace)?\\s+function\\s+public\\.' +
        functionName +
        '\\s*\\(',
      'gi'
    )
  )

  if (start < 0) {
    fail(
      'No migration definition found for public.' +
        functionName +
        '().'
    )
  }

  const tail = corpus.slice(start)
  const endings = [
    tail.indexOf('\n$$;'),
    tail.indexOf('\n$function$;'),
  ].filter((index) => index >= 0)

  if (endings.length === 0) {
    return tail.slice(0, Math.min(tail.length, 50000))
  }

  const firstEnd = Math.min(...endings)
  const marker = tail
    .slice(firstEnd)
    .startsWith('\n$function$;')
    ? '\n$function$;'
    : '\n$$;'

  return tail.slice(0, firstEnd + marker.length)
}

function parseTableFields(functionBlock, functionName) {
  const match = functionBlock.match(
    /returns\s+table\s*\(([\s\S]*?)\)\s*language/i
  )

  if (!match) {
    fail(
      'Could not parse TABLE return shape for ' +
        functionName +
        '().'
    )
  }

  return match[1]
    .split(',')
    .map((field) => field.trim())
    .filter(Boolean)
    .map((field) => field.split(/\s+/)[0])
}

function latestConstraintBlock(corpus, constraintName) {
  const start = lastMatchIndex(
    corpus,
    new RegExp(
      'add\\s+constraint\\s+' + constraintName + '\\b',
      'gi'
    )
  )

  if (start < 0) {
    return null
  }

  const tail = corpus.slice(start)
  const end = tail.indexOf(';')

  if (end < 0) {
    fail('Could not parse constraint ' + constraintName + '.')
  }

  return tail.slice(0, end + 1)
}

function latestCreateTableBlock(corpus, tableName) {
  const start = lastMatchIndex(
    corpus,
    new RegExp(
      'create\\s+table(?:\\s+if\\s+not\\s+exists)?\\s+public\\.' +
        tableName +
        '\\s*\\(',
      'gi'
    )
  )

  if (start < 0) {
    fail(
      'No migration CREATE TABLE found for public.' +
        tableName +
        '.'
    )
  }

  const tail = corpus.slice(start)
  const end = tail.indexOf('\n);')

  if (end < 0) {
    fail(
      'Could not parse CREATE TABLE block for public.' +
        tableName +
        '.'
    )
  }

  return tail.slice(0, end + 3)
}

function vocabularyMigrationBlock(corpus, vocabulary) {
  if (vocabulary.sourceFunction) {
    return latestFunctionBlock(
      corpus,
      vocabulary.sourceFunction
    )
  }

  const namedConstraint = latestConstraintBlock(
    corpus,
    vocabulary.constraint
  )

  if (namedConstraint) {
    return namedConstraint
  }

  if (vocabulary.id === 'project-status') {
    return latestCreateTableBlock(corpus, 'projects')
  }

  fail(
    'No migration definition found for constraint ' +
      vocabulary.constraint +
      '.'
  )
}

function quotedValues(block) {
  return unique(
    [...block.matchAll(/'([^']+)'/g)].map((match) => match[1])
  )
}

function assertManifest(contract) {
  if (
    contract.name !== 'Academic API' ||
    contract.version !== 'Public RPC v1'
  ) {
    fail('Academic API identity/version changed unexpectedly.')
  }

  const expectedRpcs = [
    'list_public_papers',
    'get_public_paper',
    'list_public_projects',
    'get_public_project',
    'list_public_conference_presentations',
    'list_public_teaching',
    'get_public_teaching_settings',
    'get_public_calendar_settings',
    'list_public_software',
    'get_public_software',
    'get_public_work_analytics',
    'list_public_availability',
    'list_public_paper_milestones',
    'list_public_planning_allocations',
    'list_public_project_publications',
    'list_public_external_publications',
    'list_public_external_publication_details',
    'list_public_collection_publications',
    'get_public_signed_document',
    'get_public_signed_document_by_sha256',
    'get_public_legacy_document',
  ]

  const operations = contract.resources.flatMap((resource) =>
    resource.operations.map((operation) => ({
      resource,
      operation,
    }))
  )

  const rpcNames = operations.map(({ operation }) => operation.name)

  if (
    !sameArray(
      [...rpcNames].sort(),
      [...expectedRpcs].sort()
    )
  ) {
    fail(
      'Manifest RPC surface differs from Public RPC v1. Found: ' +
        rpcNames.join(', ')
    )
  }

  for (const { resource, operation } of operations) {
    const fields = fieldNames(operation)

    if (unique(fields).length !== fields.length) {
      fail(operation.signature + ' contains duplicate fields.')
    }

    for (const forbidden of resource.forbiddenFields) {
      if (fields.includes(forbidden)) {
        fail(
          operation.signature +
            ' exposes forbidden private field: ' +
            forbidden
        )
      }
    }
  }

  for (const consumer of contract.consumers) {
    if (
      !['active', 'planned'].includes(
        consumer.status
      )
    ) {
      fail(
        consumer.name +
          ' must have status active or planned'
      )
    }

    // A link is optional: private repositories are named without one so
    // the public /api page never links to a page visitors cannot open.
    if (
      consumer.url !== undefined &&
      !/^https:\/\/[^\s/?#]+(?:[/?#]\S*)?$/.test(
        consumer.url
      )
    ) {
      fail(
        consumer.name +
          ' url must be an absolute HTTPS URL'
      )
    }

    for (const rpc of consumer.rpcs) {
      if (!rpcNames.includes(rpc)) {
        fail(
          consumer.name + ' references unknown RPC: ' + rpc
        )
      }
    }
  }

  const publications = contract.resources.find(
    (resource) => resource.id === 'publications'
  )
  const paperList = publications.operations.find(
    (operation) => operation.name === 'list_public_papers'
  )
  const paperDetail = publications.operations.find(
    (operation) => operation.name === 'get_public_paper'
  )

  const paperListFields = fieldNames(paperList)
  const paperDetailFields = fieldNames(paperDetail)

  const actualDetailOnly = paperDetailFields.filter(
    (field) => !paperListFields.includes(field)
  )
  const actualListingOnly = paperListFields.filter(
    (field) => !paperDetailFields.includes(field)
  )

  if (
    !sameArray(actualDetailOnly, paperDetail.detailOnly) ||
    !sameArray(actualListingOnly, paperDetail.listingOnly)
  ) {
    fail(
      'Publication listing/detail field boundary differs from the manifest.'
    )
  }

  const projects = contract.resources.find(
    (resource) => resource.id === 'projects'
  )
  const projectList = projects.operations.find(
    (operation) => operation.name === 'list_public_projects'
  )
  const projectDetail = projects.operations.find(
    (operation) => operation.name === 'get_public_project'
  )

  if (
    !sameArray(
      fieldNames(projectList),
      fieldNames(projectDetail)
    )
  ) {
    fail(
      'Project listing/detail shapes are expected to match in Public RPC v1.'
    )
  }

  const software = contract.resources.find(
    (resource) => resource.id === 'software'
  )
  const softwareList = software.operations.find(
    (operation) => operation.name === 'list_public_software'
  )
  const softwareDetail = software.operations.find(
    (operation) => operation.name === 'get_public_software'
  )

  if (
    !sameArray(
      fieldNames(softwareList),
      fieldNames(softwareDetail)
    )
  ) {
    fail(
      'Software listing/detail shapes are expected to match in Public RPC v1.'
    )
  }

  console.log('✓ Academic API manifest invariants')

  return operations
}

function assertMigrations(contract, operations, corpus) {
  for (const { operation } of operations) {
    const block = latestFunctionBlock(corpus, operation.name)
    const expectedFields = fieldNames(operation)

    if (operation.name === 'get_public_work_analytics') {
      if (!/returns\s+jsonb/i.test(block)) {
        fail('get_public_work_analytics(year) must return jsonb.')
      }

      for (const key of operation.jsonKeys) {
        if (!block.includes("'" + key + "'")) {
          fail(
            'get_public_work_analytics(year) definition is missing JSON key: ' +
              key
          )
        }
      }

      continue
    }

    const actualFields = parseTableFields(
      block,
      operation.name
    )

    if (!sameArray(actualFields, expectedFields)) {
      fail(
        operation.signature +
          ' return shape differs from the Academic API manifest.\nExpected: ' +
          expectedFields.join(', ') +
          '\nActual: ' +
          actualFields.join(', ')
      )
    }
  }

  for (const vocabulary of contract.controlledVocabularies) {
    const block = vocabularyMigrationBlock(
      corpus,
      vocabulary
    )
    const actualValues = quotedValues(block)

    if (vocabulary.sourceFunction) {
      // Reserved values stay in the vocabulary for existing clients, but the
      // function must not return them.
      const reservedValues =
        vocabulary.reservedValues ?? []

      const unknownReserved =
        reservedValues.filter(
          (value) =>
            !vocabulary.values.includes(
              value
            )
        )

      const returnedReserved =
        reservedValues.filter(
          (value) =>
            block.includes(
              "'" + value + "'"
            )
        )

      if (
        unknownReserved.length > 0 ||
        returnedReserved.length > 0
      ) {
        fail(
          vocabulary.label +
            ' has reserved values that are not in the vocabulary or that ' +
            vocabulary.sourceFunction +
            '() returns: ' +
            [
              ...unknownReserved,
              ...returnedReserved,
            ].join(', ')
        )
      }

      const missingValues =
        vocabulary.values.filter(
          (value) =>
            !reservedValues.includes(
              value
            ) &&
            !block.includes(
              "'" + value + "'"
            )
        )

      if (missingValues.length > 0) {
        fail(
          vocabulary.label +
            ' is missing values from ' +
            vocabulary.sourceFunction +
            '(). Missing: ' +
            missingValues.join(', ')
        )
      }

      continue
    }

    if (!sameArray(actualValues, vocabulary.values)) {
      fail(
        vocabulary.label +
          ' differs from the database constraint snapshot.\nExpected: ' +
          vocabulary.values.join(', ') +
          '\nActual: ' +
          actualValues.join(', ')
      )
    }
  }

  // External publications keep their own copy of the Paper publication-index
  // constraint, so both must hold the published values.
  const publicationIndex =
    contract.controlledVocabularies.find(
      (vocabulary) =>
        vocabulary.id === 'publication-index'
    )

  const externalIndexValues = quotedValues(
    vocabularyMigrationBlock(corpus, {
      id: 'external-publication-index',
      constraint:
        'external_publications_publication_index_check',
    })
  )

  if (
    !sameArray(
      externalIndexValues,
      publicationIndex.values
    )
  ) {
    fail(
      'External publication index values differ from the published vocabulary.\nExpected: ' +
        publicationIndex.values.join(', ') +
        '\nActual: ' +
        externalIndexValues.join(', ')
    )
  }

  console.log('✓ RPC return shapes match migrations')
  console.log('✓ Controlled vocabularies match migrations')
}

// Functions in public that signed-in users may execute: the Dashboard's own
// mutation and lookup RPCs. Supabase grants EXECUTE on every new public
// function to authenticated by default, so a new one fails this check until
// it is either added here on purpose or revoked from authenticated.
const AUTHENTICATED_RPCS = [
  'accept_access_invitation()',
  'cancel_access_invitation(uuid)',
  'consolidate_activity_labels(uuid, uuid, text)',
  'consolidate_location_labels(uuid, uuid, text)',
  'create_access_invitation(text, boolean, uuid[])',
  'create_external_publication(text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)',
  'create_my_external_publication(text, text[], integer, date, text, text, text, text)',
  'create_paper_with_details(text, text, text, text, smallint, text, text, date, date, jsonb, jsonb)',
  'create_project_with_details(text, text, text, text, text, text, text, integer, integer, text, text, text, boolean, text, text, uuid[], uuid[], uuid[])',
  'create_software_with_details(text, text, text, text, text, text, text, text, text, text, text, integer, integer, boolean, text)',
  'create_teaching_with_details(text, text, text, text, integer, integer, boolean, text[], integer, integer, integer[], integer, text, text, text, uuid[])',
  'delete_external_publication(uuid)',
  'delete_my_external_publication(uuid)',
  'finalize_managed_account_deletion(uuid)',
  'get_managed_account_deletion_plan(uuid)',
  'get_my_pending_access_invitation()',
  'get_project_hours()',
  'get_teaching_hours()',
  'get_website_editor_paper(uuid)',
  'import_legacy_documents(jsonb)',
  'list_my_external_publications()',
  'list_my_website_editor_papers()',
  'list_paper_conference_presentations(uuid)',
  'mark_access_invitation_failed(uuid, text)',
  'mark_access_invitation_sent(uuid, uuid)',
  'register_signed_document(text, text, timestamptz, text)',
  'remove_signed_document(text)',
  'rename_managed_profile(uuid, text)',
  'revoke_signed_document(text, text)',
  'set_default_location_label(uuid)',
  'set_paper_collections(uuid, uuid[])',
  'set_website_editor_paper_assignments(uuid, uuid[])',
  'update_external_publication(uuid, text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)',
  'update_my_external_publication(uuid, text, text[], integer, date, text, text, text, text)',
  'update_paper_website_content(uuid, text, text)',
  'update_paper_with_details(uuid, text, text, text, text, smallint, text, text, date, date, jsonb, jsonb)',
  'update_project_with_details(uuid, text, text, text, text, text, text, text, integer, integer, text, text, text, boolean, text, text, uuid[], uuid[], uuid[])',
  'update_software_with_details(uuid, text, text, text, text, text, text, text, text, text, text, text, integer, integer, boolean, text)',
  'update_teaching_with_details(uuid, text, text, text, text, integer, integer, boolean, text[], integer, integer, integer[], integer, text, text, text, uuid[])',
]

const TYPE_ALIASES = new Map([
  ['int', 'integer'],
  ['int4', 'integer'],
  ['int8', 'bigint'],
  ['bool', 'boolean'],
  ['timestamp with time zone', 'timestamptz'],
  ['character varying', 'varchar'],
])

const PARAMETER_MODES = new Set([
  'in',
  'out',
  'inout',
  'variadic',
])

function normaliseType(raw) {
  let type = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^public\./, '')
  let arraySuffix = ''

  while (type.endsWith('[]')) {
    arraySuffix += '[]'
    type = type.slice(0, -2).trim()
  }

  type = type.replace(/\(.*\)$/, '').trim()

  return (TYPE_ALIASES.get(type) ?? type) + arraySuffix
}

function splitTopLevel(text) {
  const parts = []
  let depth = 0
  let quoted = false
  let start = 0

  for (let index = 0; index < text.length; index++) {
    const character = text[index]

    if (character === "'") {
      quoted = !quoted
    }

    if (quoted) {
      continue
    }

    if (character === '(') {
      depth++
    } else if (character === ')') {
      depth--
    } else if (character === ',' && depth === 0) {
      parts.push(text.slice(start, index))
      start = index + 1
    }
  }

  const last = text.slice(start)

  if (last.trim()) {
    parts.push(last)
  }

  return parts
}

function matchingParen(text, open) {
  let depth = 0
  let quoted = false

  for (let index = open; index < text.length; index++) {
    const character = text[index]

    if (character === "'") {
      quoted = !quoted
    }

    if (quoted) {
      continue
    }

    if (character === '(') {
      depth++
    } else if (character === ')' && --depth === 0) {
      return index
    }
  }

  return -1
}

// Input types only, as Postgres identifies a function: names, defaults and
// OUT parameters are dropped. Grants list bare types; definitions name them.
function signatureTypes(list, namedParameters) {
  return splitTopLevel(list).flatMap((parameter) => {
    const words = parameter
      .replace(/\s+(default\b|=).*$/is, '')
      .trim()
      .split(/\s+/)
    let mode = 'in'

    if (PARAMETER_MODES.has(words[0].toLowerCase())) {
      mode = words.shift().toLowerCase()
    }

    if (mode === 'out') {
      return []
    }

    if (namedParameters && words.length > 1) {
      words.shift()
    }

    return [normaliseType(words.join(' '))]
  })
}

// Replays function DDL and EXECUTE grants in migration order, per signature,
// so each overload is tracked on its own. Standard Supabase default
// privileges grant EXECUTE on new public functions to anon and authenticated,
// so a function counts as executable by a role until a revoke names that role;
// a revoke from PUBLIC alone leaves both. A grant or revoke without an
// argument list applies to every overload of that name.
function executableFunctions(corpus) {
  const sql = corpus.replace(/--[^\n]*/g, '')
  const events =
    /\b(create(?:\s+or\s+replace)?\s+function|drop\s+function(?:\s+if\s+exists)?|(grant|revoke)\s+(?:all|execute)(?:\s+privileges)?\s+on\s+function|revoke\s+(?:all|execute)(?:\s+privileges)?\s+on\s+all\s+functions\s+in\s+schema)\s+public\.?(\w*)/gi
  const functions = new Map()
  let match

  while ((match = events.exec(sql))) {
    const keyword = match[1].toLowerCase()
    const name = match[3].toLowerCase()
    const after = match.index + match[0].length

    if (keyword.includes('all functions in schema')) {
      const roles = sql
        .slice(after, sql.indexOf(';', after))
        .toLowerCase()

      for (const state of functions.values()) {
        if (/\banon\b/.test(roles)) {
          state.anon = false
        }

        if (/\bauthenticated\b/.test(roles)) {
          state.authenticated = false
        }
      }

      continue
    }

    const rest = sql.slice(after)
    let signature = null
    let end = after

    if (/^\s*\(/.test(rest)) {
      const open = after + rest.indexOf('(')
      const close = matchingParen(sql, open)

      signature =
        name +
        '(' +
        signatureTypes(
          sql.slice(open + 1, close),
          keyword.startsWith('create')
        ).join(', ') +
        ')'
      end = close + 1
    }

    const matches = (key, state) =>
      signature ? key === signature : state.name === name

    if (keyword.startsWith('create')) {
      const header = sql.slice(end, sql.indexOf('$', end))
      const existing = functions.get(signature)

      functions.set(signature, {
        name,
        anon: existing ? existing.anon : true,
        authenticated: existing ? existing.authenticated : true,
        trigger: /returns\s+trigger/i.test(header),
      })
    } else if (keyword.startsWith('drop')) {
      for (const [key, state] of [...functions]) {
        if (matches(key, state)) {
          functions.delete(key)
        }
      }
    } else {
      const roles = sql
        .slice(end, sql.indexOf(';', end))
        .replace(/^\s*(to|from)\s+/i, '')
        .toLowerCase()
      const isGrant = match[2].toLowerCase() === 'grant'

      for (const [key, state] of functions) {
        if (!matches(key, state)) {
          continue
        }

        if (isGrant) {
          if (/\b(anon|public)\b/.test(roles)) {
            state.anon = true
          }

          if (/\b(authenticated|public)\b/.test(roles)) {
            state.authenticated = true
          }
        } else {
          if (/\banon\b/.test(roles)) {
            state.anon = false
          }

          if (/\bauthenticated\b/.test(roles)) {
            state.authenticated = false
          }
        }
      }
    }
  }

  return [...functions]
    .filter(([, state]) => !state.trigger)
    .map(([signature, state]) => ({
      signature,
      anon: state.anon,
      authenticated: state.authenticated,
    }))
}

function compareSets(actual, expected, unexpectedMessage, missingMessage) {
  const unexpected = actual.filter(
    (signature) => !expected.includes(signature)
  )
  const missing = expected.filter(
    (signature) => !actual.includes(signature)
  )

  if (unexpected.length > 0) {
    fail(unexpectedMessage + unexpected.join(', '))
  }

  if (missing.length > 0) {
    fail(missingMessage + missing.join(', '))
  }
}

function assertExecuteSurface(operations, corpus) {
  const executable = executableFunctions(corpus)
  const expectedAnon = operations
    .map(
      ({ operation }) =>
        operation.name +
        '(' +
        operation.parameters
          .map((parameter) => normaliseType(parameter.type))
          .join(', ') +
        ')'
    )
    .sort()
  const actualAnon = executable
    .filter((entry) => entry.anon)
    .map((entry) => entry.signature)
    .sort()

  compareSets(
    actualAnon,
    expectedAnon,
    'Migrations leave anon EXECUTE on functions outside the Academic API manifest: ',
    'Academic API RPCs are not executable by anon in migrations: '
  )

  const actualAuthenticated = executable
    .filter((entry) => entry.authenticated)
    .map((entry) => entry.signature)
    .sort()

  compareSets(
    actualAuthenticated,
    [...AUTHENTICATED_RPCS].sort(),
    'Migrations leave authenticated EXECUTE on functions outside the allow-list in scripts/check-public-api.mjs (add them there on purpose, or revoke them from authenticated): ',
    'Allow-listed authenticated RPCs are not executable by authenticated in migrations: '
  )

  const tableGrant = corpus
    .replace(/--[^\n]*/g, '')
    .match(
      /grant\s+(?:select|insert|update|delete|truncate|all)\b[^;]*?\bon\s+(?!function\b|all\s+functions\b|schema\b)[^;]*?\bto\s+[^;]*\banon\b[^;]*;/i
    )

  if (tableGrant) {
    fail(
      'Migrations grant table privileges to anon: ' +
        tableGrant[0].replace(/\s+/g, ' ')
    )
  }

  console.log(
    '✓ Anon EXECUTE in migrations is limited to the ' +
      expectedAnon.length +
      ' manifest RPCs, by signature'
  )
  console.log(
    '✓ Authenticated EXECUTE in migrations matches the ' +
      AUTHENTICATED_RPCS.length +
      '-function allow-list, by signature'
  )
  console.log('✓ Migrations grant no table privileges to anon')
}

async function liveCheck() {
  const live =
    process.argv.includes('--live')

  if (!live) {
    console.log(
      '• Live RPC validation skipped (run npm run check:public-api:live).'
    )
    return
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (
    !url ||
    !publishableKey
  ) {
    fail(
      'Live validation requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    )
  }

  const referenceClientPath =
    path.join(
      root,
      'node_modules',
      '.cache',
      'academic-api-client',
      'index.js'
    )

  if (
    !fs.existsSync(
      referenceClientPath
    )
  ) {
    fail(
      'Academic API reference client build is missing. Run npm run build:academic-api-client before the live checker.'
    )
  }

  const [
    { createClient },
    { createAcademicApiClient },
  ] = await Promise.all([
    import(
      '@supabase/supabase-js'
    ),
    import(
      pathToFileURL(
        referenceClientPath
      ).href
    ),
  ])

  const supabase =
    createClient(
      url,
      publishableKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    )

  const api =
    createAcademicApiClient(
      supabase
    )

  const papers =
    await api.listPublicPapers()

  if (
    papers.length > 0
  ) {
    const detail =
      await api.getPublicPaper(
        papers[0].slug
      )

    if (!detail) {
      fail(
        'get_public_paper(text) did not resolve a listed public slug.'
      )
    }
  }

  const missingPaper =
    await api.getPublicPaper(
      '__academic-api-contract-missing__'
    )

  if (
    missingPaper !== null
  ) {
    fail(
      'get_public_paper(text) must return no row for an unknown/non-public slug.'
    )
  }

  const projects =
    await api.listPublicProjects()

  if (
    projects.length > 0
  ) {
    const detail =
      await api.getPublicProject(
        projects[0].slug
      )

    if (!detail) {
      fail(
        'get_public_project(text) did not resolve a listed public slug.'
      )
    }
  }

  const missingProject =
    await api.getPublicProject(
      '__academic-api-contract-missing__'
    )

  if (
    missingProject !== null
  ) {
    fail(
      'get_public_project(text) must return no row for an unknown/non-public slug.'
    )
  }

  // Compatibility: project publications add external outputs without
  // changing what the existing paper and project contracts expose.
  const projectPublications =
    await api.listPublicProjectPublications()

  const publicProjectSlugs =
    new Set(
      projects.map(
        (project) =>
          project.slug
      )
    )

  for (const project of projects) {
    const ownSlugs =
      projectPublications
        .filter(
          (row) =>
            row.project_slug ===
              project.slug &&
            row.authorship ===
              'own'
        )
        .map(
          (row) => row.publication_slug
        )
        .sort()

    const expectedSlugs =
      [...project.publication_slugs]
        .sort()

    if (
      ownSlugs.length !==
        expectedSlugs.length ||
      ownSlugs.some(
        (slug, index) =>
          slug !==
          expectedSlugs[index]
      )
    ) {
      fail(
        'list_public_project_publications() own rows differ from publication_slugs for project: ' +
          project.slug
      )
    }
  }

  const unknownProjectRow =
    projectPublications.find(
      (row) =>
        !publicProjectSlugs.has(
          row.project_slug
        )
    )

  if (unknownProjectRow) {
    fail(
      'list_public_project_publications() returned a project that is not public: ' +
        unknownProjectRow.project_slug
    )
  }

  const publicPaperSlugs =
    new Set(
      papers.map(
        (paper) => paper.slug
      )
    )

  const publicPaperTitles =
    new Set(
      papers.map(
        (paper) => paper.title
      )
    )

  const externalPublications =
    await api.listPublicExternalPublications()

  const externalBySlug =
    new Map(
      externalPublications.map(
        (row) => [
          row.slug,
          row,
        ]
      )
    )

  const externalDetails =
    await api.listPublicExternalPublicationDetails()

  if (
    !sameArray(
      externalDetails
        .map((row) => row.slug)
        .sort(),
      [...externalBySlug.keys()].sort()
    )
  ) {
    fail(
      'list_public_external_publication_details() and list_public_external_publications() return different slugs.'
    )
  }

  for (const row of externalPublications) {
    if (
      publicPaperSlugs.has(
        row.slug
      )
    ) {
      fail(
        'External publication slug collides with a public paper slug: ' +
          row.slug
      )
    }

    if (
      publicPaperTitles.has(
        row.title
      )
    ) {
      fail(
        'An external publication title also appears in list_public_papers(): ' +
          row.title
      )
    }

    const unknownProject =
      row.project_slugs.find(
        (slug) =>
          !publicProjectSlugs.has(
            slug
          )
      )

    if (unknownProject) {
      fail(
        'list_public_external_publications() references a non-public project: ' +
          unknownProject
      )
    }
  }

  for (const row of projectPublications) {
    if (
      row.authorship === 'own' &&
      !publicPaperSlugs.has(
        row.publication_slug
      )
    ) {
      fail(
        'list_public_project_publications() own row is not a public paper: ' +
          row.publication_slug
      )
    }

    if (row.authorship === 'external') {
      const externalRow =
        externalBySlug.get(
          row.publication_slug
        )

      if (
        !externalRow ||
        !externalRow.project_slugs.includes(
          row.project_slug
        )
      ) {
        fail(
          'Project feed external row does not match list_public_external_publications(): ' +
            row.publication_slug
        )
      }
    }

    if (
      row.authorship ===
        'external' &&
      publicPaperTitles.has(
        row.title
      )
    ) {
      fail(
        'An external publication title also appears in list_public_papers(): ' +
          row.title
      )
    }
  }

  // Collection publications: own rows are public Papers, external rows match
  // the external feed, and each publication appears once per collection.
  const collectionPublications =
    await api.listPublicCollectionPublications()

  const collectionRowKeys =
    new Set()

  for (const row of collectionPublications) {
    const key =
      `${row.collection_slug}\u0000${row.authorship}\u0000${row.publication_slug}`

    if (
      collectionRowKeys.has(key)
    ) {
      fail(
        'list_public_collection_publications() repeats a publication in a collection: ' +
          row.publication_slug
      )
    }

    collectionRowKeys.add(key)

    if (
      row.authorship === 'own' &&
      !publicPaperSlugs.has(
        row.publication_slug
      )
    ) {
      fail(
        'list_public_collection_publications() own row is not a public paper: ' +
          row.publication_slug
      )
    }

    if (row.authorship === 'external') {
      const externalRow =
        externalBySlug.get(
          row.publication_slug
        )

      if (
        !externalRow ||
        !externalRow.collection_slugs.includes(
          row.collection_slug
        )
      ) {
        fail(
          'Collection feed external row does not match list_public_external_publications(): ' +
            row.publication_slug
        )
      }
    }
  }

  for (const row of externalPublications) {
    for (const collectionSlug of row.collection_slugs) {
      if (
        !collectionRowKeys.has(
          `${collectionSlug}\u0000external\u0000${row.slug}`
        )
      ) {
        fail(
          'list_public_collection_publications() is missing an external publication of collection ' +
            collectionSlug +
            ': ' +
            row.slug
        )
      }
    }
  }

  const software =
    await api.listPublicSoftware()

  if (
    software.length > 0
  ) {
    const detail =
      await api.getPublicSoftware(
        software[0].slug
      )

    if (!detail) {
      fail(
        'get_public_software(text) did not resolve a listed public slug.'
      )
    }
  }

  const missingSoftware =
    await api.getPublicSoftware(
      '__academic-api-contract-missing__'
    )

  if (
    missingSoftware !== null
  ) {
    fail(
      'get_public_software(text) must return no row for an unknown/non-public slug.'
    )
  }

  // Document registry: detail lookups only, with no listing to resolve a known
  // code or slug from, so the live check confirms that unknown inputs return no
  // row and that the response shape validates.
  const missingSignedDocument =
    await api.getPublicSignedDocument(
      '00000000000000000000000000000000'
    )

  if (
    missingSignedDocument !== null
  ) {
    fail(
      'get_public_signed_document(text) must return no row for an unknown code.'
    )
  }

  const missingSignedDocumentByHash =
    await api.getPublicSignedDocumentBySha256(
      '0'.repeat(64)
    )

  if (
    missingSignedDocumentByHash !== null
  ) {
    fail(
      'get_public_signed_document_by_sha256(text) must return no row for an unknown hash.'
    )
  }

  const missingLegacyDocument =
    await api.getPublicLegacyDocument(
      '1900-01-01-document'
    )

  if (
    missingLegacyDocument !== null
  ) {
    fail(
      'get_public_legacy_document(text) must return no row for an unknown slug.'
    )
  }

  await api
    .listPublicConferencePresentations()

  await api
    .listPublicTeaching()

  await api
    .getPublicTeachingSettings()

  await api
    .getPublicCalendarSettings()

  const year =
    Number(
      new Intl.DateTimeFormat(
        'en-GB',
        {
          timeZone:
            'Europe/Amsterdam',
          year: 'numeric',
        }
      ).format(
        new Date()
      )
    )

  await api
    .getPublicWorkAnalytics(
      year
    )

  await api
    .listPublicAvailability(
      year
    )

  await api.listPublicPaperMilestones()
  await api.listPublicPlanningAllocations()

  const privateTables = [
    'papers',
    'paper_public_metadata',
    'paper_milestones',
    'planning_periods',
    'planning_allocations',
    'citation_snapshots',
    'projects',
    'project_public_metadata',
    'conference_presentations',
    'teaching_portfolio',
    'teaching_public_metadata',
    'teaching_settings',
    'calendar_settings',
    'software_items',
    'software_public_metadata',
    'daily_logs',
    'work_sessions',
    'planning_blocked_events',
    'planning_source_period_states',
    'signed_documents',
    'legacy_documents',
  ]

  for (
    const table of
    privateTables
  ) {
    const result =
      await supabase
        .from(table)
        .select('*')
        .limit(1)

    if (!result.error) {
      fail(
        'Anonymous direct table access unexpectedly succeeded for: ' +
          table
      )
    }
  }

  // RLS-only tables may answer anon with an empty result instead of an error.
  const rowFreeTables = [
    'paper_authors',
    'paper_links',
    'paper_members',
    'paper_website_editors',
    'authors',
    'project_papers',
    'external_publications',
    'project_external_publications',
    'external_publication_collections',
    'external_publication_collection_items',
    'paper_collection_items',
    'profiles',
    'dashboard_members',
    'access_invitations',
    'access_audit_log',
  ]

  for (
    const table of
    rowFreeTables
  ) {
    const result =
      await supabase
        .from(table)
        .select('*')
        .limit(1)

    if (
      !result.error &&
      (result.data ?? []).length > 0
    ) {
      fail(
        'Anonymous direct table access returned rows for: ' +
          table
      )
    }
  }

  const authenticatedOnlyRpc =
    await supabase.rpc(
      'get_my_pending_access_invitation'
    )

  if (
    authenticatedOnlyRpc.error?.code !==
    '42501'
  ) {
    fail(
      'Anonymous EXECUTE was not denied by privilege (42501) for get_my_pending_access_invitation().'
    )
  }

  console.log(
    '✓ Live Public RPC v1 responses passed reference client validation'
  )
  console.log(
    '✓ Anonymous direct table access remains blocked'
  )
  console.log(
    '✓ Anonymous EXECUTE is denied for authenticated-only RPCs'
  )
}

async function main() {
  const contract = loadContract()
  const corpus = loadMigrationCorpus()
  const operations = assertManifest(contract)

  assertMigrations(contract, operations, corpus)
  assertExecuteSurface(operations, corpus)
  await liveCheck()

  console.log('✓ Academic API contract validation passed.')
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? '✗ ' + error.message
      : '✗ Academic API validation failed.'
  )
  process.exitCode = 1
})
