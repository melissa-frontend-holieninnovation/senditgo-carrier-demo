import{aN as _,r as l,j as t,bn as M,b5 as N,dt as P,bD as T,bm as I,bF as U,du as H,aF as V,dv as O,U as y,k as d,V as f,aa as z,bR as K,bX as q,bg as W,dw as J,bY as Q,dh as X,aW as Y,cg as Z,A as ee,bc as te,B as ae,dx as $}from"./index-CQibyZWX.js";import{u as v,a as se,b as ie,P as le}from"./index-D99XEQFr.js";import{u as oe}from"./parts-BW4gf5LU.js";import"./CopyOutlined-CsBytcTV.js";const L={NSW:["Sydney","Parramatta","Blacktown","Liverpool","Penrith","Campbelltown","Wollongong","Newcastle"],VIC:["Melbourne","Geelong","Dandenong","Ballarat"],QLD:["Brisbane","Logan","Ipswich","Gold Coast"],SA:["Adelaide","Salisbury"],WA:["Perth","Fremantle","Joondalup"],TAS:["Hobart","Launceston"],ACT:["Canberra"],NT:["Darwin"]},ne=d.div`
  display: grid;
  gap: ${y.formRowGap}px;
`,re=d.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: ${y.inlineGap}px;
`,de=d.div`
  display: grid;
  gap: ${y.fieldLabelGap}px;
  & .g-label { font-size: 13px; line-height: 18px; font-weight: 600; color: ${f("color-text-primary")}; }
  & .g-error { font-size: 12px; line-height: 16px; color: ${f("color-status-danger-text")}; }
