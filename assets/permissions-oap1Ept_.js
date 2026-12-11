import{r as h,I as yt,_ as kt,l as Ct,N as n,P as i,k as j,j as e,bN as St,co as ne,R as H,cU as ts,a8 as Xs,bj as Cs,bd as et,cV as Nt,cW as It,be as Rt,cX as At,bw as st,cH as ns,b1 as De,b0 as zt,cY as bs,cZ as Gt,cs as ws,c_ as Tt,z as Ee,aL as Ue,x as q,c$ as Ms,ar as ce,Z as Et,d0 as tt,d1 as Lt,d2 as Pt,$ as Os,bb as Ss,aC as he,b2 as Ne,aW as pe,d3 as $e,U as as,ab as nt,a0 as Ns,d4 as Is,cm as Le,bV as it,bf as Be,d5 as Mt,d6 as hs,at as Rs,bs as qe,aV as Ot,a_ as at,cQ as ot,d7 as As,B as os,A as lt,ac as Dt,ad as Ut,ck as rt,ah as Ds,aA as Ft,G as Bt,y as Se,d8 as es,d9 as qt,da as Wt,db as _t,cz as Qt,bc as Ht,cq as ms,ag as Kt,bm as Yt,bn as Vt,bz as Zt,bo as Jt,bp as Xt,bH as en,dc as sn,dd as tn,de as nn,df as an,aS as on,bh as ln,dg as rn,c5 as dn,T as Us,b3 as cn,b4 as Ce,b5 as Fs}from"./index-Bsmqe1bh.js";import{P as ue,u as oe,f as $s,t as pn,c as js,a as dt,R as vs,m as ct,e as pt,A as Fe,b as hn,U as je,s as mn,d as Ge,r as We,g as xn,h as un,i as ys,j as gn,k as fn,l as ks}from"./store-CUPdAr_A.js";import{M as bn,N as Bs}from"./room-X_9dhTZ8.js";import{R as wn,s as $n}from"./saveFile-CtVrdrq1.js";import{R as jn}from"./UpOutlined-DjwSv0fW.js";var vn={icon:{tag:"svg",attrs:{viewBox:"64 64 896 896",focusable:"false"},children:[{tag:"path",attrs:{d:"M342 88H120c-17.7 0-32 14.3-32 32v224c0 8.8 7.2 16 16 16h48c8.8 0 16-7.2 16-16V168h174c8.8 0 16-7.2 16-16v-48c0-8.8-7.2-16-16-16zm578 576h-48c-8.8 0-16 7.2-16 16v176H682c-8.8 0-16 7.2-16 16v48c0 8.8 7.2 16 16 16h222c17.7 0 32-14.3 32-32V680c0-8.8-7.2-16-16-16zM342 856H168V680c0-8.8-7.2-16-16-16h-48c-8.8 0-16 7.2-16 16v224c0 17.7 14.3 32 32 32h222c8.8 0 16-7.2 16-16v-48c0-8.8-7.2-16-16-16zM904 88H682c-8.8 0-16 7.2-16 16v48c0 8.8 7.2 16 16 16h174v176c0 8.8 7.2 16 16 16h48c8.8 0 16-7.2 16-16V120c0-17.7-14.3-32-32-32z"}}]},name:"expand",theme:"outlined"},yn=function(a,d){return h.createElement(yt,kt({},a,{ref:d,icon:vn}))},kn=h.forwardRef(yn);const ls=j.div`
  display: flex;
  flex-direction: column;
  gap: ${n.sectionGap}px;
  height: 100%;
  min-height: 0;
  /* The shell frame owns the side gutter; the page adds only top and bottom. */
  padding-block: var(--page-top);
  background: ${i("color-bg-canvas")};
  color: ${i("color-text-primary")};
  overflow: auto;
`;function rs({eyebrow:s,title:a,line:d,action:u}){return e.jsx(St,{eyebrow:s,title:a,description:d,action:u})}const ds=j.section`
  background: ${i("color-bg-surface")};
  border-radius: ${H.container}px;
  box-shadow: ${i("shadow-card")};
  min-width: 0;
  min-height: 0;
`,qs={view:{word:"View",icon:e.jsx(zt,{})},create:{word:"Create",icon:e.jsx(De,{})},edit:{word:"Edit",icon:e.jsx(ns,{})},delete:{word:"Delete",icon:e.jsx(st,{})},business:{word:"Action",icon:e.jsx(At,{})},system:{word:"Setting",icon:e.jsx(Rt,{})}};function _e({type:s,iconOnly:a=!1}){const d=qs[s]??qs.view;return e.jsx("span",{title:a?d.word:void 0,"data-kind-tag":a?"icon":"word",children:e.jsx(Xs,{tone:s==="delete"?"danger":"neutral",icon:d.icon,children:a?e.jsx(Cs,{children:d.word}):d.word})})}const Cn=["view","create","edit","delete"],zs=(s,a)=>a==="delete"||/^(edit role|reassign role|enable \/ disable role|manage integration)/i.test(s);function ht({className:s}){return e.jsxs(Sn,{className:s,"aria-label":"Legend",children:[Cn.map(a=>e.jsx(_e,{type:a},a)),e.jsxs("span",{className:"sens",children:[e.jsx(ts,{})," Sensitive"]})]})}const Sn=j.div`
  display: flex; align-items: center; flex-wrap: nowrap; gap: ${n.inlineGap}px; min-width: 0; white-space: nowrap;
  /* The sensitive mark is a squared shape like everything else (its shared part rounds to 9999). */
  & [data-brand-part='risk-mark'] { border-radius: ${H.tag}px; }
  & .sens { display: inline-flex; align-items: center; gap: ${n.inlineGap}px; margin-left: ${n.stackTight}px; font-size: 12px; line-height: 16px; font-weight: 600; color: ${i("color-text-secondary")}; }
`,Nn=j.div`
  ${Nt}
  height: ${({$h:s})=>s}px;
  & button { ${It} padding: 0 12px; }
  & button + button { box-shadow: none; border-left: 1px solid ${i("color-border-subtle")}; }
  & button[aria-pressed='true'] { cursor: default; }
  & button[aria-pressed='true']:disabled { background: ${i("color-action")}; color: ${i("color-text-on-action")}; }
`;function mt({on:s,total:a,onAll:d,onNone:u,label:l,size:b="sm",testId:x}){const R=a>0&&s===a,N=s===0;return e.jsxs(Nn,{$h:b==="sm"?ne.sm:ne.md,role:"group","aria-label":l,"data-testid":x,"data-all-none":!0,children:[e.jsx("button",{type:"button","aria-pressed":R,disabled:R,onClick:d,"data-testid":x?`${x}-all`:void 0,children:"All"}),e.jsx("button",{type:"button","aria-pressed":N,disabled:N,onClick:u,"data-testid":x?`${x}-none`:void 0,children:"None"})]})}const xt=s=>s.trim().split(/\s+/).map(a=>a[0]??"").slice(0,2).join("").toUpperCase(),is=j.span.attrs({"aria-hidden":!0})`
  flex: none;
  display: inline-grid;
  place-items: center;
  width: ${({$size:s=28})=>s}px;
  height: ${({$size:s=28})=>s}px;
  border-radius: ${H.tag}px;
  font-size: 12px;
  line-height: 1;
  font-weight: 600;
  letter-spacing: 0;
  background: ${i("color-avatar-bg")};
  color: ${i("color-avatar-text")};
  box-shadow: inset 0 0 0 1px ${i("color-border-subtle")};
`,In=j.span`
  display: inline-flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; max-width: 100%;
  & .pn-name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  & .pn-sub { display: block; font-size: 12px; line-height: 16px; font-weight: 400; color: ${i("color-text-secondary")}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  & .pn-sub.pn-wrap { white-space: normal; overflow: visible; overflow-wrap: break-word; }
  & .pn-text { display: grid; min-width: 0; }
`;function Qe({name:s,sub:a,wrapSub:d=!1}){return e.jsxs(In,{"data-person":!0,children:[e.jsx(is,{children:xt(s)}),e.jsxs("span",{className:"pn-text",children:[e.jsx("span",{className:"pn-name",children:s}),a&&e.jsx("span",{className:d?"pn-sub pn-wrap":"pn-sub",children:a})]})]})}const Rn=j.span`
  display: inline-flex; align-items: center; flex: none;
  & ${is} + ${is} { margin-left: 4px; }
  & .n { margin-left: ${n.inlineGap}px; font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; white-space: nowrap; font-variant-numeric: tabular-nums; }
`;function An({names:s}){return e.jsxs(Rn,{"aria-label":`${s.length} ${s.length===1?"person":"people"}`,"data-testid":"people-count",children:[s.slice(0,3).map(a=>e.jsx(is,{$size:20,children:xt(a)},a)),e.jsx("span",{className:"n","aria-hidden":!0,children:s.length===0?"No one yet":`${s.length} ${s.length===1?"person":"people"}`})]})}j.div`
  display: flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; white-space: nowrap;
  font-size: ${bs.label.size}px; color: ${i("color-text-secondary")};
`;const Te=j.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${i("color-text-secondary")};
  & .rf-why { color: ${i("color-text-primary")}; font-weight: 600; margin-right: ${n.inlineGap}px; }
`,zn=()=>Ct,Gn=j.span`
  flex: none;
  font-size: 12px;
  line-height: 16px;
  color: ${i("color-text-secondary")};
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;function Tn({on:s}){return s?e.jsx(Ws,{"aria-hidden":!0,"data-on":"true",children:e.jsx(et,{})}):e.jsx(Ws,{"aria-hidden":!0,"data-on":"false"})}const Ws=j.span`
  display: inline-grid; place-items: center; width: 16px; height: 16px; border-radius: ${H.tag}px; font-size: 12px; vertical-align: middle;
  &[data-on='true'] { background: ${i("color-action")}; color: ${i("color-text-on-action")}; }
  :root[data-theme='dark'] &[data-on='true'] { background: ${i("color-indicator")}; color: ${i("color-bg-canvas")}; }
  &[data-on='false'] { width: 10px; height: 2px; border-radius: 0; background: ${i("color-border-strong")}; }
`,En=j.div`
  /* Two rows, one job each: modules (scrolls sideways, never wraps), then search with the legend. */
  container-type: inline-size;
  display: grid;
  gap: 12px;
  min-width: 0;
  & .row { display: flex; align-items: center; gap: ${n.toolbarGap}px; min-width: 0; }
  & .row > .grow { flex: 1 1 auto; min-width: 0; }
  & .row > [data-brand-part='filter-bar'] { flex: 1 1 auto; }
  & .row > * { flex: none; }
  & .legend { margin-left: 8px; }
  & .found { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; white-space: nowrap; }
  @container (max-width: 760px) { & .legend { display: none; } }
`,Ln=j.section`
  margin-top: 16px;
  & + & { margin-top: 20px; }
`,_s=j.button`
  ${Et}
  ${tt}
  display: inline-flex; align-items: center; gap: 8px; min-width: 0; max-width: 100%; height: ${ne.sm}px; margin: 0 0 0 -4px; padding: 0 8px 0 4px;
  border: 0; border-radius: ${H.control}px; background: transparent; cursor: pointer;
  font: inherit; color: inherit; letter-spacing: inherit; text-transform: inherit; text-align: left;
  & .tx { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  & .chev { flex: none; font-size: 12px; color: ${i("color-icon")}; transition: transform 160ms; transform: rotate(${({$open:s})=>s?0:-90}deg); }
  &:hover { background: ${i("color-fill-hover")}; }
  &:hover .chev { color: ${i("color-action-text")}; }
  @media (prefers-reduced-motion: reduce) { & .chev { transition: none; } }
`,Pn=j.div`
  display: flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; margin: 0 0 8px;
  & h3 { margin: 0; white-space: nowrap; display: flex; align-items: center; flex: none; }
  /* Area heads are quiet caps here: the orange dot belongs to the page eyebrow only. */
  && h3::before { content: none; display: none; }
  /* Tracked caps measure a few px short of their painted width: never cut an area name. */
  & h3 .tx { overflow: visible; padding-right: ${n.stackTight}px; }
  & .n { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; white-space: nowrap; font-variant-numeric: tabular-nums; }
  & .n b { color: ${i("color-text-primary")}; font-weight: 700; }
  & .spring { flex: 1 1 auto; }
`,ss=12,Mn=12,On=j.div`
  container-type: inline-size;
`,Dn=j.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  grid-auto-rows: 1px;
  grid-auto-flow: row dense;
  align-items: start;
  column-gap: ${ss}px;
  margin-bottom: -${ss}px;
  @container (min-width: 984px) {
    & > [data-long='true'] { grid-column: span 2; }
    & > [data-long='true'] ul { display: block; columns: 2; column-gap: ${ss}px; }
    & > [data-long='true'] li { break-inside: avoid; }
  }
`;function Un(){const s=h.useRef(null);return h.useLayoutEffect(()=>{const a=s.current;if(!a)return;const d=()=>{for(const l of Array.from(a.children))l.style.gridRowEnd=`span ${Math.max(1,Math.ceil(l.getBoundingClientRect().height)+ss)}`};if(d(),typeof ResizeObserver>"u")return;const u=new ResizeObserver(d);return Array.from(a.children).forEach(l=>u.observe(l)),()=>u.disconnect()}),s}function Fn({children:s}){const a=Un();return e.jsx(On,{children:e.jsx(Dn,{ref:a,children:s})})}const Bn=j.div`
  border-radius: ${H.container}px;
  background: ${i("color-bg-surface")};
  box-shadow: inset 0 0 0 1px ${i("color-border-subtle")};
  min-width: 0;
  padding: 8px;
  & .head { display: flex; align-items: center; gap: 8px; min-height: ${ne.sm}px; padding: 0 0 4px; min-width: 0; }
  & .head [data-check] { flex: none; margin: 0 4px 0 8px; }
  & .head h4 {
    flex: 1 1 auto; min-width: 0; margin: 0; display: flex;
    font-family: ${Lt.ui}; font-style: normal; font-size: 14px; line-height: 20px; font-weight: 700;
    color: ${i("color-text-primary")}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  & .head .n { flex: none; font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; font-variant-numeric: tabular-nums; }
  & .head .n b { color: ${i("color-text-primary")}; }
  & ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; }
