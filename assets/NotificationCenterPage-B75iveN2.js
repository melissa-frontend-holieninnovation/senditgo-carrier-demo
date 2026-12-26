import{bj as K,bk as se,aa as re,aN as le,am as de,Y as j,bl as O,r as f,b3 as W,aL as R,o as ce,j as t,C as pe,F as xe,bm as _,G as fe,bn as he,as as ue,A as k,bo as me,bp as ge,bq as ye,br as we,U as r,k as h,V as d,bs as be,aW as $e,bt as ve,bu as je,at as ke,W as Ae,bv as Ce}from"./index-CQibyZWX.js";import{a as Se,u as Ie}from"./SettingsSection-DbdIhD93.js";import{w as Oe}from"./NotificationOrderSection-D5oDT3gU.js";import"./room-D5kC0B0I.js";import"./OrderList-DC0ZkbED.js";const q={driver:"Driver",delivery:"Delivery",roster:"Roster",system:"System"},Re=["driver","delivery","roster","system"];function Ge(e,a){return e.map(o=>{var c;if(o.shiftId===void 0)return o;const n=((c=a.find(u=>u.id===o.shiftId))==null?void 0:c.name)??"a Shift",s=u=>u.split("{shift}").join(n);return{...o,title:s(o.title),text:s(o.text),reference:s(o.reference)}})}function U(e,a){const o=a.query.trim().toLowerCase();return e.filter(n=>a.fleetIds.includes(n.fleetId)).filter(n=>a.fleetId==="all"||n.fleetId===a.fleetId).filter(n=>a.category==="all"||n.category===a.category).filter(n=>a.view==="all"||!n.read).filter(n=>!o||`${n.title} ${n.text} ${n.reference}`.toLowerCase().includes(o)).sort((n,s)=>s.createdAt.localeCompare(n.createdAt))}const Y=e=>Date.parse(`${e}:00Z`)/6e4,A=(e,a)=>a.days>0&&Y(a.now)-Y(e)<a.days*24*60,V=(e,a)=>a.includes(e)?a.indexOf(e):a.length;function Ne(e,a){return[...e].sort((o,n)=>{const s=A(o.createdAt,a),c=A(n.createdAt,a);return s&&c?V(o.category,a.order)-V(n.category,a.order)||n.createdAt.localeCompare(o.createdAt):s!==c?s?-1:1:n.createdAt.localeCompare(o.createdAt)})}const Z={today:"Today",yesterday:"Yesterday",older:"Older",priority:"Priority order"};function Pe(e,a){const o=e.filter(s=>A(s.createdAt,a));if(new Set(o.map(s=>s.category)).size<2)return null;const n=e.filter(s=>!A(s.createdAt,a));return[{key:"priority",items:o},{key:"older",items:n}].filter(s=>s.items.length>0)}const C=e=>e.slice(0,10),Q=(e,a)=>C(e)===a?"today":C(e)===se(a,-1)?"yesterday":"older";function Ee(e,a){return["today","yesterday","older"].map(o=>({key:o,items:e.filter(n=>Q(n.createdAt,a)===o)})).filter(o=>o.items.length>0)}const Le=(e,a,o=!0)=>{const n=Q(e,a);return n==="today"||o&&n==="yesterday"?e.slice(11,16):K(C(e))},De=e=>`${K(C(e))}, ${e.slice(11,16)}`,Fe=e=>{const a=e.reference.trim().toLowerCase();return!!a&&!`${e.title} ${e.text}`.toLowerCase().includes(a)},Te=e=>`End of list · ${e} ${e===1?"notification":"notifications"}`,Me=12/2,ze=1440,Be=h.div`
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  gap: ${r.sectionGap}px;
`,We=h(Ce)`
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
`,_e=h.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: ${r.toolbarGap}px;
  min-height: 56px;
  padding: ${r.inlineGap}px ${r.textActionGap}px;
  box-shadow: inset 0 -1px 0 ${d("color-border-subtle")};
  white-space: nowrap;
  min-width: 0;
  & [data-search-field] { flex: 0 1 280px; min-width: 160px; }
  & .ant-select { width: 176px; flex: none; }
  @media (max-width: 1279px) { & .ant-select { width: 160px; } }
  /* A phone: the search takes its own line and the two choices share the next, so nothing leaves the card. */
  @media (max-width: 599px) {
    flex-wrap: wrap;
    & [data-search-field] { flex: 1 1 100%; }
    & .ant-select { flex: 1 1 120px; width: auto; min-width: 0; }
  }
`,qe=h.div`
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: ${r.inlineGap}px 0 ${r.textActionGap}px;
`,Ue=h.section`
  & > h2 {
    ${ke}
    margin: 0;
    padding: ${r.textActionGap}px ${r.cardPadding}px ${r.stackTight}px;
    color: ${d("color-text-secondary")};
  }
  & > ul { list-style: none; margin: 0; padding: 0 ${r.inlineGap}px; display: grid; }
