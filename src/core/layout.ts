export type RowKind = 'feature' | 'pair' | 'solo'
export interface Row<T> { kind: RowKind; items: T[] }

export function packRows<T extends { highlight: boolean }>(entries: readonly T[]): Row<T>[] {
  const rows: Row<T>[] = []
  for (const entry of entries) {
    const open = rows[rows.length - 1]
    if (entry.highlight) rows.push({ kind: 'feature', items: [entry] })
    else if (open?.kind === 'solo') {
      open.kind = 'pair'
      open.items.push(entry)
    } else rows.push({ kind: 'solo', items: [entry] })
  }
  return rows
}