`,qn=j.li`
  display: flex; align-items: center; gap: ${n.inlineGap}px; min-height: ${ne.md}px; padding: 0 ${n.inlineGap}px; border-radius: ${H.control}px;
  & > label { flex: 1 1 auto; min-width: 0; }
  /* Names wrap, never cut (ST-13, ST-14). */
  & > label > span:last-child { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
  &:hover { background: ${i("color-fill-hover")}; }
  & [data-brand-part='risk-mark'] { border-radius: ${H.tag}px; }
`,Wn=j.li`
  display: flex; align-items: center; gap: 8px; min-height: ${ne.md}px; padding: 0 8px; border-radius: ${H.control}px;
  font-size: 14px; line-height: 20px;
  & .nm { flex: 0 1 auto; min-width: 0; white-space: normal; overflow-wrap: anywhere; }
  & .spring { flex: 1 1 auto; }
  & [data-brand-part='risk-mark'] { border-radius: ${H.tag}px; }
  & .st { flex: none; display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: ${Pt.tag}px; font-size: 12px; }
  ${({$on:s})=>s?Os`
        color: ${i("color-text-primary")}; font-weight: 600;
        & .st { background: ${i("color-status-info-bg")}; color: ${i("color-action-text")}; }
      `:Os`
        color: ${i("color-text-secondary")};
        /* Off: a short quiet dash where the tick would be, no empty ring. */
        & .st { color: transparent; position: relative; }
        & .st::after { content: ''; position: absolute; width: 8px; height: 2px; border-radius: 0; background: ${i("color-border-strong")}; }
      `}
`;function Qs({on:s,total:a,name:d,onSet:u}){const l=a>0&&s===a;return e.jsx(ce,{checked:l,indeterminate:s>0&&!l,onChange:b=>u(s>0&&!l?!0:b),"aria-label":`Select all in ${d}`})}const Hs=(s,a,d)=>{const u=new Set(s);return d?u.add(a):u.delete(a),u};function ut({selected:s,editable:a,onChange:d,toolbarExtra:u}){const[l,b]=h.useState("all"),[x,R]=h.useState(""),[N,A]=h.useState(new Set),[c,v]=h.useState(new Set),k=x.trim().toLowerCase(),z=h.useMemo(()=>ue.filter($=>l==="all"||$.code===l).map($=>({...$,groups:$.groups.map(t=>({...t,permissions:t.permissions.filter(m=>!k||m.name.toLowerCase().includes(k)||t.name.toLowerCase().includes(k)||$.name.toLowerCase().includes(k))})).filter(t=>t.permissions.length)})).filter($=>$.groups.length),[l,k]),D=z.reduce(($,t)=>$+t.groups.reduce((m,C)=>m+C.permissions.length,0),0),G=ue.flatMap($=>$.groups.map(t=>t.code)),F=N.size<G.length||c.size>0,T=[{key:"all",label:"All"},...ue.map($=>({key:$.code,label:$.name}))],g=($,t)=>{const m=new Set(s);t?m.add($):m.delete($),d==null||d(m)},M=($,t)=>{const m=new Set(s);$.forEach(C=>t?m.add(C):m.delete(C)),d==null||d(m)};return e.jsxs("div",{"data-testid":"permission-grid",children:[e.jsxs(En,{children:[e.jsxs("div",{className:"row",children:[e.jsx("div",{className:"grow",children:e.jsx(Gt,{items:T,value:l,onChange:b,label:"Areas"})}),e.jsx(ws,{label:F?"Collapse All Groups":"Expand All Groups",icon:F?e.jsx(Tt,{}):e.jsx(kn,{}),onClick:()=>{F?A(new Set(G)):(A(new Set),v(new Set))},"data-testid":"grid-collapse-all"}),u]}),e.jsxs("div",{className:"row",children:[e.jsx(Ee,{value:x,onChange:R,placeholder:"Search permissions",testId:"grid-search"}),k&&e.jsxs("span",{className:"found",children:[D," found"]}),e.jsx("span",{className:"grow"}),e.jsx(ht,{className:"legend"})]})]}),z.length===0&&e.jsx(Ue,{compact:!0,art:"search",title:"No permissions match",body:"Try another word, or pick All areas.",action:e.jsx(q,{onClick:()=>{R(""),b("all")},children:"Clear Search"})}),z.map($=>{const t=$.groups.flatMap(L=>L.permissions.map(w=>w.code)),m=t.filter(L=>s.has(L)).length,C=!c.has($.code);return e.jsxs(Ln,{"aria-label":$.name,"data-testid":`module-${$.code}`,children:[e.jsxs(Pn,{children:[a&&e.jsx(Qs,{on:m,total:t.length,name:$.name,onSet:L=>M(t,L)}),e.jsx("h3",{children:e.jsxs(_s,{type:"button",$open:C,"aria-expanded":C,onClick:()=>v(L=>Hs(L,$.code,C)),"data-testid":`module-toggle-${$.code}`,children:[e.jsx("span",{className:"tx",children:$.name}),e.jsx(Ms,{className:"chev","aria-hidden":!0})]})}),e.jsxs("span",{className:"n",children:[e.jsx("b",{children:m})," of ",t.length," on"]})]}),C&&e.jsx(Fn,{children:$.groups.map(L=>{const w=L.permissions.map(E=>E.code),P=w.filter(E=>s.has(E)).length,S=!N.has(L.code);return e.jsxs(Bn,{"data-testid":`group-${L.code}`,"data-long":S&&L.permissions.length>Mn,children:[e.jsxs("div",{className:"head",children:[a&&e.jsx(Qs,{on:P,total:w.length,name:L.name,onSet:E=>M(w,E)}),e.jsx("h4",{children:e.jsxs(_s,{type:"button",$open:S,"aria-expanded":S,title:L.name,onClick:()=>A(E=>Hs(E,L.code,S)),children:[e.jsx("span",{className:"tx",children:L.name}),e.jsx(Ms,{className:"chev","aria-hidden":!0})]})}),e.jsxs("span",{className:"n","aria-label":`${P} of ${w.length} on`,children:[e.jsx("b",{children:P}),"/",w.length]})]}),S&&e.jsx("ul",{children:L.permissions.map(E=>{const o=s.has(E.code),O=zs(E.name,E.type);return a?e.jsxs(qn,{"data-on":o,children:[e.jsx(ce,{checked:o,onChange:V=>g(E.code,V),children:e.jsx("span",{children:E.name})}),O&&e.jsx(ts,{}),e.jsx(_e,{type:E.type})]},E.code):e.jsxs(Wn,{"data-on":o,$on:o,children:[e.jsx("span",{className:"st","aria-hidden":!0,children:e.jsx(et,{})}),e.jsx("span",{className:"nm",children:E.name}),e.jsx(Cs,{children:o?", allowed":", not allowed"}),O&&e.jsx(ts,{}),e.jsx("span",{className:"spring","aria-hidden":!0}),e.jsx(_e,{type:E.type})]},E.code)})})]},L.code)})})]},$.code)})]})}const _n=j.span`
  display: grid;
  min-width: 0;
  & b { font-weight: 600; font-size: 14px; line-height: 20px; }
  & small { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; white-space: normal; }
`;function cs({roles:s,value:a,onChange:d,exclude:u=[],...l}){const b=s.filter(x=>!u.includes(x.id)&&(x.isActive||x.id===a));return e.jsx(Ss,{...l,value:a,onChange:x=>d(x),popupMatchSelectWidth:300,virtual:!1,options:b.map(x=>({value:x.id,label:x.name,disabled:!x.isActive,desc:x.description})),labelRender:({value:x})=>{var R;return((R=s.find(N=>N.id===x))==null?void 0:R.name)??""},optionRender:x=>e.jsxs(_n,{children:[e.jsx("b",{children:x.label}),x.data.desc&&e.jsx("small",{children:x.data.desc})]})})}function Qn({role:s,onClose:a}){const d=he(),u=oe(c=>c.savedTemplates),l=oe(c=>c.saveAsTemplate),[b,x]=h.useState(()=>$s(`${s.name} copy`,pn(u))),[R,N]=h.useState(),A=()=>{const c=js(b,u);if(N(c??void 0),c)return;const{undo:v}=l(s.id,b);d.done(`${b.trim()} saved · Templates`,{undo:v}),a()};return e.jsx(Ne,{open:!0,size:"md",title:`Save ${s.name} as a template`,lead:"New roles can start from it. It is kept in this browser.",onRequestClose:a,dismiss:{label:"Cancel",onClick:a},primary:{label:"Save Template",onClick:A,testId:"save-template-confirm"},"data-testid":"save-template-dialog",children:e.jsx(pe,{label:"Template name",value:b,maxLength:40,size:"lg",autoFocus:!0,helper:"Each template has its own name.",onChange:c=>{x(c),N(void 0)},error:R,validate:c=>js(c,u)??void 0,testId:"template-name"})})}const Hn=j.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  & > li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: ${n.textActionGap}px;
    min-height: 56px;
    padding: ${n.inlineGap}px 0;
    border-top: 1px solid ${i("color-border-subtle")};
  }
  & > li:first-child { border-top: 0; }
  & .tp-text { display: grid; min-width: 0; }
  & .tp-name { font-size: 14px; line-height: 20px; font-weight: 600; color: ${i("color-text-primary")}; }
  & .tp-line { font-size: 13px; line-height: 18px; color: ${i("color-text-secondary")}; }
  & .tp-acts { display: flex; gap: ${n.inlineGap}px; white-space: nowrap; }
  & .tp-edit { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: ${n.inlineGap}px; align-items: start; }
  & .tp-edit .tp-acts { padding-top: ${n.stackTight}px; }
`,Kn=j.p`
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: ${i("color-text-primary")};
`;function Yn({onClose:s}){const a=he(),d=oe(k=>k.savedTemplates),u=oe(k=>k.renameTemplate),l=oe(k=>k.deleteTemplate),[b,x]=h.useState(null),[R,N]=h.useState(""),[A,c]=h.useState(),v=(k,z)=>{const D=js(R,d,k);c(D??void 0),!D&&(x(null),R.trim()!==z&&a.done(`${z} renamed to ${R.trim()} · Templates`,{undo:u(k,R)}))};return e.jsx(Ne,{open:!0,size:"md",title:"Your templates",lead:"Templates you saved from a role. They are kept in this browser.",onRequestClose:s,dismiss:{label:"Close",onClick:s,testId:"templates-close"},"data-testid":"templates-panel",children:d.length===0?e.jsx(Kn,{"data-testid":"templates-none",children:"No templates of yours yet. Use Save As Template on a role to add one."}):e.jsx(Hn,{"aria-label":"Your templates",children:d.map(k=>e.jsx("li",{"data-testid":`template-${k.id}`,children:b===k.id?e.jsxs("div",{className:"tp-edit",children:[e.jsx(pe,{ariaLabel:`New name for ${k.name}`,value:R,maxLength:40,autoFocus:!0,onChange:z=>{N(z),c(void 0)},error:A,testId:"template-rename-input"}),e.jsxs("span",{className:"tp-acts",children:[e.jsx(q,{size:"small",onClick:()=>{x(null),c(void 0)},children:"Cancel"}),e.jsx(q,{size:"small",onClick:()=>v(k.id,k.name),"data-testid":"template-rename-save",children:"Save Name"})]})]}):e.jsxs(e.Fragment,{children:[e.jsxs("span",{className:"tp-text",children:[e.jsx("span",{className:"tp-name",children:k.name}),e.jsxs("span",{className:"tp-line",children:[k.codes.filter($e).length," permissions · ",dt(k.codes).allows]})]}),e.jsxs("span",{className:"tp-acts",children:[e.jsx(q,{size:"small",icon:e.jsx(ns,{}),onClick:()=>{x(k.id),N(k.name),c(void 0)},"data-testid":`template-rename-${k.id}`,children:"Rename"}),e.jsx(q,{size:"small",icon:e.jsx(st,{}),onClick:()=>a.done(`${k.name} deleted · Templates`,{undo:l(k.id)}),"data-testid":`template-delete-${k.id}`,children:"Delete"})]})]})},k.id))})})}const xs=[{key:"start",label:"Role"},{key:"permissions",label:"Permissions"},{key:"people",label:"People"}],Vn=j(ls)`
  overflow: hidden;
`,Zn=j(ds)`
  /* Hugs its content: no tall empty card under a short step. */
  width: 100%; max-width: 1100px; box-sizing: border-box;
  flex: 0 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  & > .steps { flex: none; padding: ${n.cardPadding}px ${n.cardPadding+8}px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; }
  & > [data-panel-footer] { border-radius: 0 0 ${H.container}px ${H.container}px; }
`,Jn=j.div`
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: ${n.cardPadding+4}px ${n.cardPadding+8}px ${n.cardPadding+8}px;
  display: flex; flex-direction: column; gap: ${n.formRowGap}px;
  & .step-head { display: grid; gap: ${n.stackTight}px; }
  & .step-head p { margin: 0; font-size: 14px; line-height: 20px; color: ${i("color-text-secondary")}; max-width: ${bn}; }
  & [data-testid='template-cards'] { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  & [data-radio-cards] label { padding: ${n.inlineGap}px ${n.textActionGap}px; }
  & .setup { width: 100%; display: grid; gap: 16px; }
  & .setup h2 { margin: 0; }
  & .details { display: grid; gap: ${n.inlineGap}px; }
  & .details summary { width: fit-content; color: var(--color-action-text); cursor: pointer; }
  & .details[open] summary { margin-bottom: ${n.inlineGap}px; }
  & .copy-from { max-width: 420px; }
  @media (max-width: 560px) {
    & [data-testid='template-cards'] { grid-template-columns: minmax(0, 1fr); }
    & [data-testid='template-cards'] label { grid-template-columns: 1fr auto; align-items: center; }
    & [data-testid='template-cards'] .rc-line { font-size: 12px; }
  }
  & [data-search-field] { flex: none; width: 320px; max-width: 100%; }
`,Xn=j.span`
  & > * { margin-inline-start: ${n.inlineGap}px; }
`,ei=j.fieldset`
  min-width: 0; margin: 0; padding: 0; border: 0;
  legend { font-weight: 600; padding: 0; }
  p { margin: ${n.stackTight}px 0 ${n.inlineGap}px; color: ${i("color-text-secondary")}; }
  .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: ${n.inlineGap}px; }
`,us=j.span`
  font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
  & b { color: ${i("color-text-primary")}; font-weight: 600; }
`,si=j.ul`
  list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 0 ${n.cardPadding}px;
  & li { display: flex; align-items: center; gap: ${n.inlineGap}px; min-height: 52px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; min-width: 0; }
  & li label { min-width: 0; flex: 1 1 auto; }
`,ti=j.div`
  min-height: ${ne.sm}px;
  & > * { margin: 0 ${n.inlineGap}px ${n.stackTight}px 0; vertical-align: middle; }
  & .none { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
`,ni=j.button`
  display: inline-flex; align-items: center; gap: ${n.stackTight}px; height: ${ne.sm}px; padding: 0 ${n.stackTight}px 0 ${n.inlineGap}px;
  border: 0; border-radius: ${H.tag}px; cursor: pointer; font: inherit; font-size: 12px; line-height: 16px; font-weight: 600;
  background: ${i("color-fill-selected")}; color: ${i("color-action-text")};
  & .anticon { font-size: 12px; }
  &:hover { background: ${i("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: 2px; }
`;function ii(){const s=as(u=>u.fleetId),[a]=nt(),d=a.get("mode")==="assign";return e.jsx(ai,{fleetId:s,assignOnly:d},`${s}:${d}`)}function ai({fleetId:s,assignOnly:a}){var we,Oe;const d=Ns(),{modal:u}=Is.useApp(),l=he(),{roles:b,groups:x,users:R,addRole:N,addUsersToRole:A,savedTemplates:c}=oe(),v=Le(),k=(we=v.fleets.find(p=>p.id===s))==null?void 0:we.name,[z,D]=h.useState(!1),[G,F]=h.useState(0),[T,g]=h.useState(a?"existing":void 0),[M,$]=h.useState(),[t,m]=h.useState(new Set),[C,L]=h.useState([]),[w,P]=h.useState(""),[S,E]=h.useState(""),[o,O]=h.useState(""),[V,W]=h.useState(),K=h.useMemo(()=>[...vs.map(p=>({id:p.id,name:p.name,allows:p.allows,denies:p.denies,codes:p.codes,yours:!1})),...c.map(p=>({id:p.id,name:p.name,...dt(p.codes),codes:p.codes,yours:!0}))],[c]),[me,ge]=h.useState(!1),ie=K.find(p=>p.id===T),ae=vs.find(p=>p.id===T),J=T==="existing",Ie=b.filter(p=>p.isActive&&!ct(p,R)),Z=J?Ie.find(p=>p.id===M&&p.isActive):void 0,Y=z||T==="copy"||T==="blank"?xs:[xs[0],xs[2]],ee=Y[G].key,f=R.filter(p=>pt(p,s,v)&&(!Z||!p.roleIds.includes(Z.id))),I=C.filter(p=>f.some(_=>_.id===p)),X=b.some(p=>p.name.trim().toLowerCase()===S.trim().toLowerCase()),se=S.trim()?X?"Another role already has this name. Pick a different one.":void 0:"Give the role a name.";function fe(){if(!T)return"Choose a role or template.";if(J)return Z?ee==="people"&&!I.length?"Select at least one person.":void 0:"Choose the role to assign.";if(T==="copy"&&M===void 0)return"Choose the role to copy.";if(se)return se;if(ee!=="start"&&!t.size)return"Turn on at least one permission."}const le=fe(),Re=b.map(p=>p.name),[be,He]=h.useState(!1),ve=w.trim().toLowerCase(),Ae=f.filter(p=>!ve||p.name.toLowerCase().includes(ve)||p.email.toLowerCase().includes(ve)),Pe=J?M!==void 0:!!T||t.size>0||!!S,Me=()=>{Pe?As(u,{title:J?"Discard this assignment?":"Leave without creating the role?",body:J?"Your selection will be cleared.":"Nothing has been created yet. Your choices so far will be lost.",primaryLabel:J?"Discard Assignment":"Discard Role",dismissLabel:"Keep Going",onConfirm:()=>d("/permissions/roles"),testId:"wizard-discard"}):d("/permissions/roles")},ps=p=>{g(p),D(!1),L([]);const _=K.find(te=>te.id===p);_&&(m(new Set(_.codes.filter($e))),be||E($s(_.name,Re))),p==="blank"&&(m(new Set),be||E("")),p==="copy"&&ye(M),p==="existing"&&$(void 0)},y=p=>{p!==M&&($(p),L([]),P(""))},ye=p=>{$(p);const _=b.find(te=>te.id===p);if(!_){m(new Set),be||E("");return}m(new Set(_.codes.filter($e))),W(_.isSystem?void 0:_.groupId),be||E($s(`${_.name} copy`,Re))},Ke=()=>{if(le)return;if(G<Y.length-1){F(G+1);return}if(Z){A(I,Z.id),l.done(`${Z.name} assigned to ${I.length} ${I.length===1?"person":"people"}.`),d(`/permissions/roles/${Z.id}`);return}const p=N({name:S.trim(),description:o.trim(),isSystem:!1,isActive:!0,groupId:V??je,codes:[...t],templateId:ie==null?void 0:ie.id},I);l.done(`${S.trim()} created with ${t.size} permissions${I.length?` and ${I.length} ${I.length===1?"person":"people"}`:""}.`),d(`/permissions/roles/${p}`)},ke=e.jsxs(e.Fragment,{children:[e.jsx(q,{kind:"quiet",onClick:Me,"data-testid":"wizard-cancel",children:"Cancel"}),le&&e.jsx(us,{"data-testid":"wizard-blocked",children:le}),!le&&ee==="permissions"&&e.jsxs(us,{"data-testid":"wizard-count",children:[e.jsx("b",{children:t.size})," of ",Fe.length," on"]}),ee==="people"&&e.jsxs(us,{children:[e.jsx("b",{children:I.length})," ",I.length===1?"person":"people"," chosen"]})]});return e.jsxs(Vn,{"data-testid":"create-role-wizard",children:[e.jsx(rs,{eyebrow:e.jsx(it,{to:"/permissions/roles","aria-label":"Back to Roles & Groups",onClick:p=>{Pe&&(p.preventDefault(),Me())},children:"Roles & Groups"}),title:a?"Assign Role":"Create Role",line:null}),e.jsxs(Zn,{children:[e.jsx("div",{className:"steps","data-testid":"wizard-stepper",children:e.jsx(Be,{id:"pm:wizard-steps",n:1,block:!0,at:"insideTopRight",children:e.jsx(Mt,{steps:Y,current:G,onStep:F,label:a?"Assign role steps":"Create role steps"})})}),e.jsxs(Jn,{children:[G===0&&e.jsxs("div",{className:"setup",children:[e.jsxs("div",{className:"step-head",children:[e.jsx(hs,{as:"h2",size:"md",children:"Choose a role"}),!a&&e.jsx("p",{children:"Use the proposed permissions or customise a template."})]}),!a&&e.jsx(Rs,{label:"Starting points",columns:3,value:T,onChange:ps,testId:"template-cards",options:[...K.map(p=>({value:p.id,title:e.jsxs(Xn,{children:[p.name,p.yours&&e.jsx(Xs,{tone:"info",children:"Yours"})]}),line:`${p.codes.filter($e).length} starting permissions`})),{value:"existing",title:"Assign an existing role",line:"Add people to a defined role"},{value:"copy",title:"Copy a role",line:"Use an existing role"},{value:"blank",title:"Start blank",line:"Choose every permission"}]}),!a&&c.length>0&&e.jsx("div",{children:e.jsx(q,{size:"small",onClick:()=>ge(!0),"data-testid":"manage-templates",children:"Manage Templates"})}),(T==="copy"||J)&&e.jsx("div",{className:"copy-from",children:e.jsx(qe,{label:J?"Role to assign":"Role to copy",children:e.jsx(cs,{roles:J?Ie:b,value:M,"aria-label":J?"Role to assign":"Role to copy",onChange:J?y:ye,placeholder:"Choose a role","data-testid":"copy-source"})})}),ie&&e.jsx(ce,{testId:"customise-permissions",checked:z,onChange:p=>{D(p),p||m(new Set(ie.codes.filter($e)))},children:"Customise permissions"}),!J&&e.jsxs(e.Fragment,{children:[e.jsx(pe,{label:"Role name",value:S,onChange:p=>{E(p),He(!0)},maxLength:60,validate:()=>T?se:void 0,testId:"role-name"}),e.jsxs("details",{className:"details",children:[e.jsx("summary",{children:"Group and description (optional)"}),e.jsxs(Ot,{columns:2,minCol:220,children:[e.jsx(qe,{label:"Group",children:e.jsx(Ss,{allowClear:!0,placeholder:"Ungrouped",value:V,onChange:p=>W(p),options:x.filter(p=>!p.isSystem).map(p=>({value:p.id,label:p.name})),"data-testid":"role-group"})}),e.jsx(pe,{label:"Description",value:o,onChange:O,testId:"role-desc"})]})]})]})]}),ee==="permissions"&&e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"step-head",children:[e.jsx(hs,{as:"h2",size:"md",children:"Choose permissions"}),e.jsx("p",{children:(ae==null?void 0:ae.summary)??(ie?`Starting from ${ie.name}.`:T==="copy"?`Copied from ${((Oe=b.find(p=>p.id===M))==null?void 0:Oe.name)??"a role"}.`:"Turn on each permission this role needs.")})]}),ae&&e.jsxs(ei,{"aria-label":"Optional permissions",children:[e.jsx("legend",{children:"Optional permissions"}),e.jsx("p",{children:"Off by default."}),e.jsx("div",{className:"choices",children:ae.optionalCodes.map(p=>e.jsx(ce,{testId:`role-option-${p}`,checked:t.has(p),onChange:_=>m(te=>{const de=new Set(te);return _?de.add(p):de.delete(p),de}),children:hn[p].name},p))})]}),e.jsx(ut,{selected:t,editable:!0,onChange:m,toolbarExtra:e.jsx(mt,{size:"md",on:t.size,total:Fe.length,label:"Select every permission",onAll:()=>m(new Set(Fe)),onNone:()=>m(new Set),testId:"grid-all-none"})})]}),ee==="people"&&e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"step-head",children:[e.jsx(hs,{as:"h2",size:"md",children:a?"Select people":"Add people"}),e.jsxs("p",{children:["People with access to ",k,". Manage fleet and warehouse access in Users."]})]}),e.jsx("div",{className:"step-head",children:e.jsxs("p",{children:[e.jsx("strong",{children:(Z==null?void 0:Z.name)??S.trim()})," · ",(Z==null?void 0:Z.codes.length)??t.size," permissions"]})}),e.jsx(Ee,{value:w,onChange:P,placeholder:"Search name or email",testId:"wizard-user-search"}),e.jsxs(ti,{"aria-label":"Chosen people","data-testid":"wizard-chosen",children:[I.length===0&&e.jsx("span",{className:"none",children:"No one chosen yet."}),I.map(p=>{const _=R.find(te=>te.id===p);return _?e.jsxs(ni,{type:"button",onClick:()=>L(te=>te.filter(de=>de!==p)),"aria-label":`Remove ${_.name}`,children:[_.name,e.jsx(at,{"aria-hidden":!0})]},p):null})]}),!Ae.length&&e.jsx("p",{children:ve?"No matching people.":"No eligible people in this fleet."}),e.jsx(si,{"data-testid":"wizard-people",children:Ae.map(p=>e.jsx("li",{children:e.jsx(ce,{checked:C.includes(p.id),onChange:_=>L(te=>_?[...te,p.id]:te.filter(de=>de!==p.id)),testId:`wizard-person-${p.id}`,children:e.jsx(Qe,{name:p.name,sub:p.email,wrapSub:!0})})},p.id))})]})]},G),e.jsx(ot,{sticky:!1,start:ke,testId:"wizard-footer",actions:[...G>0?[{key:"back",label:"Back",onClick:()=>F(G-1),testId:"wizard-back",collapse:"never"}]:[],{key:"next",label:ee==="people"?J?"Assign Role":"Create Role":"Next",kind:"primary",disabled:!!le,onClick:Ke,testId:"wizard-next"}]})]}),me&&e.jsx(Yn,{onClose:()=>ge(!1)})]})}const oi=s=>/[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;function li(s){const a=["Area","Permission","Code",...s.map(u=>u.name)],d=ue.flatMap(u=>u.groups.flatMap(l=>l.permissions.map(b=>[u.name,b.name,b.code,...s.map(x=>x.codes.includes(b.code)?"Yes":"")])));return[a,...d].map(u=>u.map(oi).join(",")).join(`
`)+`
`}const ri=s=>`permission-matrix-${s}.csv`,di=j(Bt)`
  min-width: 0; padding: ${n.textActionGap}px ${n.cardPadding}px;
  box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; white-space: nowrap;
  & .role-arrows { display: flex; flex: none; gap: ${n.buttonGap}px; }
  /* The search gives the room (PG1): it starts from its 180 floor, where "Search permissions" is still whole,
     and takes what is left before the spring does (up to its 360), so the legend and the role arrows stay on
     the toolbar's one line. */
  & [data-search-field] { flex: 10 1 0; min-width: 180px; }
  & .spring { flex: 1 1 auto; }
  & .found { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
  @media (max-width: 1439px) { & .legend { display: none; } }
`,ci=j.div`
  position: relative; flex: 1 1 auto; min-height: 0; overflow: auto; border-radius: 0 0 ${H.container}px ${H.container}px;
`,gs=360,fs=220,pi=j.table`
  border-collapse: separate; border-spacing: 0; width: max-content; min-width: 100%;
  font-size: 14px; line-height: 20px; color: ${i("color-text-primary")};
  & th, & td { padding: 0 ${n.cardPadding}px; height: 44px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; white-space: nowrap; background: ${i("color-bg-surface")}; }
  & thead th {
    ${Ds}
    position: sticky; top: 0; z-index: 3; height: 52px; color: ${i("color-text-secondary")};
    background: ${i("color-bg-surface")};
  }
  :root[data-theme='dark'] & thead th { background: ${i("color-bg-raised")}; }
  & thead th.role { text-align: center; min-width: 120px; max-width: 140px; white-space: normal; line-height: 16px; padding: ${n.inlineGap}px ${n.textActionGap}px; text-wrap: balance; }
  & .first { position: sticky; left: 0; z-index: 2; width: ${gs}px; min-width: ${gs}px; max-width: ${gs}px; text-align: left; }
  /* The frozen column draws its edge only once the roles have scrolled under it. */
  [data-scrolled-x='true'] & .first { box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}, 1px 0 0 ${i("color-border-subtle")}; }
  @media ${Bs} { & .first { width: ${fs}px; min-width: ${fs}px; max-width: ${fs}px; } }
  & thead .first { z-index: 4; }
  & td.c { text-align: center; }
  & tr.area td { height: 36px; background: ${i("color-bg-canvas")}; }
  & tr.area td.first { ${Ds} color: ${i("color-action-text")}; background: ${i("color-bg-canvas")}; }
  & tbody tr:not(.area):hover td, & tbody tr:not(.area):hover th { background: ${i("color-fill-hover")}; }
  /* The kind tag sits in its own fixed lane so every permission name starts on one line. */
  & .pn { display: grid; grid-template-columns: 92px minmax(0, 1fr) auto; align-items: center; column-gap: ${n.inlineGap}px; font-weight: 400; }
  /* Names wrap at every width, never cut (ST-14). */
  & .pn .nm { white-space: normal; overflow-wrap: anywhere; line-height: 20px; padding: ${n.stackTight}px 0; }
  & [data-brand-part='risk-mark'] { border-radius: ${H.tag}px; }
  /* At 1024 the frozen column is 220: names take two lines rather than being cut. */
  & .kt [data-kind-tag='icon'] { display: none; }
  @media ${Bs} {
    & .pn { grid-template-columns: 32px minmax(0, 1fr) auto; }
    & .kt [data-kind-tag='word'] { display: none; }
    & .kt [data-kind-tag='icon'] { display: inline-flex; }
  }
  & .cov { display: grid; gap: ${n.stackTight}px; justify-items: center; min-width: 96px; }
  & .cov span { font-size: 12px; line-height: 16px; font-weight: 600; }
  & .cov span[data-none='true'] { color: ${i("color-text-secondary")}; }
`;function hi(){const s=oe(t=>t.roles),a=h.useMemo(()=>s.filter(t=>t.isActive),[s]),[d,u]=h.useState("permission"),[l,b]=h.useState(""),[x,R]=h.useState(!1),[N,A]=h.useState({left:!1,right:!1}),c=h.useRef(null),v=l.trim().toLowerCase(),k=he(),z=()=>{const t=ri(Ft);$n(t,li(a),"text/csv;charset=utf-8"),k.done(`Permission matrix saved as ${t}.`,{key:"matrix-export"})},D=t=>{const m=a.filter(C=>C.codes.includes(t)).length;return m>0&&m<a.length},G=h.useMemo(()=>ue.flatMap(t=>t.groups.flatMap(m=>m.permissions.map(C=>({key:C.code,area:t.name,group:m.name,name:C.name,type:C.type,code:C.code})))).filter(t=>!v||t.name.toLowerCase().includes(v)||t.group.toLowerCase().includes(v)||t.area.toLowerCase().includes(v)).filter(t=>!x||D(t.code)),[v,x,a]),F=ue.map(t=>({name:t.name,rows:G.filter(m=>m.area===t.name)})).filter(t=>t.rows.length),T=ue.filter(t=>!v||t.name.toLowerCase().includes(v)).map(t=>({key:t.code,name:t.name,codes:t.groups.flatMap(m=>m.permissions.map(C=>C.code))})).filter(t=>!x||new Set(a.map(m=>t.codes.filter(C=>m.codes.includes(C)).length)).size>1),g=d==="permission"?G.length===0:T.length===0,M=()=>{const t=c.current;t&&A({left:t.scrollLeft>1,right:t.scrollLeft+t.clientWidth<t.scrollWidth-1})};h.useEffect(()=>(M(),window.addEventListener("resize",M),()=>window.removeEventListener("resize",M)),[d,x,v,a.length]);const $=t=>{var m;return(m=c.current)==null?void 0:m.scrollBy({left:t*280,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})};return e.jsxs(ls,{"data-testid":"matrix-page",children:[e.jsx(rs,{eyebrow:e.jsx(it,{to:"/permissions/roles","aria-label":"Back to Roles & Groups",children:"Roles & Groups"}),title:"Permission Matrix",line:"Every role side by side. To change a role, open it on Roles & Groups."}),e.jsxs(ds,{style:{flex:"1 1 auto",minHeight:0,display:"flex",flexDirection:"column",overflow:"hidden"},children:[e.jsxs(di,{$wrap:!0,$gap:"toolbarGap",children:[e.jsx(os,{label:"View",size:"md",value:d,onChange:u,options:[{value:"permission",label:"By Permission"},{value:"area",label:"By Area"}],"data-testid":"matrix-view"}),e.jsx(Ee,{value:l,onChange:b,placeholder:d==="permission"?"Search permissions":"Search areas",testId:"matrix-search"}),e.jsx(lt,{checked:x,onChange:R,testId:"matrix-diff",children:"Show only differences"}),v&&e.jsxs("span",{className:"found",children:[d==="permission"?G.length:T.length," found"]}),e.jsx("span",{className:"spring"}),d==="permission"&&e.jsx(ht,{className:"legend"}),e.jsx(Be,{id:"pm:matrix-export",n:1,children:e.jsx(q,{size:"small",icon:e.jsx(wn,{}),onClick:z,"data-testid":"matrix-export",children:"Export"})}),e.jsxs("span",{className:"role-arrows",role:"group","aria-label":"Role columns",children:[e.jsx(ws,{label:"Earlier roles",icon:e.jsx(Dt,{}),disabled:!N.left,onClick:()=>$(-1),"data-testid":"matrix-left"}),e.jsx(ws,{label:"More roles",icon:e.jsx(Ut,{}),disabled:!N.right,onClick:()=>$(1),"data-testid":"matrix-right"})]})]}),e.jsx(ci,{ref:c,tabIndex:0,"aria-label":"Permission matrix",onScroll:M,"data-scrolled-x":N.left,children:g?e.jsx(Ue,{title:x&&!v?"Every role agrees here":"Nothing matches",body:x&&!v?"No row differs between the roles. Turn off Show only differences to see all.":"Try another word.",action:e.jsx(q,{onClick:()=>{b(""),R(!1)},children:v?"Clear Search":"Show All Rows"})}):e.jsxs(pi,{"data-testid":"matrix-grid",children:[e.jsx("thead",{children:e.jsxs("tr",{children:[e.jsx("th",{className:"first",scope:"col",children:d==="permission"?"Permission":"Area"}),a.map(t=>e.jsx("th",{className:"role",scope:"col",title:t.name,children:t.name},t.id))]})}),e.jsx("tbody",{children:d==="permission"?F.map(t=>e.jsxs(h.Fragment,{children:[e.jsxs("tr",{className:"area",children:[e.jsx("td",{className:"first",children:t.name}),a.map(m=>e.jsx("td",{},m.id))]}),t.rows.map(m=>e.jsxs("tr",{children:[e.jsx("th",{className:"first",scope:"row",children:e.jsxs("span",{className:"pn",children:[e.jsxs("span",{className:"kt",children:[e.jsx(_e,{type:m.type}),e.jsx(_e,{type:m.type,iconOnly:!0})]}),e.jsx("span",{className:"nm",title:m.name,children:m.name}),zs(m.name,m.type)?e.jsx(ts,{}):e.jsx("span",{})]})}),a.map(C=>{const L=C.codes.includes(m.code);return e.jsxs("td",{className:"c",children:[e.jsx(Tn,{on:L}),e.jsx(Cs,{children:L?"Allowed":"Not allowed"})]},C.id)})]},m.key))]},t.name)):T.map(t=>e.jsxs("tr",{children:[e.jsx("th",{className:"first",scope:"row",style:{fontWeight:600},children:t.name}),a.map(m=>{const C=t.codes.filter(L=>m.codes.includes(L)).length;return e.jsx("td",{className:"c",children:e.jsxs("span",{className:"cov",children:[e.jsx("span",{"data-none":C===0,children:C===t.codes.length?"Full":C===0?"None":`${C} of ${t.codes.length}`}),e.jsx(rt,{value:C,max:t.codes.length,label:`${m.name}, ${t.name}: ${C} of ${t.codes.length}`})]})},m.id)})]},t.key))})]})})]})]})}const mi=j.div`
  display: grid;
  gap: ${n.textActionGap}px;
  & [data-search-field] { width: 100%; }
`,xi=j.div`
  min-height: ${ne.sm}px;
  & > * { margin: 0 ${n.inlineGap}px ${n.stackTight}px 0; vertical-align: middle; }
  & .none { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
`,ui=j.button`
  display: inline-flex; align-items: center; gap: ${n.stackTight}px; height: ${ne.sm}px; padding: 0 ${n.stackTight}px 0 ${n.inlineGap}px;
  border: 0; border-radius: ${H.tag}px; cursor: pointer; font: inherit; font-size: 12px; line-height: 16px; font-weight: 600;
  background: ${i("color-fill-selected")}; color: ${i("color-action-text")};
  & .anticon { font-size: 12px; }
  &:hover { background: ${i("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: 2px; }
`,gi=j.ul`
  list-style: none; margin: 0; padding: 0; max-height: 320px; overflow: auto;
  border-radius: ${H.container}px; box-shadow: inset 0 0 0 1px ${i("color-border-subtle")};
  & li { display: flex; align-items: center; gap: ${n.textActionGap}px; min-height: 52px; padding: 0 ${n.cardPadding}px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; }
  & li:last-child { box-shadow: none; }
  & li label { flex: 1 1 auto; min-width: 0; }
  & li .why { flex: none; font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
  & .empty { padding: ${n.cardPadding}px; font-size: 14px; color: ${i("color-text-secondary")}; }
`;function fi({role:s,onClose:a}){var $;const d=he(),{users:u,roles:l,addUsersToRole:b,restoreUsers:x}=oe(),[R,N]=h.useState(""),A=as(t=>t.fleetId),c=Le(),[v,k]=h.useState([]),z=R.trim().toLowerCase(),D=u.filter(t=>!t.roleIds.includes(s.id)&&pt(t,A,c)),G=v.filter(t=>D.some(m=>m.id===t)),F=D.filter(t=>!z||t.name.toLowerCase().includes(z)||t.email.toLowerCase().includes(z)||t.fleet.toLowerCase()===z),T=t=>{var m;return(m=l.find(C=>C.id===t))==null?void 0:m.name},g=(t,m)=>k(C=>m?[...C,t]:C.filter(L=>L!==t)),M=()=>{if(!G.length)return;const t=u;b(G,s.id),d.done(`${G.length} ${G.length===1?"person":"people"} added to ${s.name}.`,{undo:()=>x(t)}),a()};return e.jsx(Ne,{open:!0,size:"md",title:`Add people to ${s.name}`,lead:`People with access to ${(($=c.fleets.find(t=>t.id===A))==null?void 0:$.name)??"this fleet"}.`,onRequestClose:a,dismiss:{label:"Cancel",onClick:a},primary:{label:G.length?`Add ${G.length} ${G.length===1?"Person":"People"}`:"Add People",disabled:!G.length,onClick:M,testId:"add-people-apply"},hint:G.length?void 0:"Tick at least one person.","data-testid":"add-people-dialog",children:e.jsxs(mi,{children:[e.jsx(Ee,{value:R,onChange:N,placeholder:"Search name or email",testId:"add-people-search"}),e.jsxs(xi,{"aria-label":"Chosen people","data-testid":"add-people-chosen",children:[G.length===0&&e.jsx("span",{className:"none",children:"No one chosen yet."}),G.map(t=>{const m=u.find(C=>C.id===t);return m?e.jsxs(ui,{type:"button",onClick:()=>g(t,!1),"aria-label":`Remove ${m.name}`,children:[m.name,e.jsx(at,{"aria-hidden":!0})]},t):null})]}),e.jsxs(gi,{"data-testid":"add-people-list",children:[F.length===0&&e.jsx("li",{className:"empty",children:D.length===0?"No eligible people in this fleet.":`No one matches "${R.trim()}".`}),F.map(t=>e.jsx("li",{children:e.jsx(ce,{checked:G.includes(t.id),onChange:m=>g(t.id,m),testId:`add-person-${t.id}`,children:e.jsx(Qe,{name:t.name,sub:T(t.roleIds[0])??"No role yet"})})},t.id))]})]})})}const bi=j.div`
  display: grid; gap: ${n.inlineGap}px; max-height: 460px; overflow: auto; padding: ${n.stackTight}px;
`,wi=j.div`
  border-radius: ${H.control}px;
  /* A hairline box; it turns into the dashed blue drop target only while a role is dragged over it. */
  box-shadow: inset 0 0 0 1px ${({$over:s})=>s?i("color-action"):i("color-border-subtle")};
  outline: ${({$over:s})=>s?`1px dashed ${i("color-action")}`:"none"};
  background: ${({$over:s})=>s?i("color-fill-selected"):i("color-bg-raised")};
  padding: ${n.inlineGap}px ${n.textActionGap}px;
  & .gh { display: flex; align-items: center; gap: ${n.inlineGap}px; min-height: ${ne.md}px; }
  & .gh .n { color: ${i("color-text-secondary")}; font-size: ${bs.label.size}px; white-space: nowrap; }
  & .gh .spacer { flex: 1 1 auto; }
  & .gh form { flex: 1 1 auto; max-width: 320px; }
  & .chips { margin-top: ${n.stackTight}px; min-height: ${ne.sm}px; }
  & .chips > * { margin: 0 ${n.inlineGap}px ${n.inlineGap}px 0; vertical-align: middle; }
  & .empty { color: ${i("color-text-secondary")}; font-size: ${bs.label.size}px; }
`,$i=j.button`
  display: inline-flex; align-items: center; min-width: 0; height: ${ne.sm}px; padding: 0 ${n.inlineGap}px; margin-left: -${n.inlineGap}px;
  border: 0; border-radius: ${H.control}px; background: transparent; cursor: text; font: inherit;
  font-size: 14px; line-height: 20px; font-weight: 600; color: ${i("color-text-primary")};
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  &:hover { background: ${i("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: 2px; }
  &[data-locked='true'] { cursor: default; }
  &[data-locked='true']:hover { background: transparent; }
`,ji=j.button`
  display: inline-flex; align-items: center; gap: ${n.stackTight}px; height: ${ne.sm}px; padding: 0 ${n.inlineGap}px;
  border: 0; border-radius: ${H.tag}px; font: inherit; font-size: 12px; line-height: 16px; font-weight: 600;
  background: ${i("color-fill-neutral")}; color: ${i("color-text-primary")};
  box-shadow: inset 0 0 0 1px ${i("color-border-subtle")};
  white-space: nowrap;
  cursor: ${({$locked:s})=>s?"default":"grab"};
  & .anticon { color: ${i("color-icon")}; font-size: 12px; }
  & .off { color: ${i("color-text-secondary")}; font-weight: 400; }
  &:hover { background: ${({$locked:s})=>s?i("color-fill-neutral"):i("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: 2px; }
`;function vi({open:s,onClose:a}){const d=he(),{groups:u,roles:l,applyGroups:b}=oe(),[x,R]=h.useState(u),[N,A]=h.useState(()=>Object.fromEntries(l.map(w=>[w.id,w.groupId]))),[c,v]=h.useState(null),[k,z]=h.useState(),[D,G]=h.useState(null),[F,T]=h.useState(null),g=[...x,{id:je,name:"Ungrouped",order:999,isSystem:!1}],M=(w,P)=>A(S=>({...S,[w]:P})),$=(w,P)=>x.some(S=>S.id!==P&&S.name.trim().toLowerCase()===w.trim().toLowerCase()),t=()=>{const w=Math.max(0,...x.map(S=>S.id))+1;let P=1;for(;$(`New Group ${P}`,-1);)P+=1;R(S=>[...S,{id:w,name:`New Group ${P}`,order:S.length+1,isSystem:!1}]),v({id:w,name:`New Group ${P}`}),z(void 0)},m=()=>{if(!c)return!0;const w=c.name.trim();return w?$(w,c.id)?(z("Another group already has this name. Pick a different one."),!1):(R(P=>P.map(S=>S.id===c.id?{...S,name:w}:S)),v(null),z(void 0),!0):(z("A group needs a name. Type one, or press Esc to keep the old name."),!1)},C=w=>{R(P=>P.filter(S=>S.id!==w)),A(P=>Object.fromEntries(Object.entries(P).map(([S,E])=>[S,E===w?je:E])))},L=()=>{if(!m())return;b(x.map((P,S)=>({...P,order:S+1})),N);const w=l.filter(P=>N[P.id]!==P.groupId).length;d.done(`Groups saved on Roles & Groups · ${x.length} groups, ${w} ${w===1?"role":"roles"} moved.`),a()};return e.jsx(Ne,{open:s,size:"lg",title:"Manage Groups",lead:"Drag a role into another group, or click it to move it. Click a group's name to rename it.",onRequestClose:a,dismiss:{label:"Cancel",onClick:a},tertiary:{label:"Add Group",onClick:t,testId:"add-group"},primary:{label:"Save Groups",onClick:L,testId:"confirm-groups"},"data-testid":"manage-groups",children:e.jsx(bi,{children:g.map(w=>{const P=l.filter(o=>(N[o.id]??o.groupId)===w.id),S=w.id===je,E=w.isSystem||S;return e.jsxs(wi,{$over:F===w.id,"data-testid":`group-box-${w.id}`,onDragOver:o=>{D!==null&&!w.isSystem&&(o.preventDefault(),T(w.id))},onDragLeave:()=>T(o=>o===w.id?null:o),onDrop:o=>{o.preventDefault(),D!==null&&!w.isSystem&&M(D,w.id),G(null),T(null)},children:[e.jsxs("div",{className:"gh",children:[(c==null?void 0:c.id)===w.id?e.jsx("form",{onSubmit:o=>{o.preventDefault(),m()},onBlur:o=>{o.currentTarget.contains(o.relatedTarget)||m()},onKeyDown:o=>{o.key==="Escape"&&(o.stopPropagation(),v(null),z(void 0))},children:e.jsx(pe,{label:"Group name",autoFocus:!0,value:c.name,onChange:o=>{v({id:w.id,name:o}),z(void 0)},error:k,testId:`rename-${w.id}`})}):e.jsx($i,{type:"button","data-locked":E,disabled:E,title:E?void 0:"Click to rename",onClick:()=>{v({id:w.id,name:w.name}),z(void 0)},"data-testid":`group-name-${w.id}`,children:w.name}),w.isSystem&&e.jsx(Se,{status:"Built-in",tone:"neutral",size:"sm"}),e.jsxs("span",{className:"n",children:[P.length," ",P.length===1?"role":"roles"]}),e.jsx("span",{className:"spacer"}),!E&&(c==null?void 0:c.id)!==w.id&&e.jsx(es,{size:"sm",variant:"quiet",label:`Actions for ${w.name}`,testId:`group-menu-${w.id}`,items:[{key:"rename",label:"Rename Group",onClick:()=>{v({id:w.id,name:w.name}),z(void 0)}},{key:"delete",label:"Delete Group",danger:!0,onClick:()=>C(w.id)}]})]}),e.jsxs("div",{className:"chips",children:[P.length===0&&e.jsx("span",{className:"empty",children:F===w.id?"Let go to move the role here.":S?"Roles of a deleted group land here.":"No roles yet. Drag one here."}),P.map(o=>{const O=o.isSystem,V=e.jsxs(ji,{type:"button",$locked:O,draggable:!O,title:O?"Built-in roles stay in their group.":void 0,onDragStart:()=>G(o.id),onDragEnd:()=>{G(null),T(null)},"data-testid":`role-chip-${o.id}`,children:[!O&&e.jsx(qt,{"aria-hidden":!0}),o.name,!o.isActive&&e.jsx("span",{className:"off",children:"· Off"})]},o.id);return O?V:e.jsx(Wt,{trigger:["click"],menu:{items:_t(g.filter(W=>!W.isSystem&&W.id!==w.id).map(W=>({key:String(W.id),label:`Move to ${W.name}`,onClick:()=>M(o.id,W.id)}))),onClick:({key:W})=>M(o.id,Number(W))},children:V},o.id)})]})]},w.id)})})})}const yi=j.div`
  display: grid;
  gap: ${n.formRowGap}px;
  fieldset { min-width: 0; padding: 0; margin: 0; border: 0; }
  small { display: block; color: ${i("color-text-secondary")}; }
  legend { margin-bottom: ${n.inlineGap}px; font-weight: 600; }
  .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 215px), 1fr)); gap: ${n.inlineGap}px; }
  p { margin: 0; color: ${i("color-text-secondary")}; }
`,ki=j.section`
  display: grid;
  gap: ${n.stackTight}px;
  font-size: 14px;
  line-height: 20px;
  color: ${i("color-text-primary")};
  h3, p, dl, dd { margin: 0; }
  h3 { font: inherit; font-weight: 600; }
  dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: ${n.stackTight}px ${n.inlineGap}px; }
  dt, p { color: ${i("color-text-secondary")}; }
`;function Ci({value:s,onChange:a}){const d=Le(),u=mn(d);return e.jsxs(yi,{"data-testid":"user-access-editor",children:[e.jsx(Rs,{label:"Location access",testId:"user-access-kind",value:s.kind==="unselected"?void 0:s.kind,onChange:l=>a(l==="fleets"?{kind:l,fleetIds:[]}:{kind:l,warehouseIds:[]}),options:[{value:"fleets",title:"Whole fleets",line:"Include each selected fleet and its warehouses."},{value:"warehouses",title:"Individual warehouses",line:"Access the selected warehouses."}]}),s.kind==="fleets"&&e.jsxs("fieldset",{children:[e.jsx("legend",{children:"Fleets"}),e.jsxs("div",{className:"choices",children:[d.fleets.map(l=>e.jsx(ce,{testId:`scope-fleet-${l.id}`,checked:s.fleetIds.includes(l.id),onChange:b=>a({kind:"fleets",fleetIds:b?[...s.fleetIds,l.id]:s.fleetIds.filter(x=>x!==l.id)}),children:l.name},l.id)),s.fleetIds.filter(l=>!d.fleets.some(b=>b.id===l)).map(l=>e.jsxs(ce,{checked:!0,onChange:()=>a({kind:"fleets",fleetIds:s.fleetIds.filter(b=>b!==l)}),children:["Unavailable fleet (",l,")"]},l))]})]}),s.kind==="warehouses"&&e.jsxs("fieldset",{children:[e.jsx("legend",{children:"Warehouses"}),e.jsxs("div",{className:"choices",children:[u.map(l=>e.jsx(ce,{testId:`scope-warehouse-${l.id}`,checked:s.warehouseIds.includes(l.id),onChange:b=>a({kind:"warehouses",warehouseIds:b?[...s.warehouseIds,l.id]:s.warehouseIds.filter(x=>x!==l.id)}),children:e.jsxs("span",{children:[l.name,e.jsx("small",{children:Qt(l.id,d).map(({fleet:b})=>b.name).join(", ")})]})},l.id)),s.warehouseIds.filter(l=>!u.some(b=>b.id===l)).map(l=>{var b;return e.jsxs(ce,{checked:!0,onChange:()=>a({kind:"warehouses",warehouseIds:s.warehouseIds.filter(x=>x!==l)}),children:["Unavailable warehouse (",((b=d.warehouses.find(x=>x.id===l))==null?void 0:b.name)??l,")"]},l)})]})]})]})}function Ks({scope:s}){const a=Le();return e.jsxs(ki,{"aria-label":"Location access","data-testid":"user-access-summary",children:[e.jsx("h3",{children:"Location access"}),s&&s.kind!=="unselected"?e.jsx(e.Fragment,{children:e.jsx("dl",{children:s.kind==="fleets"?e.jsxs(e.Fragment,{children:[e.jsx("dt",{children:"Whole fleets"}),e.jsx("dd",{children:s.fleetIds.map(d=>{var u;return((u=a.fleets.find(l=>l.id===d))==null?void 0:u.name)??`Unavailable fleet (${d})`}).join(", ")})]}):e.jsxs(e.Fragment,{children:[e.jsx("dt",{children:"Warehouses only"}),e.jsx("dd",{children:s.warehouseIds.map(d=>{var u;return((u=a.warehouses.find(l=>l.id===d))==null?void 0:u.name)??`Unavailable warehouse (${d})`}).join(", ")})]})})}):e.jsx("p",{children:"No locations assigned."})]})}const Si=["NSW","QLD"],Ni=/^[^\s@]+@[^\s@]+\.[^\s@]+$/,Ii=600,Ri=j.div`
  display: grid;
  gap: ${n.formRowGap}px;
  & .up-label { font-size: 13px; line-height: 18px; font-weight: 600; color: ${i("color-text-primary")}; }
  & .up-help { margin: 0; font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
  & .up-err { margin: 0; font-size: 12px; line-height: 16px; color: ${i("color-border-error")}; }
  & .up-field { display: grid; gap: ${n.stackTight+2}px; justify-items: stretch; }
  & .up-field > button { justify-self: start; }
`,Je=j.div`
  display: grid;
  & b { font-size: 14px; line-height: 20px; font-weight: 600; }
  & span { font-size: 13px; line-height: 18px; color: ${i("color-text-secondary")}; }
`;function Ys(s,a,d,u){const l=u.trim().toLowerCase();if(l)return s.find(b=>b.id!==a&&(d==="email"?b.email.toLowerCase()===l:!!b.phone&&Xt(b.phone,l)))}function gt({mode:s,onClose:a,onOpenUser:d,onDirtyChange:u}){const l=Ns(),b=he(),{users:x,roles:R,addUser:N,updateUser:A}=oe(),c=s.kind==="view"?x.find(f=>f.id===s.userId):void 0,v=s.kind==="create",[k,z]=h.useState(v||s.kind==="view"&&!!s.edit),D=as(f=>f.fleetId),G=Le(),F={name:"",email:"",phone:"",fleet:"NSW",access:{kind:"fleets",fleetIds:[D]},roleId:void 0},T=f=>f?{name:f.name,email:f.email,phone:f.phone??"",fleet:f.fleet,access:f.access,roleId:f.roleIds[0]}:F,[g,M]=h.useState(()=>T(c)),[$,t]=h.useState({}),[m,C]=h.useState({}),[L,w]=h.useState(!1),P=h.useRef(!1),S=T(c),E=k&&(g.name!==S.name||g.email!==S.email||g.phone!==S.phone||g.fleet!==S.fleet||JSON.stringify(g.access)!==JSON.stringify(S.access)||g.roleId!==S.roleId);if(h.useEffect(()=>{u==null||u(E)},[E,u]),h.useEffect(()=>()=>u==null?void 0:u(!1),[u]),s.kind==="view"&&!c)return null;const o=R.filter(f=>f.isActive||f.id===g.roleId),O=f=>R.find(I=>I.id===f),V=!!c&&!Ge(c),W=(f,I)=>M(X=>({...X,[f]:I})),K=f=>f.trim().split(/\s+/).filter(Boolean).length<1?"Enter the person's name, first and last.":void 0,me=f=>{if(!Ni.test(f.trim()))return"Enter an email like name@example.invalid.";const I=Ys(x,c==null?void 0:c.id,"email",f);return C(X=>({...X,email:I})),I?`That email is already used by ${I.name}. Use another email, or open ${I.name}.`:void 0},ge=f=>{if(!f.trim()){C(se=>({...se,phone:void 0}));return}const I=Jt(f);if(I)return C(se=>({...se,phone:void 0})),I;const X=Ys(x,c==null?void 0:c.id,"phone",f);return C(se=>({...se,phone:X})),X?`That mobile is already used by ${X.name}. Use another number, or open ${X.name}.`:void 0},ie=()=>({name:K(g.name),email:me(g.email),phone:ge(g.phone),access:xn(g.access,G),role:g.roleId===void 0?"Choose a role. You can change it later.":void 0}),ae=f=>Object.fromEntries(Object.entries(f).filter(([,I])=>I)),J=()=>{if(P.current)return;const f=ae(ie());t(f),!Object.keys(f).length&&(P.current=!0,w(!0),window.setTimeout(()=>{var fe;const I=ae(ie());if(P.current=!1,w(!1),Object.keys(I).length){t(I);return}const X=((fe=O(g.roleId))==null?void 0:fe.name)??"a role",se={name:g.name.trim(),email:g.email.trim(),phone:Zt(g.phone)||void 0,fleet:g.fleet,access:g.access};if(v){const le=N({...se,roleIds:g.roleId!==void 0?[g.roleId]:[],enabled:!0});b.done(`${se.name} added to Users as ${X}. They get a sign-in email.`),d(le)}else if(c){const le=V||g.roleId===void 0?c.roleIds:[g.roleId,...c.roleIds.slice(1).filter(Re=>Re!==g.roleId)];A(c.id,{...se,roleIds:le}),b.done(`${se.name} saved on Users.`),z(!1)}t({})},Ii))},Ie=()=>{if(v){a();return}M(T(c)),t({}),C({}),z(!1)},Z=f=>{const I=m[f],X=$[f]??void 0;return!I||X&&!X.includes(I.name)?null:e.jsxs(q,{kind:"quiet",onClick:()=>d(I.id),"data-testid":`open-${f}-holder`,children:["Open ",I.name]})},Y=O(c==null?void 0:c.roleIds[0]),ee=((c==null?void 0:c.roleIds.slice(1))??[]).map(f=>{var I;return(I=O(f))==null?void 0:I.name}).filter(Boolean);return e.jsx(Ht,{open:!0,onClose:a,testId:"user-panel",eyebrow:v?"New user":"User",title:v?"Add User":c.name,facts:v?"Every field says its rule. Nothing is saved until you add the person.":`${c.fleet} · ${c.enabled?"Can sign in":"Sign-in off"}`,onEdit:v?void 0:()=>z(!0),editing:k,onCancel:Ie,onSave:J,saving:L,saveLabel:v?"Add User":"Save",footer:v||k?void 0:e.jsxs(e.Fragment,{children:[Y&&e.jsx(q,{onClick:()=>l(`/permissions/roles/${Y.id}`),children:"Open In Roles & Groups"}),e.jsx(q,{onClick:()=>{const f=c.enabled;A(c.id,{enabled:!f}),b.done(f?`${c.name} can no longer sign in.`:`${c.name} can sign in again.`,{undo:()=>A(c.id,{enabled:f})})},children:c.enabled?"Turn Off Sign-in":"Turn On Sign-in"})]}),children:!k&&c?e.jsxs(e.Fragment,{children:[e.jsxs(ms,{"data-testid":"user-panel-role",children:[e.jsx("h4",{children:"Role"}),Y?e.jsxs(Je,{children:[e.jsx("b",{children:Y.name}),e.jsx("span",{children:Y.description})]}):e.jsx(Je,{children:e.jsx("span",{children:"No role yet. Press Edit to give one."})}),ee.length>0&&e.jsx(Je,{children:e.jsxs("span",{children:["Also holds ",ee.join(", "),"."]})})]}),e.jsx(ms,{children:e.jsx(Ks,{scope:c.access})}),e.jsxs(ms,{children:[e.jsx("h4",{children:"Contact"}),e.jsx(Kt,{columns:2,items:[{label:"Email",value:c.email},{label:"Mobile",value:c.phone&&Yt(c.phone)}]})]})]}):e.jsxs(Ri,{"data-testid":"user-form",children:[c&&e.jsx(Qe,{name:c.name,sub:c.email}),e.jsx(pe,{label:"Name",value:g.name,onChange:f=>W("name",f),helper:"First and last name, as your team knows them.",validate:K,error:$.name,testId:"user-name",autoFocus:v}),e.jsxs("div",{className:"up-field",children:[e.jsx(pe,{label:"Email",type:"email",value:g.email,onChange:f=>{W("email",f),t(I=>({...I,email:void 0}))},helper:"Use a work email. It must not already be in use.",validate:me,error:$.email,testId:"user-email"}),Z("email")]}),e.jsxs("div",{className:"up-field",children:[e.jsx(Vt,{label:"Mobile (optional)",value:g.phone,onChange:f=>{W("phone",f),t(I=>({...I,phone:void 0}))},helper:"It must not already be in use.",validate:ge,error:$.phone,testId:"user-phone"}),Z("phone")]}),e.jsxs("div",{className:"up-field",children:[e.jsx("span",{className:"up-label",id:"up-fleet",children:"Region"}),V?e.jsx("span",{children:g.fleet}):e.jsx(os,{label:"Region",size:"md",value:g.fleet,onChange:f=>W("fleet",f),options:Si.map(f=>({value:f,label:f})),"data-testid":"user-fleet"})]}),e.jsxs("div",{className:"up-field",children:[e.jsx("span",{className:"up-label",children:"Location access"}),V?e.jsx(Ks,{scope:g.access}):e.jsx(Ci,{value:g.access,onChange:f=>{W("access",f),t(I=>({...I,access:void 0}))}}),$.access&&e.jsx("p",{role:"alert",children:$.access})]}),e.jsxs("div",{className:"up-field","data-testid":"user-role-field",children:[e.jsx("span",{className:"up-label",children:"Role"}),V?e.jsxs(e.Fragment,{children:[e.jsx(Je,{children:e.jsx("b",{children:(Y==null?void 0:Y.name)??"No role"})}),e.jsxs(Te,{"data-testid":"role-refusal",children:[e.jsx("span",{className:"rf-why",children:We(c)}),"Their other details can still change here."]})]}):e.jsxs(e.Fragment,{children:[e.jsx("p",{className:"up-help",children:"One role each. It decides what they can see and do."}),e.jsx(Rs,{label:"Role",columns:2,value:g.roleId===void 0?void 0:String(g.roleId),onChange:f=>{W("roleId",Number(f)),t(I=>({...I,role:void 0}))},options:o.map(f=>({value:String(f.id),title:f.name,line:f.description||void 0,disabled:!f.isActive})),testId:"user-roles"}),$.role&&e.jsx("p",{className:"up-err",role:"alert",children:$.role}),ee.length>0&&e.jsxs("p",{className:"up-help",children:["They also hold ",ee.join(", "),". Change those from each role."]})]})]})]})})}function ft(s){const[a,d]=h.useState(null),u=h.useRef(!1),l=h.useCallback(A=>{u.current=A},[]),b=A=>{if(!u.current){A();return}As(s,{title:"Leave without saving?",body:"Your changes to this person are not saved.",primaryLabel:"Discard Changes",dismissLabel:"Keep Editing",onConfirm:()=>{u.current=!1,A()}})},x=A=>b(()=>d(A)),R=()=>b(()=>d(null)),N=a?a.kind==="create"?"new":`u${a.userId}${a.edit?"e":""}`:"";return{mode:a,key:N,open:x,close:R,openedId:(a==null?void 0:a.kind)==="view"?a.userId:void 0,props:{mode:a,onClose:R,onOpenUser:A=>{u.current=!1,d({kind:"view",userId:A})},onDirtyChange:l}}}const Xe=Fe.length,Ai=ue.length,zi="QLD roles are managed by the QLD admin.",Gi=(s,a)=>{if(!s.templateId)return;const d=vs.find(l=>l.id===s.templateId)??a.find(l=>l.id===s.templateId);if(!d)return fn[s.templateId];const u=new Set(s.codes);return u.size===d.codes.length&&d.codes.every(l=>u.has(l))?void 0:d.name},Ti=j.div`
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: ${n.sectionGap}px;
  flex: 1 1 auto;
  min-height: 0;
  @media (max-width: 1279px) { grid-template-columns: 240px minmax(0, 1fr); }
`,Ei=j(ds)`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  & .head { display: grid; gap: ${n.inlineGap}px; padding: ${n.textActionGap}px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; }
  & .head [data-search-field] { width: 100%; }
  & .opts { display: flex; align-items: center; justify-content: space-between; gap: ${n.inlineGap}px; white-space: nowrap; }
  & .list { overflow: auto; flex: 1 1 auto; padding: ${n.stackTight}px 0 ${n.textActionGap}px; }
`,Li=j.div`
  display: flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0;
  margin: ${n.inlineGap}px ${n.inlineGap}px ${n.inlineGap}px; padding: 0 ${n.inlineGap}px;
  & [data-disclosure] { min-width: 0; }
  & .n { margin-left: auto; }
`,Pi=j.div`
  ${tt}
  display: flex; align-items: center; gap: ${n.inlineGap}px;
  margin: 2px ${n.inlineGap}px; padding: ${n.inlineGap}px ${n.stackTight}px ${n.inlineGap}px ${n.textActionGap}px;
  border-radius: ${H.control}px;
  cursor: pointer;
  background: ${({$on:s})=>s?i("color-fill-selected"):"transparent"};
  color: ${({$inactive:s})=>s?i("color-text-secondary"):i("color-text-primary")};
  &[aria-current='true'] .nm b { color: ${i("color-action-text")}; }
  &:hover { background: ${({$on:s})=>s?i("color-fill-selected"):i("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: 2px; }
  & .nm { flex: 1; min-width: 0; display: grid; gap: ${n.stackTight}px; }
  & .nm b { font-size: 14px; line-height: 20px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  & .meta { display: flex; align-items: center; gap: 6px; min-width: 0; white-space: nowrap; overflow: hidden; }
  /* At 240 wide the avatars carry the count; the words go. */
  @media (max-width: 1279px) { & .meta [data-testid='people-count'] .n { display: none; } }
`,Mi=j.div`
  position: relative; display: flex; gap: ${n.sectionGap}px; min-width: 0; min-height: 0;
`,Oi=j(ds)`
  flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden;
  & > .top { flex: none; display: grid; gap: ${n.inlineGap}px; padding: ${n.cardPadding+4}px ${n.cardPadding+8}px ${n.cardPadding}px; }
  & .title-row { display: flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; }
  & .title-row h2 { margin: 0; flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 20px; line-height: 22px; }
  & .title-row .spring { flex: 1 1 auto; }
  & .title-row .acts { flex: none; display: flex; align-items: center; gap: ${n.buttonGap}px; white-space: nowrap; }
  & .title-row .qld { font-size: 13px; line-height: 18px; color: ${i("color-text-secondary")}; }
  & .facts { margin: 0; font-size: 14px; line-height: 20px; color: ${i("color-text-secondary")}; }
  & .tabs { flex: none; display: flex; align-items: center; gap: ${n.toolbarGap}px; padding: 0 ${n.cardPadding+8}px ${n.textActionGap}px; box-shadow: inset 0 -1px 0 ${i("color-border-subtle")}; white-space: nowrap; }
  & .tabs .spring { flex: 1 1 auto; }
  & > .body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: ${n.cardPadding}px ${n.cardPadding+8}px ${n.cardPadding+8}px; display: flex; flex-direction: column; gap: ${n.cardPadding}px; }
  & > .body > [data-panel-footer] { position: sticky; bottom: -${n.cardPadding+8}px; margin: 0 -${n.cardPadding+8}px -${n.cardPadding+8}px; }
`,Di=j.ul`
  list-style: none; margin: 0; padding: 0; display: grid;
  & li {
    display: grid; grid-template-columns: minmax(0, 1fr) 56px 96px 28px; align-items: center; gap: ${n.textActionGap}px;
    min-height: 52px; padding: 0 ${n.inlineGap}px; border-radius: ${H.control}px; cursor: pointer;
    box-shadow: inset 0 -1px 0 ${i("color-border-subtle")};
  }
  & li:hover { background: ${i("color-fill-hover")}; }
  & li[aria-current='true'] { background: ${i("color-fill-selected")}; }
  & li:focus-visible { outline: 2px solid ${i("color-focus")}; outline-offset: -2px; }
  & li .fl { font-size: 14px; color: ${i("color-text-secondary")}; }
`,Ui=j.span`
  display: inline-flex; align-items: center; gap: ${n.textActionGap}px; white-space: nowrap;
  & .meter { width: 160px; }
  & .changes { font-size: 12px; line-height: 16px; color: ${i("color-text-secondary")}; }
`,Fi=j.p`
  margin: 0; padding: ${n.textActionGap}px ${n.cardPadding}px; border-radius: ${H.control}px;
  background: ${i("color-bg-canvas")}; font-size: 14px; line-height: 20px; color: ${i("color-text-primary")};
`;function Vs(){const{roleId:s}=en(),[a]=nt(),d=Ns(),{modal:u}=Is.useApp(),l=he(),{groups:b,roles:x,users:R,savedTemplates:N,setRoleCodes:A,setRoleActive:c,updateRole:v,duplicateRole:k,deleteRole:z,removeUserFromRole:D,restoreUsers:G}=oe(),F=h.useMemo(()=>x.some(r=>r.groupId===je)?[...b,{id:je,name:"Ungrouped",order:999,isSystem:!1}]:b,[b,x]),T=ft(u),g=Le(),M=as(r=>r.fleetId),$=R.filter(r=>un(r.access,M,g)),[t,m]=h.useState(""),[C,L]=h.useState(!0),[w,P]=h.useState(new Set),[S,E]=h.useState("people"),[o,O]=h.useState(null),[V,W]=h.useState(!1),[K,me]=h.useState(null),[ge,ie]=h.useState(""),[ae,J]=h.useState(),[Ie,Z]=h.useState(!1),[Y,ee]=h.useState(null),[f,I]=h.useState(""),[X,se]=h.useState(""),[fe,le]=h.useState(je),[Re,be]=h.useState(!1),[He,ve]=h.useState(null),[Ae,Pe]=h.useState("loading"),[Me,ps]=h.useState(0),y=x.find(r=>String(r.id)===s)??x[0];h.useEffect(()=>{Pe("loading");const r=window.setTimeout(()=>Pe(a.get("members")==="fail"&&Me===0?"failed":"ready"),300);return()=>window.clearTimeout(r)},[y==null?void 0:y.id,Me,a]);const ye=t.trim().toLowerCase(),Ke=x.filter(r=>{var U;return(C||r.isActive)&&(!ye||r.name.toLowerCase().includes(ye)||((U=F.find(Q=>Q.id===r.groupId))==null?void 0:U.name.toLowerCase().includes(ye)))}),ke=h.useMemo(()=>o??new Set(((y==null?void 0:y.codes)??[]).filter($e)),[o,y]),we=$.filter(r=>y&&r.roleIds.includes(y.id)),Oe=h.useMemo(()=>{const r=sn(ue.map(Q=>({code:Q.code,name:Q.name,permissions:Q.groups.flatMap(B=>B.permissions.map(re=>({kind:re.type,on:ke.has(re.code),sensitive:zs(re.name,re.type)})))}))),U=r.cannot.map(Q=>{if(typeof Q.text!="string")return Q;const B=Q.text.replace(/\.$/,""),re=/^Open /.test(B)?`Can't open: ${B.slice(5).replace(/ and /g,", ")}.`:`Can't ${B.charAt(0).toLowerCase()}${B.slice(1)}.`;return{...Q,text:re}});return{can:r.can.map(Q=>({...Q,sensitive:!1})),cannot:U}},[ke]),p=r=>ct(r,R),_=!!y&&p(y),te=!!y&&!y.isSystem&&y.isActive&&!_,de=V||!!o,Ye=o&&y?[...o].filter(r=>!y.codes.includes(r)):[],Ve=o&&y?y.codes.filter(r=>$e(r)&&!o.has(r)):[],Gs=r=>{var U;return((U=F.find(Q=>Q.id===r))==null?void 0:U.name)??"Ungrouped"},Ts=r=>{const U=()=>{O(null),W(!1),d(`/permissions/roles/${r.id}`)};o?As(u,{title:"Discard permission changes?",body:`Your changes to ${y.name} are not saved.`,primaryLabel:"Discard Changes",dismissLabel:"Keep Editing",onConfirm:U}):U()},bt=()=>{if(!o||!y)return;if(!Ye.length&&!Ve.length){O(null);return}const r=y.codes;A(y.id,[...o]),l.done(`${y.name} saved · ${Ye.length} added, ${Ve.length} removed from this role.`,{undo:()=>A(y.id,r)}),O(null)},wt=r=>{const U=r.isActive;c(r.id,!U),l.done(U?`${r.name} is off. Its people keep it without its permissions.`:`${r.name} is on again.`,{undo:()=>c(r.id,U)})},$t=r=>{const U=R.find(B=>B.id===r);if(!U||!y)return;const Q=R;D(r,y.id),l.done(`${U.name} no longer has ${y.name}.`,{undo:()=>G(Q)})},Es=r=>[...r.isSystem||p(r)?[]:[{key:"edit",label:"Edit Name and Group",icon:e.jsx(ns,{}),onClick:()=>{ee(r),I(r.name),se(r.description),le(r.groupId)},disabledReason:r.isActive?void 0:"Turn the role on to change it."}],{key:"dup",label:"Duplicate Role",onClick:()=>{const U=k(r.id);l.done(`${r.name} copied as a new role. Its people stay on ${r.name}.`),d(`/permissions/roles/${U}`)}},{key:"tpl",label:"Save As Template",onClick:()=>ve(r)},...r.isSystem||p(r)?[]:[{key:"act",label:r.isActive?"Turn Role Off":"Turn Role On",onClick:()=>wt(r)},{key:"del",label:"Delete Role",danger:!0,onClick:()=>{me(r),ie(""),J(void 0)}}]],ze=K?ys(R,K.id):0,jt=!!Y&&x.some(r=>r.id!==Y.id&&r.name.trim().toLowerCase()===f.trim().toLowerCase()),Ls=f.trim()?jt?"Another role already has this name. Pick a different one.":void 0:"Give the role a name.",Ps=y?Gi(y,N):void 0,Ze=y&&!y.isActive?"Turn the role on first. Its people keep it but lose its permissions while it is off.":void 0,vt=S==="permissions"||Ae==="ready"&&we.length>0;return e.jsxs(ls,{"data-testid":"roles-page",children:[e.jsx(rs,{eyebrow:"Who can do what",title:"Roles & Groups",line:"A role is a set of permissions. Pick one to see who has it and what it allows.",action:e.jsxs(e.Fragment,{children:[e.jsx(q,{onClick:()=>Z(!0),"data-testid":"manage-groups-open",children:"Manage Groups"}),e.jsx(q,{onClick:()=>d("/permissions/matrix"),"data-testid":"matrix-open",children:"Permission Matrix"}),e.jsx(q,{onClick:()=>d("/permissions/roles/create/?mode=assign"),"data-testid":"assign-role-open",children:"Assign Role"}),e.jsx(Be,{id:"pm:roles-header",n:1,children:e.jsx(q,{icon:e.jsx(De,{}),onClick:()=>d("/permissions/roles/create"),"data-testid":"create-role-open",children:"New Role"})})]})}),e.jsxs(Ti,{children:[e.jsxs(Ei,{"data-testid":"role-list",children:[e.jsxs("div",{className:"head",children:[e.jsx(Ee,{value:t,onChange:m,placeholder:"Search roles or groups",testId:"roles-search"}),e.jsx("div",{className:"opts",children:e.jsx(lt,{checked:C,onChange:L,testId:"show-inactive",children:"Show inactive"})})]}),e.jsxs("div",{className:"list",children:[Ke.length===0&&e.jsx(Ue,{compact:!0,title:"No roles match",body:"Try another name or group.",action:e.jsx(q,{onClick:()=>m(""),children:"Clear Search"})}),F.map(r=>{const U=Ke.filter(B=>B.groupId===r.id);if((ye||!C)&&!U.length)return null;const Q=!w.has(r.id);return e.jsxs("div",{children:[e.jsxs(Li,{children:[e.jsx(tn,{expanded:Q,onToggle:()=>P(B=>{const re=new Set(B);return Q?re.add(r.id):re.delete(r.id),re}),"data-testid":`group-head-${r.id}`,children:r.name}),e.jsx(nn,{className:"n",count:U.length,showZero:!0,label:"roles"})]}),Q&&U.map(B=>{const re=$.filter(xe=>xe.roleIds.includes(B.id)).map(xe=>xe.name);return e.jsxs(Pi,{$on:B.id===(y==null?void 0:y.id),$inactive:!B.isActive,onClick:()=>Ts(B),tabIndex:0,role:"button","aria-current":B.id===(y==null?void 0:y.id)?"true":void 0,onKeyDown:xe=>{xe.target===xe.currentTarget&&(xe.key==="Enter"||xe.key===" ")&&(xe.preventDefault(),Ts(B))},"data-testid":`role-row-${B.id}`,children:[e.jsxs("span",{className:"nm",children:[e.jsx("b",{children:B.name}),e.jsxs("span",{className:"meta",children:[e.jsx(An,{names:re}),B.isSystem&&e.jsx(Se,{status:"Built-in",tone:"neutral",size:"sm"}),!B.isActive&&e.jsx(Se,{status:"Off",tone:"neutral",size:"sm"})]})]}),e.jsx(es,{size:"sm",variant:"quiet",label:`Actions for ${B.name}`,items:Es(B),testId:`role-menu-${B.id}`})]},B.id)})]},r.id)})]})]}),y&&e.jsxs(Mi,{children:[e.jsxs(Oi,{"data-testid":"role-detail","aria-label":y.name,children:[e.jsxs("div",{className:"top",children:[e.jsx(an,{children:Gs(y.groupId)}),e.jsxs("div",{className:"title-row",children:[e.jsx("h2",{"data-display":!0,children:y.name}),e.jsx(Se,{status:y.isActive?"Active":"Off",tone:y.isActive?"info":"neutral",size:"sm","data-testid":"role-status"}),y.isSystem&&e.jsx(Se,{status:"Built-in",tone:"neutral",size:"sm"}),e.jsx("span",{className:"spring"}),e.jsxs("span",{className:"acts",children:[_&&e.jsx("span",{className:"qld","data-testid":"qld-role-line",children:zi}),vt&&!_&&!Ze&&e.jsx(q,{kind:o?"secondary":"primary",icon:e.jsx(De,{}),onClick:()=>be(!0),"data-testid":"add-people",children:"Add People"}),!_&&e.jsx(es,{size:"md",label:`More actions for ${y.name}`,items:Es(y),testId:"role-header-menu"})]})]}),e.jsx(Be,{id:"pm:role-facts",n:2,block:!0,children:e.jsx("p",{className:"facts","data-testid":"role-facts",children:[y.description||"No description yet",`${we.length} ${we.length===1?"person":"people"} in this fleet`,`${ke.size} of ${Xe} permissions`,`${gn(ke).length} of ${Ai} areas`,Ps&&`Started from the ${Ps} template`].filter(Boolean).join(" · ")})}),Ze&&e.jsx(Te,{"data-testid":"role-off-note",children:e.jsxs("span",{children:["Its people keep it but lose its permissions.",_?"":" Turn it on from its ⋮ menu to give it to anyone."]})})]}),e.jsxs("div",{className:"tabs",children:[e.jsx(os,{label:"Role details",size:"md",value:S,onChange:r=>{o&&r!=="permissions"||E(r)},options:[{value:"people",label:"People",testId:"tab-people"},{value:"permissions",label:"Permissions",testId:"tab-permissions"}],"data-testid":"role-tabs"}),e.jsx("span",{className:"spring"}),S==="permissions"&&!o&&(de?e.jsx(q,{icon:e.jsx(jn,{}),onClick:()=>W(!1),"data-testid":"hide-all-permissions",children:"Hide List"}):e.jsx(q,{icon:e.jsx(on,{}),onClick:()=>W(!0),"data-testid":"show-all-permissions",children:"Show List"})),S==="permissions"&&te&&!o&&e.jsx(q,{icon:e.jsx(ns,{}),onClick:()=>{O(new Set(y.codes.filter($e))),W(!0)},"data-testid":"edit-permissions",children:"Edit Permissions"})]}),e.jsx("div",{className:"body",children:S==="people"?Ae==="loading"?e.jsx(ln,{rows:3,testId:"members-loading"}):Ae==="failed"?e.jsx(Ue,{compact:!0,title:"Members didn't load",body:"The role above is fine. Its people list did not arrive this time.",action:e.jsx(q,{onClick:()=>ps(r=>r+1),"data-testid":"members-retry",children:"Try Again"})}):we.length===0?e.jsx(Ue,{art:"permission",title:"No one in this fleet has this role yet",body:Ze?void 0:"Add the people who should work with these permissions.",action:Ze||_?void 0:e.jsx(q,{kind:"primary",icon:e.jsx(De,{}),onClick:()=>be(!0),"data-testid":"add-people-empty",children:"Add People"})}):e.jsx(Di,{"data-testid":"role-members","aria-label":`People with ${y.name}`,children:we.map(r=>{const U=Ge(r);return e.jsxs("li",{tabIndex:0,"aria-current":T.openedId===r.id?"true":void 0,onClick:()=>T.open({kind:"view",userId:r.id}),onKeyDown:Q=>{Q.key==="Enter"&&Q.target===Q.currentTarget&&T.open({kind:"view",userId:r.id})},"data-testid":`member-${r.id}`,children:[e.jsx(Qe,{name:r.name,sub:r.email}),e.jsx("span",{className:"fl",children:r.fleet}),e.jsx(Se,{status:r.enabled?"Active":"Inactive",size:"sm"}),e.jsx(es,{size:"sm",variant:"quiet",label:`Actions for ${r.name}`,testId:`member-menu-${r.id}`,items:[{key:"open",label:"Open Person",onClick:()=>T.open({kind:"view",userId:r.id})},{key:"remove",label:`Remove From ${y.name}`,danger:!0,onClick:()=>$t(r.id),disabledReason:U?void 0:We(r)}]})]},r.id)})}):e.jsxs(e.Fragment,{children:[y.isSystem&&e.jsx(Fi,{children:"A built-in role. You can give it to people, copy it or save it as a template, but its permissions stay as they are."}),!de&&e.jsx(rn,{role:y.name,can:Oe.can,cannot:Oe.cannot}),de&&e.jsx(ut,{selected:ke,editable:!!o,onChange:O,toolbarExtra:o?e.jsx(mt,{size:"md",on:o.size,total:Xe,label:"Select every permission",onAll:()=>O(new Set(Fe)),onNone:()=>O(new Set),testId:"grid-all-none"}):null}),o&&e.jsx(ot,{testId:"edit-bar",start:e.jsxs(Ui,{children:[e.jsx(rt,{className:"meter",value:o.size,max:Xe,label:`${o.size} of ${Xe} permissions on`}),e.jsx("span",{className:"changes",children:o.size===0?"Turn on at least one permission":Ye.length+Ve.length===0?"No changes yet":`${Ye.length} added · ${Ve.length} removed`})]}),actions:[{key:"discard",label:"Discard",onClick:()=>O(null),collapse:"never"},{key:"save",label:"Save",kind:"primary",onClick:bt,testId:"save-permissions",disabled:o.size===0}]})]})},`${y.id}-${S}`)]}),T.mode&&e.jsx(gt,{...T.props},T.key)]})]}),Re&&y&&e.jsx(fi,{role:y,onClose:()=>be(!1)},M),He&&e.jsx(Qn,{role:He,onClose:()=>ve(null)}),e.jsx(Ne,{open:!!K,tone:"danger",title:`Delete ${(K==null?void 0:K.name)??"role"}?`,lead:ze?`${ze} ${ze===1?"person has":"people have"} this role. Move them to another role so nobody loses access. This cannot be undone.`:"No one has this role. This cannot be undone.",onRequestClose:()=>me(null),dismiss:{label:"Cancel",onClick:()=>me(null)},primary:{label:ae!==void 0?"Move People and Delete":"Delete Role",danger:!0,disabled:ge.trim().toUpperCase()!=="DELETE",testId:"confirm-delete-role",onClick:()=>{var r;if(K){const U=(r=x.find(Q=>Q.id===ae))==null?void 0:r.name;z(K.id,ae),l.done(U?`${K.name} deleted. ${ze} ${ze===1?"person is":"people are"} now on ${U}.`:`${K.name} deleted from Roles & Groups.`),d("/permissions/roles")}me(null)}},"data-testid":"delete-role-dialog",children:e.jsxs("div",{style:{display:"grid",gap:n.formRowGap},children:[ze>0&&e.jsx(qe,{label:"Move its people to (optional)",children:e.jsx(cs,{roles:x,value:ae,onChange:J,exclude:K?[K.id]:[],allowClear:!0,placeholder:"Choose a role","data-testid":"delete-reassign-to"})}),e.jsx(pe,{label:'Type "DELETE" to confirm',value:ge,onChange:ie,placeholder:"DELETE",helper:"This stops a delete by accident.",size:"lg",testId:"delete-type"})]})}),e.jsx(Ne,{open:!!Y,size:"md",title:`Edit ${(Y==null?void 0:Y.name)??"role"}`,onRequestClose:()=>ee(null),dismiss:{label:"Cancel",onClick:()=>ee(null)},primary:{label:"Save",disabled:!!Ls,testId:"edit-role-save",onClick:()=>{Y&&(v(Y.id,{name:f.trim(),description:X.trim(),groupId:fe}),l.done(`${f.trim()} saved in ${Gs(fe)}.`)),ee(null)}},"data-testid":"edit-role-dialog",children:e.jsxs("div",{style:{display:"grid",gap:n.formRowGap},children:[e.jsx(pe,{label:"Role name",value:f,onChange:I,helper:"A name people recognise. Each role has its own.",error:f!==(Y==null?void 0:Y.name)?Ls:void 0,size:"lg"}),e.jsx(pe,{label:"Description (optional)",value:X,onChange:se,helper:"One line on what this role is for.",size:"lg"}),e.jsx(qe,{label:"Group",children:e.jsx(Ss,{value:fe,onChange:r=>le(r),options:[...b.filter(r=>!r.isSystem),{id:je,name:"Ungrouped"}].map(r=>({value:r.id,label:r.name}))})})]})}),Ie&&e.jsx(vi,{open:!0,onClose:()=>Z(!1)})]})}const Zs=j.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: ${n.toolbarGap}px;
  min-width: 0;
  min-height: 48px;
  white-space: nowrap;
  & .spring { flex: 1 1 auto; }
  &[data-selection='true'] {
    padding: 0 ${n.textActionGap}px 0 ${n.cardPadding}px;
    background: ${i("color-bg-surface")};
    border-radius: ${H.container}px;
    box-shadow: ${i("shadow-card")};
  }
  & .sel-n { font-size: 14px; line-height: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
  & ${Te} { flex: 0 1 auto; min-width: 0; overflow: hidden; flex-wrap: nowrap; }
  & ${Te} > span { overflow: hidden; text-overflow: ellipsis; }
`,Bi=j.div`
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  gap: ${n.sectionGap}px;
  & > [data-data-table] { flex: 1 1 auto; min-width: 0; }
`,qi=j.span`
  display: inline-flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; max-width: 100%; height: 28px;
  & .anticon { color: ${i("color-icon")}; font-size: 14px; }
  & .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`,Wi=j.span`
  flex: none; font-size: 12px; line-height: 16px; font-weight: 600; color: ${i("color-text-secondary")}; font-variant-numeric: tabular-nums;
`,Js=j.span`
  display: flex; align-items: center; gap: ${n.inlineGap}px; min-width: 0; width: 100%;
  & .ant-select { flex: 1 1 auto; min-width: 0; }
`,_i=j.ul`
  list-style: none; margin: 0; padding: ${n.textActionGap}px ${n.cardPadding}px; display: grid; gap: ${n.stackTight}px;
  border-radius: ${H.container}px; background: ${i("color-bg-canvas")};
  & li { display: flex; align-items: baseline; gap: ${n.inlineGap}px; font-size: 14px; line-height: 20px; }
  & li .nm { flex: 1 1 auto; min-width: 0; font-weight: 600; }
  & li .fig { font-variant-numeric: tabular-nums; color: ${i("color-text-secondary")}; }
  & li .fig b { color: ${i("color-text-primary")}; }
`;function Qi({ids:s,onClose:a,onDone:d}){const u=he(),{users:l,roles:b,setMainRole:x,restoreUsers:R}=oe(),[N,A]=h.useState(),c=l.filter(g=>s.includes(g.id)),v=c.filter(Ge),k=c.filter(g=>!Ge(g)),z=N===void 0?l:l.map(g=>v.some(M=>M.id===g.id)?{...g,roleIds:[N,...g.roleIds.slice(1).filter(M=>M!==N)]}:g),D=N===void 0?[]:[...new Set([N,...v.map(ks)].filter(g=>g!==void 0))],G=g=>{var M;return((M=b.find($=>$.id===g))==null?void 0:M.name)??"No role"},F=[...new Set(k.map(g=>g.fleet))],T=()=>{if(N===void 0||v.length===0)return;const g=l;x(v.map(M=>M.id),N),u.done(`${v.length} ${v.length===1?"person is":"people are"} now ${G(N)} on Users.`,{undo:()=>R(g)}),d()};return e.jsx(Ne,{open:!0,size:"md",title:`Change role for ${c.length} ${c.length===1?"person":"people"}`,lead:"Their main role changes at once. Any other role they hold stays.",onRequestClose:a,dismiss:{label:"Cancel",onClick:a},primary:{label:v.length?`Change Role for ${v.length}`:"Change Role",disabled:N===void 0||v.length===0,onClick:T,testId:"bulk-role-apply"},hint:N===void 0?"Choose the new role first.":void 0,"data-testid":"bulk-role-dialog",children:e.jsxs("div",{style:{display:"grid",gap:n.formRowGap},children:[e.jsx(qe,{label:"New role",children:e.jsx(cs,{roles:b,value:N,onChange:A,placeholder:"Choose a role","data-testid":"bulk-role-to"})}),D.length>0&&e.jsx(_i,{"data-testid":"bulk-role-preview","aria-label":"People per role, before and after",children:D.map(g=>e.jsxs("li",{children:[e.jsx("span",{className:"nm",children:G(g)}),e.jsxs("span",{className:"fig",children:[ys(l,g)," → ",e.jsx("b",{children:ys(z,g)})," people"]})]},g))}),k.length>0&&e.jsxs(Te,{"data-testid":"bulk-role-refusal",children:[e.jsxs("span",{className:"rf-why",children:[k.map(g=>g.name).join(", ")," stay",k.length===1?"s":""," as ",(k.length===1,"they are"),"."]}),e.jsx("span",{children:F.map(g=>We({fleet:g})).join(" ")})]})]})})}function Hi(){const s=he(),{users:a,roles:d,updateUser:u,setMainRole:l,restoreUsers:b,userWrites:x}=oe(),{modal:R}=Is.useApp(),N=ft(R),[A,c]=h.useState("all"),[v,k]=h.useState(""),[z,D]=h.useState([]),[G,F]=h.useState(!1),[T,g]=h.useState(!0),[M]=h.useState(zn);h.useEffect(()=>{const o=window.setTimeout(()=>g(!1),350);return()=>window.clearTimeout(o)},[]);const $=v.trim().toLowerCase(),t=h.useMemo(()=>a.filter(o=>(A==="all"||o.fleet===A)&&(!$||o.name.toLowerCase().includes($)||o.email.toLowerCase().includes($))),[a,A,$]),m=o=>{var O;return(O=d.find(V=>V.id===o))==null?void 0:O.name},C=z.length>0,L=o=>o.stopPropagation(),w=(o,O)=>{if(ks(o)===O)return;const V=a;l([o.id],O),s.done(`${o.name} is now ${m(O)}.`,{undo:()=>b(V),key:`role-${o.id}`})},P=o=>{const O=ks(o),V=o.roleIds.length-1,W=V>0&&e.jsx(Us,{title:`Also holds ${o.roleIds.slice(1).map(K=>m(K)).filter(Boolean).join(", ")}`,children:e.jsxs(Wi,{tabIndex:0,"aria-label":`Also holds ${V} more`,children:["+",V]})});return Ge(o)?e.jsxs(Js,{onClick:L,onKeyDown:K=>K.stopPropagation(),children:[e.jsx(cs,{inRow:!0,roles:d,value:O,onChange:K=>w(o,K),placeholder:"Choose a role","aria-label":`Role for ${o.name}`,"data-testid":`role-picker-${o.id}`}),W]}):e.jsxs(Js,{onClick:L,children:[e.jsx(Us,{title:We(o),children:e.jsx(qi,{tabIndex:0,"aria-label":`${m(O)??"No role"}. ${We(o)}`,"data-testid":`role-locked-${o.id}`,children:e.jsx("span",{className:"nm",children:m(O)??"No role"})})}),W]})},S={all:a.length,NSW:a.filter(o=>o.fleet==="NSW").length,QLD:a.filter(o=>o.fleet==="QLD").length},E=a.filter(o=>z.includes(o.id)&&!Ge(o));return e.jsxs(ls,{"data-testid":"users-page","data-user-writes":x,children:[e.jsx(rs,{eyebrow:"Who signs in",title:"Users",line:"Give each person the role they need. Change it right in the list.",action:e.jsx(Be,{id:"pm:users-search",n:1,children:e.jsx(q,{kind:C?"secondary":"primary",icon:e.jsx(De,{}),onClick:()=>N.open({kind:"create"}),"data-testid":"add-user",children:"Add User"})})}),C?e.jsxs(Zs,{"data-selection":"true","data-testid":"users-selection-bar",children:[e.jsxs("span",{className:"sel-n",children:[z.length," selected"]}),e.jsx(q,{kind:"primary",onClick:()=>F(!0),"data-testid":"bulk-change-role",children:"Change Role"}),E.length>0&&e.jsx(Te,{children:e.jsxs("span",{children:[E.length," in QLD will stay as they are."]})}),e.jsx("span",{className:"spring"}),e.jsx(q,{kind:"quiet",onClick:()=>D([]),"data-testid":"clear-selection",children:"Clear"})]}):e.jsxs(Zs,{"data-testid":"users-toolbar",children:[e.jsx(os,{label:"Region",size:"md",value:A,onChange:c,options:[{value:"all",label:`All ${S.all}`},{value:"NSW",label:`NSW ${S.NSW}`},{value:"QLD",label:`QLD ${S.QLD}`}],"data-testid":"users-fleet"}),e.jsx(Ee,{value:v,onChange:k,placeholder:"Search name or email",testId:"users-search"}),e.jsx("span",{className:"spring"}),e.jsxs(Gn,{children:["As of ",M]})]}),e.jsxs(Bi,{children:[e.jsx(dn,{keepActions:!0,rowKey:"id",rows:t,loading:T,flexKey:"name",testId:"users-table",noun:"Users",selectedKeys:z,onSelectChange:D,openedKey:N.openedId,onRowClick:o=>N.open({kind:"view",userId:o.id}),empty:$||A!=="all"?{message:$?`No users match "${v.trim()}"`:`No users in ${A}`,line:"Check the spelling, or look in every region.",art:"search",action:e.jsx(q,{onClick:()=>{k(""),c("all")},"data-testid":"users-clear-search",children:"Clear Search"})}:{message:"No users yet",line:"Add the first person who signs in.",art:"permission"},columns:[{key:"name",title:"Name",render:o=>e.jsx(Qe,{name:o.name,sub:e.jsxs(e.Fragment,{children:[o.email.split("@")[0],"@",e.jsx("wbr",{}),o.email.split("@").slice(1).join("@")]}),wrapSub:!0})},...N.mode?[]:[{key:"fleet",title:"Region",width:80}],{key:"role",title:"Role",width:232,priority:N.mode?2:void 0,render:P},{key:"status",title:"Sign-in",kind:"status",width:112,render:o=>e.jsx(Se,{status:o.enabled?"Active":"Inactive",size:"sm","data-testid":`user-status-${o.id}`})}],rowActions:o=>[{key:"edit",label:"Edit User",onClick:()=>N.open({kind:"view",userId:o.id,edit:!0})},{key:"enable",label:o.enabled?"Turn Off Sign-in":"Turn On Sign-in",onClick:()=>{const O=o.enabled;u(o.id,{enabled:!O}),s.done(O?`${o.name} can no longer sign in.`:`${o.name} can sign in again.`,{undo:()=>u(o.id,{enabled:O})})}}]}),N.mode&&e.jsx(gt,{...N.props},N.key)]}),G&&e.jsx(Qi,{ids:z.map(Number),onClose:()=>F(!1),onDone:()=>{F(!1),D([])}})]})}function Xi(){return e.jsxs(cn,{children:[e.jsx(Ce,{index:!0,element:e.jsx(Fs,{to:"roles",replace:!0})}),e.jsx(Ce,{path:"roles",element:e.jsx(Vs,{})}),e.jsx(Ce,{path:"roles/create",element:e.jsx(ii,{})}),e.jsx(Ce,{path:"roles/:roleId",element:e.jsx(Vs,{})}),e.jsx(Ce,{path:"matrix",element:e.jsx(hi,{})}),e.jsx(Ce,{path:"users",element:e.jsx(Hi,{})}),e.jsx(Ce,{path:"*",element:e.jsx(Fs,{to:"roles",replace:!0})})]})}export{Xi as default};