`,Ye=h.button`
  all: unset;
  box-sizing: border-box;
  width: 100%;
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) auto;
  column-gap: ${r.textActionGap}px;
  align-items: ${({$compact:e})=>e?"center":"start"};
  min-height: ${({$compact:e})=>e?36:64}px;
  padding: ${({$compact:e})=>e?`0 ${r.cardPadding-r.inlineGap}px`:`${r.textActionGap}px ${r.cardPadding-r.inlineGap}px`};
  border-radius: ${Ae.control}px;
  cursor: pointer;
  background: ${({$open:e})=>e?d("color-fill-selected"):"transparent"};
  &:hover { background: ${({$open:e})=>e?d("color-fill-selected"):d("color-fill-hover")}; }
  &:focus-visible { outline: 2px solid ${d("color-focus")}; outline-offset: -2px; }
  & .nc-dot { width: 8px; height: 8px; border-radius: 50%; align-self: ${({$compact:e})=>e?"center":"start"}; margin-top: ${({$compact:e})=>e?0:Me}px; }
  & .nc-dot[data-unread] { background: ${d("color-action-text")}; }
  & .nc-main { display: grid; min-width: 0; }
  & .nc-title { font-size: 14px; line-height: 20px; font-weight: 600; color: ${d("color-text-primary")}; overflow-wrap: anywhere; }
  & .nc-title[data-read] { font-weight: 400; }
  & .nc-text { font-size: 14px; line-height: 20px; color: ${d("color-text-secondary")}; overflow-wrap: anywhere; }
  & .nc-time { font-size: 13px; line-height: 20px; color: ${d("color-text-secondary")}; font-variant-numeric: tabular-nums; white-space: nowrap; }
`,Ve=h.p`
  margin: ${r.textActionGap}px ${r.cardPadding}px 0;
  display: flex;
  align-items: center;
  gap: ${r.textActionGap}px;
  font-size: 12px;
  line-height: 16px;
  color: ${d("color-text-secondary")};
  &::before, &::after { content: ''; flex: 1 1 auto; height: 1px; background: ${d("color-border-subtle")}; }
`,Ze=h.div`
  flex: none;
  display: flex;
  min-height: 0;
  @media (max-width: ${ze-1}px) {
    position: absolute;
    z-index: ${ve.sticky+2};
    top: 0;
    right: 0;
    bottom: 0;
    width: 480px;
    & > aside { box-shadow: ${d("shadow-panel")}; }
  }
  @media (max-width: 1279px) { width: 440px; }
`,Ke=h.div`
  display: grid;
  gap: ${r.formRowGap}px;
  & > p { margin: 0; font-size: 14px; line-height: 22px; color: ${d("color-text-primary")}; }
  & > .nc-way { justify-self: start; }
`,Qe=h.span`
  display: inline-flex;
  align-items: center;
  gap: ${r.inlineGap}px;
  & [data-brand-part='demo-chip'] { font-style: normal; }
