// The one look of the feedback bar, with its colours for a light and a dark page. A product gives only its own colour, corner and typeface (LOOK in site.js).
/** `look`: { main, on, focus, radius, font, title } for both themes, or { light: {…}, dark: {…} }. */
export function lookOf(look = {}) {
  const names = { main: '--a', on: '--on', focus: '--fo', radius: '--r', font: '--f', title: '--ft', titleStyle: '--fs' };
  const lines = part => Object.entries(part ?? {}).filter(([name, value]) => names[name] && typeof value === 'string' && !/[{}<;]/.test(value)).map(([name, value]) => `${names[name]}:${value}`).join(';');
  const { light, dark, ...both } = look;
  return `.sgn-root{${lines({ ...both, ...light })}}.sgn-root[data-theme=dark]{${lines({ ...dark })}}`;
}
export const STYLE = `
.sgn-root{position:fixed;top:0;left:0;width:0;height:0;z-index:2147482900;--a:#003df2;--on:#f2f7ff;--bg:#fff;--tx:#0d1f3c;--q:#4b5b74;--bd:#74839b;--fo:#003df2;--r:8px;--f:'Inter Variable',Inter,system-ui,-apple-system,'Segoe UI';--ft:var(--f);--fs:normal;
  font:14px/1.45 var(--f),'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif;color:var(--tx);letter-spacing:0;text-transform:none;font-style:normal}
.sgn-root[data-theme=dark]{--bg:#0d1f3c;--tx:#f2f7ff;--q:#adbacd;--bd:#5a6b85;--fo:#7db9ff}
.sgn-root *{box-sizing:border-box}.sgn-root [hidden]{display:none!important}
.sgn-bar{position:fixed;left:0;bottom:64px;padding:3px 1px;writing-mode:vertical-rl;transform:rotate(180deg);border:1px solid var(--bd);border-right:0;border-radius:8px 0 0 8px;background:var(--bg);box-shadow:0 4px 12px rgba(3,8,16,.35)}
.sgn-root:lang(zh) .sgn-bar{transform:none;text-orientation:upright;border:1px solid var(--bd);border-left:0;border-radius:0 8px 8px 0}
.sgn-bar .sgn-btn{padding:10px 0;width:24px;min-height:24px;line-height:22px;font-size:13px;letter-spacing:.02em}
.sgn-btn{min-height:32px;min-width:24px;margin:0;padding:3px 10px;border:1px solid transparent;border-radius:6px;font:inherit;font-weight:600;color:var(--tx);background:transparent;cursor:pointer;white-space:nowrap}
.sgn-btn:hover{border-color:var(--bd)}.sgn-btn:disabled{opacity:.5;cursor:default}
.sgn-btn[aria-pressed=true],.sgn-btn[aria-expanded=true]{border-color:var(--a);box-shadow:inset 0 0 0 1px var(--a)}
.sgn-btn--solid,.sgn-btn--solid:hover{background:var(--a);color:var(--on)}
.sgn-root :focus-visible{outline:2px solid var(--fo);outline-offset:2px}
.sgn-panel{position:fixed;left:40px;bottom:64px;width:372px;max-width:calc(100vw - 56px);overflow:auto;overscroll-behavior:contain;padding:14px 16px;border:1px solid var(--bd);border-radius:calc(var(--r) + 2px);background:var(--bg);box-shadow:0 12px 32px -8px rgba(3,8,16,.6)}
.sgn-walk{position:fixed;left:16px;bottom:20px;width:350px;max-width:calc(100vw - 24px);padding:10px 14px 12px;border:1px solid var(--bd);border-radius:calc(var(--r) + 2px);background:var(--bg);box-shadow:0 12px 32px -8px rgba(3,8,16,.6)}
.sgn-walk[data-side=right]{left:auto;right:16px}
.sgn-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.sgn-top b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgn-top .sgn-x{margin-right:-8px}
.sgn-walk .sgn-q{margin-top:2px}.sgn-walk .sgn-goalline{font-weight:500}
.sgn-root h2{margin:0 0 10px;font:700 15px/1.3 inherit;font-family:inherit;color:inherit;letter-spacing:0;text-transform:none;font-style:normal}
.sgn-root p,.sgn-root ol,.sgn-root li{font:inherit;color:inherit;margin:0}
.sgn-row{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.sgn-row .sgn-btn{border-color:var(--bd)}
.sgn-root p.sgn-lab{margin:8px 0 4px;font-weight:600}
.sgn-root .sgn-q{margin:6px 0 0;color:var(--q);font-size:13px}
.sgn-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--bd)}
.sgn-list li{display:flex;align-items:center;gap:8px;min-height:34px;border-bottom:1px solid color-mix(in srgb,var(--bd) 45%,transparent);font-size:13px}
.sgn-list .sgn-go{flex:1;min-width:0;padding:4px 0;text-align:left;font-weight:500;overflow:hidden;text-overflow:ellipsis;border:0}
.sgn-list li>.sgn-row{flex:1 0 100%;margin:0 0 8px}.sgn-list .sgn-step{flex-wrap:wrap}.sgn-list .sgn-step>.sgn-row .sgn-btn{font-size:13px;font-weight:500}.sgn-list .sgn-step>.sgn-row .sgn-btn[aria-pressed=true]{border-color:var(--a);font-weight:600}
.sgn-list .sgn-go:hover{text-decoration:underline;text-underline-offset:3px}
.sgn-num{flex:none;display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:var(--a);color:#fff;font:700 12px/1 Inter,system-ui,sans-serif;font-family:inherit}
.sgn-x{padding:0;width:28px;color:var(--q)}
/* The whole of a cut line. */
.sgn-tip{position:fixed;z-index:1;width:max-content;max-width:min(380px,calc(100vw - 16px));overflow:auto;overscroll-behavior:contain;padding:8px 10px;border:1px solid var(--bd);border-radius:6px;background:var(--bg);color:var(--tx);box-shadow:0 8px 24px rgba(3,8,16,.35);font-size:13px;font-weight:400;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
.sgn-list .sgn-flag{padding-left:30px;color:var(--q)}.sgn-list .sgn-flag span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere;margin:5px 0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.sgn-goal,.sgn-guide{display:block;width:100%;margin:0 0 6px;padding:7px 10px;border-color:var(--bd);text-align:left;white-space:normal}.sgn-guide em{font-style:normal;font-size:12px;font-weight:600;padding:0 6px;margin-left:4px;border:1px solid var(--bd);border-radius:6px}.sgn-goal span,.sgn-guide span{display:block;font-weight:400;font-size:13px;color:var(--q)}
.sgn-root label{display:block;margin:10px 0 4px;font:inherit;font-weight:600;color:inherit}
.sgn-root textarea{display:block;width:100%;min-height:76px;resize:vertical;margin:0;padding:6px 8px;border:1px solid var(--bd);border-radius:6px;font:inherit;color:var(--tx);background:transparent}
.sgn-root #sgn-who{display:block;width:100%;margin:0;padding:6px 8px;border:1px solid var(--bd);border-radius:6px;font:inherit;color:var(--tx);background:transparent}
.sgn-root textarea::placeholder{color:var(--q);opacity:1}
.sgn-panel>.sgn-act{position:sticky;bottom:-14px;z-index:1;margin-left:-4px;margin-right:-4px;padding:6px 4px;background:var(--bg)}
.sgn-act{display:flex;flex-wrap:wrap;gap:6px 4px;margin-top:10px}
.sgn-root .sgn-status{margin-top:8px}.sgn-status:empty{display:none}
.sgn-root .sgn-about{margin:0 0 8px;padding:4px 8px;border:1px solid var(--bd);border-radius:6px;font-size:12px;color:var(--q);overflow-wrap:anywhere}
.sgn-foot{margin-top:12px;padding-top:10px;border-top:1px solid color-mix(in srgb,var(--bd) 45%,transparent)}.sgn-foot .sgn-row{margin:0}
.sgn-layer{position:fixed;inset:0;cursor:crosshair;background:rgba(0,0,0,.04);touch-action:pan-y;-webkit-user-select:none;user-select:none}
.sgn-layer:focus-visible{outline-offset:-3px}
.sgn-tool{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100vw - 24px);padding:8px 8px 8px 14px;border:1px solid var(--bd);border-radius:10px;background:var(--bg);box-shadow:0 12px 32px -8px rgba(3,8,16,.6);cursor:default}
.sgn-tool .sgn-btn{border-color:var(--bd)}.sgn-tool .sgn-btn--solid{border-color:transparent}.sgn-tool b{white-space:nowrap}.sgn-hint{color:var(--q)}
.sgn-cross{position:fixed;width:0;height:0;pointer-events:none}.sgn-cross::before,.sgn-cross::after{content:"";position:absolute;background:var(--a);box-shadow:0 0 0 1px #fff}
.sgn-cross::before{left:-10px;top:-1px;width:20px;height:2px}.sgn-cross::after{left:-1px;top:-10px;width:2px;height:20px}
.sgn-box{position:fixed;pointer-events:none;border:2px solid var(--a);border-radius:3px;box-shadow:0 0 0 1px #fff;background:color-mix(in srgb,var(--a) 10%,transparent)}
.sgn-box--in{border-width:1.5px;background:none}
.sgn-box--spot{width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%}
.sgn-box .sgn-num{position:absolute;left:-2px;top:-2px;transform:translate(-40%,-40%);box-shadow:0 0 0 1.5px #fff}.sgn-box--spot .sgn-num{left:50%;top:50%;transform:translate(-50%,-50%)}
.sgn-live{position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
/* The windows of the bar */
.sgn-list+.sgn-row{margin:8px 0}.sgn-root textarea+.sgn-row,.sgn-root textarea+.sgn-list{margin-top:8px}
.sgn-head{display:flex;align-items:center;gap:4px;margin:-4px -8px 6px 0}.sgn-root .sgn-head h2{flex:1;min-width:0;margin:0;font:var(--fs) 700 18px/1.3 var(--ft),'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif}.sgn-root:lang(zh) .sgn-head h2{font-style:normal;font-family:var(--f),'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif}
.sgn-head .sgn-x,.sgn-head .sgn-back{width:32px;min-height:32px;padding:0;font-size:20px;line-height:1;font-weight:500}.sgn-head .sgn-back{margin-left:-8px;font-size:24px}
.sgn-root .sgn-first{margin-top:0}
.sgn-ask{display:grid;gap:6px;margin:8px 0 0}
.sgn-choice{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:7px 10px;border-color:var(--bd);border-radius:var(--r);text-align:left;white-space:normal;font-weight:400}.sgn-choice:hover{border-color:var(--a);background:color-mix(in srgb,var(--a) 6%,transparent)}
.sgn-icon{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r);background:color-mix(in srgb,var(--a) 12%,var(--bg));color:var(--a)}.sgn-root[data-theme=dark] .sgn-icon{color:var(--fo)}
.sgn-icon svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sgn-words{flex:1;min-width:0}.sgn-words b{display:block;font-weight:600;font-size:14.5px;line-height:1.35}.sgn-words span{display:block;color:var(--q);font-size:13px;line-height:1.4;overflow-wrap:anywhere}
.sgn-go2{flex:none;color:var(--q);font-size:18px;line-height:1}.sgn-plain{min-height:40px;border-color:transparent;padding:2px 10px}.sgn-plain .sgn-icon{background:transparent;color:var(--q)}
.sgn-is{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:6px 6px 6px 8px;border:1px solid var(--bd);border-radius:var(--r)}.sgn-is .sgn-icon{width:28px;height:28px}
.sgn-btn.sgn-link{color:var(--a);padding:3px 6px}.sgn-root[data-theme=dark] .sgn-link{color:var(--fo)}.sgn-link:hover{border-color:transparent;text-decoration:underline;text-underline-offset:3px}
.sgn-like{margin:8px 0 0}.sgn-root .sgn-likeask{display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;color:var(--q);font-size:13px}
.sgn-chip{display:flex;align-items:center;gap:4px;margin:0 0 4px;padding:0 0 0 10px;border:1px solid var(--bd);border-radius:var(--r);font-size:13px}.sgn-chip>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgn-root .sgn-from{display:flex;align-items:center;gap:4px;margin:8px 0 0}
.sgn-root .sgn-small{font-size:12px;line-height:1.4;margin-top:8px}
.sgn-root #sgn-find{display:block;width:100%;margin:8px 0 0;padding:7px 10px;border:1px solid var(--bd);border-radius:var(--r);font:inherit;color:var(--tx);background:transparent}
.sgn-old{list-style:none;margin:8px 0 0;padding:0}.sgn-old li{padding:9px 0;border-top:1px solid color-mix(in srgb,var(--bd) 45%,transparent)}
.sgn-root .sgn-oldtop{display:flex;align-items:center;gap:8px;font-size:13px}.sgn-oldtop span:nth-child(2){flex:1;min-width:0;color:var(--q)}
.sgn-root .sgn-oldwords{margin:3px 0 2px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow-wrap:anywhere}.sgn-old .sgn-link{margin-left:-6px;font-size:13px}.sgn-old .sgn-link[aria-pressed=true]{border:0;box-shadow:none;color:var(--q)}
.sgn-tag{flex:none;padding:1px 7px;border:1px solid var(--bd);border-radius:6px;font-size:12px;font-weight:600;white-space:nowrap}.sgn-tag[data-state=done]{border-color:#1b8a5a;color:#0c6b43}.sgn-tag[data-state=check]{border-color:var(--a);color:var(--a)}.sgn-root[data-theme=dark] .sgn-tag[data-state=done]{color:#7fdcb0}.sgn-root[data-theme=dark] .sgn-tag[data-state=check]{color:var(--fo)}
.sgn-root .sgn-number{margin:0 0 4px;font-size:16px;font-weight:700}.sgn-sent .sgn-act{margin-top:14px}
.sgn-more{margin:8px 0 0}.sgn-more summary{cursor:pointer;color:var(--q);font-size:13px;min-height:24px}
.sgn-root label.sgn-first{margin-top:0}
@media (pointer:coarse),(max-width:560px){
  .sgn-head .sgn-x,.sgn-head .sgn-back{width:44px;min-height:44px}.sgn-choice{min-height:56px}.sgn-plain{min-height:46px}.sgn-more summary{min-height:36px;line-height:36px}
  .sgn-panel{left:12px;right:12px;bottom:12px;width:auto;max-width:none}.sgn-btn{min-height:44px}.sgn-row{gap:4px}.sgn-row .sgn-btn,.sgn-act .sgn-btn{padding:3px 8px;font-size:13px}.sgn-list li{min-height:46px}.sgn-x{width:44px}
  .sgn-walk,.sgn-walk[data-side=right]{left:12px;right:12px;width:auto;max-width:none;padding:2px 12px 10px}.sgn-walk .sgn-act{margin-top:4px}.sgn-walk .sgn-q{margin-top:-6px}.sgn-walk .sgn-goalline{margin:-6px 0 6px}
  .sgn-root textarea,.sgn-root #sgn-who{font-size:16px}.sgn-tool{left:12px;right:12px;bottom:12px;transform:none;flex-wrap:wrap}.sgn-hint{order:1;flex:1 0 100%}.sgn-tool b{margin-right:auto}
}
/* On a phone the tab fits into the smallest margin of a page, 14px: it never stands on words or buttons. A finger may press beside it: see REACH in tool.js. */
@media (max-width:560px),(pointer:coarse){.sgn-bar{padding:0;display:flex}.sgn-bar .sgn-btn{position:relative;width:12px;min-width:12px;min-height:92px;line-height:12px;font-size:10px;padding:10px 0;border-width:0}}
@media (forced-colors:active){.sgn-btn{border:1px solid ButtonText}.sgn-box{border-color:Highlight;forced-color-adjust:none}}
@media (prefers-reduced-motion:reduce){.sgn-root *{transition:none!important;animation:none!important}}
html[data-sgn-marking] body *:not(.sgt-root,.sgt-root *){pointer-events:auto!important}
html[data-sgn-marking] .sgn-root :is(.sgn-box,.sgn-box *,.sgn-cross,.sgn-live){pointer-events:none!important}
`;
