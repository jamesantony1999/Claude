export function normalizeDomain(input: string): string {
  let d = input.trim().toLowerCase()
  d = d.replace(/^[a-z]+:\/\//, '')
  d = d.split('/')[0]
  d = d.split(':')[0]
  d = d.replace(/^www\./, '')
  return d
}