`;function Xe({list:e,compact:a,openedId:o,onOpen:n,priority:s}){const c=Pe(e,s),u=c??Ee(e,R);return t.jsx(t.Fragment,{children:u.map(p=>t.jsxs(Ue,{"aria-labelledby":`nc-${p.key}`,"data-testid":`nc-group-${p.key}`,children:[t.jsx("h2",{id:`nc-${p.key}`,children:p.key==="priority"?`${Z.priority} · ${Oe(s.days)}`:Z[p.key]}),t.jsx("ul",{children:p.items.map(l=>t.jsx("li",{children:t.jsxs(Ye,{type:"button",$compact:a,$open:l.id===o,onClick:()=>n(l.id),"aria-label":`Open notification ${l.title}`,"aria-current":l.id===o||void 0,"data-testid":`nc-row-${l.id}`,"data-unread":!l.read||void 0,children:[t.jsx("span",{className:"nc-dot","data-unread":!l.read||void 0,"aria-hidden":!0}),t.jsxs("span",{className:"nc-main",children:[t.jsxs("span",{className:"nc-title","data-read":l.read||void 0,children:[l.title,!l.read&&t.jsx(je,{children:" (unread)"})]}),!a&&t.jsx("span",{className:"nc-text",children:l.text})]}),t.jsx("span",{className:"nc-time",children:Le(l.createdAt,R,!c)})]})},l.id))})]},p.key))})}function He({list:e,compact:a,view:o,narrowed:n,openedId:s,onOpen:c,onClear:u,priority:p}){return Ie().loading?t.jsx(be,{rows:6,testId:"nc-loading"}):e.length===0?t.jsx($e,{compact:!0,title:o==="unread"&&!n?"No unread notifications":"No notifications found",body:n?"Try another word or filter.":void 0,action:n||o==="unread"?t.jsx(k,{onClick:u,"data-testid":"nc-clear",children:n?"Clear Filters":"Show All"}):void 0}):t.jsxs(t.Fragment,{children:[t.jsx(Xe,{list:e,compact:a,openedId:s,onOpen:c,priority:p}),t.jsx(Ve,{"data-testid":"nc-end",children:Te(e.length)})]})}function nt(){const e=re(),a=le(),[o,n]=de(),s=j(i=>i.world.fleets),c=j(i=>i.fleetId),u=j(i=>i.setFleet),p=j(i=>i.world.shifts),l=O(i=>i.list),g=f.useMemo(()=>Ge(l,p),[l,p]),X=O(i=>i.markRead),H=O(i=>i.markAllRead),[y,G]=f.useState("all"),[w,N]=f.useState(""),[b,P]=f.useState("all"),[$,E]=f.useState("all"),[L,J]=f.useState(!1),[D,F]=f.useState(),v=f.useMemo(()=>s.map(i=>i.id),[s]),T=W(i=>i.profile.notificationOrder),M=W(i=>i.profile.priorityWindowDays),S=f.useMemo(()=>({order:T,days:M,now:`${R}T${ce}`}),[T,M]),ee=f.useMemo(()=>Ne(U(g,{view:y,query:w,category:b,fleetId:$,fleetIds:v}),S),[g,y,w,b,$,v,S]),I=f.useMemo(()=>U(g,{view:"all",query:"",category:"all",fleetId:"all",fleetIds:v}),[g,v]),x=D?I.find(i=>i.id===D):void 0,z=I.filter(i=>!i.read),B=i=>{F(i),X(i)};f.useEffect(()=>{const i=o.get("message");if(!i)return;I.some(oe=>oe.id===i)?B(i):a.warn("Notification not found. It may have been removed or is hidden by the current filter.",{key:"nc-missing"});const m=new URLSearchParams(o);m.delete("message"),n(m,{replace:!0})},[]);const te=()=>{const i=H(z.map(m=>m.id));a.done("All notifications marked as read",{undo:i,key:"nc-read-all"})},ae=i=>{i.fleetId!==c&&s.some(m=>m.id===i.fleetId)&&u(i.fleetId),e(i.link.to)},ie=w.trim()!==""||b!=="all"||$!=="all",ne=()=>{G("all"),N(""),P("all"),E("all")};return t.jsx(Se,{eyebrow:"Settings",title:t.jsxs(Qe,{children:[t.jsx(ye,{id:"nc:center",n:1,at:"right",children:"Notifications"})," ",t.jsx(we,{})]}),line:"Messages for the Fleets you can see.",wide:!0,testId:"notification-center",action:t.jsxs(t.Fragment,{children:[z.length>0&&t.jsx(k,{icon:t.jsx(me,{}),onClick:te,"data-testid":"nc-mark-all-read",children:"Mark All Read"}),t.jsx(k,{icon:t.jsx(ge,{}),onClick:()=>e("/settings/notifications"),"data-testid":"nc-open-settings",children:"Open In Settings"})]}),children:t.jsxs(Be,{children:[t.jsxs(We,{"data-testid":"nc-list",children:[t.jsxs(_e,{role:"toolbar","aria-label":"Notifications","data-testid":"nc-toolbar",children:[t.jsx(pe,{label:"Show",size:"md",value:y,onChange:G,options:[{value:"all",label:"All",testId:"nc-view-all"},{value:"unread",label:"Unread",testId:"nc-view-unread"}],"data-testid":"nc-view"}),t.jsx(xe,{value:w,onChange:N,placeholder:"Search notifications",testId:"nc-search"}),t.jsx(_,{"aria-label":"Category",value:b,onChange:P,"data-testid":"nc-category",options:[{value:"all",label:"All categories"},...Re.map(i=>({value:i,label:q[i]}))]}),t.jsx(_,{"aria-label":"Fleet",value:$,onChange:E,"data-testid":"nc-fleet",options:[{value:"all",label:"All Fleets"},...s.map(i=>({value:i.id,label:i.name}))]}),t.jsx(fe,{checked:L,onChange:J,testId:"nc-compact",children:"Compact"})]}),t.jsx(qe,{"data-testid":"nc-scroll",children:t.jsx(He,{list:ee,compact:L,view:y,narrowed:ie,openedId:x==null?void 0:x.id,onOpen:B,onClear:ne,priority:S})})]}),x&&t.jsx(Ze,{"data-testid":"nc-panel-spot",children:t.jsx(he,{open:!0,onClose:()=>F(void 0),eyebrow:"Notification",title:x.title,testId:"nc-panel",children:t.jsxs(Ke,{children:[t.jsx("p",{"data-testid":"nc-panel-text",children:x.text}),t.jsx(ue,{columns:1,items:[{label:"Category",value:q[x.category]},...Fe(x)?[{label:"Reference",value:x.reference}]:[],{label:"Created",value:De(x.createdAt)}]}),t.jsx(k,{size:"small",className:"nc-way",onClick:()=>ae(x),"data-testid":"nc-panel-open",children:`Open In ${x.link.page}`})]})})})]})})}export{nt as NotificationCenterPage};
