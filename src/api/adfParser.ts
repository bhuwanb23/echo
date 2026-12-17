/**
 * Structural ADF retro parser (Phase 2 §5/§2.3). Zero NLP:
 * finds ADF `table` nodes, locates the column whose header cell contains
 * "action" (case-insensitive), extracts that column's cell texts.
 * Returns raw strings only; patternId linkage is explicit/manual later.
 */

type AdfNode = Record<string, unknown>

const isRecord = (value: unknown): value is AdfNode =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isAdfNode = (value: unknown): value is AdfNode => isRecord(value) && typeof value['type'] === 'string'

function contentOf(node: AdfNode): unknown[] {
  const content = node['content']
  return Array.isArray(content) ? content : []
}

function collectText(node: unknown, parts: string[]): void {
  if (!isRecord(node)) return
  if (node['type'] === 'text' && typeof node['text'] === 'string') {
    parts.push(node['text'])
    return
  }
  for (const child of contentOf(node)) {
    collectText(child, parts)
  }
}

export function adfNodeText(node: unknown): string {
  const parts: string[] = []
  collectText(node, parts)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

function findTables(node: unknown, tables: AdfNode[]): void {
  if (!isAdfNode(node)) return
  if (node['type'] === 'table') {
    tables.push(node)
  }
  for (const child of contentOf(node)) {
    findTables(child, tables)
  }
}

const isRow = (node: unknown): node is AdfNode => isAdfNode(node) && node['type'] === 'tableRow'

const isCell = (node: unknown): node is AdfNode =>
  isAdfNode(node) && (node['type'] === 'tableCell' || node['type'] === 'tableHeaderCell')

function rowCells(row: AdfNode): AdfNode[] {
  return contentOf(row).filter(isCell)
}

function extractFromTable(table: AdfNode): string[] {
  const rows = contentOf(table).filter(isRow)
  if (rows.length < 2) return []
  const header = rows[0]
  if (header === undefined) return []
  const headerCells = rowCells(header)
  const actionIndex = headerCells.findIndex((cell) =>
    adfNodeText(cell).toLowerCase().includes('action'),
  )
  if (actionIndex === -1) return []
  const actions: string[] = []
  for (const row of rows.slice(1)) {
    const cell = rowCells(row)[actionIndex]
    if (cell === undefined) continue
    const text = adfNodeText(cell)
    if (text.length > 0) actions.push(text)
  }
  return actions
}

export function parseRetroActionsFromAdf(adf: unknown): string[] {
  if (!isAdfNode(adf)) return []
  const tables: AdfNode[] = []
  findTables(adf, tables)
  const actions: string[] = []
  for (const table of tables) {
    actions.push(...extractFromTable(table))
  }
  return actions
}