`;function ce({fleets:s,onClose:m}){const x=_(),o=v(e=>e.addFleet),[i,S]=l.useState(""),[c,F]=l.useState(""),[n,u]=l.useState("NSW"),[h,b]=l.useState(),[p,a]=l.useState([]),[k,E]=l.useState(),[g,w]=l.useState({}),[C,A]=l.useState(!1),B=()=>({name:i.trim()?s.some(e=>e.name.toLowerCase()===i.trim().toLowerCase())?`${i.trim()} is already a Fleet. Pick another name.`:void 0:"Add the Fleet’s name.",code:c.trim()?P(c,s):"Add a short code, like NSWM.",city:h?void 0:"Pick the city it’s based in.",cities:p.length?void 0:"Pick at least one city it delivers to.",billing:k?void 0:"Pick how this Fleet is billed."}),D=()=>{if(C)return;const e=B();w(e),!Object.values(e).some(Boolean)&&(A(!0),window.setTimeout(()=>{const r=O(i,s.map(j=>j.slug)),R=Math.max(100,...s.map(j=>j.id))+1,G=o({id:R,slug:r,name:i,code:c,city:h,state:n,deliveryCities:p,billing:k});x.done(`${G.name} is ready. Add its drivers and vehicles next.`),A(!1),m()},400))};return t.jsx(M,{open:!0,testId:"add-fleet-panel",eyebrow:"New Fleet",title:"Add a Fleet",editing:!0,saving:C,saveLabel:"Add Fleet",onSave:D,onCancel:m,onClose:m,children:t.jsxs(ne,{children:[t.jsx(N,{label:"Fleet name",value:i,onChange:S,error:g.name,testId:"fleet-name",validate:e=>e.trim()?void 0:"Add the Fleet’s name."}),t.jsx(N,{label:"Fleet code",value:c,onChange:e=>F(e.toUpperCase()),error:g.code,maxLength:8,testId:"fleet-code",helper:"Short and unique, like NSWM. It can’t be changed later.",validate:e=>P(e,s)}),t.jsx(T,{label:"Where it’s based",error:g.city,helper:"In Australia.",children:t.jsxs(re,{children:[t.jsx(I,{"aria-label":"State",value:n,"data-testid":"fleet-state",onChange:e=>{u(e),b(void 0),a([])},options:U.map(e=>({value:e,label:e}))}),t.jsx(I,{"aria-label":"City",value:h,placeholder:"City","data-testid":"fleet-city",onChange:e=>{b(e),w(r=>({...r,city:void 0}))},options:L[n].map(e=>({value:e,label:e}))})]})}),t.jsx(T,{label:"Cities it delivers to",error:g.cities,helper:"At least one.",children:t.jsx(H,{"aria-label":"Cities it delivers to",value:p,placeholder:"Pick cities","data-testid":"fleet-cities",showSearch:!0,onChange:e=>{a(e),w(r=>({...r,cities:void 0}))},options:L[n].map(e=>({value:e,label:e}))})}),t.jsxs(de,{children:[t.jsx("span",{className:"g-label",children:"How this Fleet is billed"}),t.jsx(V,{label:"How this Fleet is billed",value:k,columns:2,testId:"fleet-billing",onChange:e=>{E(e),w(r=>({...r,billing:void 0}))},options:[{value:"per_driver_day",title:"Per driver, per day"},{value:"per_parcel",title:"Per parcel"}]}),g.billing&&t.jsx("span",{className:"g-error",role:"alert",children:g.billing})]})]})})}const ue=d.div`
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  gap: ${y.sectionGap}px;
  & > .fl-list { flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
`,he=d.span`
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  white-space: normal;
  overflow: hidden;
`,pe=d.strong`
  @media (max-width: 599px) {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    white-space: normal;
    overflow: hidden;
  }
`,ge=d.span`
  font-weight: ${({$some:s})=>s?600:400};
  color: ${({$some:s})=>s?f("color-text-primary"):f("color-text-secondary")};
`;function we(){const s=z(),{pathname:m}=K(),x=se(),o=oe(),i=ie(),S=v(a=>a.drivers),c=v(a=>a.vans);v(a=>a.holds);const F=v(a=>a.applicants),n=q(x,"flt_add"),u=m.replace(/\/$/,"").endsWith("/fleets/new");if(u&&!n)return t.jsx(W,{to:"/fleets",replace:!0});if(i.length===1&&!u)return t.jsx(W,{to:`/fleets/${i[0].slug}/drivers`,replace:!0});const h=J(i,{drivers:S,vans:c,applicants:F}),b=[{key:"fleet",title:"Fleet",width:180,render:a=>t.jsx(pe,{children:a.fleet})},{key:"code",title:"Fleet code",kind:"id",width:120},{key:"warehouses",title:"Warehouses",render:a=>t.jsx(he,{title:a.warehouses,children:a.warehouses})},{key:"drivers",title:"Drivers",kind:"count"},{key:"vans",title:"Vehicles",kind:"count",priority:3},{key:"waiting",title:"Waiting for approval",kind:"count",render:a=>t.jsx(ge,{$some:a.waiting>0,children:a.waiting>0?a.waiting:"None"})},{key:"status",title:"Status",kind:"status",render:a=>t.jsx(ae,{status:$[a.status].label,tone:$[a.status].tone})}],p=n&&!u?t.jsx(ee,{kind:"primary",icon:t.jsx(te,{}),onClick:()=>s("/fleets/new"),"data-testid":"add-fleet",children:"Add Fleet"}):void 0;return t.jsxs(le,{"data-testid":"fleets-list-page","data-viewer":x,children:[t.jsx(Q,{eyebrow:X.company.name,title:"Fleets",description:"Every Fleet you look after, with its drivers, vehicles and Warehouses.",action:p}),t.jsxs(ue,{children:[t.jsx("div",{className:"fl-list",children:h.length===0?t.jsx(Y,{art:"roster",title:"No Fleets yet.",body:"Add your first Fleet to start adding drivers and vehicles.",action:p}):t.jsx(Z,{testId:"fleets-table",loading:o.loading,error:o.failed?{message:"The Fleets didn’t load. Nothing has changed.",onRetry:o.retry}:void 0,rowKey:"slug",rows:o.loading||o.failed?[]:h,columns:b,flexKey:"warehouses",noun:"Fleets",onRowClick:a=>s(`/fleets/${a.slug}/drivers`),rowTestId:a=>`fleet-row-${a.slug}`})}),u&&t.jsx(ce,{fleets:i,onClose:()=>s("/fleets")})]})]})}export{we as FleetsListPage};
