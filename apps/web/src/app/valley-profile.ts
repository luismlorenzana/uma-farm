// A full URL boundary keeps separate tabs, reloads and old installed launch links on their own save.
export const OFFICIAL_VALLEY_PATH = '/official-valley'
export const officialValley = typeof window !== 'undefined' &&
  /^\/official-valley(?:\/|$)/.test(window.location.pathname)
const regionPart = officialValley ? 'regional-official' : 'regional'
export const regionalPackPath = (path: string) => regionPart + '/' + path
export const regionApi = officialValley ? '/api/region-official/' : '/api/region/'
