export { default as equal } from 'fast-deep-equal'
export const isEmpty = (val) => val == null || !(Object.keys(val) || val).length
/** Without empty values. A friendship of 0 is a real one. */
export const nonnull = (o = {}) =>
  Object.fromEntries(Object.entries(o).filter(([k, v]) => !!v || (k === 'friendship' && v === 0)))

export const toObj = (arr = [], key = 'id') =>
  arr.reduce((acc, it) => ({ ...acc, [it[key]]: it }), {})
