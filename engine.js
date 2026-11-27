import { SEASONS } from "./palettes.js";
// Provisional styling prototypes: warmth, clarity, contrast. Not trained.
const prototypes = {
  "light-spring": [.45,.45,-.65], "true-spring": [1,.55,0],
  "bright-spring": [.45,1,.65], "light-summer": [-.45,-.35,-.65],
  "true-summer": [-1,-.55,0], "soft-summer": [-.45,-1,-.15],
  "soft-autumn": [.45,-1,-.15], "true-autumn": [1,-.55,0],
  "deep-autumn": [.45,-.35,.65], "deep-winter": [-.45,.35,.65],
  "true-winter": [-1,.55,0], "bright-winter": [-.45,1,.65]
};
export const seasons = Object.fromEntries(SEASONS.map(s => [s.name, {
  ...s, colours: s.colors, description: `${s.name}: an approximate styling palette.`,
  prototype: prototypes[s.id]
}]));
export const clamp=(n,min=-1,max=1)=>Math.max(min,Math.min(max,n));
export function rgbToLab(rgb){const [r,g,b]=rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});const f=v=>v>216/24389?Math.cbrt(v):(24389/27*v+16)/116;const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);return [116*y-16,500*(x-y),200*(y-z)]}
export function median(values){const v=[...values].sort((a,b)=>a-b),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2}
export function aggregate(samples){return [0,1,2].map(i=>median(samples.map(s=>s[i])))}
export function classify(skin,hair=null,votes=[]){const [L,a,b]=skin,C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360; // Deliberately provisional, not trained thresholds.
const warm=clamp((b-.85*a-5)/15);const contrast=hair?Math.abs(L-hair[0]):null;const clear=clamp(.65*(C-24)/20+(contrast===null?0:.35*(contrast-30)/25));
  // Contrast is a weak proxy for subtype, not a measure of skin depth.
  const depth = contrast === null ? null : clamp((contrast - 30) / 25);
  const scores = Object.entries(seasons).map(([name, s]) => {
    const [w, q, d] = s.prototype;
    const distance = 0.55 * (warm-w)**2 + 0.35 * (clear-q)**2
      + (depth === null ? 0 : 0.10 * (depth-d)**2);
    const preference = votes.filter(v => v === name).length;
    const fit = clamp(80 - 22 * distance + 8 * preference, 0, 100);
    return { name, id: s.id, family: s.family, fit };
  }).sort((x,y) => y.fit - x.fit);return {scores,L,a,b,C,h,warm,clear,contrast,margin:scores[0].fit-scores[1].fit};}
