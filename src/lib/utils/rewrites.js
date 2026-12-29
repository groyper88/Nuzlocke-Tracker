import { base } from '$app/paths'
export const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
export const CUSTOM = 'https://img.nuzlocke.app/sprites'
export const IMG = `${base}/assets/img`

export const DATA = `${base}/api`

export const QRCODE = 'https://cdn.jsdelivr.net/gh/davidshimjs/qrcodejs@gh-pages/qrcode.min.js'

export const UNOWN = `${SPRITE}/201-question.png`

export const createImgUrl = (p, { ext = 'webp', shiny = false } = {}) => {
  if (!p) return UNOWN
  if (p.imgUrl?.startsWith('/assets/')) return `${base}${p.imgUrl}.png` // pictures the site holds itself
  if (p.imgUrl) return `${CUSTOM}${p.imgUrl}.${ext}`

  const normalId = ('' + (p.imgId || p.sprite || ''))
    .replace('.png', '')
    .replace('.webp', '')

  if (!normalId) return UNOWN

  return `${SPRITE}/${shiny ? 'shiny/' : ''}${normalId}.png`
}

export const bossToImage = (bossData) => {
  let img = null;
  if(typeof bossData.img !== 'undefined') {
    img = typeof bossData.img === 'string' ? { src: bossData.img } : bossData.img

    if(!img) return img;

    if(img.src.startsWith('/leaders/')) {
      img.src = `${base}/assets/img${img.src}`;
    }
    if(img.src.startsWith('/sprite/')) {
      img.src = `${SPRITE}/${img.src.slice(8)}`;
    }
  }
  return img;
}
