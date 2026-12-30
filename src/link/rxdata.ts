/** Reads what Ruby's Marshal wrote (RPG Maker XP save files). Only looks at data: it knows no classes and runs nothing. */
export interface RubyObject { cls: string; vars: Record<string, any> }
/** All objects of a save file, which is a row of Marshal streams. */
export function readStreams(d: Uint8Array): any[] {
  const out: any[] = [], utf8 = new TextDecoder()
  let at = 0, symbols: string[] = [], objects: any[] = []
  const byte = () => { if (at >= d.length) throw new Error('The save file ends too early'); return d[at++] }
  const bytes = (n: number) => { if (n < 0 || at + n > d.length) throw new Error('The save file ends too early'); return d.subarray(at, (at += n)) }
  const long = () => {
    const c = (byte() << 24) >> 24
    if (c === 0) return 0
    if (c > 4) return c - 5
    if (c < -4) return c + 5
    let v = 0
    for (let i = 0; i < Math.abs(c); i++) v += byte() * 2 ** (8 * i)
    return c < 0 ? v - 2 ** (-8 * c) : v
  }
  const text = () => utf8.decode(bytes(long()))
  const symbol = (): string => {
    const t = byte()
    if (t === 0x3a) { const s = text(); symbols.push(s); return s }
    if (t === 0x3b) return symbols[long()]
    if (t === 0x49) { const s = symbol(); vars(); return s }
    throw new Error('Unknown data in the save file')
  }
  const keep = <T>(v: T): T => { objects.push(v); return v }
  const vars = (into: Record<string, any> = Object.create(null)) => { for (let n = long(); n > 0; n--) { const k = symbol(); into[k] = value() } return into }
  const pairs = (m: Map<any, any>) => { for (let n = long(); n > 0; n--) { const k = value(); m.set(k, value()) } return m }
  const value = (): any => {
    const t = String.fromCharCode(byte())
    switch (t) {
      case '0': return null
      case 'T': return true
      case 'F': return false
      case 'i': return long()
      case ':': case ';': at--; return symbol()
      case '@': return objects[long()]
      case '"': return keep(text())
      case 'f': return keep(parseFloat(text()))
      case 'l': { const sign = byte(), raw = bytes(long() * 2); let v = 0; raw.forEach((b, i) => (v += b * 2 ** (8 * i))); return keep(sign === 0x2d ? -v : v) }
      case 'I': { const v = value(); vars(); return v }
      case '[': { const list: any[] = keep([]); for (let n = long(); n > 0; n--) list.push(value()); return list }
      case '{': return pairs(keep(new Map()))
      case '}': { const m = pairs(keep(new Map())); value(); return m }
      case 'o': case 'S': { const o: RubyObject = keep({ cls: symbol(), vars: Object.create(null) }); vars(o.vars); return o }
      case 'u': { const cls = symbol(); const raw = bytes(long()); return keep({ cls, raw }) }
      case 'U': { const o: any = keep({ cls: symbol(), vars: Object.create(null) }); o.vars.data = value(); return o }
      case 'C': case 'e': symbol(); return value()
      case 'c': case 'm': case 'M': return keep(text())
      case '/': { const v = keep(text()); byte(); return v }
      default: throw new Error('Unknown data in the save file')
    }
  }
  while (at < d.length) {
    if (byte() !== 4 || byte() !== 8) throw new Error('Not a save file')
    symbols = []; objects = []
    out.push(value())
  }
  return out
}
