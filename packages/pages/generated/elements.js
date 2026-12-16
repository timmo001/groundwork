var By=Object.create;var{getPrototypeOf:Hy,defineProperty:Ea,getOwnPropertyNames:Ny}=Object;var Eu=Object.prototype.hasOwnProperty;function Vy(e){return this[e]}var qy,Wy,Gy=(e,t,i)=>{var n=e!=null&&typeof e==="object";if(n){var r=t?qy??=new WeakMap:Wy??=new WeakMap,s=r.get(e);if(s)return s}i=e!=null?By(Hy(e)):{};let o=t||!e||!e.__esModule||!Eu.call(e,"default")?Ea(i,"default",{value:e,enumerable:!0}):i;if(e&&typeof e==="object"||typeof e==="function"){for(let a of Ny(e))if(!Eu.call(o,a))Ea(o,a,{get:Vy.bind(e,a),enumerable:!0})}if(n)r.set(e,o);return o};var Ta=(e,t)=>()=>(t||e((t={exports:{}}).exports,t),t.exports);var jy=(e)=>e;function $y(e,t){this[e]=jy.bind(null,t)}var Ky=(e,t)=>{for(var i in t)Ea(e,i,{get:t[i],enumerable:!0,configurable:!0,set:$y.bind(t,i)})};var lb=Ta(function(L3,ab){var Zn=1000,Jn=Zn*60,er=Jn*60,sn=er*24,D2=sn*7,P2=sn*365.25;ab.exports=function(e,t){t=t||{};var i=typeof e;if(i==="string"&&e.length>0)return B2(e);else if(i==="number"&&isFinite(e))return t.long?N2(e):H2(e);throw Error("val is not a non-empty string or a valid number. val="+JSON.stringify(e))};function B2(e){if(e=String(e),e.length>100)return;var t=/^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(e);if(!t)return;var i=parseFloat(t[1]),n=(t[2]||"ms").toLowerCase();switch(n){case"years":case"year":case"yrs":case"yr":case"y":return i*P2;case"weeks":case"week":case"w":return i*D2;case"days":case"day":case"d":return i*sn;case"hours":case"hour":case"hrs":case"hr":case"h":return i*er;case"minutes":case"minute":case"mins":case"min":case"m":return i*Jn;case"seconds":case"second":case"secs":case"sec":case"s":return i*Zn;case"milliseconds":case"millisecond":case"msecs":case"msec":case"ms":return i;default:return}}function H2(e){var t=Math.abs(e);if(t>=sn)return Math.round(e/sn)+"d";if(t>=er)return Math.round(e/er)+"h";if(t>=Jn)return Math.round(e/Jn)+"m";if(t>=Zn)return Math.round(e/Zn)+"s";return e+"ms"}function N2(e){var t=Math.abs(e);if(t>=sn)return ca(e,t,sn,"day");if(t>=er)return ca(e,t,er,"hour");if(t>=Jn)return ca(e,t,Jn,"minute");if(t>=Zn)return ca(e,t,Zn,"second");return e+" ms"}function ca(e,t,i,n){var r=t>=i*1.5;return Math.round(e/i)+" "+n+(r?"s":"")}});var hb=Ta(function(M3,cb){function V2(e){i.debug=i,i.default=i,i.coerce=l,i.disable=o,i.enable=r,i.enabled=a,i.humanize=lb(),i.destroy=c,Object.keys(e).forEach((h)=>{i[h]=e[h]}),i.names=[],i.skips=[],i.formatters={};function t(h){let d=0;for(let u=0;u<h.length;u++)d=(d<<5)-d+h.charCodeAt(u),d|=0;return i.colors[Math.abs(d)%i.colors.length]}i.selectColor=t;function i(h){let d,u=null,f,m;function b(...v){if(!b.enabled)return;let y=b,x=Number(new Date),S=x-(d||x);if(y.diff=S,y.prev=d,y.curr=x,d=x,v[0]=i.coerce(v[0]),typeof v[0]!=="string")v.unshift("%O");let I=0;v[0]=v[0].replace(/%([a-zA-Z%])/g,(L,A)=>{if(L==="%%")return"%";I++;let V=i.formatters[A];if(typeof V==="function"){let j=v[I];L=V.call(y,j),v.splice(I,1),I--}return L}),i.formatArgs.call(y,v),(y.log||i.log).apply(y,v)}if(b.namespace=h,b.useColors=i.useColors(),b.color=i.selectColor(h),b.extend=n,b.destroy=i.destroy,Object.defineProperty(b,"enabled",{enumerable:!0,configurable:!1,get:()=>{if(u!==null)return u;if(f!==i.namespaces)f=i.namespaces,m=i.enabled(h);return m},set:(v)=>{u=v}}),typeof i.init==="function")i.init(b);return b}function n(h,d){let u=i(this.namespace+(typeof d>"u"?":":d)+h);return u.log=this.log,u}function r(h){i.save(h),i.namespaces=h,i.names=[],i.skips=[];let d=(typeof h==="string"?h:"").trim().replace(/\s+/g,",").split(",").filter(Boolean);for(let u of d)if(u[0]==="-")i.skips.push(u.slice(1));else i.names.push(u)}function s(h,d){let u=0,f=0,m=-1,b=0;while(u<h.length)if(f<d.length&&(d[f]===h[u]||d[f]==="*"))if(d[f]==="*")m=f,b=u,f++;else u++,f++;else if(m!==-1)f=m+1,b++,u=b;else return!1;while(f<d.length&&d[f]==="*")f++;return f===d.length}function o(){let h=[...i.names,...i.skips.map((d)=>"-"+d)].join(",");return i.enable(""),h}function a(h){for(let d of i.skips)if(s(h,d))return!1;for(let d of i.names)if(s(h,d))return!0;return!1}function l(h){if(h instanceof Error)return h.stack||h.message;return h}function c(){console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.")}return i.enable(i.load()),i}cb.exports=V2});var db=Ta(function(Vh,ha){Vh.formatArgs=W2;Vh.save=G2;Vh.load=j2;Vh.useColors=q2;Vh.storage=$2();Vh.destroy=(()=>{let e=!1;return()=>{if(!e)e=!0,console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.")}})();Vh.colors=["#0000CC","#0000FF","#0033CC","#0033FF","#0066CC","#0066FF","#0099CC","#0099FF","#00CC00","#00CC33","#00CC66","#00CC99","#00CCCC","#00CCFF","#3300CC","#3300FF","#3333CC","#3333FF","#3366CC","#3366FF","#3399CC","#3399FF","#33CC00","#33CC33","#33CC66","#33CC99","#33CCCC","#33CCFF","#6600CC","#6600FF","#6633CC","#6633FF","#66CC00","#66CC33","#9900CC","#9900FF","#9933CC","#9933FF","#99CC00","#99CC33","#CC0000","#CC0033","#CC0066","#CC0099","#CC00CC","#CC00FF","#CC3300","#CC3333","#CC3366","#CC3399","#CC33CC","#CC33FF","#CC6600","#CC6633","#CC9900","#CC9933","#CCCC00","#CCCC33","#FF0000","#FF0033","#FF0066","#FF0099","#FF00CC","#FF00FF","#FF3300","#FF3333","#FF3366","#FF3399","#FF33CC","#FF33FF","#FF6600","#FF6633","#FF9900","#FF9933","#FFCC00","#FFCC33"];function q2(){if(typeof window<"u"&&window.process&&(window.process.type==="renderer"||window.process.__nwjs))return!0;if(typeof navigator<"u"&&navigator.userAgent&&navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/))return!1;let e;return typeof document<"u"&&document.documentElement&&document.documentElement.style&&document.documentElement.style.WebkitAppearance||typeof window<"u"&&window.console&&(window.console.firebug||window.console.exception&&window.console.table)||typeof navigator<"u"&&navigator.userAgent&&(e=navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/))&&parseInt(e[1],10)>=31||typeof navigator<"u"&&navigator.userAgent&&navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/)}function W2(e){if(e[0]=(this.useColors?"%c":"")+this.namespace+(this.useColors?" %c":" ")+e[0]+(this.useColors?"%c ":" ")+"+"+ha.exports.humanize(this.diff),!this.useColors)return;let t="color: "+this.color;e.splice(1,0,t,"color: inherit");let i=0,n=0;e[0].replace(/%[a-zA-Z%]/g,(r)=>{if(r==="%%")return;if(i++,r==="%c")n=i}),e.splice(n,0,t)}Vh.log=console.debug||console.log||(()=>{});function G2(e){try{if(e)Vh.storage.setItem("debug",e);else Vh.storage.removeItem("debug")}catch(t){}}function j2(){let e;try{e=Vh.storage.getItem("debug")||Vh.storage.getItem("DEBUG")}catch(t){}if(!e&&typeof process<"u"&&"env"in process)e=process.env.DEBUG;return e}function $2(){try{return localStorage}catch(e){}}ha.exports=hb()(Vh);var{formatters:K2}=ha.exports;K2.j=function(e){try{return JSON.stringify(e)}catch(t){return"[UnexpectedJSONParseError]: "+t.message}}});var Nh={};Ky(Nh,{attentionMarkers:()=>_2,contentInitial:()=>E2,disable:()=>z2,document:()=>A2,flow:()=>O2,flowInitial:()=>T2,insideSpan:()=>I2,string:()=>R2,text:()=>F2});var ze=600,De=500,pn="40rem";var Tu="(any-pointer: coarse)",gn="(any-pointer: coarse) and (any-hover: none)";var it=({below:e=600,belowHeight:t=500}={},i={width:window.innerWidth,height:window.innerHeight})=>i.width<e||i.height<t,Oa=({below:e=600,belowHeight:t=500}={})=>[e>0?`(width < ${e}px)`:"",t>0?`(height < ${t}px)`:""].filter(Boolean).join(", ")||"not all",St=`
  inset: auto
    calc(env(safe-area-inset-right, 0px) + max(0px, 100% - 100vw))
    0 env(safe-area-inset-left, 0px);
  width: auto;
  min-width: 0;
  max-width: var(--gw-adaptive-sheet-width, 40rem);
  max-height: var(--gw-adaptive-sheet-height, 85dvh);
  margin: 0 auto;
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  scale: 1;
  translate: 0 100%;
`;class ti{#e;#t;constructor(e){this.onChange=e;this.#t=""}get matches(){return this.#e?.matches===!0}follow(e){if(e===this.#t)return;if(this.stop(),this.#t=e,e==="")return;this.#e=window.matchMedia(`(width < ${e})`),this.#e.addEventListener("change",this.onChange)}stop(){this.#e?.removeEventListener("change",this.onChange),this.#e=void 0,this.#t=""}}var Ra=new CSSStyleSheet,Cs=(e,t)=>`var(--_gw-scrollbar-${e}, var(--gw-scrollbar-inner-${e}, ${t}))`,Ss=Cs("size","var(--gw-scrollbar-size, 0.25rem)"),ii=Cs("radius",Ss),Ou=Cs("track","var(--gw-scrollbar-track, transparent)"),cr=(e,t)=>Cs(e,`var(--gw-scrollbar-thumb, alpha(from var(--gw-color-text-secondary, currentColor) / calc(alpha * ${t/100})))`),hr={size:Ss,radius:ii,thumb:cr("thumb",25),thumbHovered:cr("thumb-hovered",60)},Uy=["size","radius","thumb","thumb-hovered","track"],Ru=new Map,Iu=(e)=>{let t=e.replace(/^gw-/,""),i=Ru.get(t);if(i!==void 0)return i;let n=new CSSStyleSheet;return n.replaceSync(`@layer groundwork.components {
  :host {
${Uy.map((r)=>`    --_gw-scrollbar-${r}: var(--gw-${t}-scrollbar-${r});`).join(`
`)}
  }
}`),Ru.set(t,n),n};Ra.replaceSync(`@layer groundwork.components {
  @supports not selector(::-webkit-scrollbar) {
    * {
      scrollbar-width: thin;
      scrollbar-color: ${cr("thumb",25)} ${Ou};
    }
  }

  * {
    animation:
      gw-scrollbar-edges-y linear both,
      gw-scrollbar-edges-x linear both;
    animation-timeline: scroll(self y), scroll(self x);
  }

  @keyframes gw-scrollbar-edges-y {
    0% {
      --gw-scrollbar-top: 0;
    }

    1% {
      --gw-scrollbar-top: 1;
    }

    99% {
      --gw-scrollbar-bottom: 1;
    }

    100% {
      --gw-scrollbar-bottom: 0;
    }
  }

  @keyframes gw-scrollbar-edges-x {
    0% {
      --gw-scrollbar-left: 0;
    }

    1% {
      --gw-scrollbar-left: 1;
    }

    99% {
      --gw-scrollbar-right: 1;
    }

    100% {
      --gw-scrollbar-right: 0;
    }
  }

  ::-webkit-scrollbar {
    width: ${Ss};
    height: ${Ss};
    background: ${Ou};
  }

  ::-webkit-scrollbar-thumb {
    background: ${cr("thumb",25)};
    border-radius:
      calc(${ii} * var(--gw-scrollbar-top, 1))
      calc(${ii} * var(--gw-scrollbar-top, 1))
      calc(${ii} * var(--gw-scrollbar-bottom, 1))
      calc(${ii} * var(--gw-scrollbar-bottom, 1));
  }

  ::-webkit-scrollbar-thumb:horizontal {
    border-radius:
      calc(${ii} * var(--gw-scrollbar-left, 1))
      calc(${ii} * var(--gw-scrollbar-right, 1))
      calc(${ii} * var(--gw-scrollbar-right, 1))
      calc(${ii} * var(--gw-scrollbar-left, 1));
  }

  ::-webkit-scrollbar-thumb:hover {
    background: ${cr("thumb-hovered",60)};
  }

  ::-webkit-scrollbar-corner {
    background: transparent;
  }
}`);var Fu=!1,_u=()=>{if(Fu)return;Fu=!0;let e=document.documentElement,t=(n,r)=>{let s=r?"0":"1";if(e.style.getPropertyValue(`--gw-scrollbar-${n}`)!==s)e.style.setProperty(`--gw-scrollbar-${n}`,s)},i=()=>{let n=document.scrollingElement??e;t("top",n.scrollTop<=0),t("bottom",n.scrollTop+n.clientHeight>=n.scrollHeight-1),t("left",n.scrollLeft<=0),t("right",n.scrollLeft+n.clientWidth>=n.scrollWidth-1)};i(),addEventListener("scroll",i,{passive:!0}),new ResizeObserver(i).observe(e)};var Fa=new CSSStyleSheet;Fa.replaceSync(`@layer groundwork.components, groundwork.state;

@layer groundwork.state {
  :host([hidden]),
  [hidden] {
    display: none;
  }

  /* :host too, since * in a shadow root doesn't match it, and the skeletons
     pulse on their host */
  @media (prefers-reduced-motion: reduce) {
    :host,
    *,
    *::before,
    *::after {
      animation-duration: 0s;
      transition-duration: 0s;
    }

    .ring {
      animation-duration: revert-layer;
    }
  }
}`);var dr="groundwork.components",O=(e,...t)=>{let i=new CSSStyleSheet;return i.replaceSync(`@layer ${dr} {
${String.raw({raw:e},...t)}
}`),i},p=(e,t={},...i)=>{let n=document.createElement(e);for(let[r,s]of Object.entries(t))E(n,r,s);return Ia(n,i),n},Ia=(e,t)=>{for(let i of t)if(i!==!1&&i!==null&&i!==void 0)e.append(i)},E=(e,t,i)=>{if(i===!1||i===null||i===void 0)e.removeAttribute(t);else e.setAttribute(t,i===!0?"":String(i))},Yy=(e,t)=>{switch(t){case"boolean":return e!==null;case"number":return e===null?void 0:Number(e);case"json":{if(e===null)return;try{return JSON.parse(e)}catch{return}}default:return e??void 0}},zu=(e,t)=>{if(t==="boolean")return e?"":null;if(e===void 0||e===null)return null;return e instanceof Object?JSON.stringify(e):String(e)},Ls=(e,t)=>t.attribute===void 0?e.toLowerCase():t.attribute;class F extends HTMLElement{static properties={};static styles=[];static shadow=!0;static shadowRootOptions={mode:"open"};static get observedAttributes(){return Object.entries(this.properties).flatMap(([e,t])=>{let i=Ls(e,t);return i===!1?[]:[i]})}static define(e){for(let[i,n]of Object.entries(this.properties)){if(Object.hasOwn(this.prototype,i))continue;Object.defineProperty(this.prototype,i,{configurable:!0,enumerable:!0,get(){return this.#e.get(i)},set(r){this.#p(i,n,r)}})}let t=customElements.get(e);if(t===void 0)customElements.define(e,this);else if(t!==this)console.warn(`<${e}> is already defined by another class, so ${this.name} isn't registered. Two copies of @timmo001/groundwork-ui, or an app element with the same tag, can cause this.`);_u()}#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;constructor(){super();this.#e=new Map;this.#t=new Map;this.#i=new Set;this.#n=new Set;this.#s=!1;this.#o=!1;this.#l=!1;this.#a=()=>{};this.#c=new Promise((e)=>{this.#a=e});this.#d=new Map;let e=new.target;this.#h=e;for(let t of Object.keys(e.properties))if(Object.hasOwn(this,t))this.#d.set(t,Object.getOwnPropertyDescriptor(this,t)?.value),Reflect.deleteProperty(this,t);if(e.shadow){let t=this.attachShadow(e.shadowRootOptions);t.adoptedStyleSheets=[Ra,Iu(this.localName),...e.styles,Fa],this.renderRoot=t}else this.renderRoot=this}get updateComplete(){return this.#r??this.#c}connectedCallback(){let e=this.#h;for(let t of Object.keys(e.properties))if(Object.hasOwn(this,t)){let i=Object.getOwnPropertyDescriptor(this,t)?.value;Reflect.deleteProperty(this,t),Reflect.set(this,t,i)}for(let[t,i]of this.#d)Reflect.set(this,t,i);if(this.#d.clear(),this.#s)return;this.#s=!0;for(let t of this.#n){let i=e.properties[t]??{},n=Ls(t,i);if(n!==!1&&!this.hasAttribute(n))this.#l=!0,E(this,n,zu(this.#e.get(t),i.type)),this.#l=!1}this.#n.clear(),this.create(this.renderRoot),this.#i.clear();for(let t of Object.keys(e.properties))this.#i.add(t);this.#u(),this.#a()}disconnectedCallback(){}attributeChangedCallback(e,t,i){if(this.#l||t===i)return;let n=this.#h,r=Object.entries(n.properties).find(([l,c])=>Ls(l,c)===e);if(!r)return;let[s,o]=r,a=Yy(i,o.type);this.#p(s,{...o,reflect:!1},a===void 0?this.defaultOf(s):a)}defaultOf(e){return this.#t.get(e)}requestUpdate(...e){for(let t of e)this.#i.add(t);if(!this.#s||this.#o)return;this.#o=!0,this.#r=new Promise((t)=>{queueMicrotask(()=>{this.#o=!1,this.#r=void 0,this.#u(),t()})})}create(e){}update(e){}#u(){if(this.#i.size===0)return;let e=new Set(this.#i);this.#i.clear(),this.update(e)}#p(e,t,i){if(!this.#t.has(e))this.#t.set(e,i);let n=this.#e.get(e);if(Object.is(n,i)&&this.#e.has(e))return;this.#e.set(e,i);let r=Ls(e,t);if(t.reflect&&r!==!1)if(this.#s)this.#l=!0,E(this,r,zu(i,t.type)),this.#l=!1;else this.#n.add(e);this.requestUpdate(e)}}var ur=(e,t)=>{e.dispatchEvent(new MouseEvent(t.type,{bubbles:!0,cancelable:!0,composed:!0,view:t.view,detail:t.detail,screenX:t.screenX,screenY:t.screenY,clientX:t.clientX,clientY:t.clientY,button:t.button,buttons:t.buttons,ctrlKey:t.ctrlKey,shiftKey:t.shiftKey,altKey:t.altKey,metaKey:t.metaKey}))};var Du="http://www.w3.org/2000/svg",Pe=(e)=>O`
  :host([size="xs"]) {
    --gw-${e}-scale: 0.6;
  }

  :host([size="small"]) {
    --gw-${e}-scale: 0.8;
  }

  :host([size="large"]) {
    --gw-${e}-scale: 1.2;
  }

  :host([size="xl"]) {
    --gw-${e}-scale: 1.4;
  }
`,Qe=(e)=>O`
  ${e}::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }
`,Ms=O`
  :host([size="narrow"]) {
    --gw-content-width: var(--gw-content-width-narrow);
  }

  :host([size="wide"]) {
    --gw-content-width: var(--gw-content-width-wide);
  }

  :host([size="full"]) {
    --gw-content-width: 100%;
  }
`,_=O`
  :host {
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  :focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  /* What's open in the top layer sits over everything, so it takes presses
     even where it's placed under something that lets them through, such as
     an overlay bar while it's hidden, and shows the pointer even where the
     page hides it, such as over a picture */
  :popover-open,
  dialog:modal {
    pointer-events: auto;
    cursor: auto;
  }

  .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    fill: currentColor;
  }

  :host([tone="accent"]) {
    --gw-tone: var(--gw-color-accent);
    --gw-tone-fill: var(--gw-color-fill-accent-quiet);
    --gw-tone-border: var(--gw-color-border-accent);
  }

  :host([tone="info"]) {
    --gw-tone: var(--gw-color-info);
    --gw-tone-fill: var(--gw-color-fill-info-quiet);
    --gw-tone-border: var(--gw-color-border-info);
  }

  :host([tone="success"]) {
    --gw-tone: var(--gw-color-success);
    --gw-tone-fill: var(--gw-color-fill-success-quiet);
    --gw-tone-border: var(--gw-color-border-success);
  }

  :host([tone="warning"]) {
    --gw-tone: var(--gw-color-warning);
    --gw-tone-fill: var(--gw-color-fill-warning-quiet);
    --gw-tone-border: var(--gw-color-border-warning);
  }

  :host([tone="danger"]) {
    --gw-tone: var(--gw-color-danger);
    --gw-tone-fill: var(--gw-color-fill-danger-quiet);
    --gw-tone-border: var(--gw-color-border-danger);
  }

  :host([tone="important"]) {
    --gw-tone: var(--gw-color-important);
    --gw-tone-fill: var(--gw-color-fill-important-quiet);
    --gw-tone-border: var(--gw-color-border-important);
  }

  /* A loading placeholder's entrance: hidden for --gw-motion-delay, so a
     quick load never flashes one, then a fade. Use it with appear below. */
  @keyframes gw-appear {
    from {
      opacity: 0;
    }
  }
`,Q=(e,{label:t,part:i}={})=>{let n=document.createElementNS(Du,"svg");if(n.classList.add("icon"),n.setAttribute("viewBox","0 0 24 24"),n.setAttribute("role",t===void 0?"presentation":"img"),n.setAttribute("aria-hidden",t===void 0?"true":"false"),t!==void 0)n.setAttribute("aria-label",t);if(i!==void 0)n.setAttribute("part",i);return n.append(document.createElementNS(Du,"path")),ue(n,e),n},ue=(e,t)=>{e.querySelector("path")?.setAttribute("d",t)};class _a extends F{static properties={variant:{reflect:!0},appearance:{reflect:!0},size:{reflect:!0},type:{},href:{},label:{},disabled:{type:"boolean",reflect:!0},loading:{type:"boolean",reflect:!0},pending:{type:"boolean",reflect:!0},icon:{},swatch:{},labels:{reflect:!0},labelsBelow:{attribute:"labels-below"},toggle:{type:"boolean",reflect:!0},pressed:{type:"boolean",reflect:!0}};static shadowRootOptions={mode:"open",delegatesFocus:!0};static styles=[_,Pe("button"),Qe(".button"),O`
      :host {
        --gw-button-tone: var(--gw-color-accent);

        display: inline-block;
      }

      :host([variant="neutral"]) {
        --gw-button-tone: var(--gw-color-text-secondary);
        --gw-button-ink: var(--gw-color-text-strong);
      }

      :host([variant="info"]) {
        --gw-button-tone: var(--gw-color-info);
      }

      :host([variant="success"]) {
        --gw-button-tone: var(--gw-color-success);
      }

      :host([variant="warning"]) {
        --gw-button-tone: var(--gw-color-warning);
      }

      :host([variant="danger"]) {
        --gw-button-tone: var(--gw-color-danger);
      }

      .button {
        --gw-size: var(--gw-button-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1.125rem * var(--gw-scale));

        position: relative;
        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        justify-content: center;
        min-height: calc(2.5rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-4) * var(--gw-size));
        font: inherit;
        font-size: calc(var(--gw-font-size-s) * var(--gw-size));
        font-weight: var(--gw-font-weight-strong);
        line-height: 1;
        color: var(--gw-button-ink, var(--gw-button-tone));
        text-decoration: none;
        text-transform: var(--gw-label-transform);
        letter-spacing: var(--gw-label-tracking);
        white-space: nowrap;
        cursor: pointer;
        background: transparent;
        border: max(var(--gw-border-width), 1px) solid transparent;
        border-radius: var(--gw-radius-pill);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          color var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing);
      }

      /* A slight press, so a click feels physical, shown within
         --gw-motion-instant so it's seen before the action answers */
      .button:active {
        scale: 0.97;
        transition-duration: var(--gw-motion-instant);
      }

      .button:hover {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      .button:active {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.24));
      }

      /* A solid fill, with text that flips between black and white by the
         fill's lightness so it reads on every theme's colors */
      :host([appearance="accent"]) .button {
        color: oklch(
          from var(--gw-button-tone) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );
        background: var(--gw-button-tone);
      }

      :host([appearance="accent"]) .button:hover {
        background: oklch(
          from var(--gw-button-tone) calc(l + (0.6 - l) * 0.2) c h
        );
      }

      :host([appearance="accent"]) .button:active {
        background: oklch(
          from var(--gw-button-tone) calc(l + (0.6 - l) * 0.35) c h
        );
      }

      /* The tint lowers the tone's contrast, so the text leans toward the
         strongest text color to stay readable on it */
      :host([appearance="filled"]) .button {
        color: var(
          --gw-button-ink,
          color-mix(
            in oklch,
            var(--gw-button-tone) 70%,
            var(--gw-color-text-strong)
          )
        );
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      :host([appearance="filled"]) .button:hover {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.24));
      }

      :host([appearance="filled"]) .button:active {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.32));
      }

      :host([appearance="outlined"]) .button {
        border-color: var(--gw-button-tone);
      }

      /* A slotted link carries the text; the pill draws its focus ring */
      ::slotted(a) {
        color: inherit;
        text-decoration: none;
        outline: none;
      }

      .button.focused {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      :host([appearance="plain"]) .button.current,
      :host([appearance="outlined"]) .button.current,
      :host([toggle][pressed]:is([appearance="plain"], [appearance="outlined"]))
        .button {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      :host([toggle][pressed][appearance="filled"]) .button,
      :host([appearance="filled"]) .button.current {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.32));
      }

      /* On the host, so it outranks every appearance's own border and fill */
      :host([disabled]) .button {
        color: var(--gw-color-text-disabled);
        pointer-events: none;
        cursor: not-allowed;
        background: var(--gw-color-fill-neutral-disabled);
        border-color: transparent;
      }

      :host([disabled][appearance="plain"]) .button {
        background: transparent;
      }

      :host([disabled]) {
        cursor: not-allowed;
      }

      /* Forced colors drop the fills that mark a pressed toggle or the
         current page, so those take the system's selection colors, and a
         disabled button its gray text */
      @media (forced-colors: active) {
        :host([toggle][pressed]) .button,
        .button.current {
          color: HighlightText;
          background: Highlight;
          forced-color-adjust: none;
        }

        :host([disabled]) .button {
          color: GrayText;
        }
      }

      ::slotted([slot="icon"]),
      .icon {
        flex: none;
        width: var(--gw-icon-size);
        height: var(--gw-icon-size);
        fill: currentColor;
      }

      /* The icon and the ring share one cell and crossfade */
      .lead {
        display: grid;
        place-items: center;
      }

      /* The icon slot is display: contents, so its slotted icon is a grid
         item of its own and needs the shared cell too */
      .lead > *,
      ::slotted([slot="icon"]) {
        grid-area: 1 / 1;
      }

      /* A color dot in the icon's place */
      .swatch {
        width: calc(var(--gw-icon-size) * 0.6);
        height: calc(var(--gw-icon-size) * 0.6);
        border: 1px solid
          alpha(from var(--gw-color-text-primary) / calc(alpha * 0.2));
        border-radius: 50%;
      }

      .lead > *,
      .text,
      .ring {
        transition: opacity var(--gw-motion-normal) cubic-bezier(0.4, 0, 0.2, 1);
      }

      /* Sized to the icon's drawn area, which is inset in its 24px box */
      .ring {
        width: calc(var(--gw-icon-size) * 0.8);
        height: calc(var(--gw-icon-size) * 0.8);
        border: calc(2px * var(--gw-scale)) solid
          alpha(from currentColor / calc(alpha * 0.25));
        border-top-color: currentColor;
        border-radius: 50%;
        opacity: 0;
        animation: spin 0.9s linear infinite;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      /* Without an icon, the ring sits over the hidden text */
      .ring.over {
        position: absolute;
        inset: 0;
        margin: auto;
      }

      :host([loading]) .button {
        cursor: progress;
      }

      /* The icon stays for --gw-motion-delay, so a quick action never
         flashes the ring, then they crossfade; ending is immediate */
      :host([loading]) .lead > .ring,
      :host([loading]) .button:not(.has-icon) > .ring.over {
        opacity: 1;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      :host([loading]) .lead > :not(.ring),
      :host([loading]) .button:not(.has-icon) > .text {
        opacity: 0;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      .button:not(.has-icon) > .lead {
        display: none;
      }

      /* A press waiting on an answer breathes until it comes, and still
         takes presses */
      :host([pending]) .button {
        animation: gw-button-pending 900ms var(--gw-motion-easing) infinite
          alternate;
      }

      @keyframes gw-button-pending {
        to {
          opacity: var(--gw-button-pending-opacity, 0.55);
        }
      }

      /* The state layer stops the pulse under reduced motion, leaving it
         steadily dim */
      @media (prefers-reduced-motion: reduce) {
        :host([pending]) .button {
          opacity: 0.7;
        }
      }

      /* Icon only, to save space: square, with the text kept for assistive
         technology. auto does this below labels-below */
      .button.compact.has-icon {
        min-width: calc(2.5rem * var(--gw-scale));
        padding: 0;
      }

      .compact.has-icon .text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c(){return this.querySelector(":scope > a:not([slot])")}constructor(){super();this.#e=Q("",{part:"icon"});this.#t=p("slot",{name:"icon"});this.#i=p("span",{class:"swatch",part:"swatch","aria-hidden":"true"});this.#n=p("span",{class:"lead"},this.#e,this.#i,this.#t,p("span",{class:"ring",part:"ring"}));this.#s=p("span",{class:"text",part:"text"},p("slot"));this.#o=p("span",{class:"ring over",part:"ring"});this.#r=new ti(()=>this.requestUpdate("labels"));this.#l=0;this.#a=p("button",{class:"button",part:"button"});this.icon="",this.swatch="",this.labels="show",this.labelsBelow=pn,this.toggle=!1,this.pressed=!1,this.variant="brand",this.appearance="accent",this.size="medium",this.type="button",this.href="",this.label="",this.disabled=!1,this.loading=!1,this.pending=!1,this.addEventListener("click",(t)=>{if(this.loading||this.disabled){t.preventDefault(),t.stopImmediatePropagation();return}let i=this.#c();if(i!==null&&!t.composedPath().includes(i))ur(i,t);let n=this.closest("form");if(n===null||this.disabled||t.defaultPrevented||!(this.#a instanceof HTMLButtonElement))return;if(this.type==="submit")n.requestSubmit();else if(this.type==="reset")n.reset()}),this.addEventListener("auxclick",(t)=>{let i=this.#c();if(t.button!==1||this.loading||this.disabled||i===null||t.composedPath().includes(i))return;ur(i,t)});let e=()=>{this.#a.classList.toggle("focused",this.#c()?.matches(":focus-visible")===!0)};this.addEventListener("focusin",e),this.addEventListener("focusout",e),this.#t.addEventListener("slotchange",()=>{this.requestUpdate("icon")}),this.#s.addEventListener("slotchange",()=>{this.requestUpdate("href")}),new MutationObserver(()=>{this.requestUpdate("href")}).observe(this,{subtree:!0,attributes:!0,attributeFilter:["aria-current"]})}waitFor(e){this.#l+=1,this.pending=!0;let t=()=>{if(this.#l-=1,this.#l===0)this.pending=!1};return e.then(t,t),e}connectedCallback(){super.connectedCallback(),this.requestUpdate("labels")}disconnectedCallback(){this.#r.stop(),super.disconnectedCallback()}create(e){this.#a.append(this.#n,this.#s,this.#o),e.append(this.#a)}update(e){let t=this.#c();if(e.has("href")){let r=t?"SPAN":this.href?"A":"BUTTON";if(this.#a.tagName!==r){let s=p(t?"span":this.href?"a":"button",{class:"button",part:"button"});s.append(...this.#a.childNodes),this.#a.replaceWith(s),this.#a=s}}let i=this.#a,n=this.icon!==""||this.swatch!==""||this.querySelector("[slot='icon']")!==null;if(this.#r.follow(this.labels==="auto"?this.labelsBelow:""),i.classList.toggle("has-icon",n),i.classList.toggle("compact",this.labels==="hide"||this.labels==="auto"&&this.#r.matches),i.classList.toggle("current",t!==null&&(t.getAttribute("aria-current")??"false")!=="false"),ue(this.#e,this.icon),this.#e.style.display=this.icon?"":"none",this.#i.style.background=this.swatch,this.#i.hidden=this.swatch===""||this.icon!=="",E(i,"title",n&&this.labels!=="show"?this.textContent.trim()||null:null),E(i,"aria-busy",this.loading?"true":null),i instanceof HTMLSpanElement)E(i,"aria-label",null);else E(i,"aria-label",this.label||null);if(i instanceof HTMLAnchorElement)E(i,"href",this.disabled?null:this.href),E(i,"aria-disabled",this.disabled?"true":null);else if(i instanceof HTMLButtonElement)i.type=this.type,i.disabled=this.disabled,E(i,"aria-pressed",this.toggle?String(this.pressed):null)}}_a.define("gw-button");var mn="M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z",wn="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",Pu=2000;class fr{#e;#t;constructor(e){this.state="idle";this.#e=e}async copy(e){let t=!0;try{await navigator.clipboard.writeText(e)}catch{t=!1}return this.#i(t?"copied":"failed"),clearTimeout(this.#t),this.#t=setTimeout(()=>this.#i("idle"),2000),t}#i(e){this.state=e,this.#e(e)}}class za extends F{static properties={variant:{reflect:!0},appearance:{reflect:!0},size:{reflect:!0},icon:{},labels:{},label:{},disabled:{type:"boolean",reflect:!0},quiet:{type:"boolean",reflect:!0},doneLabel:{attribute:"done-label"},failedLabel:{attribute:"failed-label"},action:{attribute:!1}};static shadowRootOptions={mode:"open",delegatesFocus:!0};static styles=[_,O`
      :host {
        display: inline-flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        align-items: flex-start;
        max-width: 100%;
      }

      .error {
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-danger);
        overflow-wrap: anywhere;
      }

      .status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;constructor(){super();this.#e=p("span",{},p("slot"));this.#t=p("span");this.#i=p("gw-button",{part:"button"},this.#e,this.#t);this.#n=p("div",{class:"error",part:"error",role:"alert"});this.#s=p("span",{class:"status",role:"status"});this.#o=!1;this.#r=!1;this.#l="";this.variant="brand",this.appearance="accent",this.size="medium",this.icon="",this.labels="show",this.label="",this.disabled=!1,this.quiet=!1,this.doneLabel="Done",this.failedLabel="That didn't work",this.action=void 0}async run(){let{action:e}=this;if(e===void 0||this.#o||this.disabled)return!1;clearTimeout(this.#a),this.#o=!0,this.#r=!1,this.#l="",this.requestUpdate("action");let t=!0;try{await e()}catch(i){t=!1,this.#l=i instanceof Error&&i.message!==""?i.message:this.failedLabel}if(this.#o=!1,this.#r=t,t)this.#a=setTimeout(()=>{this.#r=!1,this.requestUpdate("action")},Pu),this.dispatchEvent(new Event("done",{bubbles:!0,composed:!0}));else this.dispatchEvent(new CustomEvent("failed",{detail:{message:this.#l},bubbles:!0,composed:!0}));return this.requestUpdate("action"),t}disconnectedCallback(){clearTimeout(this.#a),super.disconnectedCallback()}create(e){this.#i.addEventListener("click",()=>void this.run()),e.append(this.#i,this.#n,this.#s)}update(){let e=this.#i;E(e,"variant",this.variant),E(e,"appearance",this.appearance),E(e,"size",this.size),E(e,"labels",this.labels),E(e,"label",this.label||null),E(e,"icon",this.#r?wn:this.icon),e.loading=this.#o,e.disabled=this.disabled||this.action===void 0,this.#e.hidden=this.#r,this.#t.hidden=!this.#r,this.#t.textContent=this.doneLabel,this.#s.textContent=this.#r?this.doneLabel:"",this.#n.textContent=this.quiet?"":this.#l,this.#n.hidden=this.quiet||this.#l===""}}za.define("gw-action-button");var As="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z",Qy={neutral:As,accent:As,info:As,success:"M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z",warning:"M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16",danger:"M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z",important:"M23,12L20.56,14.78L20.9,18.46L17.29,19.28L15.4,22.46L12,21L8.6,22.47L6.71,19.29L3.1,18.47L3.44,14.78L1,12L3.44,9.21L3.1,5.53L6.71,4.72L8.6,1.54L12,3L15.4,1.54L17.29,4.72L20.9,5.54L20.56,9.22L23,12M20.33,12L18.5,9.89L18.74,7.1L16,6.5L14.58,4.07L12,5.18L9.42,4.07L8,6.5L5.26,7.09L5.5,9.88L3.67,12L5.5,14.1L5.26,16.9L8,17.5L9.42,19.93L12,18.81L14.58,19.92L16,17.5L18.74,16.89L18.5,14.1L20.33,12M11,15H13V17H11V15M11,7H13V13H11V7"};class Da extends F{static properties={tone:{reflect:!0},heading:{},urgent:{type:"boolean"}};static styles=[_,O`
      :host {
        display: block;
      }

      .alert {
        display: flex;
        gap: var(--gw-space-2);
        align-items: flex-start;
        padding: var(--gw-space-2) var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-primary);
        background: var(--gw-tone-fill, var(--gw-color-fill-info-quiet));
        border: var(--gw-border-width) solid
          var(--gw-tone-border, var(--gw-color-border-info));
        border-inline-start-width: calc(var(--gw-border-width) * 4);
        border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
      }

      ::slotted(p) {
        margin: 0;
      }

      ::slotted([slot="actions"]) {
        align-self: center;
      }

      ::slotted([slot="icon"]),
      .icon {
        flex: none;
        color: var(--gw-tone, var(--gw-color-info));
      }

      .body {
        flex: 1;
        min-width: 0;
        text-wrap: balance;
      }

      strong {
        display: block;
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }
    `];#e;#t;#i;constructor(){super();this.#e=p("div",{class:"alert",part:"alert"});this.#t=p("strong",{part:"heading"});this.#i=Q("",{part:"icon"});this.tone="info",this.heading="",this.urgent=!1}create(e){this.#e.append(p("slot",{name:"icon"},this.#i),p("div",{class:"body",part:"body"},this.#t,p("slot")),p("slot",{name:"actions"})),e.append(this.#e)}update(){this.#e.setAttribute("role",this.urgent?"alert":"status"),ue(this.#i,Qy[this.tone]??As),this.#t.textContent=this.heading,this.#t.hidden=!this.heading}}Da.define("gw-alert");var Bu="M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",Xy="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";class Pa extends F{static properties={revealAfter:{attribute:"reveal-after"},overlay:{type:"boolean",reflect:!0},floating:{type:"boolean",reflect:!0},menuOpen:{type:"boolean",attribute:"menu-open",reflect:!0},menuLabel:{attribute:"menu-label"},menuBelow:{type:"number",attribute:"menu-below"},collapsed:{type:"boolean",reflect:!0},size:{reflect:!0}};static styles=[_,Ms,Qe(".menu"),O`
      :host {
        position: sticky;
        inset-block-start: 0;
        z-index: 50;
        display: block;
      }

      :host([overlay]) {
        position: fixed;
        inset-inline: 0;
      }

      .bar {
        position: relative;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        /* Edge to edge on a phone (viewport-fit=cover), the bar reaches up
           under the status bar and cutout, so they take its surface */
        min-height: calc(
          var(--gw-app-bar-height, 3.5rem) + env(safe-area-inset-top, 0px)
        );
        padding: calc(var(--gw-space-1) + env(safe-area-inset-top, 0px))
          max(
            var(--gw-space-3) + env(safe-area-inset-right, 0px),
            (100% - var(--gw-content-width)) / 2
          )
          var(--gw-space-1)
          max(
            var(--gw-space-3) + env(safe-area-inset-left, 0px),
            (100% - var(--gw-content-width)) / 2
          );
        border-block-end: max(var(--gw-border-width), 1px) solid transparent;
        transition:
          background-color var(--gw-motion-normal) var(--gw-motion-easing),
          border-color var(--gw-motion-normal) var(--gw-motion-easing),
          backdrop-filter var(--gw-motion-normal) var(--gw-motion-easing);
      }

      :host([floating]) .bar,
      :host([menu-open]) .bar {
        background: var(
          --gw-app-bar-background,
          alpha(from var(--gw-color-surface-default) / calc(alpha * 0.82))
        );
        border-color: var(
          --gw-app-bar-border-color,
          var(--gw-color-border-quiet)
        );
        backdrop-filter: var(--gw-app-bar-backdrop, blur(12px) saturate(1.4));
      }

      /* Solid where the system asks for less transparency */
      @media (prefers-reduced-transparency: reduce) {
        :host([floating]) .bar,
        :host([menu-open]) .bar {
          background: var(
            --gw-app-bar-background,
            var(--gw-color-surface-default)
          );
          backdrop-filter: var(--gw-app-bar-backdrop, none);
        }
      }

      /* A one-column grid, so a hidden brand can fold its width to nothing
         and the nav slides over as it opens, rather than leaving a gap */
      .brand {
        display: grid;
        flex: none;
        grid-template-columns: 1fr;
        align-items: center;
        transition:
          grid-template-columns var(--gw-motion-slow) var(--gw-motion-easing),
          margin var(--gw-motion-slow) var(--gw-motion-easing),
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .brand > slot {
        display: flex;
        align-items: center;
        min-width: 0;
        overflow: clip;
        overflow-clip-margin: calc(
          var(--gw-focus-width) + var(--gw-focus-offset)
        );
      }

      :host([reveal-after]:not([floating])) .brand {
        grid-template-columns: 0fr;
        margin-inline-end: calc(var(--gw-space-3) * -1);
        pointer-events: none;
        visibility: hidden;
        opacity: 0;
        translate: 0 -0.25rem;
        transition:
          grid-template-columns var(--gw-motion-slow) var(--gw-motion-easing),
          margin var(--gw-motion-slow) var(--gw-motion-easing),
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          visibility var(--gw-motion-slow) allow-discrete;
      }

      /* The nav keeps its room; the actions take the rest, which a theme
         picker fills or gives up by moving its controls into its popover.
         They shrink below their content, so a command button's label
         shortens rather than the bar widening the page on a phone */
      .nav {
        display: flex;
        flex: none;
        gap: var(--gw-space-1);
        align-items: center;
        min-width: 0;
      }

      .actions {
        display: flex;
        flex: 1 1 auto;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: flex-end;
        min-width: 0;
      }

      .menu {
        position: relative;
        display: none;
        place-items: center;
        width: var(--gw-app-bar-menu-size, 2.5rem);
        height: var(--gw-app-bar-menu-size, 2.5rem);
        padding: 0;
        color: var(--gw-color-text-strong);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-pill);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      .menu:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .menu:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      /* Below menu-below, which sets collapsed, the nav folds into a menu,
         unless there's no nav to fold */
      :host([collapsed]) .bar:not(.no-nav) .menu {
        display: inline-grid;
      }

      .no-nav .nav {
        display: none;
      }

      :host([collapsed]) .nav {
        position: absolute;
        inset-block-start: 100%;
        inset-inline: 0;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        align-items: stretch;
        padding: var(--gw-space-2)
          max(var(--gw-space-3), (100% - var(--gw-content-width)) / 2);
        visibility: hidden;
        background: var(--gw-color-surface-default);
        border-block-end: max(var(--gw-border-width), 1px) solid
          var(--gw-color-border-quiet);
        box-shadow: var(--gw-shadow-m);
        opacity: 0;
        translate: 0 -0.5rem;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          visibility var(--gw-motion-normal) allow-discrete;
      }

      :host([collapsed][menu-open]) .nav {
        visibility: visible;
        opacity: 1;
        translate: 0 0;
      }

      /* Under the bar and its open menu, over the page, so a click outside
         only closes the menu */
      .scrim {
        position: fixed;
        inset: 0;
        display: none;
      }

      :host([collapsed][menu-open]) .scrim {
        display: block;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;constructor(){super();this.#t=()=>{if(this.collapsed=this.#e?.matches===!0,!this.collapsed)this.toggleMenu(!1)};this.#i=Q(Bu);this.#n=p("button",{type:"button",class:"menu",part:"menu","aria-expanded":"false"},this.#i);this.#s=p("slot");this.#o=p("div",{class:"nav",part:"nav"},this.#s);this.#r=p("div",{class:"bar no-nav",part:"bar"});this.#a=0;this.#h=()=>{if(this.#a!==0)return;this.#a=requestAnimationFrame(()=>{this.#a=0,this.floating=window.scrollY>0})};this.#d=(e)=>{if(e.key==="Escape"&&this.menuOpen)this.toggleMenu(!1),this.#n.focus()};this.#u=(e)=>{if(this.menuOpen&&!e.composedPath().includes(this))this.toggleMenu(!1)};this.revealAfter="",this.overlay=!1,this.floating=!1,this.menuOpen=!1,this.menuLabel="Menu",this.menuBelow=600,this.collapsed=!1,this.size="default"}#c(){this.#e?.removeEventListener("change",this.#t);let e=Number(this.menuBelow);this.#e=window.matchMedia(`(max-width: ${(Number.isFinite(e)?e:600)-0.02}px)`),this.#e.addEventListener("change",this.#t),this.#t()}connectedCallback(){if(super.connectedCallback(),this.#c(),document.addEventListener("keydown",this.#d),document.addEventListener("pointerdown",this.#u,!0),document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>this.#f(),{once:!0});else this.#f()}disconnectedCallback(){this.#p(),this.#e?.removeEventListener("change",this.#t),this.#e=void 0,document.removeEventListener("keydown",this.#d),document.removeEventListener("pointerdown",this.#u,!0),super.disconnectedCallback()}toggleMenu(e=!this.menuOpen){if(e===this.menuOpen)return;this.menuOpen=e,this.dispatchEvent(new Event("toggle"))}#h;#d;#u;#p(){this.#l?.disconnect(),this.#l=void 0,window.removeEventListener("scroll",this.#h),cancelAnimationFrame(this.#a),this.#a=0}#f(){this.#p();let e=this.revealAfter?document.querySelector(this.revealAfter):null;if(e===null){window.addEventListener("scroll",this.#h,{passive:!0}),this.floating=window.scrollY>0;return}this.#l=new IntersectionObserver(([t])=>{if(t!==void 0)this.floating=!t.isIntersecting},{rootMargin:`-${this.offsetHeight}px 0px 0px 0px`}),this.#l.observe(e)}create(e){this.#n.addEventListener("click",()=>{this.toggleMenu()}),this.#o.addEventListener("click",(i)=>{if(i.composedPath().some((n)=>n instanceof HTMLAnchorElement))this.toggleMenu(!1)}),this.#s.addEventListener("slotchange",()=>{this.#r.classList.toggle("no-nav",this.#s.assignedNodes().every((i)=>i.nodeType===Node.TEXT_NODE&&i.textContent?.trim()===""))}),this.#r.append(this.#n,p("div",{class:"brand",part:"brand"},p("slot",{name:"brand"})),this.#o,p("div",{class:"actions",part:"actions"},p("slot",{name:"actions"})));let t=p("div",{class:"scrim",part:"scrim","aria-hidden":"true"});t.addEventListener("pointerdown",(i)=>i.preventDefault()),t.addEventListener("click",()=>this.toggleMenu(!1)),e.append(t,this.#r)}update(e){if(E(this.#n,"aria-label",this.menuLabel),E(this.#n,"aria-expanded",this.menuOpen?"true":"false"),ue(this.#i,this.menuOpen?Xy:Bu),e.has("revealAfter")&&this.isConnected)this.#f();if(e.has("menuBelow")&&this.#e!==void 0)this.#c()}}Pa.define("gw-app-bar");class Hi extends F{static styles=[_,O`
      :host {
        display: block;
        min-height: 1rem;
        background: var(
          --gw-skeleton-color,
          var(--gw-color-fill-neutral-resting)
        );
        border-radius: var(--gw-skeleton-radius, var(--gw-radius-control));
        /* Waits, fades in, then pulses, so a quick load never flashes it */
        animation:
          gw-appear var(--gw-motion-slow, 350ms) cubic-bezier(0.4, 0, 0.2, 1)
            var(--gw-motion-delay, 500ms) backwards,
          pulse 2s ease-in-out
            calc(var(--gw-motion-delay, 500ms) + var(--gw-motion-slow, 350ms))
            infinite;
      }

      @keyframes pulse {
        50% {
          opacity: 0.45;
        }
      }

      @media (forced-colors: active) {
        :host {
          background: GrayText;
        }
      }
    `];connectedCallback(){super.connectedCallback(),this.setAttribute("aria-hidden","true")}}class Ba extends Hi{static styles=[...Hi.styles,O`
      :host {
        display: inline-block;
        width: var(--gw-skeleton-width, 8rem);
        max-width: 100%;
        height: 1em;
        min-height: 0;
        vertical-align: middle;
      }
    `]}class Ha extends F{static properties={lines:{type:"number"}};static styles=[_,O`
      :host {
        display: flex;
        flex-direction: column;
        gap: 0.5em;
      }

      gw-skeleton-text {
        --gw-skeleton-width: 100%;
      }

      gw-skeleton-text:last-child:not(:first-child) {
        --gw-skeleton-width: 60%;
      }
    `];constructor(){super();this.lines=3}connectedCallback(){super.connectedCallback(),this.setAttribute("aria-hidden","true")}update(){this.renderRoot.replaceChildren(...Array.from({length:Math.max(1,this.lines||1)},()=>p("gw-skeleton-text",{part:"line"})))}}class Na extends Hi{static styles=[...Hi.styles,O`
      :host {
        display: inline-block;
        flex: none;
        width: var(--gw-icon-size, 1.25rem);
        height: var(--gw-icon-size, 1.25rem);
        min-height: 0;
        vertical-align: middle;
        border-radius: var(--gw-radius-pill);
      }
    `]}Hi.define("gw-skeleton");Ba.define("gw-skeleton-text");Ha.define("gw-skeleton-lines");Na.define("gw-skeleton-icon");var ht=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,wt=(e,t,i)=>Number.parseFloat(getComputedStyle(e).getPropertyValue(t))||i,Ct="cubic-bezier(0.4, 0, 0.2, 1)",Re=(e,{delay:t=0,duration:i}={})=>e.animate([{opacity:0},{opacity:1}],{delay:t,duration:ht()?0:i??wt(e,"--gw-motion-slow",350),easing:Ct,fill:"backwards"}),mi=(e,t)=>{let i=e.offsetHeight;if(t===i||t===0||ht())return;let n=wt(e,"--gw-motion-normal",250);e.animate({height:[`${t}px`,`${i}px`],overflow:["clip","clip"]},{duration:n,easing:"cubic-bezier(0.2, 0, 0, 1)"})},Hu=new WeakMap,Lt=(e,{key:t=(i)=>i}={})=>{if(ht()||document.hidden)return()=>{return};let i=new Map;for(let n of e.children){let r=t(n);if(r!==null&&r!==void 0)i.set(r,n.getBoundingClientRect())}return()=>{let n=[...e.children];for(let a of n)Hu.get(a)?.cancel();let r=getComputedStyle(e instanceof Element?e:e instanceof ShadowRoot?e.host:document.documentElement),s=Number.parseFloat(r.getPropertyValue("--gw-motion-normal"))||250,o=r.getPropertyValue("--gw-motion-easing").trim()||"cubic-bezier(0.2, 0, 0, 1)";for(let a of n){let l=t(a);if(l===null||l===void 0)continue;let c=a.getBoundingClientRect();if(c.width===0&&c.height===0)continue;let h=i.get(l);if(h===void 0||h.width===0&&h.height===0){if(i.size>0)a.animate([{opacity:0},{opacity:1}],{duration:s,easing:Ct,fill:"backwards"});continue}let d=h.left-c.left,u=h.top-c.top;if(Math.abs(d)<0.5&&Math.abs(u)<0.5)continue;Hu.set(a,a.animate([{translate:`${d}px ${u}px`},{translate:"0 0"}],{duration:s,easing:o,composite:"add"}))}}};var nE=(()=>{let e=new CSSStyleSheet,i=Object.entries({bottom:["0 100%","0 100%"],top:["0 -100%","0 -100%"],start:["-100% 0","100% 0"],end:["100% 0","-100% 0"]}).map(([s,[o,a]])=>`
      ::view-transition-new(*.gw-from-${s}):only-child {
        animation: var(--gw-motion-slow, 350ms)
          var(--gw-motion-easing-enter, ease-out) both gw-from-${s};
      }

      ::view-transition-old(*.gw-from-${s}):only-child {
        animation: var(--gw-motion-normal, 250ms)
          var(--gw-motion-easing-exit, ease-in) both gw-from-${s} reverse;
      }

      @keyframes gw-from-${s} {
        from {
          translate: ${o};
        }
      }

      :root:dir(rtl)::view-transition-new(*.gw-from-${s}):only-child,
      :root:dir(rtl)::view-transition-old(*.gw-from-${s}):only-child {
        animation-name: gw-from-${s}-rtl;
      }

      @keyframes gw-from-${s}-rtl {
        from {
          translate: ${a};
        }
      }`),n="var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease)",r=[["gw-forward","gw-to-start","gw-from-end-near"],["gw-back","gw-to-end","gw-from-start-near"]].map(([s,o,a])=>`
      :root:active-view-transition-type(${s})::view-transition-old(*.gw-page) {
        animation: var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both gw-fade-out-through, var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both ${o};
      }

      :root:active-view-transition-type(${s})::view-transition-new(*.gw-page) {
        animation: var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both gw-fade-in-through, var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both ${a};
      }`);return e.replaceSync(`@layer ${dr} {
    @media (prefers-reduced-motion: no-preference) {
      ::view-transition-group(*.gw-travel) {
        animation-duration: var(--gw-motion-slow, 350ms);
        animation-timing-function: var(--gw-motion-easing, ease);
      }
      ${i.join(`
`)}

      ::view-transition-old(*.gw-page) {
        animation: var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both gw-fade-out-through;
      }

      ::view-transition-new(*.gw-page) {
        animation: var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both gw-fade-in-through, var(--gw-motion-slow, 350ms) var(--gw-motion-easing, ease) both gw-grow;
      }
      ${r.join(`
`)}
    }

    @media (prefers-reduced-motion: reduce) {
      ::view-transition-group(*) {
        animation-name: none;
      }

      ::view-transition-old(*) {
        animation: var(--gw-motion-fade, 150ms) linear both gw-fade-out;
      }

      ::view-transition-new(*) {
        animation: var(--gw-motion-fade, 150ms) linear both gw-fade-in;
      }

      /* The browser's own crossfade blends a pair so it never dims half way;
         replacing its animation drops that, so it's set here. Inside an
         isolated pair a lone image draws just as it would without it */
      ::view-transition-image-pair(*) {
        isolation: isolate;
      }

      ::view-transition-old(*),
      ::view-transition-new(*) {
        mix-blend-mode: plus-lighter;
      }
    }

    @keyframes gw-fade-out {
      to {
        opacity: 0;
      }
    }

    @keyframes gw-fade-in {
      from {
        opacity: 0;
      }
    }

    @keyframes gw-fade-out-through {
      35%,
      100% {
        opacity: 0;
      }
    }

    @keyframes gw-fade-in-through {
      0%,
      35% {
        opacity: 0;
      }
    }

    @keyframes gw-grow {
      from {
        scale: 0.92;
      }
    }

    @keyframes gw-to-start {
      to {
        translate: calc(-30px * var(--gw-page-flip, 1)) 0;
      }
    }

    @keyframes gw-to-end {
      to {
        translate: calc(30px * var(--gw-page-flip, 1)) 0;
      }
    }

    @keyframes gw-from-end-near {
      from {
        translate: calc(30px * var(--gw-page-flip, 1)) 0;
      }
    }

    @keyframes gw-from-start-near {
      from {
        translate: calc(-30px * var(--gw-page-flip, 1)) 0;
      }
    }

    /* Start and end swap sides in a right-to-left page */
    :root:dir(rtl) {
      --gw-page-flip: -1;
    }
  }`),e})();class Va extends F{static properties={icon:{},label:{},tone:{reflect:!0},size:{reflect:!0},loading:{type:"boolean",reflect:!0}};static styles=[_,Pe("badge"),O`
      :host {
        display: inline-flex;
        max-width: 100%;
        vertical-align: middle;
      }

      /* 36px tall at medium, 12px padding, 8px between the 18px icon and
         the text */
      .badge {
        --gw-size: var(--gw-badge-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1.125rem * var(--gw-scale));

        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        box-sizing: border-box;
        max-width: 100%;
        height: calc(2.25rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-4) * var(--gw-size)) 0
          calc(var(--gw-space-3) * var(--gw-size));
        vertical-align: middle;
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-pill);
      }

      .icon {
        color: var(--gw-tone, var(--gw-color-accent));
      }

      .info {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .label {
        font-size: max(
          var(--gw-font-size-2xs),
          calc(var(--gw-font-size-2xs) * var(--gw-size))
        );
        line-height: 1.1;
        color: var(--gw-color-text-secondary);
      }

      .content {
        font-size: max(
          var(--gw-font-size-2xs),
          calc(var(--gw-font-size-xs) * var(--gw-size))
        );
        font-weight: var(--gw-font-weight-strong);
        line-height: 1.2;
        white-space: nowrap;
      }

      .value {
        display: inline-block;
      }
    `];#e;#t;#i;#n;#s;#o;constructor(){super();this.#e=p("span",{class:"badge",part:"badge"});this.#t=Q("",{part:"icon"});this.#i=p("gw-skeleton-icon");this.#n=p("span",{class:"label",part:"label"});this.#s=p("gw-skeleton-text",{style:"--gw-skeleton-width: 3rem"});this.#o=p("span",{class:"value"},p("slot"));this.icon="",this.label="",this.tone="accent",this.size="medium",this.loading=!1}create(e){this.#e.append(this.#t,this.#i,p("span",{class:"info"},this.#n,p("span",{class:"content",part:"value"},this.#s,this.#o))),e.append(this.#e)}update(e){let t=this.#o.hidden;if(E(this.#e,"aria-busy",this.loading?"true":null),ue(this.#t,this.icon),this.#t.style.display=this.icon?"":"none",this.#i.hidden=this.icon!==""||!this.loading,this.#n.textContent=this.label,this.#n.hidden=!this.label,this.#s.hidden=!this.loading,this.#o.hidden=this.loading,e.has("loading")&&t&&!this.loading)Re(this.#o)}}Va.define("gw-badge");class qa extends F{static properties={tone:{reflect:!0},open:{type:"boolean",reflect:!0},urgent:{type:"boolean"}};static styles=[_,O`
      :host {
        display: grid;
        grid-template-rows: 0fr;
        transition:
          grid-template-rows var(--gw-motion-normal) var(--gw-motion-easing),
          visibility var(--gw-motion-normal) allow-discrete;
        visibility: hidden;
      }

      :host([open]) {
        grid-template-rows: 1fr;
        visibility: visible;
      }

      .clip {
        min-height: 0;
        overflow: clip;
      }

      .bar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1) var(--gw-space-3);
        align-items: center;
        justify-content: center;
        min-height: var(--gw-banner-height, 2.5rem);
        /* On a touch screen, room for its small buttons' hit areas, which
           the clip would otherwise cut off */
        padding: max(var(--gw-space-1), (var(--gw-target-min, 0px) - 2rem) / 2)
          var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: var(--gw-tone-fill, var(--gw-color-fill-info-quiet));
        border-block-end: var(--gw-border-width) solid
          var(--gw-tone-border, var(--gw-color-border-info));
      }

      ::slotted([slot="icon"]) {
        color: var(--gw-tone, var(--gw-color-info));
      }

      ::slotted(p) {
        margin: 0;
      }
    `];#e;constructor(){super();this.#e=p("div",{class:"bar",part:"bar"},p("slot",{name:"icon"}),p("slot"),p("slot",{name:"actions"}));this.tone="info",this.open=!1,this.urgent=!1}create(e){e.append(p("div",{class:"clip"},this.#e))}update(){E(this.#e,"role",this.urgent?"alert":"status"),E(this,"aria-hidden",this.open?null:"true")}}qa.define("gw-banner");var Zy="M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z",Jy="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",e1=/^(\d{4})-(\d{2})-(\d{2})$/u,t1=/^(\d{4})-(\d{2})$/u,Wa=(e,t=2)=>String(e).padStart(t,"0"),ri=(e)=>`${Wa(e.getFullYear(),4)}-${Wa(e.getMonth()+1)}-${Wa(e.getDate())}`,nt=(e)=>{let t=e1.exec(e);if(t===null)return;let i=new Date(Number(t[1]),Number(t[2])-1,Number(t[3]));return ri(i)===e?i:void 0},i1=(e)=>{let t=t1.exec(e);if(t===null)return;let i=Number(t[2]);return i>=1&&i<=12?new Date(Number(t[1]),i-1,1):void 0},Nu=(e)=>ri(e).slice(0,7),ni=(e,t)=>new Date(e.getFullYear(),e.getMonth(),e.getDate()+t),Es=(e,t)=>{let i=new Date(e.getFullYear(),e.getMonth()+t+1,0).getDate();return new Date(e.getFullYear(),e.getMonth()+t,Math.min(e.getDate(),i))},n1=(e,t,i,n,r)=>{switch(e){case"ArrowLeft":return ni(t,r?1:-1);case"ArrowRight":return ni(t,r?-1:1);case"ArrowUp":return ni(t,-7);case"ArrowDown":return ni(t,7);case"Home":return ni(t,-i);case"End":return ni(t,6-i);case"PageUp":return Es(t,-n);case"PageDown":return Es(t,n);default:return}},Vu=(e)=>{try{let t=new Intl.Locale(e),i=t.getWeekInfo?.()??t.weekInfo;if(i!==void 0)return i.firstDay%7}catch{}return 1};class Ga extends F{static properties={value:{},month:{},min:{},max:{},marked:{type:"json"},unmarked:{reflect:!0},label:{},locale:{},firstDay:{type:"number",attribute:"first-day"},previousLabel:{attribute:"previous-label"},nextLabel:{attribute:"next-label"},markedLabel:{attribute:"marked-label"}};static styles=[_,O`
      /* Days sit side by side, so on a touch screen each is at least
         --gw-target-min across. On a narrow phone they shrink so seven fit
         across, with room for a popup's padding */
      :host {
        --gw-calendar-cell: var(
          --gw-calendar-day-size,
          min(max(2.5rem, var(--gw-target-min, 0px)), calc((100vw - 3rem) / 7))
        );

        display: inline-flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        font-size: var(--gw-font-size-s);
      }

      .header {
        display: flex;
        gap: var(--gw-space-1);
        align-items: center;
      }

      .title {
        flex: 1;
        min-width: 0;
        padding-inline-start: var(--gw-space-2);
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      table {
        border-spacing: 0;
        border-collapse: collapse;
      }

      th {
        width: var(--gw-calendar-cell);
        height: calc(var(--gw-calendar-cell) * 0.75);
        padding: 0;
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      td {
        padding: 0;
        text-align: center;
      }

      .day {
        position: relative;
        display: inline-grid;
        place-items: center;
        width: var(--gw-calendar-cell);
        height: var(--gw-calendar-cell);
        padding: 0;
        font: inherit;
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-text-strong);
        cursor: pointer;
        background: none;
        border: var(--gw-border-width) solid transparent;
        border-radius: var(--gw-radius-control);
        transition:
          color var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      .day:hover:not([aria-disabled="true"]) {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .day:active:not([aria-disabled="true"], [data-selected]) {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .day:focus-visible {
        outline-offset: calc(var(--gw-focus-width) * -1);
      }

      .day[data-outside] {
        color: var(--gw-color-text-secondary);
      }

      .day[data-today] {
        font-weight: var(--gw-font-weight-strong);
        border-color: var(--gw-color-border-loud);
      }

      .day[data-marked]::after {
        position: absolute;
        inset-block-end: calc(var(--gw-calendar-cell) * 0.12);
        inset-inline-start: 50%;
        width: 0.3125rem;
        height: 0.3125rem;
        content: "";
        background: var(--gw-calendar-mark, var(--gw-color-accent));
        border-radius: 50%;
        translate: -50% 0;
      }

      .day[data-dim] {
        opacity: var(--gw-calendar-dim-opacity, 0.45);
      }

      .day[aria-disabled="true"] {
        color: var(--gw-color-text-disabled);
        cursor: not-allowed;
      }

      .day[aria-disabled="true"][data-marked]::after {
        background: var(--gw-color-text-disabled);
      }

      .day[data-selected] {
        color: var(--gw-color-on-accent);
        background: var(--gw-color-fill-accent-resting);
        opacity: 1;
      }

      .day[data-selected]:hover {
        background: var(--gw-color-fill-accent-hovered);
      }

      .day[data-selected][data-marked]::after {
        background: currentColor;
      }

      /* Forced colors drop the fills, so the picked day takes the system's
         selection colors and the dot and today's ring draw in text colors */
      @media (forced-colors: active) {
        .day {
          forced-color-adjust: none;
          color: CanvasText;
          background: Canvas;
        }

        .day[data-today] {
          border-color: CanvasText;
        }

        .day[data-marked]::after {
          background: CanvasText;
        }

        .day[aria-disabled="true"],
        .day[data-outside] {
          color: GrayText;
        }

        .day[aria-disabled="true"][data-marked]::after {
          background: GrayText;
        }

        .day[data-selected],
        .day[data-selected]:hover {
          color: HighlightText;
          background: Highlight;
        }

        .day[data-selected][data-marked]::after {
          background: HighlightText;
        }

        .day:focus-visible {
          outline-color: Highlight;
        }
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;constructor(){super();this.#e=p("h2",{class:"title",part:"title","aria-live":"polite"});this.#t=p("gw-button",{part:"previous",variant:"neutral",appearance:"plain",labels:"hide",icon:Zy});this.#i=p("gw-button",{part:"next",variant:"neutral",appearance:"plain",labels:"hide",icon:Jy});this.#n=p("tr");this.#s=p("tbody");this.#o=p("table",{role:"grid",part:"grid"},p("thead",{},this.#n),this.#s);this.#w=(e)=>{let t=this.#h(),i=this.firstDay??Vu(this.#a),n=n1(e.key,t,(t.getDay()-i+7)%7,e.shiftKey?12:1,this.#y);if(n!==void 0){e.preventDefault(),this.#g(n);return}if(e.key==="Enter"||e.key===" "){e.preventDefault();let r=this.#b(e);if(r!==void 0)this.#m(r)}};this.value="",this.month="",this.min="",this.max="",this.marked=[],this.unmarked="normal",this.label="Calendar",this.locale="",this.firstDay=void 0,this.previousLabel="Previous month",this.nextLabel="Next month",this.markedLabel="marked"}focus(e){this.#r=void 0,this.#r=this.#d(this.#h()),this.#f(this.#r,!1),this.#x(),this.#l?.focus(e)}get#a(){return this.locale||this.closest("[lang]")?.getAttribute("lang")||navigator.language}get#c(){let e=i1(this.month);if(e!==void 0)return e;let t=nt(this.value)??new Date;return new Date(t.getFullYear(),t.getMonth(),1)}#h(){let e=this.#c,t=(r)=>r!==void 0&&r.getFullYear()===e.getFullYear()&&r.getMonth()===e.getMonth(),i=nt(this.value),n=new Date;if(t(this.#r)&&this.#r!==void 0)return this.#r;if(t(i)&&i!==void 0)return i;if(t(n))return new Date(n.getFullYear(),n.getMonth(),n.getDate());return e}#d(e){let t=nt(this.min),i=nt(this.max);if(t!==void 0&&e<t)return t;if(i!==void 0&&e>i)return i;return e}#u(e){return Array.isArray(this.marked)&&this.marked.includes(e)}#p(e){let t=nt(this.min),i=nt(this.max);if(t!==void 0&&e<t||i!==void 0&&e>i)return!0;return this.unmarked==="disabled"&&Array.isArray(this.marked)&&this.marked.length>0&&!this.#u(ri(e))}#f(e,t){let i=Nu(e);if(i===Nu(this.#c))return;if(this.month=i,t)this.dispatchEvent(new CustomEvent("month",{detail:{month:i},bubbles:!0,composed:!0}))}#g(e){this.#r=this.#d(e),this.#f(this.#r,!0),this.#x(),this.#l?.focus()}#m(e){if(this.#p(e))return;let t=ri(e);if(this.#r=e,this.#f(e,!0),t!==this.value)this.value=t,this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#b(e){let t=e.composedPath().find((i)=>i instanceof HTMLElement&&i.dataset.day!==void 0);return t instanceof HTMLElement?nt(t.dataset.day??""):void 0}#w;get#y(){return getComputedStyle(this).direction==="rtl"}create(e){this.#t.addEventListener("click",()=>{this.#r=Es(this.#h(),-1),this.#f(this.#r,!0)}),this.#i.addEventListener("click",()=>{this.#r=Es(this.#h(),1),this.#f(this.#r,!0)}),this.#s.addEventListener("click",(t)=>{let i=this.#b(t);if(i!==void 0)this.#m(i)}),this.#s.addEventListener("keydown",this.#w),e.append(p("div",{class:"header",part:"header"},this.#e,p("slot",{name:"header-actions"}),this.#t,this.#i),this.#o)}update(){E(this.#o,"aria-label",this.label||null),E(this.#t,"label",this.previousLabel),this.#t.textContent=this.previousLabel,E(this.#i,"label",this.nextLabel),this.#i.textContent=this.nextLabel,this.#x()}#x(){let e=this.#a,t=this.#c,i=this.firstDay??Vu(e),n=ri(this.#h()),r=ri(new Date),s=this.value,o=nt(this.min),a=nt(this.max),l=Array.isArray(this.marked)&&this.marked.length>0;this.#e.textContent=new Intl.DateTimeFormat(e,{month:"long",year:"numeric"}).format(t);let c=new Date(t.getFullYear(),t.getMonth(),0),h=new Date(t.getFullYear(),t.getMonth()+1,1);this.#t.disabled=o!==void 0&&c<o,this.#i.disabled=a!==void 0&&h>a;let d=new Intl.DateTimeFormat(e,{weekday:"short"}),u=new Intl.DateTimeFormat(e,{weekday:"long"}),f=new Intl.DateTimeFormat(e,{dateStyle:"full"}),m=ni(t,-((t.getDay()-i+7)%7));this.#n.replaceChildren(...Array.from({length:7},(x,S)=>{let I=ni(m,S);return p("th",{scope:"col",part:"weekday",abbr:u.format(I)},d.format(I))}));let b=[];for(let x=0;x<6;x+=1){let S=Array.from({length:7},(I,R)=>{let L=ni(m,x*7+R),A=ri(L),V=L.getMonth()!==t.getMonth(),j=this.#u(A),T=this.#p(L),U=A===s,B=A===r,D=l&&!j&&this.unmarked!=="normal",H=["day"];if(B)H.push("today");if(U)H.push("selected");if(j)H.push("marked");else if(l)H.push("unmarked");if(V)H.push("outside");let z=p("button",{type:"button",class:"day",part:H.join(" "),tabindex:A===n?"0":"-1","data-day":A,"data-outside":V,"data-today":B,"data-marked":j,"data-dim":D,"data-selected":U,"aria-disabled":T?"true":null,"aria-current":B?"date":null,"aria-label":j?`${f.format(L)}, ${this.markedLabel}`:f.format(L)},String(L.getDate()));if(A===n)this.#l=z;return p("td",{role:"gridcell","aria-selected":U?"true":"false"},z)});b.push(p("tr",{},...S))}let v=this.shadowRoot?.activeElement,y=v instanceof HTMLElement&&this.#s.contains(v);if(this.#s.replaceChildren(...b),y)this.#l?.focus()}}Ga.define("gw-calendar");class ja extends F{static properties={heading:{},description:{},icon:{},level:{type:"number"},href:{},titleLink:{attribute:"title-link",type:"boolean",reflect:!0},flush:{type:"boolean",reflect:!0},loading:{type:"boolean",reflect:!0},lines:{type:"number"}};static styles=[_,O`
      :host {
        display: block;
      }

      .card {
        display: flex;
        flex-direction: column;
        gap: var(--gw-card-gap, var(--gw-space-3));
        height: 100%;
        padding: var(--gw-card-padding, var(--gw-space-4));
        color: inherit;
        text-decoration: none;
        background: var(--gw-card-background, var(--gw-color-surface-raised));
        border: var(--gw-border-width) solid
          var(--gw-card-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-card-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-card-shadow, var(--gw-shadow-s));
      }

      :host([flush]) .card {
        padding: 0;
        overflow: hidden;
      }

      a.card {
        transition: border-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      a.card:hover,
      .card.linked:hover,
      a.card:active,
      .card.linked:active {
        border-color: var(--gw-color-border-accent);
      }

      a.card:active,
      .card.linked:active {
        transition-duration: var(--gw-motion-instant);
      }

      /* A card following a link in its heading slot */
      .card.linked {
        cursor: pointer;
        transition: border-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      .card.focused {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      ::slotted([slot="heading"]) {
        font: inherit;
        color: inherit;
      }

      ::slotted(a[slot="heading"]) {
        text-decoration: none;
        outline: none;
      }

      /* With title-link, only the heading is the link */
      .title a {
        color: inherit;
        text-decoration: none;
        border-radius: var(--gw-radius-chip);
      }

      .title a[href]:hover,
      :host([title-link]) ::slotted(a[slot="heading"]:hover) {
        color: var(--gw-color-accent);
        text-decoration: underline;
      }

      .title a[href]:focus-visible,
      :host([title-link]) ::slotted(a[slot="heading"]:focus-visible) {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
      }

      header > .icon {
        flex-shrink: 0;
        margin-inline-end: var(--gw-space-1);
        color: var(--gw-color-accent);
      }

      .titles {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        min-width: 0;
      }

      .title {
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      /* The divider runs to the card's edges */
      footer:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: inherit;
        margin-inline: calc(-1 * var(--gw-card-padding, var(--gw-space-4)));
        padding: var(--gw-space-3) var(--gw-card-padding, var(--gw-space-4)) 0;
        border-top: var(--gw-border-width) solid
          var(--gw-card-border-color, var(--gw-color-border-normal));
      }

      :host([flush]) footer:not([hidden]) {
        margin-inline: 0;
        padding-bottom: var(--gw-space-3);
      }

      .body:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: inherit;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;#g;#m;constructor(){super();this.#e=p("span");this.#t=p("a",{},this.#e);this.#i=p("gw-skeleton-text");this.#n=p("slot",{name:"heading"});this.#s=p("div",{class:"title",part:"heading",role:"heading","aria-level":"2"},this.#t,this.#n,this.#i);this.#o=p("span",{class:"description",part:"description"});this.#r=Q("",{part:"icon"});this.#l=p("header",{part:"header"},this.#r,p("div",{class:"titles"},this.#s,this.#o),p("slot",{name:"actions"}));this.#a=p("slot",{name:"footer"});this.#c=p("footer",{part:"footer",hidden:""},this.#a);this.#h=p("gw-skeleton-lines");this.#d=p("slot");this.#u=!0;this.#p=p("div",{class:"body",part:"body"},this.#d);this.#f=p("section",{class:"card",part:"card"});this.#g=!1;this.#m=!1;this.heading="",this.description="",this.icon="",this.level=2,this.href="",this.titleLink=!1,this.flush=!1,this.loading=!1,this.lines=3;let e=(i)=>{let n=this.#b();if(n===null||this.loading||this.titleLink)return;if(i.type==="auxclick"&&i.button!==1)return;let r=i.composedPath();if(r.slice(0,r.indexOf(this)).some((o)=>o instanceof HTMLElement&&o.matches("a, button, input, select, textarea, label, [tabindex], gw-button")))return;if(getSelection()?.toString())return;ur(n,i)};this.addEventListener("click",e),this.addEventListener("auxclick",e);let t=()=>{this.#f.classList.toggle("focused",!this.titleLink&&this.#b()?.matches(":focus-visible")===!0)};this.addEventListener("focusin",t),this.addEventListener("focusout",t),this.#n.addEventListener("slotchange",()=>{this.requestUpdate("heading")}),this.#a.addEventListener("slotchange",()=>{this.#c.hidden=this.#a.assignedNodes({flatten:!0}).length===0}),this.#d.addEventListener("slotchange",()=>{this.#u=this.#d.assignedNodes({flatten:!0}).every((i)=>i.nodeType===Node.TEXT_NODE&&!i.textContent?.trim()),this.requestUpdate("loading")})}#b(){let e=this.querySelector(":scope > [slot='heading']");if(e instanceof HTMLAnchorElement)return e;return e?.querySelector("a")??null}create(e){this.#f.append(this.#l,this.#h,this.#p,this.#c),e.append(this.#f)}update(e){let t=e.has("loading")&&this.#m&&this.#g!==this.loading,i=t?this.offsetHeight:0,n=Boolean(this.href)&&!this.titleLink;if((e.has("href")||e.has("titleLink"))&&this.#f.tagName==="A"!==n){let s=n?p("a",{class:"card",part:"card"}):p("section",{class:"card",part:"card"});s.append(...this.#f.childNodes),this.#f.replaceWith(s),this.#f=s}if(this.#f instanceof HTMLAnchorElement)this.#f.href=this.href;E(this.#t,"href",this.titleLink&&this.href?this.href:null),E(this.#f,"aria-busy",this.loading?"true":null);let r=this.querySelector(":scope > [slot='heading']")!==null;if(this.#f.classList.toggle("linked",this.#b()!==null&&!this.href&&!this.titleLink),this.#e.textContent=this.heading,this.#s.setAttribute("aria-level",String(this.level||2)),this.#o.textContent=this.description,this.#o.hidden=!this.description,ue(this.#r,this.icon),this.#r.toggleAttribute("hidden",!this.icon),this.#i.hidden=this.heading!==""||r||!this.loading,this.#l.hidden=!this.heading&&!this.description&&!this.icon&&!r&&!this.loading,this.#s.hidden=!this.heading&&!r&&!this.loading,this.#h.lines=this.lines,this.#h.hidden=!this.loading,this.#p.hidden=this.loading||this.#u,t){if(mi(this,i),!this.loading)Re(this.#p)}this.#g=this.loading,this.#m=!0}}ja.define("gw-card");var pr=(e,t=8)=>`
  --gw-beside-gap: var(--gw-${e}-gap, ${t}px);
  inset: auto;
  margin: var(--gw-beside-gap) 0;
  position-area: var(--gw-${e}-position-area, block-end span-inline-end);
  position-try-fallbacks:
    flip-block,
    flip-inline,
    flip-block flip-inline,
    --gw-beside-fit,
    --gw-beside-fit flip-inline;
`,Ts=`
  @position-try --gw-beside-fit {
    max-height: calc(100% - 2 * var(--gw-beside-gap, 8px));
  }
`;var r1=O`
  ${Ts}

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox) {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-2);
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  /* The display above, and gw-range's below, beat the browser's own
     [hidden] rule, so hidden hides them here, as the state layer does for
     the shadow hosts. A page's own display on one still wins */
  :where(
    gw-input,
    gw-select,
    gw-date-picker,
    gw-switch,
    gw-checkbox,
    gw-range
  )[hidden] {
    display: none;
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-field-heading {
    display: flex;
    gap: var(--gw-space-1);
    align-items: center;
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-field-heading > label {
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  /* The (i) button by the label that opens a field's longer help */
  :where(gw-input, gw-select, gw-date-picker) .gw-info {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: var(--gw-field-info-size, 1.5rem);
    height: var(--gw-field-info-size, 1.5rem);
    padding: 0;
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: var(--gw-radius-pill);
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:hover {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info[hidden] {
    display: none;
  }

  /* Its hit area reaches down only as far as the gap above the field, so
     it never covers the field, and takes the rest above */
  :where(gw-input, gw-select, gw-date-picker) .gw-info::after {
    --_gw-info-below: max(
      calc(var(--gw-space-2) * -1),
      min(0px, calc((100% - var(--gw-target-min, 0px)) / 2))
    );

    position: absolute;
    inset-block: min(
        0px,
        calc(100% - var(--gw-target-min, 0px) - var(--_gw-info-below))
      )
      var(--_gw-info-below);
    inset-inline: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info > .icon {
    width: calc(var(--gw-field-info-size, 1.5rem) * 2 / 3);
    height: calc(var(--gw-field-info-size, 1.5rem) * 2 / 3);
    fill: currentColor;
  }

  /* Sizes run xs to xl through --gw-field-scale, around 1 for medium, and
     the control's height follows the theme's density too */
  :where(gw-input, gw-select, gw-date-picker)[size="xs"] {
    --gw-field-scale: 0.6;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="small"] {
    --gw-field-scale: 0.8;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="large"] {
    --gw-field-scale: 1.2;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="xl"] {
    --gw-field-scale: 1.4;
  }

  :where(gw-input, gw-select, gw-date-picker)
    :where(input, textarea, .gw-select-trigger, .gw-date-picker-trigger) {
    --gw-field-size: var(--gw-field-scale, 1);
    --gw-icon-size: calc(
      1.25rem * var(--gw-field-size) * var(--gw-control-scale, 1)
    );

    width: 100%;
    min-height: calc(
      2.5rem * var(--gw-field-size) * var(--gw-control-scale, 1)
    );
    padding: 0 calc(var(--gw-space-3) * var(--gw-field-size));
    font: inherit;
    font-size: calc(var(--gw-font-size-s) * var(--gw-field-size));
    color: var(--gw-color-text-strong);
    background: var(--gw-color-surface-lower);
    border: var(--gw-border-width) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-control);
    transition: border-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  /* A hit area of at least --gw-target-min, past the field's top and bottom
     where it's shorter, as targetArea() gives the shadow root controls. An
     input's sits behind it, so a press on the input still lands there, and
     one around it focuses the input */
  :where(gw-select) .gw-select-trigger,
  :where(gw-date-picker) .gw-date-picker-trigger {
    position: relative;
  }

  :where(gw-select) .gw-select-trigger::after,
  :where(gw-date-picker) .gw-date-picker-trigger::after,
  :where(gw-input) .gw-input-control::after,
  :where(gw-input) .gw-reveal::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input) .gw-input-control::after {
    z-index: -1;
  }

  /* An icon inside the field, before the text, with the text moved clear of
     it */
  :where(gw-input) .gw-input-control {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
  }

  :where(gw-input) .gw-input-control > .icon {
    position: absolute;
    inset-inline-start: calc(var(--gw-space-3) * var(--gw-field-scale, 1));
    width: calc(1.125rem * var(--gw-field-scale, 1));
    height: calc(1.125rem * var(--gw-field-scale, 1));
    color: var(--gw-color-text-secondary);
    pointer-events: none;
    fill: currentColor;
  }

  :where(gw-input) .gw-input-control > .icon[hidden] {
    display: none;
  }

  :where(gw-input) .gw-input-control > .icon:not([hidden]) + input {
    padding-inline-start: calc(
      (var(--gw-space-3) * 2 + 1.125rem) * var(--gw-field-scale, 1)
    );
  }

  /* A textarea keeps the field's padding on every side and grows by its
     corner, never sideways out of the layout */
  :where(gw-input) textarea {
    display: block;
    /* Pill-shaped controls would make a tall box a stadium, so it rounds no
       more than a panel */
    border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
    padding-block: calc(var(--gw-space-2) * var(--gw-field-size));
    line-height: 1.5;
    resize: vertical;
  }

  :where(gw-input[monospace]) :is(input, textarea) {
    font-family: var(--gw-font-mono);
  }

  :where(gw-input) .gw-optional {
    font-weight: var(--gw-font-weight-regular);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-input) .gw-optional[hidden] {
    display: none;
  }

  /* The show and hide button sits inside the end of a password field, with
     the text kept clear of it */
  :where(gw-input) .gw-reveal {
    position: absolute;
    inset-inline-end: calc(var(--gw-space-1) * var(--gw-field-scale, 1));
    display: grid;
    place-items: center;
    width: calc(2rem * var(--gw-field-scale, 1));
    height: calc(2rem * var(--gw-field-scale, 1));
    padding: 0;
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: var(--gw-radius-control);
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-input) .gw-reveal:hover:not(:disabled) {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-input) .gw-reveal:active:not(:disabled) {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input) .gw-reveal:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  :where(gw-input) .gw-reveal:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  :where(gw-input) .gw-reveal[hidden] {
    display: none;
  }

  :where(gw-input) .gw-reveal > .icon {
    width: calc(1.125rem * var(--gw-field-scale, 1));
    height: calc(1.125rem * var(--gw-field-scale, 1));
    fill: currentColor;
  }

  :where(gw-input) .gw-input-control:has(> .gw-reveal:not([hidden])) > input {
    padding-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1)) * var(--gw-field-scale, 1)
    );
  }

  /* A suffix sits inside the end of the field, before any reveal button, with
     the text kept clear of it */
  :where(gw-input) .gw-input-suffix {
    position: absolute;
    inset-inline-end: calc(var(--gw-space-3) * var(--gw-field-scale, 1));
    font-size: calc(var(--gw-font-size-s) * var(--gw-field-scale, 1));
    color: var(--gw-color-text-secondary);
    white-space: nowrap;
    pointer-events: none;
  }

  :where(gw-input) .gw-input-suffix[hidden] {
    display: none;
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-reveal:not([hidden]))
    > .gw-input-suffix {
    inset-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1)) * var(--gw-field-scale, 1)
    );
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-input-suffix:not([hidden]))
    > input {
    padding-inline-end: calc(
      (var(--gw-space-3) + var(--gw-space-2)) * var(--gw-field-scale, 1) +
        var(--gw-input-suffix-width, 1ch)
    );
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-input-suffix:not([hidden])):has(
      > .gw-reveal:not([hidden])
    )
    > input {
    padding-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1) + var(--gw-space-2)) *
        var(--gw-field-scale, 1) + var(--gw-input-suffix-width, 1ch)
    );
  }

  /* The trigger shows the chosen option, with its icon, and a chevron with
     room around it that turns over while the list is open */
  :where(gw-select) .gw-select-trigger {
    display: flex;
    gap: calc(var(--gw-space-2) * var(--gw-field-size));
    align-items: center;
    padding-inline-end: calc(var(--gw-space-3) * var(--gw-field-size));
    text-align: start;
    cursor: pointer;
  }

  :where(gw-select) .gw-select-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* With an inline label the select sits among toolbar controls, so it's a
     pill that fits its content, like the toggles and buttons beside it */
  :where(gw-select[inline-label]) {
    display: inline-flex;
  }

  :where(gw-select[inline-label]) .gw-select-trigger {
    width: auto;
    padding-inline: calc(var(--gw-space-4) * var(--gw-field-size))
      calc(var(--gw-space-3) * var(--gw-field-size));
    border-radius: var(--gw-radius-pill);
  }

  /* An inline label reads as a quiet prefix to the value */
  :where(gw-select) .gw-select-inline-label {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  :where(gw-select) .gw-select-inline-label[hidden] {
    display: none;
  }

  :where(gw-select) .gw-select-value[data-placeholder] {
    color: var(--gw-color-text-secondary);
  }

  :where(gw-select) .gw-select-trigger > .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    fill: currentColor;
  }

  :where(gw-select) .gw-select-trigger > .icon:last-child {
    color: var(--gw-color-text-secondary);
    transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-select[open]) .gw-select-trigger > .icon:last-child {
    rotate: 180deg;
  }

  :where(gw-select) .gw-select-trigger > .icon[hidden] {
    display: none;
  }

  /* The list opens under the trigger, or over it when there's no room
     below, at least as wide as it and growing from its top edge, or as a
     bottom sheet sliding up on phones */
  :where(gw-select) .gw-select-popup {
    ${pr("select",6)}
    position: fixed;
    box-sizing: border-box;
    width: min(
      max(anchor-size(width), 14rem),
      calc(100vw - 2 * var(--gw-beside-gap))
    );
    max-width: calc(100vw - 2 * var(--gw-beside-gap));
    padding: 0;
    overflow: hidden;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-panel);
    box-shadow: var(--gw-shadow-l);
    opacity: 0;
    scale: 1 0.96;
    transform-origin: top;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      scale var(--gw-motion-normal) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  /* A column, so the list shrinks to the room there is and scrolls, keeping
     the search field and Clear in view */
  :where(gw-select) .gw-select-popup:popover-open {
    display: flex;
    flex-direction: column;
    opacity: 1;
    scale: 1;
  }

  @starting-style {
    :where(gw-select) .gw-select-popup:popover-open {
      opacity: 0;
      scale: 1 0.96;
    }
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${St}
    padding-block-end: env(safe-area-inset-bottom);
    --gw-option-list-height: var(--gw-select-sheet-height, 60vh);
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"]:popover-open {
    translate: 0 0;
  }

  @starting-style {
    :where(gw-select) .gw-select-popup[data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"]::backdrop {
    background: var(--gw-select-backdrop, rgb(0 0 0 / 40%));
  }

  /* With multiple, a row under the list: Clear empties the choice and Done
     closes the list, each half of it, or Done all of it with nothing to
     clear */
  :where(gw-select) .gw-select-actions {
    display: flex;
    flex: none;
    border-block-start: var(--gw-border-width) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-select) .gw-select-actions[hidden] {
    display: none;
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done) {
    display: block;
    flex: 1 1 0;
    min-width: 0;
    min-height: var(--gw-select-clear-height, 2.5rem);
    padding: 0 var(--gw-space-3);
    font: inherit;
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-select) .gw-select-done {
    color: var(--gw-color-accent);
  }

  :where(gw-select) .gw-select-clear + .gw-select-done {
    border-inline-start: var(--gw-border-width) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):hover {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done)[hidden] {
    display: none;
  }

  /* The date picker's trigger reads like the select's: a calendar icon, the
     day, and a chevron that turns over while the calendar is open */
  :where(gw-date-picker) .gw-date-picker-trigger {
    display: flex;
    gap: calc(var(--gw-space-2) * var(--gw-field-size));
    align-items: center;
    padding-inline-end: calc(var(--gw-space-3) * var(--gw-field-size));
    font-variant-numeric: tabular-nums;
    text-align: start;
    cursor: pointer;
  }

  :where(gw-date-picker) .gw-date-picker-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :where(gw-date-picker[inline-label]) {
    display: inline-flex;
  }

  :where(gw-date-picker[inline-label]) .gw-date-picker-trigger {
    width: auto;
    padding-inline: calc(var(--gw-space-4) * var(--gw-field-size))
      calc(var(--gw-space-3) * var(--gw-field-size));
    border-radius: var(--gw-radius-pill);
  }

  :where(gw-date-picker) .gw-date-picker-inline-label {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  :where(gw-date-picker) .gw-date-picker-inline-label[hidden] {
    display: none;
  }

  :where(gw-date-picker) .gw-date-picker-value[data-placeholder] {
    color: var(--gw-color-text-secondary);
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    color: var(--gw-color-text-secondary);
    fill: currentColor;
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon:last-child {
    transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-date-picker[open]) .gw-date-picker-trigger > .icon:last-child {
    rotate: 180deg;
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon[hidden] {
    display: none;
  }

  /* The calendar opens under the trigger, or over it when there's no room
     below, growing from its top edge */
  :where(gw-date-picker) .gw-date-picker-popup {
    ${pr("date-picker",6)}
    position: fixed;
    box-sizing: border-box;
    max-width: calc(100vw - 2 * var(--gw-beside-gap));
    padding: var(--gw-space-3);
    overflow: auto;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-panel);
    box-shadow: var(--gw-shadow-l);
    opacity: 0;
    scale: 1 0.96;
    transform-origin: top;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      scale var(--gw-motion-normal) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  :where(gw-date-picker) .gw-date-picker-popup:popover-open {
    opacity: 1;
    scale: 1;
  }

  @starting-style {
    :where(gw-date-picker) .gw-date-picker-popup:popover-open {
      opacity: 0;
      scale: 1 0.96;
    }
  }

  /* A bottom sheet on narrow or short screens, the calendar centered in it */
  :where(gw-date-picker) .gw-date-picker-popup[data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${St}
    padding-block-end: calc(var(--gw-space-3) + env(safe-area-inset-bottom));
  }

  :where(gw-date-picker)
    .gw-date-picker-popup[data-placement="sheet"]:popover-open {
    display: flex;
    flex-direction: column;
    align-items: center;
    translate: 0 0;
  }

  @starting-style {
    :where(gw-date-picker)
      .gw-date-picker-popup[data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  :where(gw-date-picker)
    .gw-date-picker-popup[data-placement="sheet"]::backdrop {
    background: var(--gw-date-picker-backdrop, rgb(0 0 0 / 40%));
  }

  /* Shortcuts sit in a wrapping row under the calendar */
  :where(gw-date-picker) .gw-date-picker-presets:not([hidden]) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gw-space-1);
    padding-top: var(--gw-space-2);
    margin-top: var(--gw-space-2);
    border-top: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-input) .gw-input-control:focus-within > .icon {
    color: var(--gw-color-text-strong);
  }

  :where(gw-input, gw-select, gw-date-picker)
    :where(input, textarea, .gw-select-trigger, .gw-date-picker-trigger):hover {
    border-color: var(--gw-color-border-loud);
  }

  /* A press shows within --gw-motion-instant, before the popup answers */
  :where(gw-select, gw-date-picker)
    :where(.gw-select-trigger, .gw-date-picker-trigger):active {
    background: var(--gw-color-fill-neutral-hovered);
    border-color: var(--gw-color-border-loud);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    :where(
      input,
      textarea,
      .gw-select-trigger,
      .gw-date-picker-trigger
    ):focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-input, gw-select, gw-date-picker) [aria-invalid="true"] {
    border-color: var(--gw-color-border-danger);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    :disabled {
    color: var(--gw-color-text-disabled);
    cursor: not-allowed;
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox) .gw-hint {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    .gw-error {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-danger);
  }

  /* At least --gw-target-min tall, so ones stacked one above another make
     room for each other's hit areas rather than overlapping, which only
     grows them on a touch screen */
  :where(gw-switch, gw-checkbox) > label {
    position: relative;
    display: inline-flex;
    gap: var(--gw-space-3);
    align-items: center;
    min-block-size: var(--gw-target-min, 0px);
    font-size: var(--gw-font-size-s);
    cursor: pointer;
  }

  /* A hit area of at least --gw-target-min, past the label's edges where
     it's smaller, as targetArea() gives the shadow root controls */
  :where(gw-switch, gw-checkbox) > label::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input, gw-switch, gw-checkbox, gw-select, gw-date-picker)
    .gw-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  :where(gw-checkbox) input {
    width: var(--gw-checkbox-size, 1.125rem);
    height: var(--gw-checkbox-size, 1.125rem);
    margin: 0;
    accent-color: var(--gw-color-fill-accent-resting);
  }

  :where(gw-switch) input {
    position: relative;
    flex: none;
    width: var(--gw-switch-width, 2.5rem);
    height: var(--gw-switch-height, 1.5rem);
    margin: 0;
    cursor: pointer;
    appearance: none;
    background: var(--gw-color-surface-lower);
    border: var(--gw-border-width) solid var(--gw-color-border-loud);
    border-radius: var(--gw-radius-pill);
    transition:
      background-color var(--gw-motion-normal) var(--gw-motion-easing),
      border-color var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-switch) input::after {
    position: absolute;
    inset-block-start: 0.1875rem;
    inset-inline-start: 0.1875rem;
    width: calc(var(--gw-switch-height, 1.5rem) - 0.5rem);
    height: calc(var(--gw-switch-height, 1.5rem) - 0.5rem);
    content: "";
    background: var(--gw-color-text-secondary);
    border-radius: 50%;
    transition:
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      background-color var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-switch) input:checked {
    background: var(--gw-color-fill-accent-resting);
    border-color: transparent;
  }

  :where(gw-switch) input:checked::after {
    translate: calc(
        var(--gw-switch-width, 2.5rem) - var(--gw-switch-height, 1.5rem)
      )
      0;
    background: var(--gw-color-on-accent);
  }

  :where(gw-switch) input:disabled {
    opacity: 0.5;
  }

  /* Forced colors drop the thumb's and track's fills, so the switch draws
     in system colors: a text-colored thumb, and a highlighted track on */
  @media (forced-colors: active) {
    :where(gw-switch) input {
      forced-color-adjust: none;
      background: Canvas;
      border-color: CanvasText;
    }

    :where(gw-switch) input::after {
      background: CanvasText;
    }

    :where(gw-switch) input:checked {
      background: Highlight;
      border-color: Highlight;
    }

    :where(gw-switch) input:checked::after {
      background: HighlightText;
    }

    :where(gw-switch) input:disabled {
      border-color: GrayText;
    }

    :where(gw-switch) input:disabled::after {
      background: GrayText;
    }

    :where(gw-switch) input:focus-visible {
      outline-color: Highlight;
    }
  }

  :where(gw-range) {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-2);
    min-width: 0;
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  :where(gw-range) > label {
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  :where(gw-range) .gw-range-row {
    display: flex;
    gap: var(--gw-space-3);
    align-items: center;
  }

  :where(gw-range) .gw-range-control {
    position: relative;
    display: block;
    flex: 1;
    min-width: 0;
  }

  /* The value beside the track, with readout */
  :where(gw-range) .gw-range-readout {
    min-width: 5ch;
    font-size: var(--gw-font-size-s);
    font-variant-numeric: tabular-nums;
    color: var(--gw-color-text-secondary);
    text-align: end;
    white-space: nowrap;
  }

  :where(gw-range) .gw-range-readout[hidden] {
    display: none;
  }

  /* The input is at least --gw-target-min tall, with the track centered in
     it, and gives the extra back as a negative margin so the row keeps its
     height */
  :where(gw-range) input {
    display: block;
    width: 100%;
    block-size: max(var(--gw-range-thumb, 1rem), var(--gw-target-min, 0px));
    margin: 0;
    margin-block: min(
      0px,
      calc((var(--gw-range-thumb, 1rem) - var(--gw-target-min, 0px)) / 2)
    );
    accent-color: var(--gw-color-fill-accent-resting);
    cursor: pointer;
  }

  :where(gw-range) input:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-range) input:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  /* The value above the thumb while it's held */
  :where(gw-range) .gw-range-bubble {
    position: absolute;
    bottom: calc(100% + var(--gw-space-1));
    padding: var(--gw-space-1) var(--gw-space-2);
    font-size: var(--gw-font-size-xs);
    font-variant-numeric: tabular-nums;
    color: var(--gw-color-on-accent);
    white-space: nowrap;
    pointer-events: none;
    background: var(--gw-color-fill-accent-resting);
    border-radius: var(--gw-radius-control);
    box-shadow: var(--gw-shadow-s);
    translate: -50% 0;
  }

  :where(gw-range) .gw-range-bubble[hidden] {
    display: none;
  }

  :where(gw-range) .gw-hint {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-range) .gw-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`,Ni=(e,t)=>{let i=e.getRootNode();if(i instanceof Document||i instanceof ShadowRoot){if(!i.adoptedStyleSheets.includes(t))i.adoptedStyleSheets=[...i.adoptedStyleSheets,t]}},qu=0,Nt=()=>(qu+=1,`gw-field-${qu}`);class Mt extends F{static shadow=!1;connectedCallback(){super.connectedCallback(),Ni(this,r1)}}class Os extends Mt{static properties={label:{},name:{},value:{},hint:{},checked:{type:"boolean"},disabled:{type:"boolean"},labelHidden:{type:"boolean",attribute:"label-hidden"}};#e;#t;#i;#n;get controlRole(){return}constructor(){super();this.#e=Nt();this.#t=p("input",{type:"checkbox"});this.#i=p("span");this.#n=p("p",{class:"gw-hint",id:`${this.#e}-hint`});this.label="",this.name="",this.value="on",this.hint="",this.checked=!1,this.disabled=!1,this.labelHidden=!1}create(e){E(this.#t,"role",this.controlRole),this.#t.addEventListener("change",()=>{this.checked=this.#t.checked}),e.append(p("label",{},this.#t,this.#i),this.#n)}update(){let e=this.#t;E(e,"name",this.name||null),e.value=this.value,E(e,"aria-describedby",this.hint?this.#n.id:null),e.disabled=this.disabled,e.checked=this.checked,this.#i.textContent=this.label,this.#i.className=this.labelHidden?"gw-visually-hidden":"",this.#n.textContent=this.hint,this.#n.hidden=!this.hint}}class $a extends Os{get controlRole(){return"switch"}}Os.define("gw-checkbox");$a.define("gw-switch");class Ka extends F{static properties={tone:{reflect:!0},icon:{},swatch:{},loading:{type:"boolean",reflect:!0},size:{reflect:!0}};static styles=[_,Pe("chip"),O`
      :host {
        display: inline-flex;
      }

      /* 32px at medium, with 12px padding */
      .chip {
        --gw-size: var(--gw-chip-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1rem * var(--gw-scale));

        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        box-sizing: border-box;
        height: calc(2rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-3) * var(--gw-size));
        font-size: max(
          var(--gw-font-size-2xs),
          calc(var(--gw-font-size-xs) * var(--gw-size))
        );
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: var(--gw-tone-fill, var(--gw-color-fill-neutral-resting));
        border: var(--gw-border-width) solid
          var(--gw-tone-border, var(--gw-color-border-quiet));
        border-radius: var(--gw-radius-chip);
      }

      .content {
        display: inline-flex;
        gap: inherit;
        align-items: center;
      }

      /* A color dot in the icon's place */
      .swatch {
        flex: none;
        width: calc(var(--gw-icon-size) * 0.6);
        height: calc(var(--gw-icon-size) * 0.6);
        border: 1px solid
          alpha(from var(--gw-color-text-primary) / calc(alpha * 0.2));
        border-radius: 50%;
      }
    `];#e;#t;#i;#n;#s;constructor(){super();this.#e=Q("",{part:"icon"});this.#t=p("span",{class:"swatch",part:"swatch","aria-hidden":"true"});this.#i=p("span",{class:"chip",part:"chip"});this.#n=p("gw-skeleton-text",{style:"--gw-skeleton-width: 3.5rem"});this.#s=p("span",{class:"content"},p("slot",{name:"icon"},this.#e,this.#t),p("slot"));this.tone="neutral",this.icon="",this.swatch="",this.loading=!1,this.size="medium"}create(e){this.#i.append(this.#n,this.#s),e.append(this.#i)}update(e){let t=this.#s.hidden;if(ue(this.#e,this.icon),this.#e.toggleAttribute("hidden",!this.icon),this.#t.style.background=this.swatch,this.#t.hidden=this.swatch===""||this.icon!=="",E(this.#i,"aria-busy",this.loading?"true":null),this.#n.hidden=!this.loading,this.#s.hidden=this.loading,e.has("loading")&&t&&!this.loading)Re(this.#s)}}Ka.define("gw-chip");var $u=1024,s1=0;class Fs{constructor(e,t){this.from=e,this.to=t}}class oe{constructor(e={}){this.id=s1++,this.perNode=!!e.perNode,this.deserialize=e.deserialize||(()=>{throw Error("This node type doesn't define a deserialize function")}),this.combine=e.combine||null}add(e){if(this.perNode)throw RangeError("Can't add per-node props to node types");if(typeof e!="function")e=$e.match(e);return(t)=>{let i=e(t);return i===void 0?null:[this,i]}}}oe.closedBy=new oe({deserialize:(e)=>e.split(" ")});oe.openedBy=new oe({deserialize:(e)=>e.split(" ")});oe.group=new oe({deserialize:(e)=>e.split(" ")});oe.isolate=new oe({deserialize:(e)=>{if(e&&e!="rtl"&&e!="ltr"&&e!="auto")throw RangeError("Invalid value for isolate: "+e);return e||"auto"}});oe.contextHash=new oe({perNode:!0});oe.lookAhead=new oe({perNode:!0});oe.mounted=new oe({perNode:!0});class bn{constructor(e,t,i,n=!1){this.tree=e,this.overlay=t,this.parser=i,this.bracketed=n}static get(e){return e&&e.props&&e.props[oe.mounted.id]}}var o1=Object.create(null);class $e{constructor(e,t,i,n=0){this.name=e,this.props=t,this.id=i,this.flags=n}static define(e){let t=e.props&&e.props.length?Object.create(null):o1,i=(e.top?1:0)|(e.skipped?2:0)|(e.error?4:0)|(e.name==null?8:0),n=new $e(e.name||"",t,e.id,i);if(e.props)for(let r of e.props){if(!Array.isArray(r))r=r(n);if(r){if(r[0].perNode)throw RangeError("Can't store a per-node prop on a node type");t[r[0].id]=r[1]}}return n}prop(e){return this.props[e.id]}get isTop(){return(this.flags&1)>0}get isSkipped(){return(this.flags&2)>0}get isError(){return(this.flags&4)>0}get isAnonymous(){return(this.flags&8)>0}is(e){if(typeof e=="string"){if(this.name==e)return!0;let t=this.prop(oe.group);return t?t.indexOf(e)>-1:!1}return this.id==e}static match(e){let t=Object.create(null);for(let i in e)for(let n of i.split(" "))t[n]=e[i];return(i)=>{for(let n=i.prop(oe.group),r=-1;r<(n?n.length:0);r++){let s=t[r<0?i.name:n[r]];if(s)return s}}}}$e.none=new $e("",Object.create(null),0,8);class mr{constructor(e){this.types=e;for(let t=0;t<e.length;t++)if(e[t].id!=t)throw RangeError("Node type ids should correspond to array positions when creating a node set")}extend(...e){let t=[];for(let i of this.types){let n=null;for(let r of e){let s=r(i);if(s){if(!n)n=Object.assign({},i.props);let o=s[1],a=s[0];if(a.combine&&a.id in n)o=a.combine(n[a.id],o);n[a.id]=o}}t.push(n?new $e(i.name,n,i.id,i.flags):i)}return new mr(t)}}var Rs=new WeakMap,Wu=new WeakMap,ve;(function(e){e[e.ExcludeBuffers=1]="ExcludeBuffers",e[e.IncludeAnonymous=2]="IncludeAnonymous",e[e.IgnoreMounts=4]="IgnoreMounts",e[e.IgnoreOverlays=8]="IgnoreOverlays",e[e.EnterBracketed=16]="EnterBracketed"})(ve||(ve={}));class ke{constructor(e,t,i,n,r){if(this.type=e,this.children=t,this.positions=i,this.length=n,this.props=null,r&&r.length){this.props=Object.create(null);for(let[s,o]of r)this.props[typeof s=="number"?s:s.id]=o}}toString(){let e=bn.get(this);if(e&&!e.overlay)return e.tree.toString();let t="";for(let i of this.children){let n=i.toString();if(n){if(t)t+=",";t+=n}}return!this.type.name?t:(/\W/.test(this.type.name)&&!this.type.isError?JSON.stringify(this.type.name):this.type.name)+(t.length?"("+t+")":"")}cursor(e=0){return new _s(this.topNode,e)}cursorAt(e,t=0,i=0){let n=Rs.get(this)||this.topNode,r=new _s(n);return r.moveTo(e,t),Rs.set(this,r._tree),r}get topNode(){return new bt(this,0,0,null)}resolve(e,t=0){let i=gr(Rs.get(this)||this.topNode,e,t,!1);return Rs.set(this,i),i}resolveInner(e,t=0){let i=gr(Wu.get(this)||this.topNode,e,t,!0);return Wu.set(this,i),i}resolveStack(e,t=0){return a1(this,e,t)}iterate(e){let{enter:t,leave:i,from:n=0,to:r=this.length}=e,s=e.mode||0,o=(s&ve.IncludeAnonymous)>0;for(let a=this.cursor(s|ve.IncludeAnonymous);;){let l=!1;if(a.from<=r&&a.to>=n&&(!o&&a.type.isAnonymous||t(a)!==!1)){if(a.firstChild())continue;l=!0}for(;;){if(l&&i&&(o||!a.type.isAnonymous))i(a);if(a.nextSibling())break;if(!a.parent())return;l=!0}}}prop(e){return!e.perNode?this.type.prop(e):this.props?this.props[e.id]:void 0}get propValues(){let e=[];if(this.props)for(let t in this.props)e.push([+t,this.props[t]]);return e}balance(e={}){return this.children.length<=8?this:Za($e.none,this.children,this.positions,0,this.children.length,0,this.length,(t,i,n)=>new ke(this.type,t,i,n,this.propValues),e.makeTree||((t,i,n)=>new ke($e.none,t,i,n)))}static build(e){return l1(e)}}ke.empty=new ke($e.none,[],[],0);class Ya{constructor(e,t){this.buffer=e,this.index=t}get id(){return this.buffer[this.index-4]}get start(){return this.buffer[this.index-3]}get end(){return this.buffer[this.index-2]}get size(){return this.buffer[this.index-1]}get pos(){return this.index}next(){this.index-=4}fork(){return new Ya(this.buffer,this.index)}}class bi{constructor(e,t,i){this.buffer=e,this.length=t,this.set=i}get type(){return $e.none}toString(){let e=[];for(let t=0;t<this.buffer.length;)e.push(this.childString(t)),t=this.buffer[t+3];return e.join(",")}childString(e){let t=this.buffer[e],i=this.buffer[e+3],n=this.set.types[t],r=n.name;if(/\W/.test(r)&&!n.isError)r=JSON.stringify(r);if(e+=4,i==e)return r;let s=[];while(e<i)s.push(this.childString(e)),e=this.buffer[e+3];return r+"("+s.join(",")+")"}findChild(e,t,i,n,r){let{buffer:s}=this,o=-1;for(let a=e;a!=t;a=s[a+3])if(Ku(r,n,s[a+1],s[a+2])){if(o=a,i>0)break}return o}slice(e,t,i){let n=this.buffer,r=new Uint16Array(t-e),s=0;for(let o=e,a=0;o<t;){r[a++]=n[o++],r[a++]=n[o++]-i;let l=r[a++]=n[o++]-i;r[a++]=n[o++]-e,s=Math.max(s,l)}return new bi(r,s,this.set)}}function Ku(e,t,i,n){switch(e){case-2:return i<t;case-1:return n>=t&&i<t;case 0:return i<t&&n>t;case 1:return i<=t&&n>t;case 2:return n>t;case 4:return!0}}function gr(e,t,i,n){var r;while(e.from==e.to||(i<1?e.from>=t:e.from>t)||(i>-1?e.to<=t:e.to<t)){let o=!n&&e instanceof bt&&e.index<0?null:e.parent;if(!o)return e;e=o}let s=n?0:ve.IgnoreOverlays;if(n){for(let o=e,a=o.parent;a;o=a,a=o.parent)if(o instanceof bt&&o.index<0&&((r=a.enter(t,i,s))===null||r===void 0?void 0:r.from)!=o.from)e=a}for(;;){let o=e.enter(t,i,s);if(!o)return e;e=o}}class Qa{cursor(e=0){return new _s(this,e)}getChild(e,t=null,i=null){let n=Gu(this,e,t,i);return n.length?n[0]:null}getChildren(e,t=null,i=null){return Gu(this,e,t,i)}resolve(e,t=0){return gr(this,e,t,!1)}resolveInner(e,t=0){return gr(this,e,t,!0)}matchContext(e){return Ua(this.parent,e)}enterUnfinishedNodesBefore(e){let t=this.childBefore(e),i=this;while(t){let n=t.lastChild;if(!n||n.to!=t.to)break;if(n.type.isError&&n.from==n.to)i=t,t=n.prevSibling;else t=n}return i}get node(){return this}get next(){return this.parent}}class bt extends Qa{constructor(e,t,i,n){super();this._tree=e,this.from=t,this.index=i,this._parent=n}get type(){return this._tree.type}get name(){return this._tree.type.name}get to(){return this.from+this._tree.length}nextChild(e,t,i,n,r=0){for(let s=this;;){for(let{children:o,positions:a}=s._tree,l=t>0?o.length:-1;e!=l;e+=t){let c=o[e],h=a[e]+s.from,d;if(!(r&ve.EnterBracketed&&c instanceof ke&&(d=bn.get(c))&&!d.overlay&&d.bracketed&&i>=h&&i<=h+c.length)&&!Ku(n,i,h,h+c.length))continue;if(c instanceof bi){if(r&ve.ExcludeBuffers)continue;let u=c.findChild(0,c.buffer.length,t,i-h,n);if(u>-1)return new wi(new Uu(s,c,e,h),null,u)}else if(r&ve.IncludeAnonymous||(!c.type.isAnonymous||Xa(c))){let u;if(!(r&ve.IgnoreMounts)&&(u=bn.get(c))&&!u.overlay)return new bt(u.tree,h,e,s);let f=new bt(c,h,e,s);return r&ve.IncludeAnonymous||!f.type.isAnonymous?f:f.nextChild(t<0?c.children.length-1:0,t,i,n,r)}}if(r&ve.IncludeAnonymous||!s.type.isAnonymous)return null;if(s.index>=0)e=s.index+t;else e=t<0?-1:s._parent._tree.children.length;if(s=s._parent,!s)return null}}get firstChild(){return this.nextChild(0,1,0,4)}get lastChild(){return this.nextChild(this._tree.children.length-1,-1,0,4)}childAfter(e){return this.nextChild(0,1,e,2)}childBefore(e){return this.nextChild(this._tree.children.length-1,-1,e,-2)}prop(e){return this._tree.prop(e)}enter(e,t,i=0){let n;if(!(i&ve.IgnoreOverlays)&&(n=bn.get(this._tree))&&n.overlay){let r=e-this.from,s=i&ve.EnterBracketed&&n.bracketed;for(let{from:o,to:a}of n.overlay)if((t>0||s?o<=r:o<r)&&(t<0||s?a>=r:a>r))return new bt(n.tree,n.overlay[0].from+this.from,-1,this)}return this.nextChild(0,1,e,t,i)}nextSignificantParent(){let e=this;while(e.type.isAnonymous&&e._parent)e=e._parent;return e}get parent(){return this._parent?this._parent.nextSignificantParent():null}get nextSibling(){return this._parent&&this.index>=0?this._parent.nextChild(this.index+1,1,0,4):null}get prevSibling(){return this._parent&&this.index>=0?this._parent.nextChild(this.index-1,-1,0,4):null}get tree(){return this._tree}toTree(){return this._tree}toString(){return this._tree.toString()}}function Gu(e,t,i,n){let r=e.cursor(),s=[];if(!r.firstChild())return s;if(i!=null){for(let o=!1;!o;)if(o=r.type.is(i),!r.nextSibling())return s}for(;;){if(n!=null&&r.type.is(n))return s;if(r.type.is(t))s.push(r.node);if(!r.nextSibling())return n==null?s:[]}}function Ua(e,t,i=t.length-1){for(let n=e;i>=0;n=n.parent){if(!n)return!1;if(!n.type.isAnonymous){if(t[i]&&t[i]!=n.name)return!1;i--}}return!0}class Uu{constructor(e,t,i,n){this.parent=e,this.buffer=t,this.index=i,this.start=n}}class wi extends Qa{get name(){return this.type.name}get from(){return this.context.start+this.context.buffer.buffer[this.index+1]}get to(){return this.context.start+this.context.buffer.buffer[this.index+2]}constructor(e,t,i){super();this.context=e,this._parent=t,this.index=i,this.type=e.buffer.set.types[e.buffer.buffer[i]]}child(e,t,i){let{buffer:n}=this.context,r=n.findChild(this.index+4,n.buffer[this.index+3],e,t-this.context.start,i);return r<0?null:new wi(this.context,this,r)}get firstChild(){return this.child(1,0,4)}get lastChild(){return this.child(-1,0,4)}childAfter(e){return this.child(1,e,2)}childBefore(e){return this.child(-1,e,-2)}prop(e){return this.type.prop(e)}enter(e,t,i=0){if(i&ve.ExcludeBuffers)return null;let{buffer:n}=this.context,r=n.findChild(this.index+4,n.buffer[this.index+3],t>0?1:-1,e-this.context.start,t);return r<0?null:new wi(this.context,this,r)}get parent(){return this._parent||this.context.parent.nextSignificantParent()}externalSibling(e){return this._parent?null:this.context.parent.nextChild(this.context.index+e,e,0,4)}get nextSibling(){let{buffer:e}=this.context,t=e.buffer[this.index+3];if(t<(this._parent?e.buffer[this._parent.index+3]:e.buffer.length))return new wi(this.context,this._parent,t);return this.externalSibling(1)}get prevSibling(){let{buffer:e}=this.context,t=this._parent?this._parent.index+4:0;if(this.index==t)return this.externalSibling(-1);return new wi(this.context,this._parent,e.findChild(t,this.index,-1,0,4))}get tree(){return null}toTree(){let e=[],t=[],{buffer:i}=this.context,n=this.index+4,r=i.buffer[this.index+3];if(r>n){let s=i.buffer[this.index+1];e.push(i.slice(n,r,s)),t.push(0)}return new ke(this.type,e,t,this.to-this.from)}toString(){return this.context.buffer.childString(this.index)}}function Yu(e){if(!e.length)return null;let t=0,i=e[0];for(let s=1;s<e.length;s++){let o=e[s];if(o.from>i.from||o.to<i.to)i=o,t=s}let n=i instanceof bt&&i.index<0?null:i.parent,r=e.slice();if(n)r[t]=n;else r.splice(t,1);return new Qu(r,i)}class Qu{constructor(e,t){this.heads=e,this.node=t}get next(){return Yu(this.heads)}}function a1(e,t,i){let n=e.resolveInner(t,i),r=null;for(let s=n instanceof bt?n:n.context.parent;s;s=s.parent)if(s.index<0){let o=s.parent;(r||(r=[n])).push(o.resolve(t,i)),s=o}else{let o=bn.get(s.tree);if(o&&o.overlay&&o.overlay[0].from<=t&&o.overlay[o.overlay.length-1].to>=t){let a=new bt(o.tree,o.overlay[0].from+s.from,-1,s);(r||(r=[n])).push(gr(a,t,i,!1))}}return r?Yu(r):n}class _s{get name(){return this.type.name}constructor(e,t=0){if(this.buffer=null,this.stack=[],this.index=0,this.bufferNode=null,this.mode=t&~ve.EnterBracketed,e instanceof bt)this.yieldNode(e);else{this._tree=e.context.parent,this.buffer=e.context;for(let i=e._parent;i;i=i._parent)this.stack.unshift(i.index);this.bufferNode=e,this.yieldBuf(e.index)}}yieldNode(e){if(!e)return!1;return this._tree=e,this.type=e.type,this.from=e.from,this.to=e.to,!0}yieldBuf(e,t){this.index=e;let{start:i,buffer:n}=this.buffer;return this.type=t||n.set.types[n.buffer[e]],this.from=i+n.buffer[e+1],this.to=i+n.buffer[e+2],!0}yield(e){if(!e)return!1;if(e instanceof bt)return this.buffer=null,this.yieldNode(e);return this.buffer=e.context,this.yieldBuf(e.index,e.type)}toString(){return this.buffer?this.buffer.buffer.childString(this.index):this._tree.toString()}enterChild(e,t,i){if(!this.buffer)return this.yield(this._tree.nextChild(e<0?this._tree._tree.children.length-1:0,e,t,i,this.mode));let{buffer:n}=this.buffer,r=n.findChild(this.index+4,n.buffer[this.index+3],e,t-this.buffer.start,i);if(r<0)return!1;return this.stack.push(this.index),this.yieldBuf(r)}firstChild(){return this.enterChild(1,0,4)}lastChild(){return this.enterChild(-1,0,4)}childAfter(e){return this.enterChild(1,e,2)}childBefore(e){return this.enterChild(-1,e,-2)}enter(e,t,i=this.mode){if(!this.buffer)return this.yield(this._tree.enter(e,t,i));return i&ve.ExcludeBuffers?!1:this.enterChild(1,e,t)}parent(){if(!this.buffer)return this.yieldNode(this.mode&ve.IncludeAnonymous?this._tree._parent:this._tree.parent);if(this.stack.length)return this.yieldBuf(this.stack.pop());let e=this.mode&ve.IncludeAnonymous?this.buffer.parent:this.buffer.parent.nextSignificantParent();return this.buffer=null,this.yieldNode(e)}sibling(e){if(!this.buffer)return!this._tree._parent?!1:this.yield(this._tree.index<0?null:this._tree._parent.nextChild(this._tree.index+e,e,0,4,this.mode));let{buffer:t}=this.buffer,i=this.stack.length-1;if(e<0){let n=i<0?0:this.stack[i]+4;if(this.index!=n)return this.yieldBuf(t.findChild(n,this.index,-1,0,4))}else{let n=t.buffer[this.index+3];if(n<(i<0?t.buffer.length:t.buffer[this.stack[i]+3]))return this.yieldBuf(n)}return i<0?this.yield(this.buffer.parent.nextChild(this.buffer.index+e,e,0,4,this.mode)):!1}nextSibling(){return this.sibling(1)}prevSibling(){return this.sibling(-1)}atLastNode(e){let t,i,{buffer:n}=this;if(n){if(e>0){if(this.index<n.buffer.buffer.length)return!1}else for(let r=0;r<this.index;r++)if(n.buffer.buffer[r+3]<this.index)return!1;({index:t,parent:i}=n)}else({index:t,_parent:i}=this._tree);for(;i;{index:t,_parent:i}=i)if(t>-1)for(let r=t+e,s=e<0?-1:i._tree.children.length;r!=s;r+=e){let o=i._tree.children[r];if(this.mode&ve.IncludeAnonymous||o instanceof bi||!o.type.isAnonymous||Xa(o))return!1}return!0}move(e,t){if(t&&this.enterChild(e,0,4))return!0;for(;;){if(this.sibling(e))return!0;if(this.atLastNode(e)||!this.parent())return!1}}next(e=!0){return this.move(1,e)}prev(e=!0){return this.move(-1,e)}moveTo(e,t=0){while(this.from==this.to||(t<1?this.from>=e:this.from>e)||(t>-1?this.to<=e:this.to<e))if(!this.parent())break;while(this.enterChild(1,e,t));return this}get node(){if(!this.buffer)return this._tree;let e=this.bufferNode,t=null,i=0;if(e&&e.context==this.buffer)e:for(let n=this.index,r=this.stack.length;r>=0;){for(let s=e;s;s=s._parent)if(s.index==n){if(n==this.index)return s;t=s,i=r+1;break e}n=this.stack[--r]}for(let n=i;n<this.stack.length;n++)t=new wi(this.buffer,t,this.stack[n]);return this.bufferNode=new wi(this.buffer,t,this.index)}get tree(){return this.buffer?null:this._tree._tree}iterate(e,t){for(let i=0;;){let n=!1;if(this.type.isAnonymous||e(this)!==!1){if(this.firstChild()){i++;continue}if(!this.type.isAnonymous)n=!0}for(;;){if(n&&t)t(this);if(n=this.type.isAnonymous,!i)return;if(this.nextSibling())break;this.parent(),i--,n=!0}}}matchContext(e){if(!this.buffer)return Ua(this.node.parent,e);let{buffer:t}=this.buffer,{types:i}=t.set;for(let n=e.length-1,r=this.stack.length-1;n>=0;r--){if(r<0)return Ua(this._tree,e,n);let s=i[t.buffer[this.stack[r]]];if(!s.isAnonymous){if(e[n]&&e[n]!=s.name)return!1;n--}}return!0}}function Xa(e){return e.children.some((t)=>t instanceof bi||!t.type.isAnonymous||Xa(t))}function l1(e){var t;let{buffer:i,nodeSet:n,maxBufferLength:r=1024,reused:s=[],minRepeatType:o=n.types.length}=e,a=Array.isArray(i)?new Ya(i,i.length):i,l=n.types,c=0,h=0;function d(R,L,A,V,j,T){let{id:U,start:B,end:D,size:H}=a;if(H<0)if(a.next(),H==-1){let be=s[U];A.push(be),V.push(B-R);return}else if(H==-3){c=U;return}else if(H==-4){h=U;return}else throw RangeError(`Unrecognized record size: ${H}`);let z=l[U],X,ie,ye=B-R;if(D-B<=r&&(ie=v(a.pos-L,j))){let be=new Uint16Array(ie.size-ie.skip),C=a.pos-ie.size,pe=be.length;while(a.pos>C)pe=y(ie.start,be,pe);X=new bi(be,D-ie.start,n),ye=ie.start-R}else{let be=h,C=c,pe=a.pos-H;a.next();let de=[],k=[],ce=U>=o?U:-1,xe=0,tt=D,ct=be;while(a.pos>pe)if(ce>=0&&a.id==ce&&a.size>=0){if(a.end<=tt-r)m(de,k,B,xe,a.end,tt,ce,ct,c),xe=de.length,tt=a.end,ct=h;a.next()}else if(T>2500)u(B,pe,de,k);else{if(ce>=0&&a.size==-1&&s[a.id].type==n.types[ce]){if(xe<de.length)m(de,k,B,xe,a.end,tt,ce,ct,c);xe=de.length+1,tt=a.start,ct=h}d(B,pe,de,k,ce,T+1)}if(ce>=0&&xe>0&&xe<de.length)m(de,k,B,xe,B,tt,ce,ct,c);if(de.reverse(),k.reverse(),ce>-1&&xe>0){let Ce=f(z);X=Za(z,de,k,0,de.length,0,D-B,Ce,Ce)}else X=b(z,de,k,D-B,be-D,C)}A.push(X),V.push(ye)}function u(R,L,A,V){let j=[],T=0,U=-1;while(a.pos>L){let{id:B,start:D,end:H,size:z}=a;if(z>4)a.next();else if(U>-1&&D<U)break;else{if(U<0)U=H-r;j.push(B,D,H),T++,a.next()}}if(T){let B=new Uint16Array(T*4),D=j[j.length-2];for(let H=j.length-3,z=0;H>=0;H-=3)B[z++]=j[H],B[z++]=j[H+1]-D,B[z++]=j[H+2]-D,B[z++]=z;A.push(new bi(B,j[2]-D,n)),V.push(D-R)}}function f(R){return(L,A,V)=>{var j;let T=0,U=L.length-1,B,D;if(U>=0&&(B=L[U])instanceof ke){if(!U&&B.type==R&&B.length==V)return B;if(D=B.prop(oe.lookAhead))T=A[U]+B.length+D-V}let H=0;for(let z=0;z<L.length;z++)if(L[z]instanceof ke){H=(j=L[z].prop(oe.contextHash))!==null&&j!==void 0?j:0;break}return b(R,L,A,V,T,H)}}function m(R,L,A,V,j,T,U,B,D){let H=[],z=[];while(R.length>V)H.push(R.pop()),z.push(L.pop()+A-j);R.push(b(n.types[U],H,z,T-j,B-T,D)),L.push(j-A)}function b(R,L,A,V,j,T,U){if(T){let B=[oe.contextHash,T];U=U?[B].concat(U):[B]}if(j>25){let B=[oe.lookAhead,j];U=U?[B].concat(U):[B]}return new ke(R,L,A,V,U)}function v(R,L){let A=a.fork(),V=0,j=0,T=0,U=A.end-r,B={size:0,start:0,skip:0};e:for(let D=A.pos-R;A.pos>D;){let H=A.size;if(A.id==L&&H>=0){B.size=V,B.start=j,B.skip=T,T+=4,V+=4,A.next();continue}let z=A.pos-H;if(H<0||z<D||A.start<U)break;let X=A.id>=o?4:0,ie=A.start;A.next();while(A.pos>z){if(A.size<0)if(A.size==-3||A.size==-4)X+=4;else break e;else if(A.id>=o)X+=4;A.next()}j=ie,V+=H,T+=X}if(L<0||V==R)B.size=V,B.start=j,B.skip=T;return B.size>4?B:void 0}function y(R,L,A){let{id:V,start:j,end:T,size:U}=a;if(a.next(),U>=0&&V<o){let B=A;if(U>4){let D=a.pos-(U-4);while(a.pos>D)A=y(R,L,A)}L[--A]=B,L[--A]=T-R,L[--A]=j-R,L[--A]=V}else if(U==-3)c=V;else if(U==-4)h=V;return A}let x=[],S=[];while(a.pos>0)d(e.start||0,e.bufferStart||0,x,S,-1,0);let I=(t=e.length)!==null&&t!==void 0?t:x.length?S[0]+x[0].length:0;return new ke(l[e.topID],x.reverse(),S.reverse(),I)}var ju=new WeakMap;function Is(e,t){if(!e.isAnonymous||t instanceof bi||t.type!=e)return 1;let i=ju.get(t);if(i==null){i=1;for(let n of t.children){if(n.type!=e||!(n instanceof ke)){i=1;break}i+=Is(e,n)}ju.set(t,i)}return i}function Za(e,t,i,n,r,s,o,a,l){let c=0;for(let m=n;m<r;m++)c+=Is(e,t[m]);let h=Math.ceil(c*1.5/8),d=[],u=[];function f(m,b,v,y,x){for(let S=v;S<y;){let I=S,R=b[S],L=Is(e,m[S]);S++;for(;S<y;S++){let A=Is(e,m[S]);if(L+A>=h)break;L+=A}if(S==I+1){if(L>h){let A=m[I];f(A.children,A.positions,0,A.children.length,b[I]+x);continue}d.push(m[I])}else{let A=b[S-1]+m[S-1].length-R;d.push(Za(e,m,b,I,S,R,A,null,l))}u.push(R+x-s)}}return f(t,i,n,r,0),(a||l)(d,u,o)}class vi{constructor(e,t,i,n,r=!1,s=!1){this.from=e,this.to=t,this.tree=i,this.offset=n,this.open=(r?1:0)|(s?2:0)}get openStart(){return(this.open&1)>0}get openEnd(){return(this.open&2)>0}static addTree(e,t=[],i=!1){let n=[new vi(0,e.length,e,0,!1,i)];for(let r of t)if(r.to>e.length)n.push(r);return n}static applyChanges(e,t,i=128){if(!t.length)return e;let n=[],r=1,s=e.length?e[0]:null;for(let o=0,a=0,l=0;;o++){let c=o<t.length?t[o]:null,h=c?c.fromA:1e9;if(h-a>=i)while(s&&s.from<h){let d=s;if(a>=d.from||h<=d.to||l){let u=Math.max(d.from,a)-l,f=Math.min(d.to,h)-l;d=u>=f?null:new vi(u,f,d.tree,d.offset+l,d.openStart||o>0,d.openEnd||!!c)}if(d)n.push(d);if(s.to>h)break;s=r<e.length?e[r++]:null}if(!c)break;a=c.toA,l=c.toA-c.toB}return n}}class wr{startParse(e,t,i){if(typeof e=="string")e=new Xu(e);return i=!i?[new Fs(0,e.length)]:i.length?i.map((n)=>new Fs(n.from,n.to)):[new Fs(0,0)],this.createParse(e,t||[],i)}parse(e,t,i){let n=this.startParse(e,t,i);for(;;){let r=n.advance();if(r)return r}}}class Xu{constructor(e){this.string=e}get length(){return this.string.length}chunk(e){return this.string.slice(e)}get lineChunks(){return!1}read(e,t){return this.string.slice(e,t)}}var qE=new oe({perNode:!0});class zs{constructor(e,t,i,n,r,s,o,a,l,c=0,h){this.p=e,this.stack=t,this.state=i,this.reducePos=n,this.pos=r,this.score=s,this.buffer=o,this.bufferBase=a,this.curContext=l,this.lookAhead=c,this.parent=h}toString(){return`[${this.stack.filter((e,t)=>t%3==0).concat(this.state)}]@${this.pos}${this.score?"!"+this.score:""}`}static start(e,t,i=0){let n=e.parser.context;return new zs(e,[],t,i,i,0,[],0,n?new el(n,n.start):null,0,null)}get context(){return this.curContext?this.curContext.context:null}pushState(e,t){this.stack.push(this.state,t,this.bufferBase+this.buffer.length),this.state=e}reduce(e){var t;let i=e>>19,n=e&65535,{parser:r}=this.p,s=this.reducePos<this.pos-25&&this.setLookAhead(this.pos),o=r.dynamicPrecedence(n);if(o)this.score+=o;if(i==0){if(n<r.minRepeatTerm&&this.reducePos<this.pos)this.reducePos=this.pos;if(this.pushState(r.getGoto(this.state,n,!0),this.reducePos),n<r.minRepeatTerm)this.storeNode(n,this.reducePos,this.reducePos,s?8:4,!0);this.reduceContext(n,this.reducePos);return}let a=this.stack.length-(i-1)*3-(e&262144?6:0),l=a?this.stack[a-2]:this.p.ranges[0].from;if(n<r.minRepeatTerm&&l==this.reducePos&&this.reducePos<this.pos)this.reducePos=this.pos;let c=this.reducePos-l;if(c>=2000&&!((t=this.p.parser.nodeSet.types[n])===null||t===void 0?void 0:t.isAnonymous)){if(l==this.p.lastBigReductionStart)this.p.bigReductionCount++,this.p.lastBigReductionSize=c;else if(this.p.lastBigReductionSize<c)this.p.bigReductionCount=1,this.p.lastBigReductionStart=l,this.p.lastBigReductionSize=c}let h=a?this.stack[a-1]:0,d=this.bufferBase+this.buffer.length-h;if(n<r.minRepeatTerm||e&131072){let u=r.stateFlag(this.state,1)?this.pos:this.reducePos;this.storeNode(n,l,u,d+4,!0)}if(e&262144)this.state=this.stack[a];else{let u=this.stack[a-3];this.state=r.getGoto(u,n,!0)}while(this.stack.length>a)this.stack.pop();this.reduceContext(n,l)}storeNode(e,t,i,n=4,r=!1){if(e==0&&(!this.stack.length||this.stack[this.stack.length-1]<this.buffer.length+this.bufferBase)){let s=this.buffer.length;if(s>0&&this.buffer[s-4]==0&&this.buffer[s-1]>-1){if(t==i)return;if(this.buffer[s-2]>=t){this.buffer[s-2]=i;return}}}if(!r||this.pos==i)this.buffer.push(e,t,i,n);else{let s=this.buffer.length;if(s>0&&(this.buffer[s-4]!=0||this.buffer[s-1]<0)){let o=!1;for(let a=s;a>0&&this.buffer[a-2]>i;a-=4)if(this.buffer[a-1]>=0){o=!0;break}if(o){while(s>0&&this.buffer[s-2]>i)if(this.buffer[s]=this.buffer[s-4],this.buffer[s+1]=this.buffer[s-3],this.buffer[s+2]=this.buffer[s-2],this.buffer[s+3]=this.buffer[s-1],s-=4,n>4)n-=4}}this.buffer[s]=e,this.buffer[s+1]=t,this.buffer[s+2]=i,this.buffer[s+3]=n}}shift(e,t,i,n){if(e&131072)this.pushState(e&65535,this.pos);else if((e&262144)==0){let r=e,{parser:s}=this.p;this.pos=n;let o=s.stateFlag(r,1);if(!o&&(n>i||t<=s.maxNode))this.reducePos=n;if(this.pushState(r,o?i:Math.min(i,this.reducePos)),this.shiftContext(t,i),t<=s.maxNode)this.buffer.push(t,i,n,4)}else if(this.pos=n,this.shiftContext(t,i),t<=this.p.parser.maxNode)this.buffer.push(t,i,n,4)}apply(e,t,i,n){if(e&65536)this.reduce(e);else this.shift(e,t,i,n)}useNode(e,t,i){let n=this.p.reused.length-1;if(n<0||this.p.reused[n]!=e)this.p.reused.push(e),n++;let r=this.reducePos=this.pos=i+e.length;if(this.pushState(t,i),this.buffer.push(n,i,r,-1),this.curContext)this.updateContext(this.curContext.tracker.reuse(this.curContext.context,e,this,this.p.stream,this.pos-e.length))}split(){let e=this,t=e.buffer.length;if(t&&e.buffer[t-4]==0)t-=4;while(t>0&&e.buffer[t-2]>e.reducePos)t-=4;let i=e.buffer.slice(t),n=e.bufferBase+t;while(e&&n==e.bufferBase)e=e.parent;return new zs(this.p,this.stack.slice(),this.state,this.reducePos,this.pos,this.score,i,n,this.curContext,this.lookAhead,e)}recoverByDelete(e,t){let i=e<=this.p.parser.maxNode;if(i)this.storeNode(e,this.pos,t,4);this.storeNode(0,this.pos,t,i?8:4),this.pos=this.reducePos=t,this.score-=190}canShift(e){for(let t=new rf(this);;){let i=this.p.parser.stateSlot(t.state,4)||this.p.parser.hasAction(t.state,e);if(i==0)return!1;if((i&65536)==0)return!0;t.reduce(i)}}recoverByInsert(e){if(this.stack.length>=300)return[];let t=this.p.parser.nextStates(this.state);if(t.length>8||this.stack.length>=120){let n=[];for(let r=0,s;r<t.length;r+=2)if((s=t[r+1])!=this.state&&this.p.parser.hasAction(s,e))n.push(t[r],s);if(this.stack.length<120)for(let r=0;n.length<8&&r<t.length;r+=2){let s=t[r+1];if(!n.some((o,a)=>a&1&&o==s))n.push(t[r],s)}t=n}let i=[];for(let n=0;n<t.length&&i.length<4;n+=2){let r=t[n+1];if(r==this.state)continue;let s=this.split();s.pushState(r,this.pos),s.storeNode(0,s.pos,s.pos,4,!0),s.shiftContext(t[n],this.pos),s.reducePos=this.pos,s.score-=200,i.push(s)}return i}forceReduce(){let{parser:e}=this.p,t=e.stateSlot(this.state,5);if((t&65536)==0)return!1;if(!e.validAction(this.state,t)){let i=t>>19,n=t&65535,r=this.stack.length-i*3;if(r<0||e.getGoto(this.stack[r],n,!1)<0){let s=this.findForcedReduction();if(s==null)return!1;t=s}this.storeNode(0,this.pos,this.pos,4,!0),this.score-=100}return this.reducePos=this.pos,this.reduce(t),!0}findForcedReduction(){let{parser:e}=this.p,t=[],i=(n,r)=>{if(t.includes(n))return;return t.push(n),e.allActions(n,(s)=>{if(s&393216);else if(s&65536){let o=(s>>19)-r;if(o>1){let a=s&65535,l=this.stack.length-o*3;if(l>=0&&e.getGoto(this.stack[l],a,!1)>=0)return o<<19|65536|a}}else{let o=i(s,r+1);if(o!=null)return o}})};return i(this.state,0)}forceAll(){while(!this.p.parser.stateFlag(this.state,2))if(!this.forceReduce()){this.storeNode(0,this.pos,this.pos,4,!0);break}return this}get deadEnd(){if(this.stack.length!=3)return!1;let{parser:e}=this.p;return e.data[e.stateSlot(this.state,1)]==65535&&!e.stateSlot(this.state,4)}restart(){this.storeNode(0,this.pos,this.pos,4,!0),this.state=this.stack[0],this.stack.length=0}sameState(e){if(this.state!=e.state||this.stack.length!=e.stack.length)return!1;for(let t=0;t<this.stack.length;t+=3)if(this.stack[t]!=e.stack[t])return!1;return!0}get parser(){return this.p.parser}dialectEnabled(e){return this.p.parser.dialect.flags[e]}shiftContext(e,t){if(this.curContext)this.updateContext(this.curContext.tracker.shift(this.curContext.context,e,this,this.p.stream,t))}reduceContext(e,t){if(this.curContext)this.updateContext(this.curContext.tracker.reduce(this.curContext.context,e,this,this.p.stream,t))}emitContext(){let e=this.buffer.length-1;if(e<0||this.buffer[e]!=-3)this.storeNode(this.curContext.hash,this.reducePos,this.reducePos,-3,!0)}emitLookAhead(){let e=this.buffer.length-1;if(e<0||this.buffer[e]!=-4)this.buffer.push(this.lookAhead,this.pos,this.pos,-4)}updateContext(e){if(e!=this.curContext.context){let t=new el(this.curContext.tracker,e);if(t.hash!=this.curContext.hash)this.emitContext();this.curContext=t}}setLookAhead(e){if(e<=this.lookAhead)return!1;return this.emitLookAhead(),this.lookAhead=e,!0}close(){if(this.curContext&&this.curContext.tracker.strict)this.emitContext();if(this.lookAhead>0)this.emitLookAhead()}}class el{constructor(e,t){this.tracker=e,this.context=t,this.hash=e.strict?e.hash(t):0}}class rf{constructor(e){this.start=e,this.state=e.state,this.stack=e.stack,this.base=this.stack.length}reduce(e){let t=e&65535,i=e>>19;if(i==0){if(this.stack==this.start.stack)this.stack=this.stack.slice();this.stack.push(this.state,0,0),this.base+=3}else this.base-=(i-1)*3;let n=this.start.p.parser.getGoto(this.stack[this.base-3],t,!0);this.state=n}}class Ds{constructor(e,t,i){if(this.stack=e,this.pos=t,this.index=i,this.buffer=e.buffer,this.index==0)this.maybeNext()}static create(e,t=e.bufferBase+e.buffer.length){return new Ds(e,t,t-e.bufferBase)}maybeNext(){let e=this.stack.parent;if(e!=null)this.index=this.stack.bufferBase-e.bufferBase,this.stack=e,this.buffer=e.buffer}get id(){return this.buffer[this.index-4]}get start(){return this.buffer[this.index-3]}get end(){return this.buffer[this.index-2]}get size(){return this.buffer[this.index-1]}next(){if(this.index-=4,this.pos-=4,this.index==0)this.maybeNext()}fork(){return new Ds(this.stack,this.pos,this.index)}}function br(e,t=Uint16Array){if(typeof e!="string")return e;let i=null;for(let n=0,r=0;n<e.length;){let s=0;for(;;){let o=e.charCodeAt(n++),a=!1;if(o==126){s=65535;break}if(o>=92)o--;if(o>=34)o--;let l=o-32;if(l>=46)l-=46,a=!0;if(s+=l,a)break;s*=46}if(i)i[r++]=s;else i=new t(s)}return i}class vr{constructor(){this.start=-1,this.value=-1,this.end=-1,this.extended=-1,this.lookAhead=0,this.mask=0,this.context=0}}var Zu=new vr;class sf{constructor(e,t){this.input=e,this.ranges=t,this.chunk="",this.chunkOff=0,this.chunk2="",this.chunk2Pos=0,this.next=-1,this.token=Zu,this.rangeIndex=0,this.pos=this.chunkPos=t[0].from,this.range=t[0],this.end=t[t.length-1].to,this.readNext()}resolveOffset(e,t){let i=this.range,n=this.rangeIndex,r=this.pos+e;while(r<i.from){if(!n)return null;let s=this.ranges[--n];r-=i.from-s.to,i=s}while(t<0?r>i.to:r>=i.to){if(n==this.ranges.length-1)return null;let s=this.ranges[++n];r+=s.from-i.to,i=s}return r}clipPos(e){if(e>=this.range.from&&e<this.range.to)return e;for(let t of this.ranges)if(t.to>e)return Math.max(e,t.from);return this.end}peek(e){let t=this.chunkOff+e,i,n;if(t>=0&&t<this.chunk.length)i=this.pos+e,n=this.chunk.charCodeAt(t);else{let r=this.resolveOffset(e,1);if(r==null)return-1;if(i=r,i>=this.chunk2Pos&&i<this.chunk2Pos+this.chunk2.length)n=this.chunk2.charCodeAt(i-this.chunk2Pos);else{let s=this.rangeIndex,o=this.range;while(o.to<=i)o=this.ranges[++s];if(this.chunk2=this.input.chunk(this.chunk2Pos=i),i+this.chunk2.length>o.to)this.chunk2=this.chunk2.slice(0,o.to-i);n=this.chunk2.charCodeAt(0)}}if(i>=this.token.lookAhead)this.token.lookAhead=i+1;return n}acceptToken(e,t=0){let i=t?this.resolveOffset(t,-1):this.pos;if(i==null||i<this.token.start)throw RangeError("Token end out of bounds");this.token.value=e,this.token.end=i}acceptTokenTo(e,t){this.token.value=e,this.token.end=t}getChunk(){if(this.pos>=this.chunk2Pos&&this.pos<this.chunk2Pos+this.chunk2.length){let{chunk:e,chunkPos:t}=this;this.chunk=this.chunk2,this.chunkPos=this.chunk2Pos,this.chunk2=e,this.chunk2Pos=t,this.chunkOff=this.pos-this.chunkPos}else{this.chunk2=this.chunk,this.chunk2Pos=this.chunkPos;let e=this.input.chunk(this.pos),t=this.pos+e.length;this.chunk=t>this.range.to?e.slice(0,this.range.to-this.pos):e,this.chunkPos=this.pos,this.chunkOff=0}}readNext(){if(this.chunkOff>=this.chunk.length){if(this.getChunk(),this.chunkOff==this.chunk.length)return this.next=-1}return this.next=this.chunk.charCodeAt(this.chunkOff)}advance(e=1){this.chunkOff+=e;while(this.pos+e>=this.range.to){if(this.rangeIndex==this.ranges.length-1)return this.setDone();e-=this.range.to-this.pos,this.range=this.ranges[++this.rangeIndex],this.pos=this.range.from}if(this.pos+=e,this.pos>=this.token.lookAhead)this.token.lookAhead=this.pos+1;return this.readNext()}setDone(){return this.pos=this.chunkPos=this.end,this.range=this.ranges[this.rangeIndex=this.ranges.length-1],this.chunk="",this.next=-1}reset(e,t){if(t)this.token=t,t.start=e,t.lookAhead=e+1,t.value=t.extended=-1;else this.token=Zu;if(this.pos!=e){if(this.pos=e,e==this.end)return this.setDone(),this;while(e<this.range.from)this.range=this.ranges[--this.rangeIndex];while(e>=this.range.to)this.range=this.ranges[++this.rangeIndex];if(e>=this.chunkPos&&e<this.chunkPos+this.chunk.length)this.chunkOff=e-this.chunkPos;else this.chunk="",this.chunkOff=0;this.readNext()}return this}read(e,t){if(e>=this.chunkPos&&t<=this.chunkPos+this.chunk.length)return this.chunk.slice(e-this.chunkPos,t-this.chunkPos);if(e>=this.chunk2Pos&&t<=this.chunk2Pos+this.chunk2.length)return this.chunk2.slice(e-this.chunk2Pos,t-this.chunk2Pos);if(e>=this.range.from&&t<=this.range.to)return this.input.read(e,t);let i="";for(let n of this.ranges){if(n.from>=t)break;if(n.to>e)i+=this.input.read(Math.max(n.from,e),Math.min(n.to,t))}return i}}class Vi{constructor(e,t){this.data=e,this.id=t}token(e,t){let{parser:i}=t.p;af(this.data,e,t,this.id,i.data,i.tokenPrecTable)}}Vi.prototype.contextual=Vi.prototype.fallback=Vi.prototype.extend=!1;class of{constructor(e,t,i){this.precTable=t,this.elseToken=i,this.data=typeof e=="string"?br(e):e}token(e,t){let i=e.pos,n=0;for(;;){let r=e.next<0,s=e.resolveOffset(1,1);if(af(this.data,e,t,0,this.data,this.precTable),e.token.value>-1)break;if(this.elseToken==null)return;if(!r)n++;if(s==null)break;e.reset(s,e.token)}if(n)e.reset(i,e.token),e.acceptToken(this.elseToken,n)}}of.prototype.contextual=Vi.prototype.fallback=Vi.prototype.extend=!1;function af(e,t,i,n,r,s){let o=0,a=1<<n,{dialect:l}=i.p.parser;e:for(;;){if((a&e[o])==0)break;let c=e[o+1];for(let f=o+3;f<c;f+=2)if((e[f+1]&a)>0){let m=e[f];if(l.allows(m)&&(t.token.value==-1||t.token.value==m||c1(m,t.token.value,r,s))){t.acceptToken(m);break}}let h=t.next,d=0,u=e[o+2];if(t.next<0&&u>d&&e[c+u*3-3]==65535){o=e[c+u*3-1];continue e}for(;d<u;){let f=d+u>>1,m=c+f+(f<<1),b=e[m],v=e[m+1]||65536;if(h<b)u=f;else if(h>=v)d=f+1;else{o=e[m+2],t.advance();continue e}}break}}function Ju(e,t,i){for(let n=t,r;(r=e[n])!=65535;n++)if(r==i)return n-t;return-1}function c1(e,t,i,n){let r=Ju(i,n,t);return r<0||Ju(i,n,e)<r}var dt=typeof process<"u"&&process.env&&/\bparse\b/.test(process.env.LOG),Ja=null;function ef(e,t,i){let n=e.cursor(ve.IncludeAnonymous);n.moveTo(t);for(;;)if(!(i<0?n.childBefore(t):n.childAfter(t)))for(;;){if((i<0?n.to<t:n.from>t)&&!n.type.isError)return i<0?Math.max(0,Math.min(n.to-1,t-25)):Math.min(e.length,Math.max(n.from+1,t+25));if(i<0?n.prevSibling():n.nextSibling())break;if(!n.parent())return i<0?0:e.length}}class lf{constructor(e,t){this.fragments=e,this.minRepeat=t,this.i=0,this.fragment=null,this.safeFrom=-1,this.safeTo=-1,this.trees=[],this.start=[],this.index=[],this.lastRepeat=null,this.lastRepeatPos=-1,this.nextFragment()}nextFragment(){let e=this.fragment=this.i==this.fragments.length?null:this.fragments[this.i++];if(e){this.safeFrom=e.openStart?ef(e.tree,e.from+e.offset,1)-e.offset:e.from,this.safeTo=e.openEnd?ef(e.tree,e.to+e.offset,-1)-e.offset:e.to;while(this.trees.length)this.trees.pop(),this.start.pop(),this.index.pop();this.trees.push(e.tree),this.start.push(-e.offset),this.index.push(0),this.nextStart=this.safeFrom}else this.nextStart=1e9}nodeAt(e){if(e<this.nextStart)return null;while(this.fragment&&this.safeTo<=e)this.nextFragment();if(!this.fragment)return null;for(;;){let t=this.trees.length-1;if(t<0)return this.nextFragment(),null;if(e<this.safeFrom)return null;let i=this.trees[t],n=this.index[t];if(n==i.children.length){this.trees.pop(),this.start.pop(),this.index.pop();continue}let r=i.children[n],s=this.start[t]+i.positions[n];if(s>e)return this.nextStart=s,null;if(r instanceof ke){let o=s>this.lastRepeatPos&&r.type.id>=this.minRepeat;if(s==e||o){let a=s+r.length,l;if(s>=this.safeFrom&&a<=this.safeTo&&(!(l=r.prop(oe.lookAhead))||a+l<this.fragment.to)){if(o)this.lastRepeat=r,this.lastRepeatPos=s;if(s==e)return r}}if(this.index[t]++,s+r.length>=Math.max(this.safeFrom,e))this.trees.push(r),this.start.push(s),this.index.push(0)}else this.index[t]++,this.nextStart=s+r.length}}}class cf{constructor(e,t){this.stream=t,this.tokens=[],this.mainToken=null,this.actions=[],this.tokens=e.tokenizers.map((i)=>new vr)}getActions(e){let t=0,i=null,{parser:n}=e.p,{tokenizers:r}=n,s=n.stateSlot(e.state,3),o=e.curContext?e.curContext.hash:0,a=0;for(let l=0;l<r.length;l++){if((1<<l&s)==0)continue;let c=r[l],h=this.tokens[l];if(i&&!c.fallback)continue;if(c.contextual||h.start!=e.pos||h.mask!=s||h.context!=o)this.updateCachedToken(h,c,e),h.mask=s,h.context=o;if(h.lookAhead>h.end+25)a=Math.max(h.lookAhead,a);if(h.value!=0){let d=t;if(h.extended>-1)t=this.addActions(e,h.extended,h.end,t);if(t=this.addActions(e,h.value,h.end,t),!c.extend){if(i=h,t>d)break}}}while(this.actions.length>t)this.actions.pop();if(a)e.setLookAhead(a);if(!i&&e.pos==this.stream.end)i=new vr,i.value=e.p.parser.eofTerm,i.start=i.end=e.pos,t=this.addActions(e,i.value,i.end,t);return this.mainToken=i,this.actions}getMainToken(e){if(this.mainToken)return this.mainToken;let t=new vr,{pos:i,p:n}=e;return t.start=i,t.end=Math.min(i+1,n.stream.end),t.value=i==n.stream.end?n.parser.eofTerm:0,t}updateCachedToken(e,t,i){let n=this.stream.clipPos(i.pos);if(t.token(this.stream.reset(n,e),i),e.value>-1){let{parser:r}=i.p;for(let s=0;s<r.specialized.length;s++)if(r.specialized[s]==e.value){let o=r.specializers[s](this.stream.read(e.start,e.end),i);if(o>=0&&i.p.parser.dialect.allows(o>>1)){if((o&1)==0)e.value=o>>1;else e.extended=o>>1;break}}}else e.value=0,e.end=this.stream.clipPos(n+1)}putAction(e,t,i,n){for(let r=0;r<n;r+=3)if(this.actions[r]==e)return n;return this.actions[n++]=e,this.actions[n++]=t,this.actions[n++]=i,n}addActions(e,t,i,n){let{state:r}=e,{parser:s}=e.p,{data:o}=s;for(let a=0;a<2;a++)for(let l=s.stateSlot(r,a?2:1);;l+=3){if(o[l]==65535)if(o[l+1]==1)l=si(o,l+2);else{if(n==0&&o[l+1]==2)n=this.putAction(si(o,l+2),t,i,n);break}if(o[l]==t)n=this.putAction(si(o,l+1),t,i,n)}return n}}class hf{constructor(e,t,i,n){this.parser=e,this.input=t,this.ranges=n,this.recovering=0,this.nextStackID=9812,this.minStackPos=0,this.reused=[],this.stoppedAt=null,this.lastBigReductionStart=-1,this.lastBigReductionSize=0,this.bigReductionCount=0,this.stream=new sf(t,n),this.tokens=new cf(e,this.stream),this.topTerm=e.top[1];let{from:r}=n[0];this.stacks=[zs.start(this,e.top[0],r)],this.fragments=i.length&&this.stream.end-r>e.bufferLength*4?new lf(i,e.minRepeatTerm):null}get parsedPos(){return this.minStackPos}advance(){let e=this.stacks,t=this.minStackPos,i=this.stacks=[],n,r;if(this.bigReductionCount>300&&e.length==1){let[s]=e;while(s.forceReduce()&&s.stack.length&&s.stack[s.stack.length-2]>=this.lastBigReductionStart);this.bigReductionCount=this.lastBigReductionSize=0}for(let s=0;s<e.length;s++){let o=e[s];for(;;){if(this.tokens.mainToken=null,o.pos>t)i.push(o);else if(this.advanceStack(o,i,e))continue;else{if(!n)n=[],r=[];n.push(o);let a=this.tokens.getMainToken(o);r.push(a.value,a.end)}break}}if(!i.length){let s=n&&h1(n);if(s){if(dt)console.log("Finish with "+this.stackID(s));return this.stackToTree(s)}if(this.parser.strict){if(dt&&n)console.log("Stuck with token "+(this.tokens.mainToken?this.parser.getName(this.tokens.mainToken.value):"none"));throw SyntaxError("No parse at "+t)}if(!this.recovering)this.recovering=5}if(this.recovering&&n){let s=this.stoppedAt!=null&&n[0].pos>this.stoppedAt?n[0]:this.runRecovery(n,r,i);if(s){if(dt)console.log("Force-finish "+this.stackID(s));return this.stackToTree(s.forceAll())}}if(this.recovering){let s=this.recovering==1?1:this.recovering*3;if(i.length>s){i.sort((o,a)=>a.score-o.score);while(i.length>s)i.pop()}if(i.some((o)=>o.reducePos>t))this.recovering--}else if(i.length>1){e:for(let s=0;s<i.length-1;s++){let o=i[s];for(let a=s+1;a<i.length;a++){let l=i[a];if(o.sameState(l)||o.buffer.length>500&&l.buffer.length>500)if((o.score-l.score||o.buffer.length-l.buffer.length)>0)i.splice(a--,1);else{i.splice(s--,1);continue e}}}if(i.length>12)i.sort((s,o)=>o.score-s.score),i.splice(12,i.length-12)}this.minStackPos=i[0].pos;for(let s=1;s<i.length;s++)if(i[s].pos<this.minStackPos)this.minStackPos=i[s].pos;return null}stopAt(e){if(this.stoppedAt!=null&&this.stoppedAt<e)throw RangeError("Can't move stoppedAt forward");this.stoppedAt=e}tryReuse(e,t,i,n){if(!i)return null;let r=e.curContext&&e.curContext.tracker.strict,s=r?e.curContext.hash:0;for(;i;){let o=this.parser.nodeSet.types[i.type.id]!=i.type?-1:this.parser.getGoto(e.state,i.type.id);if(o>-1&&i.length&&(!r||(i.prop(oe.contextHash)||0)==s))return e.useNode(i,o,t),i;if(i.children.length==0||i.positions[0]>0)break;let a=i.children[0];if(a instanceof ke&&(!n||a.type.id>=this.parser.minRepeatTerm))i=a;else break}return null}advanceStack(e,t,i){let n=e.pos,{parser:r}=this,s=dt?this.stackID(e)+" -> ":"";if(this.stoppedAt!=null&&n>this.stoppedAt)return e.forceReduce()?e:null;if(this.fragments){let l=e.reducePos<n&&e.buffer.length&&e.buffer[e.buffer.length-2]<=e.reducePos&&this.fragments.lastRepeatPos==e.reducePos&&this.tryReuse(e,e.reducePos,this.fragments.lastRepeat,!0)||this.tryReuse(e,n,this.fragments.nodeAt(n),!1);if(l){if(dt)console.log(s+this.stackID(e)+` (via reuse of ${r.getName(l.type.id)})`);return!0}}let o=r.stateSlot(e.state,4);if(o>0){if(e.reduce(o),dt)console.log(s+this.stackID(e)+` (via always-reduce ${r.getName(o&65535)})`);return!0}if(e.stack.length>=8400)while(e.stack.length>6000&&e.forceReduce());let a=this.tokens.getActions(e);for(let l=0;l<a.length;){let c=a[l++],h=a[l++],d=a[l++],u=l==a.length||!i,f=u?e:e.split(),m=this.tokens.mainToken;if(f.apply(c,h,m?m.start:f.pos,d),dt)console.log(s+this.stackID(f)+` (via ${(c&65536)==0?"shift":`reduce of ${r.getName(c&65535)}`} for ${r.getName(h)} @ ${n}${f==e?"":", split"})`);if(u)return!0;else if(f.pos>n)t.push(f);else i.push(f)}return!1}advanceFully(e,t){let i=e.pos;for(;;){if(!this.advanceStack(e,null,null))return!1;if(e.pos>i)return tf(e,t),!0}}runRecovery(e,t,i){let n=null,r=!1;for(let s=0;s<e.length;s++){let o=e[s],a=t[s<<1],l=t[(s<<1)+1],c=dt?this.stackID(o)+" -> ":"";if(o.deadEnd){if(r)continue;if(r=!0,o.restart(),dt)console.log(c+this.stackID(o)+" (restarted)");if(this.advanceFully(o,i))continue}let h=o.split(),d=c;for(let u=0;u<10&&h.forceReduce();u++){if(dt)console.log(d+this.stackID(h)+" (via force-reduce)");if(this.advanceFully(h,i))break;if(dt)d=this.stackID(h)+" -> "}for(let u of o.recoverByInsert(a)){if(dt)console.log(c+this.stackID(u)+" (via recover-insert)");this.advanceFully(u,i)}if(this.stream.end>o.pos){if(l==o.pos)l++,a=0;if(o.recoverByDelete(a,l),dt)console.log(c+this.stackID(o)+` (via recover-delete ${this.parser.getName(a)})`);tf(o,i)}else if(!n||n.score<h.score)n=h}return n}stackToTree(e){return e.close(),ke.build({buffer:Ds.create(e),nodeSet:this.parser.nodeSet,topID:this.topTerm,maxBufferLength:this.parser.bufferLength,reused:this.reused,start:this.ranges[0].from,length:e.pos-this.ranges[0].from,minRepeatType:this.parser.minRepeatTerm})}stackID(e){let t=(Ja||(Ja=new WeakMap)).get(e);if(!t)Ja.set(e,t=String.fromCodePoint(this.nextStackID++));return t+e}}function tf(e,t){for(let i=0;i<t.length;i++){let n=t[i];if(n.pos==e.pos&&n.sameState(e)){if(t[i].score<e.score)t[i]=e;return}}t.push(e)}class df{constructor(e,t,i){this.source=e,this.flags=t,this.disabled=i}allows(e){return!this.disabled||this.disabled[e]==0}}class yr extends wr{constructor(e){super();if(this.wrappers=[],e.version!=14)throw RangeError(`Parser version (${e.version}) doesn't match runtime version (14)`);let t=e.nodeNames.split(" ");this.minRepeatTerm=t.length;for(let o=0;o<e.repeatNodeCount;o++)t.push("");let i=Object.keys(e.topRules).map((o)=>e.topRules[o][1]),n=[];for(let o=0;o<t.length;o++)n.push([]);function r(o,a,l){n[o].push([a,a.deserialize(String(l))])}if(e.nodeProps)for(let o of e.nodeProps){let a=o[0];if(typeof a=="string")a=oe[a];for(let l=1;l<o.length;){let c=o[l++];if(c>=0)r(c,a,o[l++]);else{let h=o[l+-c];for(let d=-c;d>0;d--)r(o[l++],a,h);l++}}}if(this.nodeSet=new mr(t.map((o,a)=>$e.define({name:a>=this.minRepeatTerm?void 0:o,id:a,props:n[a],top:i.indexOf(a)>-1,error:a==0,skipped:e.skippedNodes&&e.skippedNodes.indexOf(a)>-1}))),e.propSources)this.nodeSet=this.nodeSet.extend(...e.propSources);this.strict=!1,this.bufferLength=$u;let s=br(e.tokenData);this.context=e.context,this.specializerSpecs=e.specialized||[],this.specialized=new Uint16Array(this.specializerSpecs.length);for(let o=0;o<this.specializerSpecs.length;o++)this.specialized[o]=this.specializerSpecs[o].term;this.specializers=this.specializerSpecs.map(nf),this.states=br(e.states,Uint32Array),this.data=br(e.stateData),this.goto=br(e.goto),this.maxTerm=e.maxTerm,this.tokenizers=e.tokenizers.map((o)=>typeof o=="number"?new Vi(s,o):o),this.topRules=e.topRules,this.dialects=e.dialects||{},this.dynamicPrecedences=e.dynamicPrecedences||null,this.tokenPrecTable=e.tokenPrec,this.termNames=e.termNames||null,this.maxNode=this.nodeSet.types.length-1,this.dialect=this.parseDialect(),this.top=this.topRules[Object.keys(this.topRules)[0]]}createParse(e,t,i){let n=new hf(this,e,t,i);for(let r of this.wrappers)n=r(n,e,t,i);return n}getGoto(e,t,i=!1){let n=this.goto;if(t>=n[0])return-1;for(let r=n[t+1];;){let s=n[r++],o=s&1,a=n[r++];if(o&&i)return a;for(let l=r+(s>>1);r<l;r++)if(n[r]==e)return a;if(o)return-1}}hasAction(e,t){let i=this.data;for(let n=0;n<2;n++)for(let r=this.stateSlot(e,n?2:1),s;;r+=3){if((s=i[r])==65535)if(i[r+1]==1)s=i[r=si(i,r+2)];else if(i[r+1]==2)return si(i,r+2);else break;if(s==t||s==0)return si(i,r+1)}return 0}stateSlot(e,t){return this.states[e*6+t]}stateFlag(e,t){return(this.stateSlot(e,0)&t)>0}validAction(e,t){return!!this.allActions(e,(i)=>i==t?!0:null)}allActions(e,t){let i=this.stateSlot(e,4),n=i?t(i):void 0;for(let r=this.stateSlot(e,1);n==null;r+=3){if(this.data[r]==65535)if(this.data[r+1]==1)r=si(this.data,r+2);else break;n=t(si(this.data,r+1))}return n}nextStates(e){let t=[];for(let i=this.stateSlot(e,1);;i+=3){if(this.data[i]==65535)if(this.data[i+1]==1)i=si(this.data,i+2);else break;if((this.data[i+2]&1)==0){let n=this.data[i+1];if(!t.some((r,s)=>s&1&&r==n))t.push(this.data[i],n)}}return t}configure(e){let t=Object.assign(Object.create(yr.prototype),this);if(e.props)t.nodeSet=this.nodeSet.extend(...e.props);if(e.top){let i=this.topRules[e.top];if(!i)throw RangeError(`Invalid top rule name ${e.top}`);t.top=i}if(e.tokenizers)t.tokenizers=this.tokenizers.map((i)=>{let n=e.tokenizers.find((r)=>r.from==i);return n?n.to:i});if(e.specializers)t.specializers=this.specializers.slice(),t.specializerSpecs=this.specializerSpecs.map((i,n)=>{let r=e.specializers.find((o)=>o.from==i.external);if(!r)return i;let s=Object.assign(Object.assign({},i),{external:r.to});return t.specializers[n]=nf(s),s});if(e.contextTracker)t.context=e.contextTracker;if(e.dialect)t.dialect=this.parseDialect(e.dialect);if(e.strict!=null)t.strict=e.strict;if(e.wrap)t.wrappers=t.wrappers.concat(e.wrap);if(e.bufferLength!=null)t.bufferLength=e.bufferLength;return t}hasWrappers(){return this.wrappers.length>0}getName(e){return this.termNames?this.termNames[e]:String(e<=this.maxNode&&this.nodeSet.types[e].name||e)}get eofTerm(){return this.maxNode+1}get topNode(){return this.nodeSet.types[this.top[1]]}dynamicPrecedence(e){let t=this.dynamicPrecedences;return t==null?0:t[e]||0}parseDialect(e){let t=Object.keys(this.dialects),i=t.map(()=>!1);if(e)for(let r of e.split(" ")){let s=t.indexOf(r);if(s>=0)i[s]=!0}let n=null;for(let r=0;r<t.length;r++)if(!i[r])for(let s=this.dialects[t[r]],o;(o=this.data[s++])!=65535;)(n||(n=new Uint8Array(this.maxTerm+1)))[o]=1;return new df(e,i,n)}static deserialize(e){return new yr(e)}}function si(e,t){return e[t]|e[t+1]<<16}function h1(e){let t=null;for(let i of e){let n=i.p.stoppedAt;if((i.pos==i.p.stream.end||n!=null&&i.pos>n)&&i.p.parser.stateFlag(i.state,2)&&(!t||t.score<i.score))t=i}return t}function nf(e){if(e.external){let t=e.extend?1:0;return(i,n)=>e.external(i,n)<<1|t}return e.get}var d1=0;class vt{constructor(e,t,i,n){this.name=e,this.set=t,this.base=i,this.modified=n,this.id=d1++}toString(){let{name:e}=this;for(let t of this.modified)if(t.name)e=`${t.name}(${e})`;return e}static define(e,t){let i=typeof e=="string"?e:"?";if(e instanceof vt)t=e;if(t===null||t===void 0?void 0:t.base)throw Error("Can not derive from a modified tag");let n=new vt(i,[],null,[]);if(n.set.push(n),t)for(let r of t.set)n.set.push(r);return n}static defineModifier(e){let t=new Ns(e);return(i)=>{if(i.modified.indexOf(t)>-1)return i;return Ns.get(i.base||i,i.modified.concat(t).sort((n,r)=>n.id-r.id))}}}var u1=0;class Ns{constructor(e){this.name=e,this.instances=[],this.id=u1++}static get(e,t){if(!t.length)return e;let i=t[0].instances.find((o)=>o.base==e&&f1(t,o.modified));if(i)return i;let n=[],r=new vt(e.name,n,e,t);for(let o of t)o.instances.push(r);let s=p1(t);for(let o of e.set)if(!o.modified.length)for(let a of s)n.push(Ns.get(o,a));return r}}function f1(e,t){return e.length==t.length&&e.every((i,n)=>i==t[n])}function p1(e){let t=[[]];for(let i=0;i<e.length;i++)for(let n=0,r=t.length;n<r;n++)t.push(t[n].concat(e[i]));return t.sort((i,n)=>n.length-i.length)}function Vs(e){let t=Object.create(null);for(let i in e){let n=e[i];if(!Array.isArray(n))n=[n];for(let r of i.split(" "))if(r){let s=[],o=2,a=r;for(let d=0;;){if(a=="..."&&d>0&&d+3==r.length){o=1;break}let u=/^"(?:[^"\\]|\\.)*?"|[^\/!]+/.exec(a);if(!u)throw RangeError("Invalid path: "+r);if(s.push(u[0]=="*"?"":u[0][0]=='"'?JSON.parse(u[0]):u[0]),d+=u[0].length,d==r.length)break;let f=r[d++];if(d==r.length&&f=="!"){o=0;break}if(f!="/")throw RangeError("Invalid path: "+r);a=r.slice(d)}let l=s.length-1,c=s[l];if(!c)throw RangeError("Invalid path: "+r);let h=new vn(n,o,l>0?s.slice(0,l):null);t[c]=h.sort(t[c])}}return pf.add(t)}var pf=new oe({combine(e,t){let i,n,r;while(e||t){if(!e||t&&e.depth<=t.depth)r=t,t=t.next;else r=e,e=e.next;if(i&&i.mode==r.mode&&!r.context&&!i.context)continue;let s=new vn(r.tags,r.mode,r.context);if(i)i.next=s;else n=s;i=s}return n}});class vn{constructor(e,t,i,n){this.tags=e,this.mode=t,this.context=i,this.next=n}get opaque(){return this.mode==0}get inherit(){return this.mode==1}sort(e){if(!e||e.depth<this.depth)return this.next=e,this;return e.next=this.sort(e.next),e}get depth(){return this.context?this.context.length:0}}vn.empty=new vn([],2,null);function nl(e,t){let i=Object.create(null);for(let s of e)if(!Array.isArray(s.tag))i[s.tag.id]=s.class;else for(let o of s.tag)i[o.id]=s.class;let{scope:n,all:r=null}=t||{};return{style:(s)=>{let o=r;for(let a of s)for(let l of a.set){let c=i[l.id];if(c){o=o?o+" "+c:c;break}}return o},scope:n}}function g1(e,t){let i=null;for(let n of e){let r=n.style(t);if(r)i=i?i+" "+r:r}return i}function gf(e,t,i,n=0,r=e.length){let s=new mf(n,Array.isArray(t)?t:[t],i);s.highlightRange(e.cursor(),n,r,"",s.highlighters),s.flush(r)}class mf{constructor(e,t,i){this.at=e,this.highlighters=t,this.span=i,this.class=""}startSpan(e,t){if(t!=this.class){if(this.flush(e),e>this.at)this.at=e;this.class=t}}flush(e){if(e>this.at&&this.class)this.span(this.at,e,this.class)}highlightRange(e,t,i,n,r){let{type:s,from:o,to:a}=e;if(o>=i||a<=t)return;if(s.isTop)r=this.highlighters.filter((u)=>!u.scope||u.scope(s));let l=n,c=m1(e)||vn.empty,h=g1(r,c.tags);if(h){if(l)l+=" ";if(l+=h,c.mode==1)n+=(n?" ":"")+h}if(this.startSpan(Math.max(t,o),l),c.opaque)return;let d=e.tree&&e.tree.prop(oe.mounted);if(d&&d.overlay){let u=e.node.enter(d.overlay[0].from+o,1),f=this.highlighters.filter((b)=>!b.scope||b.scope(d.tree.type)),m=e.firstChild();for(let b=0,v=o;;b++){let y=b<d.overlay.length?d.overlay[b]:null,x=y?y.from+o:a,S=Math.max(t,v),I=Math.min(i,x);if(S<I&&m){while(e.from<I)if(this.highlightRange(e,S,I,n,r),this.startSpan(Math.min(I,e.to),l),e.to>=x||!e.nextSibling())break}if(!y||x>i)break;if(v=y.to+o,v>t)this.highlightRange(u.cursor(),Math.max(t,y.from+o),Math.min(i,v),"",f),this.startSpan(Math.min(i,v),l)}if(m)e.parent()}else if(e.firstChild()){if(d)n="";do{if(e.to<=t)continue;if(e.from>=i)break;this.highlightRange(e,t,i,n,r),this.startSpan(Math.min(i,e.to),l)}while(e.nextSibling());e.parent()}}}function m1(e){let t=e.type.prop(pf);while(t&&t.context&&!e.matchContext(t.context))t=t.next;return t||null}var K=vt.define,Ps=K(),yi=K(),uf=K(yi),ff=K(yi),xi=K(),Bs=K(xi),tl=K(xi),Wt=K(),qi=K(Wt),Vt=K(),qt=K(),il=K(),xr=K(il),Hs=K(),N={comment:Ps,lineComment:K(Ps),blockComment:K(Ps),docComment:K(Ps),name:yi,variableName:K(yi),typeName:uf,tagName:K(uf),propertyName:ff,attributeName:K(ff),className:K(yi),labelName:K(yi),namespace:K(yi),macroName:K(yi),literal:xi,string:Bs,docString:K(Bs),character:K(Bs),attributeValue:K(Bs),number:tl,integer:K(tl),float:K(tl),bool:K(xi),regexp:K(xi),escape:K(xi),color:K(xi),url:K(xi),keyword:Vt,self:K(Vt),null:K(Vt),atom:K(Vt),unit:K(Vt),modifier:K(Vt),operatorKeyword:K(Vt),controlKeyword:K(Vt),definitionKeyword:K(Vt),moduleKeyword:K(Vt),operator:qt,derefOperator:K(qt),arithmeticOperator:K(qt),logicOperator:K(qt),bitwiseOperator:K(qt),compareOperator:K(qt),updateOperator:K(qt),definitionOperator:K(qt),typeOperator:K(qt),controlOperator:K(qt),punctuation:il,separator:K(il),bracket:xr,angleBracket:K(xr),squareBracket:K(xr),paren:K(xr),brace:K(xr),content:Wt,heading:qi,heading1:K(qi),heading2:K(qi),heading3:K(qi),heading4:K(qi),heading5:K(qi),heading6:K(qi),contentSeparator:K(Wt),list:K(Wt),quote:K(Wt),emphasis:K(Wt),strong:K(Wt),link:K(Wt),monospace:K(Wt),strikethrough:K(Wt),inserted:K(),deleted:K(),changed:K(),invalid:K(),meta:Hs,documentMeta:K(Hs),annotation:K(Hs),processingInstruction:K(Hs),definition:vt.defineModifier("definition"),constant:vt.defineModifier("constant"),function:vt.defineModifier("function"),standard:vt.defineModifier("standard"),local:vt.defineModifier("local"),special:vt.defineModifier("special")};for(let e in N){let t=N[e];if(t instanceof vt)t.name=e}var KE=nl([{tag:N.link,class:"tok-link"},{tag:N.heading,class:"tok-heading"},{tag:N.emphasis,class:"tok-emphasis"},{tag:N.strong,class:"tok-strong"},{tag:N.keyword,class:"tok-keyword"},{tag:N.atom,class:"tok-atom"},{tag:N.bool,class:"tok-bool"},{tag:N.url,class:"tok-url"},{tag:N.labelName,class:"tok-labelName"},{tag:N.inserted,class:"tok-inserted"},{tag:N.deleted,class:"tok-deleted"},{tag:N.literal,class:"tok-literal"},{tag:N.string,class:"tok-string"},{tag:N.number,class:"tok-number"},{tag:[N.regexp,N.escape,N.special(N.string)],class:"tok-string2"},{tag:N.variableName,class:"tok-variableName"},{tag:N.local(N.variableName),class:"tok-variableName tok-local"},{tag:N.definition(N.variableName),class:"tok-variableName tok-definition"},{tag:N.special(N.variableName),class:"tok-variableName2"},{tag:N.definition(N.propertyName),class:"tok-propertyName tok-definition"},{tag:N.typeName,class:"tok-typeName"},{tag:N.namespace,class:"tok-namespace"},{tag:N.className,class:"tok-className"},{tag:N.macroName,class:"tok-macroName"},{tag:N.propertyName,class:"tok-propertyName"},{tag:N.operator,class:"tok-operator"},{tag:N.comment,class:"tok-comment"},{tag:N.meta,class:"tok-meta"},{tag:N.invalid,class:"tok-invalid"},{tag:N.punctuation,class:"tok-punctuation"}]);var w1=Vs({String:N.string,Number:N.number,"True False":N.bool,PropertyName:N.propertyName,Null:N.null,", :":N.separator,"[ ]":N.squareBracket,"{ }":N.brace}),wf=yr.deserialize({version:14,states:"$bOVQPOOOOQO'#Cb'#CbOnQPO'#CeOvQPO'#ClOOQO'#Cr'#CrQOQPOOOOQO'#Cg'#CgO}QPO'#CfO!SQPO'#CtOOQO,59P,59PO![QPO,59PO!aQPO'#CuOOQO,59W,59WO!iQPO,59WOVQPO,59QOqQPO'#CmO!nQPO,59`OOQO1G.k1G.kOVQPO'#CnO!vQPO,59aOOQO1G.r1G.rOOQO1G.l1G.lOOQO,59X,59XOOQO-E6k-E6kOOQO,59Y,59YOOQO-E6l-E6l",stateData:"#O~OeOS~OQSORSOSSOTSOWQO_ROgPO~OVXOgUO~O^[O~PVO[^O~O]_OVhX~OVaO~O]bO^iX~O^dO~O]_OVha~O]bO^ia~O",goto:"!kjPPPPPPkPPkqwPPPPk{!RPPP!XP!e!hXSOR^bQWQRf_TVQ_Q`WRg`QcZRicQTOQZRQe^RhbRYQR]R",nodeNames:"⚠ JsonText True False Null Number String } { Object Property PropertyName : , ] [ Array",maxTerm:25,nodeProps:[["isolate",-2,6,11,""],["openedBy",7,"{",14,"["],["closedBy",8,"}",15,"]"]],propSources:[w1],skippedNodes:[0],repeatNodeCount:2,tokenData:"(|~RaXY!WYZ!W]^!Wpq!Wrs!]|}$u}!O$z!Q!R%T!R![&c![!]&t!}#O&y#P#Q'O#Y#Z'T#b#c'r#h#i(Z#o#p(r#q#r(w~!]Oe~~!`Wpq!]qr!]rs!xs#O!]#O#P!}#P;'S!];'S;=`$o<%lO!]~!}Og~~#QXrs!]!P!Q!]#O#P!]#U#V!]#Y#Z!]#b#c!]#f#g!]#h#i!]#i#j#m~#pR!Q![#y!c!i#y#T#Z#y~#|R!Q![$V!c!i$V#T#Z$V~$YR!Q![$c!c!i$c#T#Z$c~$fR!Q![!]!c!i!]#T#Z!]~$rP;=`<%l!]~$zO]~~$}Q!Q!R%T!R![&c~%YRT~!O!P%c!g!h%w#X#Y%w~%fP!Q![%i~%nRT~!Q![%i!g!h%w#X#Y%w~%zR{|&T}!O&T!Q![&Z~&WP!Q![&Z~&`PT~!Q![&Z~&hST~!O!P%c!Q![&c!g!h%w#X#Y%w~&yO[~~'OO_~~'TO^~~'WP#T#U'Z~'^P#`#a'a~'dP#g#h'g~'jP#X#Y'm~'rOR~~'uP#i#j'x~'{P#`#a(O~(RP#`#a(U~(ZOS~~(^P#f#g(a~(dP#i#j(g~(jP#X#Y(m~(rOQ~~(wOW~~(|OV~",tokenizers:[0],topRules:{JsonText:[0,1]},tokenPrec:0});var sl=[],xf=[];(()=>{let e="lc,34,7n,7,7b,19,,,,2,,2,,,20,b,1c,l,g,,2t,7,2,6,2,2,,4,z,,u,r,2j,b,1m,9,9,,o,4,,9,,3,,5,17,3,1n,9,16,o,,x,1i,3,,i,,7,a,2,t,3,1k,,,7,2,2,2,3,9,,a,2,q,,2,3,1k,,,5,4,2,2,3,3,,u,2,3,,b,3,1k,,,8,,3,,3,k,2,m,6,,3,1k,,,7,2,2,2,3,7,3,a,2,u,,1n,5,3,3,,4,9,,14,5,1j,,,7,,3,,4,7,2,b,2,t,3,1k,,,7,,3,,4,7,2,b,2,f,,c,4,1j,2,,7,,3,,4,9,,a,2,t,3,1y,,4,6,,,,8,i,2,1p,,,8,c,8,2q,,,a,b,7,21,2,r,,,,,,4,2,1d,k,,2,5,b,,10,9,,2u,b,,6,n,4,4,3,g,4,d,,,3,6,,f,,jj,3,qa,4,s,3,t,2,u,2,1s,w,9,,19,3,,,39,2,y,,3a,c,4,c,63,5,1l,a,,,,,2,o,2,,1c,1a,2,c,k,5,1b,h,12,9,c,3,u,d,1k,e,1c,k,48,3,,l,4,,6,,2,3,5i,1s,ek,,5f,x,2da,3,3x,,2o,w,fe,6,2x,2,n9w,4,,a,w,2,28,2,7k,,3,,4,,n,5,4,,2b,2,1e,i,q,i,d,,12,8,p,d,18,4,1b,e,10,,1v,e,c,,8,2,1a,,1f,,,3,2,2,5,2,,,15,5,5,2,6k,8,,2,fn4,,kh,g,g,g,a6,2,gt,,6a,,45,5,1ae,3,,2,5,4,14,3,4,,4l,2,fx,4,1t,5,8t,2,25,6,1y,b,1d,4,3e,3,1h,f,15,,2,2,a,4,19,b,7,,1p,3,10,e,g,2,18,,c,3,1c,e,8,4,,2,2k,c,6,,2,,4d,c,l,4,1j,2,,7,2,2,2,3,9,,a,2,2,7,3,5,1v,9,,,2,,,4,,5,,,e,2,2a,i,n,,29,k,6j,7,2,9,r,2,2a,h,2y,d,2t,3,2,a,74,f,6t,6,,2,2,4,,,,2,3x,7,2,7,3,,s,a,14,7,,4,8,,9,b,1a,g,5i,8,5j,8,,8,2a,m,,e,3e,6,3,,,2,,7,,,1u,5,,2,,5,9n,4,9,2,,,1c,7,3,5,n,,44l,,6,f,8ug,i,1xc,5,1n,7,t4,,,1j,7,4,29,,b,2,f57,2,3mp,1a,2,n,f2,5,3,6,8,8,2,7,u,4,44,3,1iz,1j,4,1e,8,,e,,m,5,,f,11s,7,,h,2,7,,2,,5,2s,,4g,7,af,,1p,4,e4,4,72,2,6r,,2,,7,2,5,,d6,7,31,7,240,5".split(",").map((t)=>t?parseInt(t,36):1);for(let t=0,i=0;t<e.length;t++)(t%2?xf:sl).push(i=i+e[t])})();function b1(e){if(e<768)return!1;for(let t=0,i=sl.length;;){let n=t+i>>1;if(e<sl[n])i=n;else if(e>=xf[n])t=n+1;else return!0;if(t==i)return!1}}function bf(e){return e>=127462&&e<=127487}var vf=8205;function kf(e,t,i=!0,n=!0){return(i?Sf:v1)(e,t,n)}function Sf(e,t,i){if(t==e.length)return t;if(t&&Cf(e.charCodeAt(t))&&Lf(e.charCodeAt(t-1)))t--;let n=rl(e,t);t+=yf(n);while(t<e.length){let r=rl(e,t);if(n==vf||r==vf||i&&b1(r))t+=yf(r),n=r;else if(bf(r)){let s=0,o=t-2;while(o>=0&&bf(rl(e,o)))s++,o-=2;if(s%2==0)break;else t+=2}else break}return t}function v1(e,t,i){while(t>1){let n=Sf(e,t-2,i);if(n<t)return n;t--}return 0}function rl(e,t){let i=e.charCodeAt(t);if(!Lf(i)||t+1==e.length)return i;let n=e.charCodeAt(t+1);if(!Cf(n))return i;return(i-55296<<10)+(n-56320)+65536}function Cf(e){return e>=56320&&e<57344}function Lf(e){return e>=55296&&e<56320}function yf(e){return e<65536?1:2}class he{lineAt(e){if(e<0||e>this.length)throw RangeError(`Invalid position ${e} in document of length ${this.length}`);return this.lineInner(e,!1,1,0)}line(e){if(e<1||e>this.lines)throw RangeError(`Invalid line number ${e} in ${this.lines}-line document`);return this.lineInner(e,!0,1,0)}replace(e,t,i){[e,t]=Cn(this,e,t);let n=[];if(this.decompose(0,e,n,2),i.length)i.decompose(0,i.length,n,3);return this.decompose(t,this.length,n,1),Gt.from(n,this.length-(t-e)+i.length)}append(e){return this.replace(this.length,this.length,e)}slice(e,t=this.length){[e,t]=Cn(this,e,t);let i=[];return this.decompose(e,t,i,0),Gt.from(i,t-e)}eq(e){if(e==this)return!0;if(e.length!=this.length||e.lines!=this.lines)return!1;let t=this.scanIdentical(e,1),i=this.length-this.scanIdentical(e,-1),n=new kn(this),r=new kn(e);for(let s=t,o=t;;){if(n.next(s),r.next(s),s=0,n.lineBreak!=r.lineBreak||n.done!=r.done||n.value!=r.value)return!1;if(o+=n.value.length,n.done||o>=i)return!0}}iter(e=1){return new kn(this,e)}iterRange(e,t=this.length){return new ml(this,e,t)}iterLines(e,t){let i;if(e==null)i=this.iter();else{if(t==null)t=this.lines+1;let n=this.line(e).from;i=this.iterRange(n,Math.max(n,t==this.lines+1?this.length:t<=1?0:this.line(t-1).to))}return new wl(i)}toString(){return this.sliceString(0)}toJSON(){let e=[];return this.flatten(e),e}constructor(){}static of(e){if(e.length==0)throw RangeError("A document must have at least one line");if(e.length==1&&!e[0])return he.empty;return e.length<=32?new Ee(e):Gt.from(Ee.split(e,[]))}}class Ee extends he{constructor(e,t=y1(e)){super();this.text=e,this.length=t}get lines(){return this.text.length}get children(){return null}lineInner(e,t,i,n){for(let r=0;;r++){let s=this.text[r],o=n+s.length;if((t?i:o)>=e)return new Rf(n,o,i,s);n=o+1,i++}}decompose(e,t,i,n){let r=e<=0&&t>=this.length?this:new Ee(Mf(this.text,e,t),Math.min(t,this.length)-Math.max(0,e));if(n&1){let s=i.pop(),o=js(r.text,s.text.slice(),0,r.length);if(o.length<=32)i.push(new Ee(o,s.length+r.length));else{let a=o.length>>1;i.push(new Ee(o.slice(0,a)),new Ee(o.slice(a)))}}else i.push(r)}replace(e,t,i){if(!(i instanceof Ee))return super.replace(e,t,i);[e,t]=Cn(this,e,t);let n=js(this.text,js(i.text,Mf(this.text,0,e)),t),r=this.length+i.length-(t-e);if(n.length<=32)return new Ee(n,r);return Gt.from(Ee.split(n,[]),r)}sliceString(e,t=this.length,i=`
`){[e,t]=Cn(this,e,t);let n="";for(let r=0,s=0;r<=t&&s<this.text.length;s++){let o=this.text[s],a=r+o.length;if(r>e&&s)n+=i;if(e<a&&t>r)n+=o.slice(Math.max(0,e-r),t-r);r=a+1}return n}flatten(e){for(let t of this.text)e.push(t)}scanIdentical(){return 0}static split(e,t){let i=[],n=-1;for(let r of e)if(i.push(r),n+=r.length+1,i.length==32)t.push(new Ee(i,n)),i=[],n=-1;if(n>-1)t.push(new Ee(i,n));return t}}class Gt extends he{constructor(e,t){super();this.children=e,this.length=t,this.lines=0;for(let i of e)this.lines+=i.lines}lineInner(e,t,i,n){for(let r=0;;r++){let s=this.children[r],o=n+s.length,a=i+s.lines-1;if((t?a:o)>=e)return s.lineInner(e,t,i,n);n=o+1,i=a+1}}decompose(e,t,i,n){for(let r=0,s=0;s<=t&&r<this.children.length;r++){let o=this.children[r],a=s+o.length;if(e<=a&&t>=s){let l=n&((s<=e?1:0)|(a>=t?2:0));if(s>=e&&a<=t&&!l)i.push(o);else o.decompose(e-s,t-s,i,l)}s=a+1}}replace(e,t,i){if([e,t]=Cn(this,e,t),i.lines<this.lines)for(let n=0,r=0;n<this.children.length;n++){let s=this.children[n],o=r+s.length;if(e>=r&&t<=o){let a=s.replace(e-r,t-r,i),l=this.lines-s.lines+a.lines;if(a.lines<l>>4&&a.lines>l>>6){let c=this.children.slice();return c[n]=a,new Gt(c,this.length-(t-e)+i.length)}return super.replace(r,o,a)}r=o+1}return super.replace(e,t,i)}sliceString(e,t=this.length,i=`
`){[e,t]=Cn(this,e,t);let n="";for(let r=0,s=0;r<this.children.length&&s<=t;r++){let o=this.children[r],a=s+o.length;if(s>e&&r)n+=i;if(e<a&&t>s)n+=o.sliceString(e-s,t-s,i);s=a+1}return n}flatten(e){for(let t of this.children)t.flatten(e)}scanIdentical(e,t){if(!(e instanceof Gt))return 0;let i=0,[n,r,s,o]=t>0?[0,0,this.children.length,e.children.length]:[this.children.length-1,e.children.length-1,-1,-1];for(;;n+=t,r+=t){if(n==s||r==o)return i;let a=this.children[n],l=e.children[r];if(a!=l)return i+a.scanIdentical(l,t);i+=a.length+1}}static from(e,t=e.reduce((i,n)=>i+n.length+1,-1)){let i=0;for(let u of e)i+=u.lines;if(i<32){let u=[];for(let f of e)f.flatten(u);return new Ee(u,t)}let n=Math.max(32,i>>5),r=n<<1,s=n>>1,o=[],a=0,l=-1,c=[];function h(u){let f;if(u.lines>r&&u instanceof Gt)for(let m of u.children)h(m);else if(u.lines>s&&(a>s||!a))d(),o.push(u);else if(u instanceof Ee&&a&&(f=c[c.length-1])instanceof Ee&&u.lines+f.lines<=32)a+=u.lines,l+=u.length+1,c[c.length-1]=new Ee(f.text.concat(u.text),f.length+1+u.length);else{if(a+u.lines>n)d();a+=u.lines,l+=u.length+1,c.push(u)}}function d(){if(a==0)return;o.push(c.length==1?c[0]:Gt.from(c,l)),l=-1,a=c.length=0}for(let u of e)h(u);return d(),o.length==1?o[0]:new Gt(o,t)}}he.empty=new Ee([""],0);function y1(e){let t=-1;for(let i of e)t+=i.length+1;return t}function js(e,t,i=0,n=1e9){for(let r=0,s=0,o=!0;s<e.length&&r<=n;s++){let a=e[s],l=r+a.length;if(l>=i){if(l>n)a=a.slice(0,n-r);if(r<i)a=a.slice(i-r);if(o)t[t.length-1]+=a,o=!1;else t.push(a)}r=l+1}return t}function Mf(e,t,i){return js(e,[""],t,i)}class kn{constructor(e,t=1){this.dir=t,this.done=!1,this.lineBreak=!1,this.value="",this.nodes=[e],this.offsets=[t>0?1:(e instanceof Ee?e.text.length:e.children.length)<<1]}nextInner(e,t){this.done=this.lineBreak=!1;for(;;){let i=this.nodes.length-1,n=this.nodes[i],r=this.offsets[i],s=r>>1,o=n instanceof Ee?n.text.length:n.children.length;if(s==(t>0?o:0)){if(i==0)return this.done=!0,this.value="",this;if(t>0)this.offsets[i-1]++;this.nodes.pop(),this.offsets.pop()}else if((r&1)==(t>0?0:1)){if(this.offsets[i]+=t,e==0)return this.lineBreak=!0,this.value=`
`,this;e--}else if(n instanceof Ee){let a=n.text[s+(t<0?-1:0)];if(this.offsets[i]+=t,a.length>Math.max(0,e))return this.value=e==0?a:t>0?a.slice(e):a.slice(0,a.length-e),this;e-=a.length}else{let a=n.children[s+(t<0?-1:0)];if(e>a.length)e-=a.length,this.offsets[i]+=t;else{if(t<0)this.offsets[i]--;this.nodes.push(a),this.offsets.push(t>0?1:(a instanceof Ee?a.text.length:a.children.length)<<1)}}}}next(e=0){if(e<0)this.nextInner(-e,-this.dir),e=this.value.length;return this.nextInner(e,this.dir)}}class ml{constructor(e,t,i){this.value="",this.done=!1,this.cursor=new kn(e,t>i?-1:1),this.pos=t>i?e.length:0,this.from=Math.min(t,i),this.to=Math.max(t,i)}nextInner(e,t){if(t<0?this.pos<=this.from:this.pos>=this.to)return this.value="",this.done=!0,this;e+=Math.max(0,t<0?this.pos-this.to:this.from-this.pos);let i=t<0?this.pos-this.from:this.to-this.pos;if(e>i)e=i;i-=e;let{value:n}=this.cursor.next(e);return this.pos+=(n.length+e)*t,this.value=n.length<=i?n:t<0?n.slice(n.length-i):n.slice(0,i),this.done=!this.value,this}next(e=0){if(e<0)e=Math.max(e,this.from-this.pos);else if(e>0)e=Math.min(e,this.to-this.pos);return this.nextInner(e,this.cursor.dir)}get lineBreak(){return this.cursor.lineBreak&&this.value!=""}}class wl{constructor(e){this.inner=e,this.afterBreak=!0,this.value="",this.done=!1}next(e=0){let{done:t,lineBreak:i,value:n}=this.inner.next(e);if(t&&this.afterBreak)this.value="",this.afterBreak=!1;else if(t)this.done=!0,this.value="";else if(i)if(this.afterBreak)this.value="";else this.afterBreak=!0,this.next();else this.value=n,this.afterBreak=!1;return this}get lineBreak(){return!1}}if(typeof Symbol<"u")he.prototype[Symbol.iterator]=function(){return this.iter()},kn.prototype[Symbol.iterator]=ml.prototype[Symbol.iterator]=wl.prototype[Symbol.iterator]=function(){return this};class Rf{constructor(e,t,i,n){this.from=e,this.to=t,this.number=i,this.text=n}get length(){return this.to-this.from}}function Cn(e,t,i){return t=Math.max(0,Math.min(e.length,t)),[t,Math.max(t,Math.min(e.length,i))]}function st(e,t,i=!0,n=!0){return kf(e,t,i,n)}function x1(e){return e>=56320&&e<57344}function k1(e){return e>=55296&&e<56320}function Ys(e,t){let i=e.charCodeAt(t);if(!k1(i)||t+1==e.length)return i;let n=e.charCodeAt(t+1);if(!x1(n))return i;return(i-55296<<10)+(n-56320)+65536}function Ff(e){if(e<=65535)return String.fromCharCode(e);return e-=65536,String.fromCharCode((e>>10)+55296,(e&1023)+56320)}function Qs(e){return e<65536?1:2}var al=/\r\n?|\n/,rt=function(e){return e[e.Simple=0]="Simple",e[e.TrackDel=1]="TrackDel",e[e.TrackBefore=2]="TrackBefore",e[e.TrackAfter=3]="TrackAfter",e}(rt||(rt={}));class oi{constructor(e){this.sections=e}get length(){let e=0;for(let t=0;t<this.sections.length;t+=2)e+=this.sections[t];return e}get newLength(){let e=0;for(let t=0;t<this.sections.length;t+=2){let i=this.sections[t+1];e+=i<0?this.sections[t]:i}return e}get empty(){return this.sections.length==0||this.sections.length==2&&this.sections[1]<0}iterGaps(e){for(let t=0,i=0,n=0;t<this.sections.length;){let r=this.sections[t++],s=this.sections[t++];if(s<0)e(i,n,r),n+=r;else n+=s;i+=r}}iterChangedRanges(e,t=!1){ll(this,e,t)}get invertedDesc(){let e=[];for(let t=0;t<this.sections.length;){let i=this.sections[t++],n=this.sections[t++];if(n<0)e.push(i,n);else e.push(n,i)}return new oi(e)}composeDesc(e){return this.empty?e:e.empty?this:If(this,e)}mapDesc(e,t=!1){return e.empty?this:cl(this,e,t)}mapPos(e,t=-1,i=rt.Simple){let n=0,r=0;for(let s=0;s<this.sections.length;){let o=this.sections[s++],a=this.sections[s++],l=n+o;if(a<0){if(l>e)return r+(e-n);r+=o}else{if(i!=rt.Simple&&l>=e&&(i==rt.TrackDel&&n<e&&l>e||i==rt.TrackBefore&&n<e||i==rt.TrackAfter&&l>e))return null;if(l>e||l==e&&t<0&&!o)return e==n||t<0?r:r+a;r+=a}n=l}if(e>n)throw RangeError(`Position ${e} is out of range for changeset of length ${n}`);return r}touchesRange(e,t=e){for(let i=0,n=0;i<this.sections.length&&n<=t;){let r=this.sections[i++],s=this.sections[i++],o=n+r;if(s>=0&&n<=t&&o>=e)return n<e&&o>t?"cover":!0;n=o}return!1}toString(){let e="";for(let t=0;t<this.sections.length;){let i=this.sections[t++],n=this.sections[t++];e+=(e?" ":"")+i+(n>=0?":"+n:"")}return e}toJSON(){return this.sections}static fromJSON(e){if(!Array.isArray(e)||e.length%2||e.some((t)=>typeof t!="number"))throw RangeError("Invalid JSON representation of ChangeDesc");return new oi(e)}static create(e){return new oi(e)}}class Fe extends oi{constructor(e,t){super(e);this.inserted=t}apply(e){if(this.length!=e.length)throw RangeError("Applying change set to a document with the wrong length");return ll(this,(t,i,n,r,s)=>e=e.replace(n,n+(i-t),s),!1),e}mapDesc(e,t=!1){return cl(this,e,t,!0)}invert(e){let t=this.sections.slice(),i=[];for(let n=0,r=0;n<t.length;n+=2){let s=t[n],o=t[n+1];if(o>=0){t[n]=o,t[n+1]=s;let a=n>>1;while(i.length<a)i.push(he.empty);i.push(s?e.slice(r,r+s):he.empty)}r+=s}return new Fe(t,i)}compose(e){return this.empty?e:e.empty?this:If(this,e,!0)}map(e,t=!1){return e.empty?this:cl(this,e,t,!0)}iterChanges(e,t=!1){ll(this,e,t)}get desc(){return oi.create(this.sections)}filter(e){let t=[],i=[],n=[],r=new Ln(this);e:for(let s=0,o=0;;){let a=s==e.length?1e9:e[s++];while(o<a||o==a&&r.len==0){if(r.done)break e;let c=Math.min(r.len,a-o);Ke(n,c,-1);let h=r.ins==-1?-1:r.off==0?r.ins:0;if(Ke(t,c,h),h>0)Si(i,t,r.text);r.forward(c),o+=c}let l=e[s++];while(o<l){if(r.done)break e;let c=Math.min(r.len,l-o);Ke(t,c,-1),Ke(n,c,r.ins==-1?-1:r.off==0?r.ins:0),r.forward(c),o+=c}}return{changes:new Fe(t,i),filtered:oi.create(n)}}toJSON(){let e=[];for(let t=0;t<this.sections.length;t+=2){let i=this.sections[t],n=this.sections[t+1];if(n<0)e.push(i);else if(n==0)e.push([i]);else e.push([i].concat(this.inserted[t>>1].toJSON()))}return e}static of(e,t,i){let n=[],r=[],s=0,o=null;function a(c=!1){if(!c&&!n.length)return;if(s<t)Ke(n,t-s,-1);let h=new Fe(n,r);o=o?o.compose(h.map(o)):h,n=[],r=[],s=0}function l(c){if(Array.isArray(c))for(let h of c)l(h);else if(c instanceof Fe){if(c.length!=t)throw RangeError(`Mismatched change set length (got ${c.length}, expected ${t})`);a(),o=o?o.compose(c.map(o)):c}else{let{from:h,to:d=h,insert:u}=c;if(h>d||h<0||d>t)throw RangeError(`Invalid change range ${h} to ${d} (in doc of length ${t})`);let f=!u?he.empty:typeof u=="string"?he.of(u.split(i||al)):u,m=f.length;if(h==d&&m==0)return;if(h<s)a();if(h>s)Ke(n,h-s,-1);Ke(n,d-h,m),Si(r,n,f),s=d}}return l(e),a(!o),o}static empty(e){return new Fe(e?[e,-1]:[],[])}static fromJSON(e){if(!Array.isArray(e))throw RangeError("Invalid JSON representation of ChangeSet");let t=[],i=[];for(let n=0;n<e.length;n++){let r=e[n];if(typeof r=="number")t.push(r,-1);else if(!Array.isArray(r)||typeof r[0]!="number"||r.some((s,o)=>o&&typeof s!="string"))throw RangeError("Invalid JSON representation of ChangeSet");else if(r.length==1)t.push(r[0],0);else{while(i.length<n)i.push(he.empty);i[n]=he.of(r.slice(1)),t.push(r[0],i[n].length)}}return new Fe(t,i)}static createSet(e,t){return new Fe(e,t)}}function Ke(e,t,i,n=!1){if(t==0&&i<=0)return;let r=e.length-2;if(r>=0&&i<=0&&i==e[r+1])e[r]+=t;else if(r>=0&&t==0&&e[r]==0)e[r+1]+=i;else if(n)e[r]+=t,e[r+1]+=i;else e.push(t,i)}function Si(e,t,i){if(i.length==0)return;let n=t.length-2>>1;if(n<e.length)e[e.length-1]=e[e.length-1].append(i);else{while(e.length<n)e.push(he.empty);e.push(i)}}function ll(e,t,i){let n=e.inserted;for(let r=0,s=0,o=0;o<e.sections.length;){let a=e.sections[o++],l=e.sections[o++];if(l<0)r+=a,s+=a;else{let c=r,h=s,d=he.empty;for(;;){if(c+=a,h+=l,l&&n)d=d.append(n[o-2>>1]);if(i||o==e.sections.length||e.sections[o+1]<0)break;a=e.sections[o++],l=e.sections[o++]}t(r,c,s,h,d),r=c,s=h}}}function cl(e,t,i,n=!1){let r=[],s=n?[]:null,o=new Ln(e),a=new Ln(t);for(let l=-1;;)if(o.done&&a.len||a.done&&o.len)throw Error("Mismatched change set lengths");else if(o.ins==-1&&a.ins==-1){let c=Math.min(o.len,a.len);Ke(r,c,-1),o.forward(c),a.forward(c)}else if(a.ins>=0&&(o.ins<0||l==o.i||o.off==0&&(a.len<o.len||a.len==o.len&&!i))){let c=a.len;Ke(r,a.ins,-1);while(c){let h=Math.min(o.len,c);if(o.ins>=0&&l<o.i&&o.len<=h){if(Ke(r,0,o.ins),s)Si(s,r,o.text);l=o.i}o.forward(h),c-=h}a.next()}else if(o.ins>=0){let c=0,h=o.len;while(h)if(a.ins==-1){let d=Math.min(h,a.len);c+=d,h-=d,a.forward(d)}else if(a.ins==0&&a.len<h)h-=a.len,a.next();else break;if(Ke(r,c,l<o.i?o.ins:0),s&&l<o.i)Si(s,r,o.text);l=o.i,o.forward(o.len-h)}else if(o.done&&a.done)return s?Fe.createSet(r,s):oi.create(r);else throw Error("Mismatched change set lengths")}function If(e,t,i=!1){let n=[],r=i?[]:null,s=new Ln(e),o=new Ln(t);for(let a=!1;;)if(s.done&&o.done)return r?Fe.createSet(n,r):oi.create(n);else if(s.ins==0)Ke(n,s.len,0,a),s.next();else if(o.len==0&&!o.done){if(Ke(n,0,o.ins,a),r)Si(r,n,o.text);o.next()}else if(s.done||o.done)throw Error("Mismatched change set lengths");else{let l=Math.min(s.len2,o.len),c=n.length;if(s.ins==-1){let h=o.ins==-1?-1:o.off?0:o.ins;if(Ke(n,l,h,a),r&&h)Si(r,n,o.text)}else if(o.ins==-1){if(Ke(n,s.off?0:s.len,l,a),r)Si(r,n,s.textBit(l))}else if(Ke(n,s.off?0:s.len,o.off?0:o.ins,a),r&&!o.off)Si(r,n,o.text);a=(s.ins>l||o.ins>=0&&o.len>l)&&(a||n.length>c),s.forward2(l),o.forward(l)}}class Ln{constructor(e){this.set=e,this.i=0,this.next()}next(){let{sections:e}=this.set;if(this.i<e.length)this.len=e[this.i++],this.ins=e[this.i++];else this.len=0,this.ins=-2;this.off=0}get done(){return this.ins==-2}get len2(){return this.ins<0?this.len:this.ins}get text(){let{inserted:e}=this.set,t=this.i-2>>1;return t>=e.length?he.empty:e[t]}textBit(e){let{inserted:t}=this.set,i=this.i-2>>1;return i>=t.length&&!e?he.empty:t[i].slice(this.off,e==null?void 0:this.off+e)}forward(e){if(e==this.len)this.next();else this.len-=e,this.off+=e}forward2(e){if(this.ins==-1)this.forward(e);else if(e==this.ins)this.next();else this.ins-=e,this.off+=e}}class ki{constructor(e,t,i,n){this.from=e,this.to=t,this.flags=i,this.goalColumn=n}get anchor(){return this.flags&32?this.to:this.from}get head(){return this.flags&32?this.from:this.to}get empty(){return this.from==this.to}get assoc(){return this.flags&8?-1:this.flags&16?1:0}get undirectional(){return(this.flags&64)>0}get bidiLevel(){let e=this.flags&7;return e==7?null:e}map(e,t=-1){let i,n;if(this.empty)i=n=e.mapPos(this.from,t);else i=e.mapPos(this.from,1),n=e.mapPos(this.to,-1);return i==this.from&&n==this.to?this:new ki(i,n,this.flags,this.goalColumn)}extend(e,t=e,i=0){if(e<=this.anchor&&t>=this.anchor)return G.range(e,t,void 0,void 0,i);let n=Math.abs(e-this.anchor)>Math.abs(t-this.anchor)?e:t;return G.range(this.anchor,n,void 0,void 0,i)}eq(e,t=!1){return this.anchor==e.anchor&&this.head==e.head&&this.goalColumn==e.goalColumn&&(!t||!this.empty||this.assoc==e.assoc)}toJSON(){return{anchor:this.anchor,head:this.head}}static fromJSON(e){if(!e||typeof e.anchor!="number"||typeof e.head!="number")throw RangeError("Invalid JSON representation for SelectionRange");return G.range(e.anchor,e.head)}static create(e,t,i,n){return new ki(e,t,i,n)}}class G{constructor(e,t){this.ranges=e,this.mainIndex=t}map(e,t=-1){if(e.empty)return this;return G.create(this.ranges.map((i)=>i.map(e,t)),this.mainIndex)}eq(e,t=!1){if(this.ranges.length!=e.ranges.length||this.mainIndex!=e.mainIndex)return!1;for(let i=0;i<this.ranges.length;i++)if(!this.ranges[i].eq(e.ranges[i],t))return!1;return!0}get main(){return this.ranges[this.mainIndex]}asSingle(){return this.ranges.length==1?this:new G([this.main],0)}addRange(e,t=!0){return G.create([e].concat(this.ranges),t?0:this.mainIndex+1)}replaceRange(e,t=this.mainIndex){let i=this.ranges.slice();return i[t]=e,G.create(i,this.mainIndex)}toJSON(){return{ranges:this.ranges.map((e)=>e.toJSON()),main:this.mainIndex}}static fromJSON(e){if(!e||!Array.isArray(e.ranges)||typeof e.main!="number"||e.main>=e.ranges.length)throw RangeError("Invalid JSON representation for EditorSelection");return new G(e.ranges.map((t)=>ki.fromJSON(t)),e.main)}static single(e,t=e){return new G([G.range(e,t)],0)}static create(e,t=0){if(e.length==0)throw RangeError("A selection needs at least one range");for(let i=0,n=0;n<e.length;n++){let r=e[n];if(r.empty?r.from<=i:r.from<i)return G.normalized(e.slice(),t);i=r.to}return new G(e,t)}static cursor(e,t=0,i,n){return ki.create(e,e,(t==0?0:t<0?8:16)|(i==null?7:Math.min(6,i)),n)}static range(e,t,i,n,r){let s=n==null?7:Math.min(6,n);if(!r&&e!=t)r=t<e?1:-1;if(r)s|=r<0?8:16;return t<e?ki.create(t,e,s|32,i):ki.create(e,t,s,i)}static undirectionalRange(e,t){return ki.create(e,t,64,void 0)}static normalized(e,t=0){let i=e[t];e.sort((n,r)=>n.from-r.from),t=e.indexOf(i);for(let n=1;n<e.length;n++){let r=e[n],s=e[n-1];if(r.empty?r.from<=s.to:r.from<s.to){let o=s.from,a=Math.max(r.to,s.to);if(n<=t)t--;e.splice(--n,2,r.anchor>r.head?G.range(a,o):G.range(o,a))}}return new G(e,t)}}function _f(e,t){for(let i of e.ranges)if(i.to>t)throw RangeError("Selection points outside of document")}var bl=0;class Z{constructor(e,t,i,n,r){this.combine=e,this.compareInput=t,this.compare=i,this.isStatic=n,this.id=bl++,this.default=e([]),this.extensions=typeof r=="function"?r(this):r}get reader(){return this}static define(e={}){return new Z(e.combine||((t)=>t),e.compareInput||((t,i)=>t===i),e.compare||(!e.combine?vl:(t,i)=>t===i),!!e.static,e.enables)}of(e){return new Sr([],this,0,e)}compute(e,t){if(this.isStatic)throw Error("Can't compute a static facet");return new Sr(e,this,1,t)}computeN(e,t){if(this.isStatic)throw Error("Can't compute a static facet");return new Sr(e,this,2,t)}from(e,t){if(!t)t=(i)=>i;return this.compute([e],(i)=>t(i.field(e)))}}function vl(e,t){return e==t||e.length==t.length&&e.every((i,n)=>i===t[n])}class Sr{constructor(e,t,i,n){this.dependencies=e,this.facet=t,this.type=i,this.value=n,this.id=bl++}dynamicSlot(e){var t;let i=this.value,n=this.facet.compareInput,r=this.id,s=e[r]>>1,o=this.type==2,a=!1,l=!1,c=[];for(let h of this.dependencies)if(h=="doc")a=!0;else if(h=="selection")l=!0;else if((((t=e[h.id])!==null&&t!==void 0?t:1)&1)==0)c.push(e[h.id]);return{create(h){return h.values[s]=i(h),1},update(h,d){if(a&&d.docChanged||l&&(d.docChanged||d.selection)||hl(h,c)){let u=i(h);if(o?!Af(u,h.values[s],n):!n(u,h.values[s]))return h.values[s]=u,1}return 0},reconfigure:(h,d)=>{let u,f=d.config.address[r];if(f!=null){let m=Us(d,f);if(this.dependencies.every((b)=>b instanceof Z?d.facet(b)===h.facet(b):b instanceof ft?d.field(b,!1)==h.field(b,!1):!0)||(o?Af(u=i(h),m,n):n(u=i(h),m)))return h.values[s]=m,0}else u=i(h);return h.values[s]=u,1}}}get extension(){return this}}function Af(e,t,i){if(e.length!=t.length)return!1;for(let n=0;n<e.length;n++)if(!i(e[n],t[n]))return!1;return!0}function hl(e,t){let i=!1;for(let n of t)if(Cr(e,n)&1)i=!0;return i}function S1(e,t,i){let n=i.map((l)=>e[l.id]),r=i.map((l)=>l.type),s=n.filter((l)=>!(l&1)),o=e[t.id]>>1;function a(l){let c=[];for(let h=0;h<n.length;h++){let d=Us(l,n[h]);if(r[h]==2)for(let u of d)c.push(u);else c.push(d)}return t.combine(c)}return{create(l){for(let c of n)Cr(l,c);return l.values[o]=a(l),1},update(l,c){if(!hl(l,s))return 0;let h=a(l);if(t.compare(h,l.values[o]))return 0;return l.values[o]=h,1},reconfigure(l,c){let h=hl(l,n),d=c.config.facets[t.id],u=c.facet(t);if(d&&!h&&vl(i,d))return l.values[o]=u,0;let f=a(l);if(t.compare(f,u))return l.values[o]=u,0;return l.values[o]=f,1}}}var qs=Z.define({static:!0});class ft{constructor(e,t,i,n,r){this.id=e,this.createF=t,this.updateF=i,this.compareF=n,this.spec=r,this.provides=void 0}static define(e){let t=new ft(bl++,e.create,e.update,e.compare||((i,n)=>i===n),e);if(e.provide)t.provides=e.provide(t);return t}create(e){let t=e.facet(qs).find((i)=>i.field==this);return((t===null||t===void 0?void 0:t.create)||this.createF)(e)}slot(e){let t=e[this.id]>>1;return{create:(i)=>(i.values[t]=this.create(i),1),update:(i,n)=>{let r=i.values[t],s=this.updateF(r,n);if(this.compareF(r,s))return 0;return i.values[t]=s,1},reconfigure:(i,n)=>{let r=i.facet(qs),s=n.facet(qs),o;if((o=r.find((a)=>a.field==this))&&o!=s.find((a)=>a.field==this))return i.values[t]=o.create(i),1;if(n.config.address[this.id]!=null)return i.values[t]=n.field(this),0;return i.values[t]=this.create(i),1}}}init(e){return[this,qs.of({field:this,create:e})]}get extension(){return this}}var Wi={lowest:4,low:3,default:2,high:1,highest:0};function kr(e){return(t)=>new yl(t,e)}var Ci={highest:kr(Wi.highest),high:kr(Wi.high),default:kr(Wi.default),low:kr(Wi.low),lowest:kr(Wi.lowest)};class yl{constructor(e,t){this.inner=e,this.prec=t}get extension(){return this}}class jt{of(e){return new $s(this,e)}reconfigure(e){return jt.reconfigure.of({compartment:this,extension:e})}get(e){return e.config.compartments.get(this)}}class $s{constructor(e,t){this.compartment=e,this.inner=t}get extension(){return this}}class Ks{constructor(e,t,i,n,r,s){this.base=e,this.compartments=t,this.dynamicSlots=i,this.address=n,this.staticValues=r,this.facets=s,this.statusTemplate=[];while(this.statusTemplate.length<i.length)this.statusTemplate.push(0)}staticFacet(e){let t=this.address[e.id];return t==null?e.default:this.staticValues[t>>1]}static resolve(e,t,i){let n=[],r=Object.create(null),s=new Map;for(let d of C1(e,t,s))if(d instanceof ft)n.push(d);else(r[d.facet.id]||(r[d.facet.id]=[])).push(d);let o=Object.create(null),a=[],l=[];for(let d of n)o[d.id]=l.length<<1,l.push((u)=>d.slot(u));let c=i===null||i===void 0?void 0:i.config.facets;for(let d in r){let u=r[d],f=u[0].facet,m=c&&c[d]||[];if(u.every((b)=>b.type==0))if(o[f.id]=a.length<<1|1,vl(m,u))a.push(i.facet(f));else{let b=f.combine(u.map((v)=>v.value));a.push(i&&f.compare(b,i.facet(f))?i.facet(f):b)}else{for(let b of u)if(b.type==0)o[b.id]=a.length<<1|1,a.push(b.value);else o[b.id]=l.length<<1,l.push((v)=>b.dynamicSlot(v));o[f.id]=l.length<<1,l.push((b)=>S1(b,f,u))}}let h=l.map((d)=>d(o));return new Ks(e,s,h,o,a,r)}}function C1(e,t,i){let n=[[],[],[],[],[]],r=new Map;function s(o,a){let l=r.get(o);if(l!=null){if(l<=a)return;let c=n[l].indexOf(o);if(c>-1)n[l].splice(c,1);if(o instanceof $s)i.delete(o.compartment)}if(r.set(o,a),Array.isArray(o))for(let c of o)s(c,a);else if(o instanceof $s){if(i.has(o.compartment))throw RangeError("Duplicate use of compartment in extensions");let c=t.get(o.compartment)||o.inner;i.set(o.compartment,c),s(c,a)}else if(o instanceof yl)s(o.inner,o.prec);else if(o instanceof ft){if(n[a].push(o),o.provides)s(o.provides,a)}else if(o instanceof Sr){if(n[a].push(o),o.facet.extensions)s(o.facet.extensions,Wi.default)}else{let c=o.extension;if(!c)throw Error(`Unrecognized extension value in extension set (${o}).`);if(c==o)throw Error(`Unrecognized extension value in extension set (${o}). This sometimes happens because multiple instances of @codemirror/state are loaded, breaking instanceof checks.`);s(c,a)}}return s(e,Wi.default),n.reduce((o,a)=>o.concat(a))}function Cr(e,t){if(t&1)return 2;let i=t>>1,n=e.status[i];if(n==4)throw Error("Cyclic dependency between fields and/or facets");if(n&2)return n;e.status[i]=4;let r=e.computeSlot(e,e.config.dynamicSlots[i]);return e.status[i]=2|r}function Us(e,t){return t&1?e.config.staticValues[t>>1]:e.values[t>>1]}var zf=Z.define(),dl=Z.define({combine:(e)=>e.some((t)=>t),static:!0}),Df=Z.define({combine:(e)=>e.length?e[0]:void 0,static:!0}),Pf=Z.define(),Bf=Z.define(),Hf=Z.define(),Nf=Z.define({combine:(e)=>e.length?e[0]:!1});class Li{constructor(e,t){this.type=e,this.value=t}static define(){return new Vf}}class Vf{of(e){return new Li(this,e)}}class qf{constructor(e){this.map=e}of(e){return new fe(this,e)}}class fe{constructor(e,t){this.type=e,this.value=t}map(e){let t=this.type.map(this.value,e);return t===void 0?void 0:t==this.value?this:new fe(this.type,t)}is(e){return this.type==e}static define(e={}){return new qf(e.map||((t)=>t))}static mapEffects(e,t){if(!e.length)return e;let i=[];for(let n of e){let r=n.map(t);if(r)i.push(r)}return i}}fe.reconfigure=fe.define();fe.appendConfig=fe.define();class Ge{constructor(e,t,i,n,r,s){if(this.startState=e,this.changes=t,this.selection=i,this.effects=n,this.annotations=r,this.scrollIntoView=s,this._doc=null,this._state=null,i)_f(i,t.newLength);if(!r.some((o)=>o.type==Ge.time))this.annotations=r.concat(Ge.time.of(Date.now()))}static create(e,t,i,n,r,s){return new Ge(e,t,i,n,r,s)}get newDoc(){return this._doc||(this._doc=this.changes.apply(this.startState.doc))}get newSelection(){return this.selection||this.startState.selection.map(this.changes)}get state(){if(!this._state)this.startState.applyTransaction(this);return this._state}annotation(e){for(let t of this.annotations)if(t.type==e)return t.value;return}get docChanged(){return!this.changes.empty}get reconfigured(){return this.startState.config!=this.state.config}isUserEvent(e){let t=this.annotation(Ge.userEvent);return!!(t&&(t==e||t.length>e.length&&t.slice(0,e.length)==e&&t[e.length]=="."))}}Ge.time=Li.define();Ge.userEvent=Li.define();Ge.addToHistory=Li.define();Ge.remote=Li.define();function L1(e,t){let i=[];for(let n=0,r=0;;){let s,o;if(n<e.length&&(r==t.length||t[r]>=e[n]))s=e[n++],o=e[n++];else if(r<t.length)s=t[r++],o=t[r++];else return i;if(!i.length||i[i.length-1]<s)i.push(s,o);else if(i[i.length-1]<o)i[i.length-1]=o}}function Wf(e,t,i){var n;let r,s,o;if(i)r=t.changes,s=Fe.empty(t.changes.length),o=e.changes.compose(t.changes);else r=t.changes.map(e.changes),s=e.changes.mapDesc(t.changes,!0),o=e.changes.compose(r);return{changes:o,selection:t.selection?t.selection.map(s):(n=e.selection)===null||n===void 0?void 0:n.map(r),effects:fe.mapEffects(e.effects,r).concat(fe.mapEffects(t.effects,s)),annotations:e.annotations.length?e.annotations.concat(t.annotations):t.annotations,scrollIntoView:e.scrollIntoView||t.scrollIntoView}}function ul(e,t,i){let n=t.selection,r=Sn(t.annotations);if(t.userEvent)r=r.concat(Ge.userEvent.of(t.userEvent));return{changes:t.changes instanceof Fe?t.changes:Fe.of(t.changes||[],i,e.facet(Df)),selection:n&&(n instanceof G?n:G.single(n.anchor,n.head)),effects:Sn(t.effects),annotations:r,scrollIntoView:!!t.scrollIntoView}}function Gf(e,t,i){let n=ul(e,t.length?t[0]:{},e.doc.length);if(t.length&&t[0].filter===!1)i=!1;for(let s=1;s<t.length;s++){if(t[s].filter===!1)i=!1;let o=!!t[s].sequential;n=Wf(n,ul(e,t[s],o?n.changes.newLength:e.doc.length),o)}let r=Ge.create(e,n.changes,n.selection,n.effects,n.annotations,n.scrollIntoView);return A1(i?M1(r):r)}function M1(e){let t=e.startState,i=!0;for(let r of t.facet(Pf)){let s=r(e);if(s===!1){i=!1;break}if(Array.isArray(s))i=i===!0?s:L1(i,s)}if(i!==!0){let r,s;if(i===!1)s=e.changes.invertedDesc,r=Fe.empty(t.doc.length);else{let o=e.changes.filter(i);r=o.changes,s=o.filtered.mapDesc(o.changes).invertedDesc}e=Ge.create(t,r,e.selection&&e.selection.map(s),fe.mapEffects(e.effects,s),e.annotations,e.scrollIntoView)}let n=t.facet(Bf);for(let r=n.length-1;r>=0;r--){let s=n[r](e);if(s instanceof Ge)e=s;else if(Array.isArray(s)&&s.length==1&&s[0]instanceof Ge)e=s[0];else e=Gf(t,Sn(s),!1)}return e}function A1(e){let t=e.startState,i=t.facet(Hf),n=e;for(let r=i.length-1;r>=0;r--){let s=i[r](e);if(s&&Object.keys(s).length)n=Wf(n,ul(t,s,e.changes.newLength),!0)}return n==e?e:Ge.create(t,e.changes,e.selection,n.effects,n.annotations,n.scrollIntoView)}var E1=[];function Sn(e){return e==null?E1:Array.isArray(e)?e:[e]}var Ie=function(e){return e[e.Word=0]="Word",e[e.Space=1]="Space",e[e.Other=2]="Other",e}(Ie||(Ie={})),T1=/[\u00df\u0587\u0590-\u05f4\u0600-\u06ff\u3040-\u309f\u30a0-\u30ff\u3400-\u4db5\u4e00-\u9fcc\uac00-\ud7af]/,fl;try{fl=new RegExp("[\\p{Alphabetic}\\p{Number}_]","u")}catch(e){}function O1(e){if(fl)return fl.test(e);for(let t=0;t<e.length;t++){let i=e[t];if(/\w/.test(i)||i>""&&(i.toUpperCase()!=i.toLowerCase()||T1.test(i)))return!0}return!1}function R1(e){return(t)=>{if(!/\S/.test(t))return Ie.Space;if(O1(t))return Ie.Word;for(let i=0;i<e.length;i++)if(t.indexOf(e[i])>-1)return Ie.Word;return Ie.Other}}class ae{constructor(e,t,i,n,r,s){if(this.config=e,this.doc=t,this.selection=i,this.values=n,this.status=e.statusTemplate.slice(),this.computeSlot=r,s)s._state=this;for(let o=0;o<this.config.dynamicSlots.length;o++)Cr(this,o<<1);this.computeSlot=null}field(e,t=!0){let i=this.config.address[e.id];if(i==null){if(t)throw RangeError("Field is not present in this state");return}return Cr(this,i),Us(this,i)}update(...e){return Gf(this,e,!0)}applyTransaction(e){let t=this.config,{base:i,compartments:n}=t;for(let o of e.effects)if(o.is(jt.reconfigure)){if(t)n=new Map,t.compartments.forEach((a,l)=>n.set(l,a)),t=null;n.set(o.value.compartment,o.value.extension)}else if(o.is(fe.reconfigure))t=null,i=o.value;else if(o.is(fe.appendConfig))t=null,i=Sn(i).concat(o.value);let r;if(!t)t=Ks.resolve(i,n,this),r=new ae(t,this.doc,this.selection,t.dynamicSlots.map(()=>null),(a,l)=>l.reconfigure(a,this),null).values;else r=e.startState.values.slice();let s=e.startState.facet(dl)?e.newSelection:e.newSelection.asSingle();new ae(t,e.newDoc,s,r,(o,a)=>a.update(o,e),e)}replaceSelection(e){if(typeof e=="string")e=this.toText(e);return this.changeByRange((t)=>({changes:{from:t.from,to:t.to,insert:e},range:G.cursor(t.from+e.length,-1)}))}changeByRange(e){let t=this.selection,i=e(t.ranges[0]),n=this.changes(i.changes),r=[i.range],s=Sn(i.effects);for(let o=1;o<t.ranges.length;o++){let a=e(t.ranges[o]),l=this.changes(a.changes),c=l.map(n);for(let d=0;d<o;d++)r[d]=r[d].map(c);let h=n.mapDesc(l,!0);r.push(a.range.map(h)),n=n.compose(c),s=fe.mapEffects(s,c).concat(fe.mapEffects(Sn(a.effects),h))}return{changes:n,selection:G.create(r,t.mainIndex),effects:s}}changes(e=[]){if(e instanceof Fe)return e;return Fe.of(e,this.doc.length,this.facet(ae.lineSeparator))}toText(e){return he.of(e.split(this.facet(ae.lineSeparator)||al))}sliceDoc(e=0,t=this.doc.length){return this.doc.sliceString(e,t,this.lineBreak)}facet(e){let t=this.config.address[e.id];if(t==null)return e.default;return Cr(this,t),Us(this,t)}toJSON(e){let t={doc:this.sliceDoc(),selection:this.selection.toJSON()};if(e)for(let i in e){let n=e[i];if(n instanceof ft&&this.config.address[n.id]!=null)t[i]=n.spec.toJSON(this.field(e[i]),this)}return t}static fromJSON(e,t={},i){if(!e||typeof e.doc!="string")throw RangeError("Invalid JSON representation for EditorState");let n=[];if(i){for(let r in i)if(Object.prototype.hasOwnProperty.call(e,r)){let s=i[r],o=e[r];n.push(s.init((a)=>s.spec.fromJSON(o,a)))}}return ae.create({doc:e.doc,selection:G.fromJSON(e.selection),extensions:t.extensions?n.concat([t.extensions]):n})}static create(e={}){let t=Ks.resolve(e.extensions||[],new Map),i=e.doc instanceof he?e.doc:he.of((e.doc||"").split(t.staticFacet(ae.lineSeparator)||al)),n=!e.selection?G.single(0):e.selection instanceof G?e.selection:G.single(e.selection.anchor,e.selection.head);if(_f(n,i.length),!t.staticFacet(dl))n=n.asSingle();return new ae(t,i,n,t.dynamicSlots.map(()=>null),(r,s)=>s.create(r),null)}get tabSize(){return this.facet(ae.tabSize)}get lineBreak(){return this.facet(ae.lineSeparator)||`
`}get readOnly(){return this.facet(Nf)}phrase(e,...t){for(let i of this.facet(ae.phrases))if(Object.prototype.hasOwnProperty.call(i,e)){e=i[e];break}if(t.length)e=e.replace(/\$(\$|\d*)/g,(i,n)=>{if(n=="$")return"$";let r=+(n||1);return!r||r>t.length?i:t[r-1]});return e}languageDataAt(e,t,i=-1){let n=[];for(let r of this.facet(zf))for(let s of r(this,t,i))if(Object.prototype.hasOwnProperty.call(s,e))n.push(s[e]);return n}charCategorizer(e){let t=this.languageDataAt("wordChars",e);return R1(t.length?t[0]:"")}wordAt(e){let{text:t,from:i,length:n}=this.doc.lineAt(e),r=this.charCategorizer(e),s=e-i,o=e-i;while(s>0){let a=st(t,s,!1);if(r(t.slice(a,s))!=Ie.Word)break;s=a}while(o<n){let a=st(t,o);if(r(t.slice(o,a))!=Ie.Word)break;o=a}return s==o?null:G.range(s+i,o+i)}}ae.allowMultipleSelections=dl;ae.tabSize=Z.define({combine:(e)=>e.length?e[0]:4});ae.lineSeparator=Df;ae.readOnly=Nf;ae.phrases=Z.define({compare(e,t){let i=Object.keys(e),n=Object.keys(t);return i.length==n.length&&i.every((r)=>e[r]==t[r])}});ae.languageData=zf;ae.changeFilter=Pf;ae.transactionFilter=Bf;ae.transactionExtender=Hf;jt.reconfigure=fe.define();function Mn(e,t,i={}){let n={};for(let r of e)for(let s of Object.keys(r)){let o=r[s],a=n[s];if(a===void 0)n[s]=o;else if(a===o||o===void 0);else if(Object.hasOwnProperty.call(i,s))n[s]=i[s](a,o);else throw Error("Config merge conflict for field "+s)}for(let r in t)if(n[r]===void 0)n[r]=t[r];return n}class ai{eq(e){return this==e}range(e,t=e){return Lr.create(e,t,this)}}ai.prototype.startSide=ai.prototype.endSide=0;ai.prototype.point=!1;ai.prototype.mapMode=rt.TrackDel;function xl(e,t){return e==t||e.constructor==t.constructor&&e.eq(t)}class Lr{constructor(e,t,i){this.from=e,this.to=t,this.value=i}static create(e,t,i){return new Lr(e,t,i)}}function pl(e,t){return e.from-t.from||e.value.startSide-t.value.startSide}class kl{constructor(e,t,i,n){this.from=e,this.to=t,this.value=i,this.maxPoint=n}get length(){return yn(this.to)}findIndex(e,t,i,n=0){let r=i?this.to:this.from;for(let s=n,o=r.length;;){if(s==o)return s;let a=s+o>>1,l=r[a]-e||(i?this.value[a].endSide:this.value[a].startSide)-t;if(a==s)return l>=0?s:o;if(l>=0)o=a;else s=a+1}}between(e,t,i,n){for(let r=this.findIndex(t,-1e9,!0),s=this.findIndex(i,1e9,!1,r);r<s;r++)if(n(this.from[r]+e,this.to[r]+e,this.value[r])===!1)return!1}map(e,t,i,n,r){let s=[],o=[],a=[],l=-1,c=-1;e:for(let h=0;h<this.value.length;h++){let d=this.value[h],u=this.from[h]+e,f=this.to[h]+e,m,b;if(u==f){let v=t.mapPos(u,d.startSide,d.mapMode);if(v==null)continue;if(m=b=v,d.startSide!=d.endSide){if(b=t.mapPos(u,d.endSide),b<m)continue}}else if(m=t.mapPos(u,d.startSide),b=t.mapPos(f,d.endSide),m>b||m==b&&d.startSide>0&&d.endSide<=0)continue;if((b-m||d.endSide-d.startSide)<0)continue;if(l<0)l=m;if(d.point)c=Math.max(c,b-m);if((m-i||d.startSide-n)>=0)s.push(d),o.push(m-l),a.push(b-l),i=b,n=d.endSide;else{if(m==b)for(let v=s.length;v>0;v--){if((m-(a[v-1]+l)||d.startSide-s[v-1].endSide)>=0){s.splice(v,0,d),o.splice(v,0,m-l),a.splice(v,0,b-l);continue e}if((m-(o[v-1]+l)||d.endSide-s[v-1].startSide)>0)break}r(m,b,d)}}return{mapped:s.length?new kl(o,a,s,c):null,pos:l}}}class se{constructor(e,t,i,n){this.chunkPos=e,this.chunk=t,this.nextLayer=i,this.maxPoint=n}static create(e,t,i,n){return new se(e,t,i,n)}get length(){let e=this.chunk.length-1;return e<0?0:Math.max(this.chunkEnd(e),this.nextLayer.length)}get size(){if(this.isEmpty)return 0;let e=this.nextLayer.size;for(let t of this.chunk)e+=t.value.length;return e}chunkEnd(e){return this.chunkPos[e]+this.chunk[e].length}update(e){let{add:t=[],sort:i=!1,filterFrom:n=0,filterTo:r=this.length}=e,s=e.filter;if(t.length==0&&!s)return this;if(i)t=t.slice().sort(pl);if(this.isEmpty)return t.length?se.of(t):this;let o=new Sl(this,null,-1).goto(0),a=0,l=[],c=new ut;while(o.value||a<t.length)if(a<t.length&&(o.from-t[a].from||o.startSide-t[a].value.startSide)>=0){let h=t[a++];if(!c.addInner(h.from,h.to,h.value,!1))l.push(h)}else if(o.rangeIndex==1&&o.chunkIndex<this.chunk.length&&(a==t.length||this.chunkEnd(o.chunkIndex)<t[a].from)&&(!s||n>this.chunkEnd(o.chunkIndex)||r<this.chunkPos[o.chunkIndex])&&c.addChunk(this.chunkPos[o.chunkIndex],this.chunk[o.chunkIndex]))o.nextChunk();else{if(!s||n>o.to||r<o.from||s(o.from,o.to,o.value)){if(!c.addInner(o.from,o.to,o.value,!1))l.push(Lr.create(o.from,o.to,o.value))}o.next()}return c.finishInner(this.nextLayer.isEmpty&&!l.length?se.empty:this.nextLayer.update({add:l,filter:s,filterFrom:n,filterTo:r}))}map(e){if(e.empty||this.isEmpty)return this;let t=[],i=[],n=-1,r,s=(a,l,c)=>{if(!r)r=new ut;r.addRange(a,l,c,!1)};for(let a=0;a<this.chunk.length;a++){let l=this.chunkPos[a],c=this.chunk[a],h=e.touchesRange(l,l+c.length);if(h===!1)n=Math.max(n,c.maxPoint),t.push(c),i.push(e.mapPos(l));else if(h===!0){let[d,u]=!t.length?[-1,-1]:[yn(i)+yn(t).length,yn(yn(t).value).endSide],{mapped:f,pos:m}=c.map(l,e,d,u,s);if(f)n=Math.max(n,f.maxPoint),t.push(f),i.push(m)}}let o=this.nextLayer.map(e);if(r)o=r.finishInner(o);return t.length==0?o:new se(i,t,o||se.empty,n)}between(e,t,i){if(this.isEmpty)return;for(let n=0;n<this.chunk.length;n++){let r=this.chunkPos[n],s=this.chunk[n];if(t>=r&&e<=r+s.length&&s.between(r,e-r,t-r,i)===!1)return}this.nextLayer.between(e,t,i)}iter(e=0){return Mr.from([this]).goto(e)}get isEmpty(){return this.nextLayer==this}static iter(e,t=0){return Mr.from(e).goto(t)}static compare(e,t,i,n,r=-1){let s=e.filter((h)=>h.maxPoint>0||!h.isEmpty&&h.maxPoint>=r),o=t.filter((h)=>h.maxPoint>0||!h.isEmpty&&h.maxPoint>=r),a=Ef(s,o,i),l=new xn(s,a,r),c=new xn(o,a,r);if(i.iterGaps((h,d,u)=>Tf(l,h,c,d,u,n)),i.empty&&i.length==0)Tf(l,0,c,0,0,n)}static eq(e,t,i=0,n){if(n==null)n=999999999;let r=e.filter((c)=>!c.isEmpty&&t.indexOf(c)<0),s=t.filter((c)=>!c.isEmpty&&e.indexOf(c)<0);if(r.length!=s.length)return!1;if(!r.length)return!0;let o=Ef(r,s),a=new xn(r,o,0).goto(i),l=new xn(s,o,0).goto(i);for(;;){if(a.to!=l.to||!gl(a.active,l.active)||a.point&&(!l.point||!xl(a.point,l.point)))return!1;if(a.to>n)return!0;a.next(),l.next()}}static spans(e,t,i,n,r=-1){let s=new xn(e,null,r).goto(t),o=t,a=s.openStart;for(;;){let l=Math.min(s.to,i);if(s.point){let c=s.activeForPoint(s.to),h=s.pointFrom<t?c.length+1:s.point.startSide<0?c.length:Math.min(c.length,a);n.point(o,l,s.point,c,h,s.pointRank),a=Math.min(s.openEnd(l),c.length)}else if(l>o)n.span(o,l,s.active,a),a=s.openEnd(l);if(s.to>i)return a+(s.point&&s.to>i?1:0);o=s.to,s.next()}}static of(e,t=!1){let i=new ut;for(let n of e instanceof Lr?[e]:t?F1(e):e)i.add(n.from,n.to,n.value);return i.finish()}static join(e){if(!e.length)return se.empty;let t=yn(e);for(let i=e.length-2;i>=0;i--)for(let n=e[i];n!=se.empty;n=n.nextLayer)t=new se(n.chunkPos,n.chunk,t,Math.max(n.maxPoint,t.maxPoint));return t}}se.empty=new se([],[],null,-1);function yn(e){return e[e.length-1]}function F1(e){if(e.length>1)for(let t=e[0],i=1;i<e.length;i++){let n=e[i];if(pl(t,n)>0)return e.slice().sort(pl);t=n}return e}se.empty.nextLayer=se.empty;class ut{finishChunk(e){if(this.chunks.push(new kl(this.from,this.to,this.value,this.maxPoint)),this.chunkPos.push(this.chunkStart),this.chunkStart=-1,this.setMaxPoint=Math.max(this.setMaxPoint,this.maxPoint),this.maxPoint=-1,e)this.from=[],this.to=[],this.value=[]}constructor(){this.chunks=[],this.chunkPos=[],this.chunkStart=-1,this.last=null,this.lastFrom=-1e9,this.lastTo=-1e9,this.from=[],this.to=[],this.value=[],this.maxPoint=-1,this.setMaxPoint=-1,this.nextLayer=null}add(e,t,i){this.addRange(e,t,i,!0)}addRange(e,t,i,n){if(!this.addInner(e,t,i,n))(this.nextLayer||(this.nextLayer=new ut)).addRange(e,t,i,n)}addInner(e,t,i,n){let r=e-this.lastTo||i.startSide-this.last.endSide;if(n&&r<=0&&(e-this.lastFrom||i.startSide-this.last.startSide)<0)throw Error("Ranges must be added sorted by `from` position and `startSide`");if(r<0)return!1;if(this.from.length==250)this.finishChunk(!0);if(this.chunkStart<0)this.chunkStart=e;if(this.from.push(e-this.chunkStart),this.to.push(t-this.chunkStart),this.last=i,this.lastFrom=e,this.lastTo=t,this.value.push(i),i.point)this.maxPoint=Math.max(this.maxPoint,t-e);return!0}addChunk(e,t){if((e-this.lastTo||t.value[0].startSide-this.last.endSide)<0)return!1;if(this.from.length)this.finishChunk(!0);this.setMaxPoint=Math.max(this.setMaxPoint,t.maxPoint),this.chunks.push(t),this.chunkPos.push(e);let i=t.value.length-1;return this.last=t.value[i],this.lastFrom=t.from[i]+e,this.lastTo=t.to[i]+e,!0}finish(){return this.finishInner(se.empty)}finishInner(e){if(this.from.length)this.finishChunk(!1);if(this.chunks.length==0)return e;let t=se.create(this.chunkPos,this.chunks,this.nextLayer?this.nextLayer.finishInner(e):e,this.setMaxPoint);return this.from=null,t}}function Ef(e,t,i){let n=new Map;for(let s of e)for(let o=0;o<s.chunk.length;o++)if(s.chunk[o].maxPoint<=0)n.set(s.chunk[o],s.chunkPos[o]);let r=new Set;for(let s of t)for(let o=0;o<s.chunk.length;o++){let a=n.get(s.chunk[o]);if(a!=null&&(i?i.mapPos(a):a)==s.chunkPos[o]&&!(i===null||i===void 0?void 0:i.touchesRange(a,a+s.chunk[o].length)))r.add(s.chunk[o])}return r}class Sl{constructor(e,t,i,n=0){this.layer=e,this.skip=t,this.minPoint=i,this.rank=n}get startSide(){return this.value?this.value.startSide:0}get endSide(){return this.value?this.value.endSide:0}goto(e,t=-1e9){return this.chunkIndex=this.rangeIndex=0,this.gotoInner(e,t,!1),this}gotoInner(e,t,i){while(this.chunkIndex<this.layer.chunk.length){let n=this.layer.chunk[this.chunkIndex];if(!(this.skip&&this.skip.has(n)||this.layer.chunkEnd(this.chunkIndex)<e||n.maxPoint<this.minPoint))break;this.chunkIndex++,i=!1}if(this.chunkIndex<this.layer.chunk.length){let n=this.layer.chunk[this.chunkIndex].findIndex(e-this.layer.chunkPos[this.chunkIndex],t,!0);if(!i||this.rangeIndex<n)this.setRangeIndex(n)}this.next()}forward(e,t){if((this.to-e||this.endSide-t)<0)this.gotoInner(e,t,!0)}next(){for(;;)if(this.chunkIndex==this.layer.chunk.length){this.from=this.to=1e9,this.value=null;break}else{let e=this.layer.chunkPos[this.chunkIndex],t=this.layer.chunk[this.chunkIndex],i=e+t.from[this.rangeIndex];if(this.from=i,this.to=e+t.to[this.rangeIndex],this.value=t.value[this.rangeIndex],this.setRangeIndex(this.rangeIndex+1),this.minPoint<0||this.value.point&&this.to-this.from>=this.minPoint)break}}setRangeIndex(e){if(e==this.layer.chunk[this.chunkIndex].value.length){if(this.chunkIndex++,this.skip)while(this.chunkIndex<this.layer.chunk.length&&this.skip.has(this.layer.chunk[this.chunkIndex]))this.chunkIndex++;this.rangeIndex=0}else this.rangeIndex=e}nextChunk(){this.chunkIndex++,this.rangeIndex=0,this.next()}compare(e){return this.from-e.from||this.startSide-e.startSide||this.rank-e.rank||this.to-e.to||this.endSide-e.endSide}}class Mr{constructor(e){this.heap=e}static from(e,t=null,i=-1){let n=[];for(let r=0;r<e.length;r++)for(let s=e[r];!s.isEmpty;s=s.nextLayer)if(s.maxPoint>=i)n.push(new Sl(s,t,i,r));return n.length==1?n[0]:new Mr(n)}get startSide(){return this.value?this.value.startSide:0}goto(e,t=-1e9){for(let i of this.heap)i.goto(e,t);for(let i=this.heap.length>>1;i>=0;i--)ol(this.heap,i);return this.next(),this}forward(e,t){for(let i of this.heap)i.forward(e,t);for(let i=this.heap.length>>1;i>=0;i--)ol(this.heap,i);if((this.to-e||this.value.endSide-t)<0)this.next()}next(){if(this.heap.length==0)this.from=this.to=1e9,this.value=null,this.rank=-1;else{let e=this.heap[0];if(this.from=e.from,this.to=e.to,this.value=e.value,this.rank=e.rank,e.value)e.next();ol(this.heap,0)}}}function ol(e,t){for(let i=e[t];;){let n=(t<<1)+1;if(n>=e.length)break;let r=e[n];if(n+1<e.length&&r.compare(e[n+1])>=0)r=e[n+1],n++;if(i.compare(r)<0)break;e[n]=i,e[t]=r,t=n}}class xn{constructor(e,t,i){this.minPoint=i,this.active=[],this.activeTo=[],this.activeRank=[],this.minActive=-1,this.point=null,this.pointFrom=0,this.pointRank=0,this.to=-1e9,this.endSide=0,this.openStart=-1,this.cursor=Mr.from(e,t,i)}goto(e,t=-1e9){return this.cursor.goto(e,t),this.active.length=this.activeTo.length=this.activeRank.length=0,this.minActive=-1,this.to=e,this.endSide=t,this.openStart=-1,this.next(),this}forward(e,t){while(this.minActive>-1&&(this.activeTo[this.minActive]-e||this.active[this.minActive].endSide-t)<0)this.removeActive(this.minActive);this.cursor.forward(e,t)}removeActive(e){Ws(this.active,e),Ws(this.activeTo,e),Ws(this.activeRank,e),this.minActive=Of(this.active,this.activeTo)}addActive(e){let t=0,{value:i,to:n,rank:r}=this.cursor;while(t<this.activeRank.length&&(r-this.activeRank[t]||n-this.activeTo[t])>0)t++;if(Gs(this.active,t,i),Gs(this.activeTo,t,n),Gs(this.activeRank,t,r),e)Gs(e,t,this.cursor.from);this.minActive=Of(this.active,this.activeTo)}next(){let e=this.to,t=this.point;this.point=null;let i=this.openStart<0?[]:null;for(;;){let n=this.minActive;if(n>-1&&(this.activeTo[n]-this.cursor.from||this.active[n].endSide-this.cursor.startSide)<0){if(this.activeTo[n]>e){this.to=this.activeTo[n],this.endSide=this.active[n].endSide;break}if(this.removeActive(n),i)Ws(i,n)}else if(!this.cursor.value){this.to=this.endSide=1e9;break}else if(this.cursor.from>e){this.to=this.cursor.from,this.endSide=this.cursor.startSide;break}else{let r=this.cursor.value;if(!r.point)this.addActive(i),this.cursor.next();else if(t&&this.cursor.to==this.to&&this.cursor.from<this.cursor.to)this.cursor.next();else{this.point=r,this.pointFrom=this.cursor.from,this.pointRank=this.cursor.rank,this.to=this.cursor.to,this.endSide=r.endSide,this.cursor.next(),this.forward(this.to,this.endSide);break}}}if(i){this.openStart=0;for(let n=i.length-1;n>=0&&i[n]<e;n--)this.openStart++}}activeForPoint(e){if(!this.active.length)return this.active;let t=[];for(let i=this.active.length-1;i>=0;i--){if(this.activeRank[i]<this.pointRank)break;if(this.activeTo[i]>e||this.activeTo[i]==e&&this.active[i].endSide>=this.point.endSide)t.push(this.active[i])}return t.reverse()}openEnd(e){let t=0;for(let i=this.activeTo.length-1;i>=0&&this.activeTo[i]>e;i--)t++;return t}}function Tf(e,t,i,n,r,s){e.goto(t),i.goto(n);let o=n+r,a=n,l=n-t,c=!!s.boundChange;for(let h=!1;;){let d=e.to+l-i.to,u=d||e.endSide-i.endSide,f=u<0?e.to+l:i.to,m=Math.min(f,o);if(e.point||i.point){if(!(e.point&&i.point&&xl(e.point,i.point)&&gl(e.activeForPoint(e.to),i.activeForPoint(i.to))))s.comparePoint(a,m,e.point,i.point);h=!1}else{if(h)s.boundChange(a),h=!1;if(m>a&&!gl(e.active,i.active))s.compareRange(a,m,e.active,i.active);if(c&&m<o&&(d||e.openEnd(f)!=i.openEnd(f)))h=!0}if(f>o)break;if(a=f,u<=0)e.next();if(u>=0)i.next()}}function gl(e,t){if(e.length!=t.length)return!1;for(let i=0;i<e.length;i++)if(e[i]!=t[i]&&!xl(e[i],t[i]))return!1;return!0}function Ws(e,t){for(let i=t,n=e.length-1;i<n;i++)e[i]=e[i+1];e.pop()}function Gs(e,t,i){for(let n=e.length-1;n>=t;n--)e[n+1]=e[n];e[t]=i}function Of(e,t){let i=-1,n=1e9;for(let r=0;r<t.length;r++)if((t[r]-n||e[r].endSide-e[i].endSide)<0)i=r,n=t[r];return i}function jf(e,t,i,n){for(let r=0,s=0;;){if(s>=t)return r;if(r==e.length)break;s+=e.charCodeAt(r)==9?i-s%i:1,r=st(e,r)}return n===!0?-1:e.length}var $f=typeof Symbol>"u"?"__"+"ͼ":Symbol.for("ͼ"),Cl=typeof Symbol>"u"?"__styleSet"+Math.floor(Math.random()*1e8):Symbol("styleSet"),Kf=typeof globalThis<"u"?globalThis:typeof window<"u"?window:{};class At{constructor(e,t){this.rules=[];let{finish:i}=t||{};function n(r,s,o,a){let l=[],c=/^@(\w+)\b/.exec(r[0]),h=c&&c[1]=="keyframes";if(c&&s==null)return o.push(r[0]+";");for(let d in s){let u=s[d];if(/&/.test(d))n(d.split(/,\s*/).map((f)=>r.map((m)=>f.replace(/&/,m))).reduce((f,m)=>f.concat(m)),u,o);else if(u&&typeof u=="object"){if(!c)throw RangeError("The value of a property ("+d+") should be a primitive value.");n(Uf(d),u,l,h)}else if(u!=null){if(!/^--/.test(d))d=d.replace(/_.*/,"").replace(/[A-Z]/g,(f)=>"-"+f.toLowerCase());l.push(d+": "+u+";")}}if(l.length||h)o.push((i&&!c&&!a?r.map(i):r).join(", ")+" {"+l.join(" ")+"}")}for(let r in e)n(Uf(r),e[r],this.rules)}getRules(){return this.rules.join(`
`)}static newName(){let e=Kf[$f]||1;return Kf[$f]=e+1,"ͼ"+e.toString(36)}static mount(e,t,i){let n=e[Cl],r=i&&i.nonce;if(!n)n=new Qf(e,r);else if(r)n.setNonce(r);n.mount(Array.isArray(t)?t:[t],e)}}function Uf(e){if(/^@/.test(e))return[e];let t=[],i=0,n=null,r=0,s=0;for(let o=0;o<e.length;o++){let a=e[o];if(a=="\\")o++;else if(a=='"'||a=="'"){if(a==n)n=!1;else if(!n)n=a}else if((a=="["||a=="(")&&!n)i++;else if((a=="]"||a==")")&&!n)i--;else if(a==","&&!i&&!n)t.push(e.slice(s,r)),s=o+1;if(/\S/.test(a))r=o+1;else if(o==s)s++}return t.push(e.slice(s,r)),t}var Yf=new Map;class Qf{constructor(e,t){let i=e.ownerDocument||e,n=i.defaultView;if(!e.head&&e.adoptedStyleSheets&&n.CSSStyleSheet){let r=Yf.get(i);if(r)return e[Cl]=r;this.sheet=new n.CSSStyleSheet,Yf.set(i,this)}else if(this.styleTag=i.createElement("style"),t)this.styleTag.setAttribute("nonce",t);this.modules=[],e[Cl]=this}mount(e,t){let i=this.sheet,n=0,r=0,s=!1;for(let o=0;o<e.length;o++){let a=e[o],l=this.modules.indexOf(a);if(l<r&&l>-1)this.modules.splice(l,1),s=!0,r--,l=-1;if(l==-1){if(this.modules.splice(r++,0,a),s=!0,i)for(let c=0;c<a.rules.length;c++)i.insertRule(a.rules[c],n++)}else{while(r<l)n+=this.modules[r++].rules.length;n+=a.rules.length,r++}}if(i){if(t.adoptedStyleSheets.indexOf(this.sheet)<0)t.adoptedStyleSheets=[this.sheet,...t.adoptedStyleSheets]}else{if(s){let a="";for(let l=0;l<this.modules.length;l++)a+=this.modules[l].getRules()+`
`;this.styleTag.textContent=a}let o=t.head||t;if(this.styleTag.parentNode!=o)o.insertBefore(this.styleTag,o.firstChild)}}setNonce(e){if(this.styleTag&&this.styleTag.getAttribute("nonce")!=e)this.styleTag.setAttribute("nonce",e)}}var li={8:"Backspace",9:"Tab",10:"Enter",12:"NumLock",13:"Enter",16:"Shift",17:"Control",18:"Alt",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",44:"PrintScreen",45:"Insert",46:"Delete",59:";",61:"=",91:"Meta",92:"Meta",106:"*",107:"+",108:",",109:"-",110:".",111:"/",144:"NumLock",145:"ScrollLock",160:"Shift",161:"Shift",162:"Control",163:"Control",164:"Alt",165:"Alt",173:"-",186:";",187:"=",188:",",189:"-",190:".",191:"/",192:"`",219:"[",220:"\\",221:"]",222:"'"},An={48:")",49:"!",50:"@",51:"#",52:"$",53:"%",54:"^",55:"&",56:"*",57:"(",59:":",61:"+",173:"_",186:":",187:"+",188:"<",189:"_",190:">",191:"?",192:"~",219:"{",220:"|",221:"}",222:'"'},I1=typeof navigator<"u"&&/Mac/.test(navigator.platform),_1=typeof navigator<"u"&&/MSIE \d|Trident\/(?:[7-9]|\d{2,})\..*rv:(\d+)/.exec(navigator.userAgent);for(Se=0;Se<10;Se++)li[48+Se]=li[96+Se]=String(Se);var Se;for(Se=1;Se<=24;Se++)li[Se+111]="F"+Se;var Se;for(Se=65;Se<=90;Se++)li[Se]=String.fromCharCode(Se+32),An[Se]=String.fromCharCode(Se);var Se;for(Ar in li)if(!An.hasOwnProperty(Ar))An[Ar]=li[Ar];var Ar;function Xf(e){var t=I1&&e.metaKey&&e.shiftKey&&!e.ctrlKey&&!e.altKey||_1&&e.shiftKey&&e.key&&e.key.length==1||e.key=="Unidentified",i=!t&&e.key||(e.shiftKey?An:li)[e.keyCode]||e.key||"Unidentified";if(i=="Esc")i="Escape";if(i=="Del")i="Delete";if(i=="Left")i="ArrowLeft";if(i=="Up")i="ArrowUp";if(i=="Right")i="ArrowRight";if(i=="Down")i="ArrowDown";return i}function Te(){var e=arguments[0];if(typeof e=="string")e=document.createElement(e);var t=1,i=arguments[1];if(i&&typeof i=="object"&&i.nodeType==null&&!Array.isArray(i)){for(var n in i)if(Object.prototype.hasOwnProperty.call(i,n)){var r=i[n];if(typeof r=="string")e.setAttribute(n,r);else if(r!=null)e[n]=r}t++}for(;t<arguments.length;t++)Zf(e,arguments[t]);return e}function Zf(e,t){if(typeof t=="string")e.appendChild(document.createTextNode(t));else if(t==null);else if(t.nodeType!=null)e.appendChild(t);else if(Array.isArray(t))for(var i=0;i<t.length;i++)Zf(e,t[i]);else throw RangeError("Unsupported child node: "+t)}var Xe=typeof navigator<"u"?navigator:{userAgent:"",vendor:"",platform:""},Fl=typeof document<"u"?document:{documentElement:{style:{}}},Il=/Edge\/(\d+)/.exec(Xe.userAgent),Rp=/MSIE \d/.test(Xe.userAgent),_l=/Trident\/(?:[7-9]|\d{2,})\..*rv:(\d+)/.exec(Xe.userAgent),bo=!!(Rp||_l||Il),Jf=!bo&&/gecko\/(\d+)/i.test(Xe.userAgent),Ll=!bo&&/Chrome\/(\d+)/.exec(Xe.userAgent),ep="webkitFontSmoothing"in Fl.documentElement.style,zl=!bo&&/Apple Computer/.test(Xe.vendor),tp=zl&&(/Mobile\/\w+/.test(Xe.userAgent)||Xe.maxTouchPoints>2),Y={mac:tp||/Mac/.test(Xe.platform),windows:/Win/.test(Xe.platform),linux:/Linux|X11/.test(Xe.platform),ie:bo,ie_version:Rp?Fl.documentMode||6:_l?+_l[1]:Il?+Il[1]:0,gecko:Jf,gecko_version:Jf?+(/Firefox\/(\d+)/.exec(Xe.userAgent)||[0,0])[1]:0,chrome:!!Ll,chrome_version:Ll?+Ll[1]:0,ios:tp,android:/Android\b/.test(Xe.userAgent),webkit:ep,webkit_version:ep?+(/\bAppleWebKit\/(\d+)/.exec(Xe.userAgent)||[0,0])[1]:0,safari:zl,safari_version:zl?+(/\bVersion\/(\d+(\.\d+)?)/.exec(Xe.userAgent)||[0,0])[1]:0,tabSize:Fl.documentElement.style.tabSize!=null?"tab-size":"-moz-tab-size"};function vo(e,t){for(let i in e)if(i=="class"&&t.class)t.class+=" "+e.class;else if(i=="style"&&t.style)t.style+=";"+e.style;else t[i]=e[i];return t}var ho=Object.create(null);function ic(e,t,i){if(e==t)return!0;if(!e)e=ho;if(!t)t=ho;let n=Object.keys(e),r=Object.keys(t);if(n.length-0!=r.length-0)return!1;for(let s of n)if(s!=i&&(r.indexOf(s)==-1||e[s]!==t[s]))return!1;return!0}function D1(e,t){for(let i=e.attributes.length-1;i>=0;i--){let n=e.attributes[i].name;if(t[n]==null)e.removeAttribute(n)}for(let i in t){let n=t[i];if(i=="style")e.style.cssText=n;else if(e.getAttribute(i)!=n)e.setAttribute(i,n)}}function ip(e,t,i){let n=!1;if(t){for(let r in t)if(!(i&&(r in i)))if(n=!0,r=="style")e.style.cssText="";else e.removeAttribute(r)}if(i){for(let r in i)if(!(t&&t[r]==i[r]))if(n=!0,r=="style")e.style.cssText=i[r];else e.setAttribute(r,i[r])}return n}function P1(e){let t=Object.create(null);for(let i=0;i<e.attributes.length;i++){let n=e.attributes[i];t[n.name]=n.value}return t}class Ei{eq(e){return!1}updateDOM(e,t,i){return!1}compare(e){return this==e||this.constructor==e.constructor&&this.eq(e)}get estimatedHeight(){return-1}get lineBreaks(){return 0}ignoreEvent(e){return!0}coordsAt(e,t,i){return null}get isHidden(){return!1}get editable(){return!1}destroy(e){}}var at=function(e){return e[e.Text=0]="Text",e[e.WidgetBefore=1]="WidgetBefore",e[e.WidgetAfter=2]="WidgetAfter",e[e.WidgetRange=3]="WidgetRange",e}(at||(at={}));class le extends ai{constructor(e,t,i,n){super();this.startSide=e,this.endSide=t,this.widget=i,this.spec=n}get heightRelevant(){return!1}static mark(e){return new qr(e)}static widget(e){let t=Math.max(-1e4,Math.min(1e4,e.side||0)),i=!!e.block;return t+=i&&!e.inlineOrder?t>0?300000000:-400000000:t>0?1e8:-1e8,new $i(e,t,t,i,e.widget||null,!1)}static replace(e){let t=!!e.block,i,n;if(e.isBlockGap)i=-500000000,n=400000000;else{let{start:r,end:s}=Fp(e,t);i=(r?t?-300000000:-1:500000000)-1,n=(s?t?200000000:1:-600000000)+1}return new $i(e,i,n,t,e.widget||null,!0)}static line(e){return new Wr(e)}static set(e,t=!1){return se.of(e,t)}hasHeight(){return this.widget?this.widget.estimatedHeight>-1:!1}}le.none=se.empty;class qr extends le{constructor(e){let{start:t,end:i}=Fp(e);super(t?-1:500000000,i?1:-600000000,null,e);this.tagName=e.tagName||"span",this.attrs=e.class&&e.attributes?vo(e.attributes,{class:e.class}):e.class?{class:e.class}:e.attributes||ho}eq(e){return this==e||e instanceof qr&&this.tagName==e.tagName&&ic(this.attrs,e.attrs)}range(e,t=e){if(e>=t)throw RangeError("Mark decorations may not be empty");return super.range(e,t)}}qr.prototype.point=!1;class Wr extends le{constructor(e){super(-200000000,-200000000,null,e)}eq(e){return e instanceof Wr&&this.spec.class==e.spec.class&&ic(this.spec.attributes,e.spec.attributes)}range(e,t=e){if(t!=e)throw RangeError("Line decoration ranges must be zero-length");return super.range(e,t)}}Wr.prototype.mapMode=rt.TrackBefore;Wr.prototype.point=!0;class $i extends le{constructor(e,t,i,n,r,s){super(t,i,r,e);this.block=n,this.isReplace=s,this.mapMode=!n?rt.TrackDel:t<=0?rt.TrackBefore:rt.TrackAfter}get type(){return this.startSide!=this.endSide?at.WidgetRange:this.startSide<=0?at.WidgetBefore:at.WidgetAfter}get heightRelevant(){return this.block||!!this.widget&&(this.widget.estimatedHeight>=5||this.widget.lineBreaks>0)}eq(e){return e instanceof $i&&B1(this.widget,e.widget)&&this.block==e.block&&this.startSide==e.startSide&&this.endSide==e.endSide}range(e,t=e){if(this.isReplace&&(e>t||e==t&&this.startSide>0&&this.endSide<=0))throw RangeError("Invalid range for replacement decoration");if(!this.isReplace&&t!=e)throw RangeError("Widget decorations can only have zero-length ranges");return super.range(e,t)}}$i.prototype.point=!0;function Fp(e,t=!1){let{inclusiveStart:i,inclusiveEnd:n}=e;if(i==null)i=e.inclusive;if(n==null)n=e.inclusive;return{start:i!==null&&i!==void 0?i:t,end:n!==null&&n!==void 0?n:t}}function B1(e,t){return e==t||!!(e&&t&&e.compare(t))}function Rn(e,t,i,n=0){let r=i.length-1;if(r>=0&&i[r]+n>=e)i[r]=Math.max(i[r],t);else i.push(e,t)}class Pr extends ai{constructor(e,t,i){super();this.tagName=e,this.attributes=t,this.rank=i}eq(e){return e==this||e instanceof Pr&&this.tagName==e.tagName&&ic(this.attributes,e.attributes)}static create(e){return new Pr(e.tagName,e.attributes||ho,e.rank==null?50:Math.max(0,Math.min(e.rank,100)))}static set(e,t=!1){return se.of(e,t)}}Pr.prototype.startSide=Pr.prototype.endSide=-1;var Be=(e)=>e.nodeType==1,zn=(e)=>e.nodeType==3;function Br(e){let t;if(e.nodeType==11)t=e.getSelection?e:e.ownerDocument;else t=e;return t.getSelection()}function Dl(e,t){return t?e==t||e.contains(t.nodeType!=1?t.parentNode:t):!1}function Fr(e,t){if(!t.anchorNode)return!1;try{return Dl(e,t.anchorNode)}catch(i){return!1}}function ro(e){if(zn(e))return Hr(e,0,e.nodeValue.length).getClientRects();else if(Be(e))return e.getClientRects();else return[]}function Ir(e,t,i,n){return i?np(e,t,i,n,-1)||np(e,t,i,n,1):!1}function Ai(e){for(var t=0;;t++)if(e=e.previousSibling,!e)return t}function Fn(e){return Be(e)&&/^(DIV|P|LI|UL|OL|BLOCKQUOTE|DD|DT|H\d|SECTION|PRE)$/.test(e.nodeName)}function np(e,t,i,n,r){for(;;){if(e==i&&t==n)return!0;if(t==(r<0?0:di(e))){if(e.nodeName=="DIV")return!1;let s=e.parentNode;if(!s||!Be(s))return!1;t=Ai(e)+(r<0?0:1),e=s}else if(Be(e)){if(e=e.childNodes[t+(r<0?-1:0)],Be(e)&&(e.nodeName=="IMG"||e.nodeName=="BR"||e.contentEditable=="false"))return!1;t=r<0?di(e):0}else return!1}}function di(e){return zn(e)?e.nodeValue.length:e.childNodes.length}function uo(e,t){let{left:i,right:n}=e;if(i==n)return e;let r=t?i:n;return{left:r,right:r,top:e.top,bottom:e.bottom}}function Ip(e,t){let{left:i,right:n,top:r,bottom:s}=e;for(let o of t){if(o.left!=null)i=Math.max(i,o.left);if(o.right!=null)n=Math.min(n,o.right);if(o.top!=null)r=Math.max(r,o.top);if(o.bottom!=null)s=Math.min(s,o.bottom)}return{left:i,right:n,top:r,bottom:s}}function H1(e){let t=e.visualViewport;if(t)return{left:0,right:t.width,top:0,bottom:t.height};return{left:0,right:e.innerWidth,top:0,bottom:e.innerHeight}}function _p(e,t){let i=t.width/e.offsetWidth,n=t.height/e.offsetHeight;if(i>0.995&&i<1.005||!isFinite(i)||Math.abs(t.width-e.offsetWidth)<1)i=1;if(n>0.995&&n<1.005||!isFinite(n)||Math.abs(t.height-e.offsetHeight)<1)n=1;return{scaleX:i,scaleY:n}}function N1(e,t,i,n,r,s,o,a,l){let c=e.ownerDocument,h=c.defaultView||window;for(let d=e,u=!1;d&&!u;)if(Be(d)){let f,m=d==c.body,b=1,v=1,y=!0,x=!0;if(m)f=H1(h);else{let L=getComputedStyle(d);if(/^(fixed|sticky)$/.test(L.position))u=!0;if(d.scrollHeight<=d.clientHeight||!/auto|scroll/.test(L.overflowY))x=!1;if(d.scrollWidth<=d.clientWidth||!/auto|scroll/.test(L.overflowX))y=!1;if(!y&&!x){d=d.assignedSlot||d.parentNode;continue}let A=d.getBoundingClientRect();({scaleX:b,scaleY:v}=_p(d,A)),f={left:A.left,right:A.left+d.clientWidth*b,top:A.top,bottom:A.top+d.clientHeight*v}}let S=Ip(f,i),I=0,R=0;if(!x);else if(s=="nearest"){if(t.top<S.top+a){if(R=t.top-(S.top+a),n>0&&t.bottom>S.bottom+R)R=t.bottom-S.bottom+a}else if(t.bottom>S.bottom-a){if(R=t.bottom-S.bottom+a,n<0&&t.top-R<S.top)R=t.top-(S.top+a)}}else{let L=t.bottom-t.top,A=S.bottom-S.top;R=(s=="center"&&L<=A?t.top+L/2-A/2:s=="start"||s=="center"&&n<0?t.top-a:t.bottom-A+a)-S.top}if(!y);else if(r=="nearest"){if(t.left<S.left+o){if(I=t.left-(S.left+o),n>0&&t.right>S.right+I)I=t.right-S.right+o}else if(t.right>S.right-o){if(I=t.right-S.right+o,n<0&&t.left<S.left+I)I=t.left-(S.left+o)}}else I=(r=="center"?t.left+(t.right-t.left)/2-(S.right-S.left)/2:r=="start"==l?t.left-o:t.right-(S.right-S.left)+o)-S.left;if(I||R)if(m)h.scrollBy(I,R);else{let L=0,A=0;if(R){let V=d.scrollTop;d.scrollTop+=R/v,A=(d.scrollTop-V)*v}if(I){let V=d.scrollLeft;d.scrollLeft+=I/b,L=(d.scrollLeft-V)*b}if(t={left:t.left-L,top:t.top-A,right:t.right-L,bottom:t.bottom-A},L&&Math.abs(L-I)<1)r="nearest";if(A&&Math.abs(A-R)<1)s="nearest"}if(m)break;if(t.top<f.top||t.bottom>f.bottom||t.left<f.left||t.right>f.right)t={left:Math.max(t.left,f.left),right:Math.min(t.right,f.right),top:Math.max(t.top,f.top),bottom:Math.min(t.bottom,f.bottom)};i=i.filter((L)=>!d.contains(L.elt)),d=d.assignedSlot||d.parentNode}else if(d.nodeType==11)d=d.host;else break}function zp(e,t=!0){let i=e.ownerDocument,n=null,r=null;for(let s=e.parentNode;s;)if(s==i.body||(!t||n)&&r)break;else if(Be(s)){if(!r&&s.scrollHeight>s.clientHeight&&/scroll|auto/.test(getComputedStyle(s).overflowY))r=s;if(t&&!n&&s.scrollWidth>s.clientWidth&&/scroll|auto/.test(getComputedStyle(s).overflowX))n=s;s=s.assignedSlot||s.parentNode}else if(s.nodeType==11)s=s.host;else break;return{x:n,y:r}}class Dp{constructor(){this.anchorNode=null,this.anchorOffset=0,this.focusNode=null,this.focusOffset=0}eq(e){return this.anchorNode==e.anchorNode&&this.anchorOffset==e.anchorOffset&&this.focusNode==e.focusNode&&this.focusOffset==e.focusOffset}setRange(e){let{anchorNode:t,focusNode:i}=e;this.set(t,Math.min(e.anchorOffset,t?di(t):0),i,Math.min(e.focusOffset,i?di(i):0))}set(e,t,i,n){this.anchorNode=e,this.anchorOffset=t,this.focusNode=i,this.focusOffset=n}}function Pp(e){let t=[];for(let i=e;i;i=i.nodeType==11?i.host:i.parentNode)if(Be(i))t.push({node:i,left:i.scrollLeft,top:i.scrollTop});return t}function Bp(e,t=!0){for(let{node:i,left:n,top:r}of e){if(t&&i.scrollTop!=r)i.scrollTop=r;if(i.scrollLeft!=n)i.scrollLeft=n}}var Gi=null;if(Y.safari&&Y.safari_version>=26)Gi=!1;function Hp(e){if(e.setActive)return e.setActive();if(Gi)return e.focus(Gi);let t=Pp(e);if(e.focus(Gi==null?{get preventScroll(){return Gi={preventScroll:!0},!0}}:void 0),!Gi)Gi=!1,Bp(t)}var rp;function Hr(e,t,i=t){let n=rp||(rp=document.createRange());return n.setEnd(e,i),n.setStart(e,t),n}function In(e,t,i,n){let r={key:t,code:t,keyCode:i,which:i,cancelable:!0};if(n)({altKey:r.altKey,ctrlKey:r.ctrlKey,shiftKey:r.shiftKey,metaKey:r.metaKey}=n);let s=new KeyboardEvent("keydown",r);s.synthetic=!0,e.dispatchEvent(s);let o=new KeyboardEvent("keyup",r);return o.synthetic=!0,e.dispatchEvent(o),s.defaultPrevented||o.defaultPrevented}function V1(e){while(e){if(e&&(e.nodeType==9||e.nodeType==11&&e.host))return e;e=e.assignedSlot||e.parentNode}return null}function q1(e,t){let{focusNode:i,focusOffset:n}=t;if(!i||t.anchorNode!=i||t.anchorOffset!=n)return!1;n=Math.min(n,di(i));for(;;)if(n){if(!Be(i))return!1;let r=i.childNodes[n-1];if(r.contentEditable=="false")n--;else i=r,n=di(i)}else if(i==e)return!0;else n=Ai(i),i=i.parentNode}function Np(e){if(e instanceof Window)return e.pageYOffset>Math.max(0,e.document.documentElement.scrollHeight-e.innerHeight-4);return e.scrollTop>Math.max(1,e.scrollHeight-e.clientHeight-4)}function Vp(e,t){for(let i=e,n=t;;)if(zn(i)&&n>0)return{node:i,offset:n};else if(Be(i)&&n>0){if(i.contentEditable=="false")return null;i=i.childNodes[n-1],n=di(i)}else if(i.parentNode&&!Fn(i))n=Ai(i),i=i.parentNode;else return null}function qp(e,t){for(let i=e,n=t;;)if(zn(i)&&n<i.nodeValue.length)return{node:i,offset:n};else if(Be(i)&&n<i.childNodes.length){if(i.contentEditable=="false")return null;i=i.childNodes[n],n=0}else if(i.parentNode&&!Fn(i))n=Ai(i)+1,i=i.parentNode;else return null}class Ot{constructor(e,t,i=!0){this.node=e,this.offset=t,this.precise=i}static before(e,t){return new Ot(e.parentNode,Ai(e),t)}static after(e,t){return new Ot(e.parentNode,Ai(e)+1,t)}}var Le=function(e){return e[e.LTR=0]="LTR",e[e.RTL=1]="RTL",e}(Le||(Le={})),Dn=Le.LTR,nc=Le.RTL;function Wp(e){let t=[];for(let i=0;i<e.length;i++)t.push(1<<+e[i]);return t}var W1=Wp("88888888888888888888888888888888888666888888787833333333337888888000000000000000000000000008888880000000000000000000000000088888888888888888888888888888888888887866668888088888663380888308888800000000000000000000000800000000000000000000000000000008"),G1=Wp("4444448826627288999999999992222222222222222222222222222222222222222222222229999999999999999999994444444444644222822222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222999999949999999229989999223333333333"),Pl=Object.create(null),$t=[];for(let e of["()","[]","{}"]){let t=e.charCodeAt(0),i=e.charCodeAt(1);Pl[t]=i,Pl[i]=-t}function Gp(e){return e<=247?W1[e]:1424<=e&&e<=1524?2:1536<=e&&e<=1785?G1[e-1536]:1774<=e&&e<=2220?4:8192<=e&&e<=8204?256:64336<=e&&e<=65023?4:1}var j1=/[\u0590-\u05f4\u0600-\u06ff\u0700-\u08ac\ufb50-\ufdff]/;class Rt{get dir(){return this.level%2?nc:Dn}constructor(e,t,i){this.from=e,this.to=t,this.level=i}side(e,t){return this.dir==t==e?this.to:this.from}forward(e,t){return e==(this.dir==t)}static find(e,t,i,n){let r=-1;for(let s=0;s<e.length;s++){let o=e[s];if(o.from<=t&&o.to>=t){if(o.level==i)return s;if(r<0||(n!=0?n<0?o.from<t:o.to>t:e[r].level>o.level))r=s}}if(r<0)throw RangeError("Index out of range");return r}}function jp(e,t){if(e.length!=t.length)return!1;for(let i=0;i<e.length;i++){let n=e[i],r=t[i];if(n.from!=r.from||n.to!=r.to||n.direction!=r.direction||!jp(n.inner,r.inner))return!1}return!0}var me=[];function $1(e,t,i,n,r){for(let s=0;s<=n.length;s++){let o=s?n[s-1].to:t,a=s<n.length?n[s].from:i,l=s?256:r;for(let c=o,h=l,d=l;c<a;c++){let u=Gp(e.charCodeAt(c));if(u==512)u=h;else if(u==8&&d==4)u=16;if(me[c]=u==4?2:u,u&7)d=u;h=u}for(let c=o,h=l,d=l;c<a;c++){let u=me[c];if(u==128)if(c<a-1&&h==me[c+1]&&h&24)u=me[c]=h;else me[c]=256;else if(u==64){let f=c+1;while(f<a&&me[f]==64)f++;let m=c&&h==8||f<i&&me[f]==8?d==1?1:8:256;for(let b=c;b<f;b++)me[b]=m;c=f-1}else if(u==8&&d==1)me[c]=1;if(h=u,u&7)d=u}}}function K1(e,t,i,n,r){let s=r==1?2:1;for(let o=0,a=0,l=0;o<=n.length;o++){let c=o?n[o-1].to:t,h=o<n.length?n[o].from:i;for(let d=c,u,f,m;d<h;d++)if(f=Pl[u=e.charCodeAt(d)])if(f<0){for(let b=a-3;b>=0;b-=3)if($t[b+1]==-f){let v=$t[b+2],y=v&2?r:!(v&4)?0:v&1?s:r;if(y)me[d]=me[$t[b]]=y;a=b;break}}else if($t.length==189)break;else $t[a++]=d,$t[a++]=u,$t[a++]=l;else if((m=me[d])==2||m==1){let b=m==r;l=b?0:1;for(let v=a-3;v>=0;v-=3){let y=$t[v+2];if(y&2)break;if(b)$t[v+2]|=2;else{if(y&4)break;$t[v+2]|=4}}}}}function U1(e,t,i,n){for(let r=0,s=n;r<=i.length;r++){let o=r?i[r-1].to:e,a=r<i.length?i[r].from:t;for(let l=o;l<a;){let c=me[l];if(c==256){let h=l+1;for(;;)if(h==a){if(r==i.length)break;h=i[r++].to,a=r<i.length?i[r].from:t}else if(me[h]==256)h++;else break;let d=s==1,u=(h<t?me[h]:n)==1,f=d==u?d?1:2:n;for(let m=h,b=r,v=b?i[b-1].to:e;m>l;){if(m==v)m=i[--b].from,v=b?i[b-1].to:e;me[--m]=f}l=h}else s=c,l++}}}function Bl(e,t,i,n,r,s,o){let a=n%2?2:1;if(n%2==r%2)for(let l=t,c=0;l<i;){let h=!0,d=!1;if(c==s.length||l<s[c].from){let b=me[l];if(b!=a)h=!1,d=b==16}let u=!h&&a==1?[]:null,f=h?n:n+1,m=l;e:for(;;)if(c<s.length&&m==s[c].from){if(d)break e;let b=s[c];if(!h)for(let v=b.to,y=c+1;;){if(v==i)break e;if(y<s.length&&s[y].from==v)v=s[y++].to;else if(me[v]==a)break e;else break}if(c++,u)u.push(b);else{if(b.from>l)o.push(new Rt(l,b.from,f));let v=b.direction==Dn!=!(f%2);Hl(e,v?n+1:n,r,b.inner,b.from,b.to,o),l=b.to}m=b.to}else if(m==i||(h?me[m]!=a:me[m]==a))break;else m++;if(u)Bl(e,l,m,n+1,r,u,o);else if(l<m)o.push(new Rt(l,m,f));l=m}else for(let l=i,c=s.length;l>t;){let h=!0,d=!1;if(!c||l>s[c-1].to){let b=me[l-1];if(b!=a)h=!1,d=b==16}let u=!h&&a==1?[]:null,f=h?n:n+1,m=l;e:for(;;)if(c&&m==s[c-1].to){if(d)break e;let b=s[--c];if(!h)for(let v=b.from,y=c;;){if(v==t)break e;if(y&&s[y-1].to==v)v=s[--y].from;else if(me[v-1]==a)break e;else break}if(u)u.push(b);else{if(b.to<l)o.push(new Rt(b.to,l,f));let v=b.direction==Dn!=!(f%2);Hl(e,v?n+1:n,r,b.inner,b.from,b.to,o),l=b.from}m=b.from}else if(m==t||(h?me[m-1]!=a:me[m-1]==a))break;else m--;if(u)Bl(e,m,l,n+1,r,u,o);else if(m<l)o.push(new Rt(m,l,f));l=m}}function Hl(e,t,i,n,r,s,o){let a=t%2?2:1;$1(e,r,s,n,a),K1(e,r,s,n,a),U1(r,s,n,a),Bl(e,r,s,t,i,n,o)}function Y1(e,t,i){if(!e)return[new Rt(0,0,t==nc?1:0)];if(t==Dn&&!i.length&&!j1.test(e))return $p(e.length);if(i.length)while(e.length>me.length)me[me.length]=256;let n=[],r=t==Dn?0:1;return Hl(e,r,r,i,0,e.length,n),n}function $p(e){return[new Rt(0,e,0)]}var Kp="";function Q1(e,t,i,n,r){var s;if(!e.length)return null;let o=n.head-e.from,a;if(n.head==e.from&&n.assoc<0){if(!r)return null;o=t[a=0].side(!1,i)}else if(n.head==e.to&&n.assoc>0){if(r)return null;o=t[a=t.length-1].side(!0,i)}else a=Rt.find(t,o,(s=n.bidiLevel)!==null&&s!==void 0?s:-1,n.assoc);let l=t[a],c=l.side(r,i);if(o==c){let u=a+=r?1:-1;if(u<0||u>=t.length)return null;l=t[a=u],o=l.side(!r,i),c=l.side(r,i)}let h=st(e.text,o,l.forward(r,i));if(h<l.from||h>l.to)h=c;Kp=e.text.slice(Math.min(o,h),Math.max(o,h));let d=a==(r?t.length-1:0)?null:t[a+(r?1:-1)];if(h==c){if(!d)return r?G.cursor(e.to,1):G.cursor(e.from,-1);if(d.level+(r?0:1)<l.level)return G.cursor(d.side(!r,i)+e.from,d.forward(r,i)?1:-1,d.level)}return G.cursor(h+e.from,l.forward(r,i)?-1:1,l.level)}function X1(e,t,i){for(let n=t;n<i;n++){let r=Gp(e.charCodeAt(n));if(r==1)return Dn;if(r==2||r==4)return nc}}var Up=Z.define(),Yp=Z.define(),Qp=Z.define(),Xp=Z.define(),Nl=Z.define(),Zp=Z.define(),Jp=Z.define(),rc=Z.define(),sc=Z.define(),eg=Z.define({combine:(e)=>e.some((t)=>t)}),Z1=Z.define({combine:(e)=>e.some((t)=>t)}),tg=Z.define();class _n{constructor(e,t,i,n,r,s=!1){this.range=e,this.y=t,this.x=i,this.yMargin=n,this.xMargin=r,this.isSnapshot=s}map(e){return e.empty?this:new _n(this.range.map(e),this.y,this.x,this.yMargin,this.xMargin,this.isSnapshot)}clip(e){return this.range.to<=e.doc.length?this:new _n(G.cursor(e.doc.length),this.y,this.x,this.yMargin,this.xMargin,this.isSnapshot)}}var Xs=fe.define({map:(e,t)=>e.map(t)}),ig=fe.define();function Ft(e,t,i){let n=e.facet(Xp);if(n.length)n[0](t);else if(window.onerror&&window.onerror(String(t),i,void 0,void 0,t));else if(i)console.error(i+":",t);else console.error(t)}var ci=Z.define({combine:(e)=>e.length?e[0]:!0}),J1=0,Tn=Z.define({combine(e){return e.filter((t,i)=>{for(let n=0;n<i;n++)if(e[n].plugin==t.plugin)return!1;return!0})}});class gt{constructor(e,t,i,n,r){this.id=e,this.create=t,this.domEventHandlers=i,this.domEventObservers=n,this.baseExtensions=r(this),this.extension=this.baseExtensions.concat(Tn.of({plugin:this,arg:void 0}))}of(e){return this.baseExtensions.concat(Tn.of({plugin:this,arg:e}))}static define(e,t){let{eventHandlers:i,eventObservers:n,provide:r,decorations:s}=t||{};return new gt(J1++,e,i,n,(o)=>{let a=[];if(s)a.push(yo.of((l)=>{let c=l.plugin(o);return c?s(c):le.none}));if(r)a.push(r(o));return a})}static fromClass(e,t){return gt.define((i,n)=>new e(i,n),t)}}class so{constructor(e){this.spec=e,this.mustUpdate=null,this.value=null}get plugin(){return this.spec&&this.spec.plugin}update(e){if(!this.value){if(this.spec)try{this.value=this.spec.plugin.create(e,this.spec.arg)}catch(t){Ft(e.state,t,"CodeMirror plugin crashed"),this.deactivate()}}else if(this.mustUpdate){let t=this.mustUpdate;if(this.mustUpdate=null,this.value.update)try{this.value.update(t)}catch(i){if(Ft(t.state,i,"CodeMirror plugin crashed"),this.value.destroy)try{this.value.destroy()}catch(n){}this.deactivate()}}return this}destroy(e){var t;if((t=this.value)===null||t===void 0?void 0:t.destroy)try{this.value.destroy()}catch(i){Ft(e.state,i,"CodeMirror plugin crashed")}}deactivate(){this.spec=this.value=null}}var ng=Z.define(),oc=Z.define(),yo=Z.define(),rg=Z.define(),ac=Z.define(),Gr=Z.define(),sg=Z.define();function sp(e,t){let i=e.state.facet(sg);if(!i.length)return i;let n=i.map((s)=>s instanceof Function?s(e):s),r=[];return se.spans(n,t.from,t.to,{point(){},span(s,o,a,l){let c=s-t.from,h=o-t.from,d=r;for(let u=a.length-1;u>=0;u--,l--){let f=a[u].spec.bidiIsolate,m;if(l>0&&d.length&&(m=d[d.length-1]).to==c&&m.direction==f)m.to=h,d=m.inner;else{let b={from:c,to:h,direction:f,inner:[]};d.push(b),d=b.inner}}}}),og(t.text,r)}function og(e,t){for(let i of t){if(i.direction==null){for(let n=i.from,r=0;n<i.to;r++){let s=r<i.inner.length?i.inner[r]:null,o=X1(e,n,s?s.from:i.to);if(o!=null){i.direction=o;break}if(!s)break;n=s.to}if(i.direction==null)i.direction=Le.LTR}og(e,i.inner)}return t}var ag=Z.define(),lg=Z.define();function cg(e){let t=[];for(let i of e.state.facet(lg)){let n=i(e);if(n)t.push(n)}for(let i of e.state.facet(ag)){let n=i(e);if(n){let{win:r}=e,s=0,o=r.innerWidth,a=0,l=r.innerHeight;if(e.viewState.scrollParent){let h=e.viewState.scrollParent.getBoundingClientRect();s=Math.max(h.left,s),o=Math.min(h.right,o),a=Math.max(h.top,a),l=Math.min(h.bottom,l)}let c={elt:e.dom};if(n.left!=null)c.left=s+n.left;if(n.right!=null)c.right=o-n.right;if(n.top!=null)c.top=a+n.top;if(n.bottom!=null)c.bottom=l-n.bottom;t.push(c)}}return t}var Er=Z.define();class yt{constructor(e,t,i,n){this.fromA=e,this.toA=t,this.fromB=i,this.toB=n}join(e){return new yt(Math.min(this.fromA,e.fromA),Math.max(this.toA,e.toA),Math.min(this.fromB,e.fromB),Math.max(this.toB,e.toB))}addToSet(e){let t=e.length,i=this;for(;t>0;t--){let n=e[t-1];if(n.fromA>i.toA)continue;if(n.toA<i.fromA)break;i=i.join(n),e.splice(t-1,1)}return e.splice(t,0,i),e}static extendWithRanges(e,t){if(t.length==0)return e;let i=[];for(let n=0,r=0,s=0;;){let o=n<e.length?e[n].fromB:1e9,a=r<t.length?t[r]:1e9,l=Math.min(o,a);if(l==1e9)break;let c=l+s,h=l,d=c;for(;;)if(r<t.length&&t[r]<=h){let u=t[r+1];r+=2,h=Math.max(h,u);for(let f=n;f<e.length&&e[f].fromB<=h;f++)s=e[f].toA-e[f].toB;d=Math.max(d,u+s)}else if(n<e.length&&e[n].fromB<=h){let u=e[n++];h=Math.max(h,u.toB),d=Math.max(d,u.toA),s=u.toA-u.toB}else break;i.push(new yt(c,d,l,h))}return i}}class fo{constructor(e,t,i){this.view=e,this.state=t,this.transactions=i,this.flags=0,this.startState=e.state,this.changes=Fe.empty(this.startState.doc.length);for(let r of i)this.changes=this.changes.compose(r.changes);let n=[];this.changes.iterChangedRanges((r,s,o,a)=>n.push(new yt(r,s,o,a))),this.changedRanges=n}static create(e,t,i){return new fo(e,t,i)}get viewportChanged(){return(this.flags&4)>0}get viewportMoved(){return(this.flags&8)>0}get heightChanged(){return(this.flags&2)>0}get geometryChanged(){return this.docChanged||(this.flags&18)>0}get focusChanged(){return(this.flags&1)>0}get docChanged(){return!this.changes.empty}get selectionSet(){return this.transactions.some((e)=>e.selection)}get empty(){return this.flags==0&&this.transactions.length==0}}var ex=[];class Me{constructor(e,t,i=0){this.dom=e,this.length=t,this.flags=i,this.parent=null,e.cmTile=this}get breakAfter(){return this.flags&1}get children(){return ex}isWidget(){return!1}get isHidden(){return!1}isComposite(){return!1}isLine(){return!1}isText(){return!1}isBlock(){return!1}get domAttrs(){return null}sync(e){if(this.flags|=2,this.flags&4){this.flags&=-5;let t=this.domAttrs;if(t)D1(this.dom,t)}}toString(){return this.constructor.name+(this.children.length?`(${this.children})`:"")+(this.breakAfter?"#":"")}destroy(){this.parent=null}setDOM(e){this.dom=e,e.cmTile=this}get posAtStart(){return this.parent?this.parent.posBefore(this):0}get posAtEnd(){return this.posAtStart+this.length}posBefore(e,t=this.posAtStart){let i=t;for(let n of this.children){if(n==e)return i;i+=n.length+n.breakAfter}throw RangeError("Invalid child in posBefore")}posAfter(e){return this.posBefore(e)+e.length}covers(e){return!0}coordsIn(e,t,i){return null}domPosFor(e,t){let i=Ai(this.dom),n=this.length?e>0:t>0;return new Ot(this.parent.dom,i+(n?1:0),e==0||e==this.length)}markDirty(e){if(this.flags&=-3,e)this.flags|=4;if(this.parent&&this.parent.flags&2)this.parent.markDirty(!1)}get overrideDOMText(){return null}get root(){for(let e=this;e;e=e.parent)if(e instanceof $r)return e;return null}static get(e){return e.cmTile}}class jr extends Me{constructor(e){super(e,0);this._children=[]}isComposite(){return!0}get children(){return this._children}get lastChild(){return this.children.length?this.children[this.children.length-1]:null}append(e){this.children.push(e),e.parent=this}sync(e){if(this.flags&2)return;super.sync(e);let t=this.dom,i=null,n,r=(e===null||e===void 0?void 0:e.node)==t?e:null,s=0;for(let o of this.children){if(o.sync(e),s+=o.length+o.breakAfter,n=i?i.nextSibling:t.firstChild,r&&n!=o.dom)r.written=!0;if(o.dom.parentNode==t)while(n&&n!=o.dom)n=op(n);else t.insertBefore(o.dom,n);i=o.dom}if(n=i?i.nextSibling:t.firstChild,r&&n)r.written=!0;while(n)n=op(n);this.length=s}}function op(e){let t=e.nextSibling;return e.parentNode.removeChild(e),t}class $r extends jr{constructor(e,t){super(t);this.view=e}owns(e){for(;e;e=e.parent)if(e==this)return!0;return!1}isBlock(){return!0}nearest(e){for(;;){if(!e)return null;let t=Me.get(e);if(t&&this.owns(t))return t;e=e.parentNode}}blockTiles(e){for(let t=[],i=this,n=0,r=0;;)if(n==i.children.length){if(!t.length)return;if(i=i.parent,i.breakAfter)r++;n=t.pop()}else{let s=i.children[n++];if(s instanceof hi)t.push(n),i=s,n=0;else{let o=r+s.length,a=e(s,r);if(a!==void 0)return a;r=o+s.breakAfter}}}resolveBlock(e,t){let i,n=-1,r,s=-1;if(this.blockTiles((o,a)=>{let l=a+o.length;if(e>=a&&e<=l){if(o.isWidget()&&t>=-1&&t<=1){if(o.flags&32)return!0;if(o.flags&16)i=void 0}if((a<e||e==l&&(t<-1?o.length:o.covers(1)))&&(!i||!o.isWidget()&&i.isWidget()))i=o,n=e-a;if((l>e||e==a&&(t>1?o.length:o.covers(-1)))&&(!r||!o.isWidget()&&r.isWidget()))r=o,s=e-a}}),!i&&!r)throw Error("No tile at position "+e);return i&&t<0||!r?{tile:i,offset:n}:{tile:r,offset:s}}}class hi extends jr{constructor(e,t,i){super(e);this.wrapper=t,this._attrs=i?vo(this.wrapper.attributes,{class:"cm-wrapper-partial-top"}):this.wrapper.attributes}isBlock(){return!0}covers(e){if(!this.children.length)return!1;return e<0?this.children[0].covers(-1):this.lastChild.covers(1)}get domAttrs(){return this._attrs}static of(e,t,i){let n=new hi(i||document.createElement(e.tagName),e,t);if(!i)n.flags|=4;return n}}class Pn extends jr{constructor(e,t){super(e);this.attrs=t}isLine(){return!0}static start(e,t,i){let n=new Pn(t||document.createElement("div"),e);if(!t||!i)n.flags|=4;return n}get domAttrs(){return this.attrs}resolveInline(e,t,i=!1){let n=null,r=-1,s=null,o=-1;function a(c,h){for(let d=0,u=0;d<c.children.length&&u<=h;d++){let f=c.children[d],m=u+f.length;if(m>=h){if(f.isComposite())a(f,h-u);else if((!s||i&&s.isHidden&&(t>0&&!(s.flags&32)||i&&ix(s,f)))&&(m>h||f.flags&32&&t<=1))s=f,o=h-u;else if(u<h||f.flags&16&&!(i&&f.isHidden)&&t>=-1)n=f,r=h-u}u=m}}a(this,e);let l=(t<0?n:s)||n||s;return l?{tile:l,offset:l==n?r:o}:null}coordsIn(e,t,i){let n=this.resolveInline(e,t,!0);if(!n)return tx(this);return n.tile.coordsIn(Math.max(0,n.offset),t,i)}domIn(e,t){let i=this.resolveInline(e,t);if(i){let{tile:n,offset:r}=i;if(this.dom.contains(n.dom)){if(n.isText())return new Ot(n.dom,Math.min(n.dom.nodeValue.length,r));return n.domPosFor(r,n.flags&16?1:n.flags&32?-1:t)}let s=i.tile.parent,o=!1;for(let a of s.children){if(o)return new Ot(a.dom,0);if(a==i.tile)o=!0}}return new Ot(this.dom,0)}}function tx(e){let t=e.dom.lastChild;if(!t)return e.dom.getBoundingClientRect();let i=ro(t);return i[i.length-1]||null}function ix(e,t){let i=e.coordsIn(0,1),n=t.coordsIn(0,1);return i&&n&&n.top<i.bottom}class ot extends jr{constructor(e,t){super(e);this.mark=t}get domAttrs(){return this.mark.attrs}static of(e,t){let i=new ot(t||document.createElement(e.tagName),e);if(!t)i.flags|=4;return i}}class ji extends Me{constructor(e,t){super(e,t.length);this.text=t}sync(e){if(this.flags&2)return;if(super.sync(e),this.dom.nodeValue!=this.text){if(e&&e.node==this.dom)e.written=!0;this.dom.nodeValue=this.text}}isText(){return!0}toString(){return JSON.stringify(this.text)}coordsIn(e,t,i){let n=this.dom.nodeValue.length;if(e>n)e=n;let r=e,s=e,o=0;if(e==0&&t<0||e==n&&t>=0){if(!(Y.chrome||Y.gecko)){if(e)r--,o=1;else if(s<n)s++,o=-1}}else if(t<0)r--;else if(s<n)s++;let a=Hr(this.dom,r,s).getClientRects();if(!a.length)return null;let l=a[(o?o<0:t>=0)?0:a.length-1];if(Y.safari&&!o&&l.width==0)l=Array.prototype.find.call(a,(c)=>c.width)||l;return i==null?l:uo(l,(o?o>0:t<0)==i)}static of(e,t){let i=new ji(t||document.createTextNode(e),e);if(!t)i.flags|=2;return i}}class Ki extends Me{constructor(e,t,i,n){super(e,t,n);this.widget=i}isWidget(){return!0}get isHidden(){return this.widget.isHidden}covers(e){if(this.flags&48)return!1;return(this.flags&(e<0?64:128))>0}coordsIn(e,t){return this.coordsInWidget(e,t,!1)}coordsInWidget(e,t,i){let n=this.widget.coordsAt(this.dom,e,t);if(n)return n;if(i)return uo(this.dom.getBoundingClientRect(),this.length?e==0:t<=0);else{let r=this.dom.getClientRects(),s=null;if(!r.length)return null;let o=this.flags&16?!0:this.flags&32?!1:e>0;for(let a=o?r.length-1:0;;a+=o?-1:1)if(s=r[a],e>0?a==0:a==r.length-1||s.top<s.bottom)break;return uo(s,!o)}}get overrideDOMText(){if(!this.length)return he.empty;let{root:e}=this;if(!e)return he.empty;let t=this.posAtStart;return e.view.state.doc.slice(t,t+this.length)}destroy(){super.destroy(),this.widget.destroy(this.dom)}static of(e,t,i,n,r){if(!r){if(r=e.toDOM(t),!e.editable)r.contentEditable="false"}return new Ki(r,i,e,n)}}class Nr extends Me{constructor(e){let t=document.createElement("img");t.className="cm-widgetBuffer",t.setAttribute("aria-hidden","true");super(t,0,e)}get isHidden(){return!0}get overrideDOMText(){return he.empty}coordsIn(e,t,i){let n=this.dom.getBoundingClientRect();return i==null?n:uo(n,t>0==i)}}class hg{constructor(e){this.index=0,this.beforeBreak=!1,this.parents=[],this.tile=e}advance(e,t,i){let{tile:n,index:r,beforeBreak:s,parents:o}=this;while(e||t>0)if(!n.isComposite()){let a=n.length;if(r<a&&e){let l=Math.min(e,a-r);if(i)i.skip(n,r,r+l);e-=l,r+=l}if(r==a)s=!!n.breakAfter,{tile:n,index:r}=o.pop(),r++;else if(!e)break}else if(s){if(!e)break;if(i)i.break();e--,s=!1}else if(r==n.children.length){if(!e&&!o.length)break;if(i)i.leave(n);s=!!n.breakAfter,{tile:n,index:r}=o.pop(),r++}else{let a=n.children[r],l=a.breakAfter;if((t>0?a.length<=e:a.length<e)&&(!i||i.skip(a,0,a.length)!==!1||!a.isComposite))s=!!l,r++,e-=a.length;else if(o.push({tile:n,index:r}),n=a,r=0,i&&a.isComposite())i.enter(a)}return this.tile=n,this.index=r,this.beforeBreak=s,this}get root(){return this.parents.length?this.parents[0].tile:this.tile}}class dg{constructor(e,t,i,n){this.from=e,this.to=t,this.wrapper=i,this.rank=n}}class ug{constructor(e,t,i){this.cache=e,this.root=t,this.blockWrappers=i,this.curLine=null,this.lastBlock=null,this.afterWidget=null,this.pos=0,this.wrappers=[],this.wrapperPos=0,this.lastGapEnd=0}addText(e,t,i,n){var r;this.flushBuffer();let s=this.ensureMarks(t,i),o=s.lastChild;if(o&&o.isText()&&!(o.flags&8)&&o.length+e.length<512){this.cache.reused.set(o,2);let a=s.children[s.children.length-1]=new ji(o.dom,o.text+e);a.parent=s}else s.append(n||ji.of(e,(r=this.cache.find(ji))===null||r===void 0?void 0:r.dom));this.pos+=e.length,this.afterWidget=null}addComposition(e,t){let i=this.curLine;if(i.dom!=t.line.dom)i.setDOM(this.cache.reused.has(t.line)?Ml(t.line.dom):t.line.dom),this.cache.reused.set(t.line,2);let n=i;for(let o=t.marks.length-1;o>=0;o--){let a=t.marks[o],l=n.lastChild;if(l instanceof ot&&l.mark.eq(a.mark)){if(l.dom!=a.dom)l.setDOM(Ml(a.dom));n=l}else{let{dom:c}=a;if(this.cache.reused.get(a)){if(Me.get(a.dom))c=Ml(a.dom)}let h=ot.of(a.mark,c);n.append(h),n=h}this.cache.reused.set(a,2)}let r=Me.get(e.text);if(r)this.cache.reused.set(r,2);let s=new ji(e.text,e.text.nodeValue);s.flags|=8,this.pos=e.range.toB,n.append(s)}addInlineWidget(e,t,i){let n=this.afterWidget&&e.flags&48&&(this.afterWidget.flags&48)==(e.flags&48);if(!n)this.flushBuffer();let r=this.ensureMarks(t,i);if(!n&&!(e.flags&16))r.append(this.getBuffer(1));r.append(e),this.pos+=e.length,this.afterWidget=e}addMark(e,t,i){this.flushBuffer(),this.ensureMarks(t,i).append(e),this.pos+=e.length,this.afterWidget=null}addBlockWidget(e){if(this.getBlockPos().append(e),this.pos+=e.length,e.widget instanceof _r)this.lastGapEnd=this.pos;this.lastBlock=e,this.endLine()}continueWidget(e){let t=this.afterWidget||this.lastBlock;t.length+=e,this.pos+=e}addLineStart(e,t){var i;if(!e)e=mg;let n=Pn.start(e,t||((i=this.cache.find(Pn))===null||i===void 0?void 0:i.dom),!!t);this.getBlockPos().append(this.lastBlock=this.curLine=n)}addLine(e){this.getBlockPos().append(e),this.pos+=e.length,this.lastBlock=e,this.endLine()}addBreak(){this.lastBlock.flags|=1,this.endLine(),this.pos++}addLineStartIfNotCovered(e){if(!this.blockPosCovered())this.addLineStart(e)}ensureLine(e){if(!this.curLine)this.addLineStart(e)}ensureMarks(e,t){var i;let n=this.curLine;for(let r=e.length-1;r>=0;r--){let s=e[r],o;if(t>0&&(o=n.lastChild)&&o instanceof ot&&o.mark.eq(s))n=o,t--;else{let a=ot.of(s,(i=this.cache.find(ot,(l)=>l.mark.eq(s)))===null||i===void 0?void 0:i.dom);n.append(a),n=a,t=0}}return n}endLine(){if(this.curLine){this.flushBuffer();let e=this.curLine.lastChild;if(!e||!ap(this.curLine,!1)||e.dom.nodeName!="BR"&&e.isWidget()&&!(Y.ios&&ap(this.curLine,!0)))this.curLine.append(this.cache.findWidget(Al,0,32)||new Ki(Al.toDOM(),0,Al,32));this.curLine=this.afterWidget=null}}updateBlockWrappers(){if(this.wrapperPos>this.pos+1e4)this.blockWrappers.goto(this.pos),this.wrappers.length=0;for(let e=this.wrappers.length-1;e>=0;e--)if(this.wrappers[e].to<this.pos)this.wrappers.splice(e,1);for(let e=this.blockWrappers;e.value&&e.from<=this.pos;e.next())if(e.to>=this.pos){let t=e.rank*102+e.value.rank,i=new dg(e.from,e.to,e.value,t),n=this.wrappers.length;while(n>0&&(this.wrappers[n-1].rank-i.rank||this.wrappers[n-1].to-i.to)<0)n--;this.wrappers.splice(n,0,i)}this.wrapperPos=this.pos}getBlockPos(){var e;this.updateBlockWrappers();let t=this.root;for(let i of this.wrappers){let n=t.lastChild;if(i.from<this.pos&&n instanceof hi&&n.wrapper.eq(i.wrapper))t=n;else{let r=hi.of(i.wrapper,i.from<this.lastGapEnd,(e=this.cache.find(hi,(s)=>s.wrapper.eq(i.wrapper)))===null||e===void 0?void 0:e.dom);t.append(r),t=r}}return t}blockPosCovered(){let e=this.lastBlock;return e!=null&&!e.breakAfter&&(!e.isWidget()||(e.flags&160)>0)}getBuffer(e){let t=2|(e<0?16:32),i=this.cache.find(Nr,void 0,1);if(i)i.flags=t;return i||new Nr(t)}flushBuffer(){if(this.afterWidget&&!(this.afterWidget.flags&32))this.afterWidget.parent.append(this.getBuffer(-1)),this.afterWidget=null}}class fg{constructor(e){this.skipCount=0,this.text="",this.textOff=0,this.cursor=e.iter()}skip(e){if(this.textOff+e<=this.text.length)this.textOff+=e;else this.skipCount+=e-(this.text.length-this.textOff),this.text="",this.textOff=0}next(e){if(this.textOff==this.text.length){let{value:n,lineBreak:r,done:s}=this.cursor.next(this.skipCount);if(this.skipCount=0,s)throw Error("Ran out of text content when drawing inline views");this.text=n;let o=this.textOff=Math.min(e,n.length);return r?null:n.slice(0,o)}let t=Math.min(this.text.length,this.textOff+e),i=this.text.slice(this.textOff,t);return this.textOff=t,i}}var po=[Ki,Pn,ji,ot,Nr,hi,$r];for(let e=0;e<po.length;e++)po[e].bucket=e;class pg{constructor(e){this.view=e,this.buckets=po.map(()=>[]),this.index=po.map(()=>0),this.reused=new Map,this.dir=1}add(e){let t=e.constructor.bucket,i=this.buckets[t];if(i.length<6)i.push(e);else i[this.index[t]=(this.index[t]+1)%6]=e}find(e,t,i=2){let n=e.bucket,r=this.buckets[n],s=this.index[n],[o,a,l]=this.dir>0?[0,r.length,1]:[r.length-1,-1,-1];for(let c=o;c!=a;c+=l){let h=(c+s)%r.length,d=r[h];if((!t||t(d))&&!this.reused.has(d)){if(r.splice(h,1),h<s)this.index[n]--;return this.reused.set(d,i),d}}return null}findWidget(e,t,i){let n=this.buckets[0];if(n.length)for(let r=0,s=0;;r++){if(r==n.length){if(s)return null;s=1,r=0}let o=n[r];if(!this.reused.has(o)&&(s==0?o.widget.compare(e):o.widget.constructor==e.constructor&&e.updateDOM(o.dom,this.view,o.widget))){if(n.splice(r,1),r<this.index[0])this.index[0]--;if(o.widget==e&&o.length==t&&(o.flags&497)==i)return this.reused.set(o,1),o;else return this.reused.set(o,2),new Ki(o.dom,t,e,o.flags&-498|i)}}}reuse(e){return this.reused.set(e,1),e}maybeReuse(e,t=2){if(this.reused.has(e))return;return this.reused.set(e,t),e.dom}clear(){for(let e=0;e<this.buckets.length;e++)this.buckets[e].length=this.index[e]=0}}class gg{constructor(e,t,i,n,r){this.view=e,this.decorations=n,this.disallowBlockEffectsFor=r,this.openWidget=!1,this.openMarks=0,this.cache=new pg(e),this.text=new fg(e.state.doc),this.builder=new ug(this.cache,new $r(e,e.contentDOM),se.iter(i)),this.cache.reused.set(t,2),this.old=new hg(t),this.reuseWalker={skip:(s,o,a)=>{if(this.cache.add(s),s.isComposite())return!1},enter:(s)=>this.cache.add(s),leave:()=>{},break:()=>{}}}run(e,t){let i=t&&this.getCompositionContext(t.text);for(let n=0,r=0,s=0;;){let o=s<e.length?e[s++]:null,a=o?o.fromA:this.old.root.length;if(a>n){let l=a-n;this.cache.dir=-1,this.preserve(l,!s,!o),this.cache.dir=1,n=a,r+=l}if(!o)break;if(t&&o.fromA<=t.range.fromA&&o.toA>=t.range.toA)this.forward(o.fromA,t.range.fromA,t.range.fromA<t.range.toA?1:-1),this.emit(r,t.range.fromB),this.builder.flushBuffer(),this.cache.clear(),this.builder.addComposition(t,i),this.text.skip(t.range.toB-t.range.fromB),this.forward(t.range.fromA,o.toA),this.emit(t.range.toB,o.toB);else this.forward(o.fromA,o.toA),this.emit(r,o.toB);r=o.toB,n=o.toA}if(this.builder.curLine)this.builder.endLine();return this.builder.root}preserve(e,t,i){let n=sx(this.old),r=this.openMarks;this.old.advance(e,i?1:-1,{skip:(s,o,a)=>{if(s.isWidget())if(this.openWidget)this.builder.continueWidget(a-o);else{let l=a>0||o<s.length?Ki.of(s.widget,this.view,a-o,s.flags&496,this.cache.maybeReuse(s)):this.cache.reuse(s);if(l.flags&256)l.flags&=-2,this.builder.addBlockWidget(l);else this.builder.ensureLine(null),this.builder.addInlineWidget(l,n,r),r=n.length}else if(s.isText()){if(this.builder.ensureLine(null),!o&&a==s.length&&!this.cache.reused.has(s))this.builder.addText(s.text,n,r,this.cache.reuse(s));else this.cache.add(s),this.builder.addText(s.text.slice(o,a),n,r);r=n.length}else if(s.isLine())s.flags&=-2,this.cache.reused.set(s,1),this.builder.addLine(s);else if(s instanceof Nr)this.cache.add(s);else if(s instanceof ot)this.builder.ensureLine(null),this.builder.addMark(s,n,r),this.cache.reused.set(s,1),r=n.length;else return!1;this.openWidget=!1},enter:(s)=>{if(s.isLine())this.builder.addLineStart(s.attrs,this.cache.maybeReuse(s));else if(this.cache.add(s),s instanceof ot)n.unshift(s.mark);this.openWidget=!1},leave:(s)=>{if(s.isLine()){if(n.length)n.length=r=0}else if(s instanceof ot)n.shift(),r=Math.min(r,n.length)},break:()=>{this.builder.addBreak(),this.openWidget=!1}}),this.text.skip(e)}emit(e,t){let i=null,n=this.builder,r=-1,s=se.spans(this.decorations,e,t,{point:(o,a,l,c,h,d)=>{if(l instanceof $i){if(this.disallowBlockEffectsFor[d]){if(l.block)throw RangeError("Block decorations may not be specified via plugins");if(a>this.view.state.doc.lineAt(o).to)throw RangeError("Decorations that replace line breaks may not be specified via plugins")}if(r=c.length,h>c.length)n.continueWidget(a-o);else{let u=l.widget||(l.block?Ui.block:Ui.inline),f=nx(l),m=this.cache.findWidget(u,a-o,f)||Ki.of(u,this.view,a-o,f);if(l.block){if(l.startSide>0)n.addLineStartIfNotCovered(i);n.addBlockWidget(m)}else n.ensureLine(i),n.addInlineWidget(m,c,h)}i=null}else i=rx(i,l);if(a>o)this.text.skip(a-o)},span:(o,a,l,c)=>{for(let h=o;h<a;){let d=this.text.next(Math.min(512,a-h));if(d==null)n.addLineStartIfNotCovered(i),n.addBreak(),h++;else n.ensureLine(i),n.addText(d,l,h==o?c:l.length),h+=d.length;i=null}r=l.length}});if(r>-1)this.openWidget=s>r;if(!this.openWidget)n.addLineStartIfNotCovered(i);this.openMarks=s}forward(e,t,i=1){if(t-e<=10)this.old.advance(t-e,i,this.reuseWalker);else this.old.advance(5,-1,this.reuseWalker),this.old.advance(t-e-10,-1),this.old.advance(5,i,this.reuseWalker)}getCompositionContext(e){let t=[],i=null;for(let n=e.parentNode;;n=n.parentNode){let r=Me.get(n);if(n==this.view.contentDOM)break;if(r instanceof ot)t.push(r);else if(r===null||r===void 0?void 0:r.isLine())i=r;else if(r instanceof hi);else if(n.nodeName=="DIV"&&!i)i=new Pn(n,mg);else if(!i)t.push(ot.of(new qr({tagName:n.nodeName.toLowerCase(),attributes:P1(n)}),n))}if(!i)return null;return{line:i,marks:t}}}function ap(e,t){let i=(n)=>{for(let r of n.children)if((t?r.isText():r.length)||i(r))return!0;return!1};return i(e)}function nx(e){let t=e.isReplace?(e.startSide<0?64:0)|(e.endSide>0?128:0):e.startSide>0?32:16;if(e.block)t|=256;return t}var mg={class:"cm-line"};function rx(e,t){let i=t.spec.attributes,n=t.spec.class;if(!i&&!n)return e;if(!e)e={class:"cm-line"};if(i)vo(i,e);if(n)e.class+=" "+n;return e}function sx(e){let t=[];for(let i=e.parents.length;i>1;i--){let n=i==e.parents.length?e.tile:e.parents[i].tile;if(n instanceof ot)t.push(n.mark)}return t}function Ml(e){let t=Me.get(e);if(t)t.setDOM(e.cloneNode());return e}class Ui extends Ei{constructor(e){super();this.tag=e}eq(e){return e.tag==this.tag}toDOM(){return document.createElement(this.tag)}updateDOM(e){return e.nodeName.toLowerCase()==this.tag}get isHidden(){return!0}}Ui.inline=new Ui("span");Ui.block=new Ui("div");var Al=new class extends Ei{toDOM(){return document.createElement("br")}get isHidden(){return!0}get editable(){return!0}};class _r extends Ei{constructor(e){super();this.height=e}toDOM(){let e=document.createElement("div");return e.className="cm-gap",this.updateDOM(e),e}eq(e){return e.height==this.height}updateDOM(e){return e.style.height=this.height+"px",!0}get editable(){return!0}get estimatedHeight(){return this.height}ignoreEvent(){return!1}}class Vl{constructor(e){this.view=e,this.decorations=[],this.blockWrappers=[],this.dynamicDecorationMap=[!1],this.domChanged=null,this.hasComposition=null,this.editContextFormatting=le.none,this.lastCompositionAfterCursor=!1,this.minWidth=0,this.minWidthFrom=0,this.minWidthTo=0,this.impreciseAnchor=null,this.impreciseHead=null,this.forceSelection=!1,this.lastUpdate=Date.now(),this.updateDeco(),this.tile=new $r(e,e.contentDOM),this.updateInner([new yt(0,0,0,e.state.doc.length)],null)}update(e){var t;let i=e.changedRanges;if(this.minWidth>0&&i.length)if(!i.every(({fromA:c,toA:h})=>h<this.minWidthFrom||c>this.minWidthTo))this.minWidth=this.minWidthFrom=this.minWidthTo=0;else this.minWidthFrom=e.changes.mapPos(this.minWidthFrom,1),this.minWidthTo=e.changes.mapPos(this.minWidthTo,1);this.updateEditContextFormatting(e);let n=-1;if(this.view.inputState.composing>=0&&!this.view.observer.editContext){if((t=this.domChanged)===null||t===void 0?void 0:t.newSel)n=this.domChanged.newSel.head;else if(!fx(e.changes,this.hasComposition)&&!e.selectionSet)n=e.state.selection.main.head}let r=n>-1?ax(this.view,e.changes,n):null;if(this.domChanged=null,this.hasComposition){let{from:c,to:h}=this.hasComposition;i=new yt(c,h,e.changes.mapPos(c,-1),e.changes.mapPos(h,1)).addToSet(i.slice())}if(this.hasComposition=r?{from:r.range.fromB,to:r.range.toB}:null,(Y.ie||Y.chrome)&&!r&&e&&e.state.doc.lines!=e.startState.doc.lines)this.forceSelection=!0;let s=this.decorations,o=this.blockWrappers;this.updateDeco();let a=hx(s,this.decorations,e.changes);if(a.length)i=yt.extendWithRanges(i,a);let l=dx(o,this.blockWrappers,e.changes);if(l.length)i=yt.extendWithRanges(i,l);if(r&&!i.some((c)=>c.fromA<=r.range.fromA&&c.toA>=r.range.toA))i=r.range.addToSet(i.slice());if(this.tile.flags&2&&i.length==0)return!1;else{if(this.updateInner(i,r),e.transactions.length)this.lastUpdate=Date.now();return!0}}updateInner(e,t){this.view.viewState.setMustMeasure();let{observer:i}=this.view;i.ignore(()=>{if(t||e.length){let s=this.tile,o=new gg(this.view,s,this.blockWrappers,this.decorations,this.dynamicDecorationMap);if(t&&Me.get(t.text))o.cache.reused.set(Me.get(t.text),2);this.tile=o.run(e,t),ql(s,o.cache.reused)}this.tile.dom.style.height=this.view.viewState.contentHeight/this.view.scaleY+"px",this.tile.dom.style.flexBasis=this.minWidth?this.minWidth+"px":"";let r=Y.chrome||Y.ios?{node:i.selectionRange.focusNode,written:!1}:void 0;if(this.tile.sync(r),r&&(r.written||i.selectionRange.focusNode!=r.node||!this.tile.dom.contains(r.node)))this.forceSelection=!0;this.tile.dom.style.height=""});let n=[];if(this.view.viewport.from||this.view.viewport.to<this.view.state.doc.length){for(let r of this.tile.children)if(r.isWidget()&&r.widget instanceof _r)n.push(r.dom)}i.updateGaps(n)}updateEditContextFormatting(e){this.editContextFormatting=this.editContextFormatting.map(e.changes);for(let t of e.transactions)for(let i of t.effects)if(i.is(ig))this.editContextFormatting=i.value}updateSelection(e=!1,t=!1){let{view:i}=this;if(e||!i.observer.selectionRange.focusNode)i.observer.readSelectionRange();let{dom:n}=this.tile,r=i.root.activeElement,s=r==n,o=!s&&!(i.state.facet(ci)||n.tabIndex>-1)&&Fr(n,i.observer.selectionRange)&&!(r&&n.contains(r));if(!(s||t||o))return;if(i.inputState.androidSelection>-1){i.inputState.androidSelectionNeedsFlush=!0;return}let a=this.forceSelection;this.forceSelection=!1;let l=i.state.selection.main,c,h;if(l.empty)h=c=this.inlineDOMNearPos(l.anchor,l.assoc||1);else h=this.inlineDOMNearPos(l.head,l.head==l.from?1:-1),c=this.inlineDOMNearPos(l.anchor,l.anchor==l.from?1:-1);if(Y.gecko&&l.empty&&!this.hasComposition&&ox(c)){let u=document.createTextNode("");i.observer.ignore(()=>c.node.insertBefore(u,c.node.childNodes[c.offset]||null)),c=h=new Ot(u,0),a=!0}let d=i.observer.selectionRange;if(a||!d.focusNode||(!Ir(c.node,c.offset,d.anchorNode,d.anchorOffset)||!Ir(h.node,h.offset,d.focusNode,d.focusOffset))&&!this.suppressWidgetCursorChange(d,l))i.observer.ignore(()=>{if(Y.android&&Y.chrome&&n.contains(d.focusNode)&&ux(d.focusNode,n))n.blur(),n.focus({preventScroll:!0});let u=Br(i.root);if(!u);else if(l.empty){if(Y.gecko){let f=lx(c.node,c.offset);if(f&&f!=3){let m=(f==1?Vp:qp)(c.node,c.offset);if(m)c=new Ot(m.node,m.offset)}}if(u.collapse(c.node,c.offset),l.bidiLevel!=null&&u.caretBidiLevel!==void 0)u.caretBidiLevel=l.bidiLevel}else if(u.extend){u.collapse(c.node,c.offset);try{u.extend(h.node,h.offset)}catch(f){}}else{let f=document.createRange();if(l.anchor>l.head)[c,h]=[h,c];f.setEnd(h.node,h.offset),f.setStart(c.node,c.offset),u.removeAllRanges(),u.addRange(f)}if(o&&i.root.activeElement==n){if(n.blur(),r)r.focus()}}),i.observer.setSelectionRange(c,h);this.impreciseAnchor=c.precise?null:new Ot(d.anchorNode,d.anchorOffset),this.impreciseHead=h.precise?null:new Ot(d.focusNode,d.focusOffset)}suppressWidgetCursorChange(e,t){return this.hasComposition&&t.empty&&Ir(e.focusNode,e.focusOffset,e.anchorNode,e.anchorOffset)&&this.posFromDOM(e.focusNode,e.focusOffset)==t.head}enforceCursorAssoc(){if(this.hasComposition)return;let{view:e}=this,t=e.state.selection.main,i=Br(e.root),{anchorNode:n,anchorOffset:r}=e.observer.selectionRange;if(!i||!t.empty||!t.assoc||!i.modify)return;let s=this.lineAt(t.head,t.assoc);if(!s)return;let o=s.posAtStart;if(t.head==o||t.head==o+s.length)return;let a=this.coordsAt(t.head,-1),l=this.coordsAt(t.head,1);if(!a||!l||a.bottom>l.top)return;let c=this.domAtPos(t.head+t.assoc,t.assoc);i.collapse(c.node,c.offset),i.modify("move",t.assoc<0?"forward":"backward","lineboundary"),e.observer.readSelectionRange();let h=e.observer.selectionRange;if(e.docView.posFromDOM(h.anchorNode,h.anchorOffset)!=t.from)i.collapse(n,r)}posFromDOM(e,t){let i=this.tile.nearest(e);if(!i)return this.tile.dom.compareDocumentPosition(e)&2?0:this.view.state.doc.length;let n=i.posAtStart;if(i.isComposite()){let r;if(e==i.dom)r=i.dom.childNodes[t];else{let s=di(e)==0?0:t==0?-1:1;for(;;){let o=e.parentNode;if(o==i.dom)break;if(s==0&&o.firstChild!=o.lastChild)if(e==o.firstChild)s=-1;else s=1;e=o}if(s<0)r=e;else r=e.nextSibling}if(r==i.dom.firstChild)return n;while(r&&!Me.get(r))r=r.nextSibling;if(!r)return n+i.length;for(let s=0,o=n;;s++){let a=i.children[s];if(a.dom==r)return o;o+=a.length+a.breakAfter}}else if(i.isText())return e==i.dom?n+t:n+(t?i.length:0);else return n}domAtPos(e,t){let{tile:i,offset:n}=this.tile.resolveBlock(e,t);if(i.isWidget())return i.domPosFor(n,t);return i.domIn(n,t)}inlineDOMNearPos(e,t){let i,n=-1,r=!1,s,o=-1,a=!1;if(this.tile.blockTiles((l,c)=>{if(l.isWidget()){if(l.flags&32&&c>=e)return!0;if(l.flags&16)r=!0}else{let h=c+l.length;if(c<=e)i=l,n=e-c,r=h<e;if(h>=e&&!s)s=l,o=e-c,a=c>e;if(c>e&&s)return!0}}),!i&&!s)return this.domAtPos(e,t);if(r&&s)i=null;else if(a&&i)s=null;return i&&t<0||!s?i.domIn(n,t):s.domIn(o,t)}coordsAt(e,t,i){let{tile:n,offset:r}=this.tile.resolveBlock(e,t);if(n.isWidget()){if(n.widget instanceof _r)return null;return n.coordsInWidget(r,t,!0)}return n.coordsIn(r,t,i)}lineAt(e,t){let{tile:i}=this.tile.resolveBlock(e,t);return i.isLine()?i:null}coordsForChar(e){let{tile:t,offset:i}=this.tile.resolveBlock(e,1);if(!t.isLine())return null;function n(r,s){if(r.isComposite())for(let o of r.children){if(o.length>=s){let a=n(o,s);if(a)return a}if(s-=o.length,s<0)break}else if(r.isText()&&s<r.length){let o=st(r.text,s);if(o==s)return null;let a=Hr(r.dom,s,o).getClientRects();for(let l=0;l<a.length;l++){let c=a[l];if(l==a.length-1||c.top<c.bottom&&c.left<c.right)return c}}return null}return n(t,i)}measureVisibleLineHeights(e){let t=[],{from:i,to:n}=e,r=this.view.contentDOM.clientWidth,s=r>Math.max(this.view.scrollDOM.clientWidth,this.minWidth)+1,o=-1,a=this.view.textDirection==Le.LTR,l=0,c=(h,d,u)=>{for(let f=0;f<h.children.length;f++){if(d>n)break;let m=h.children[f],b=d+m.length,v=m.dom.getBoundingClientRect(),{height:y}=v;if(u&&!f)l+=v.top-u.top;if(m instanceof hi){if(b>i)c(m,d,v)}else if(d>=i){if(l>0)t.push(-l);if(t.push(y+l),l=0,s){let x=m.dom.lastChild,S=x?ro(x):[];if(S.length){let I=S[S.length-1],R=a?I.right-v.left:v.right-I.left;if(R>o)o=R,this.minWidth=r,this.minWidthFrom=d,this.minWidthTo=b}}}if(u&&f==h.children.length-1)l+=u.bottom-v.bottom;d=b+m.breakAfter}};return c(this.tile,0,null),t}textDirectionAt(e){let{tile:t}=this.tile.resolveBlock(e,1);return getComputedStyle(t.dom).direction=="rtl"?Le.RTL:Le.LTR}measureTextSize(){let e=this.tile.blockTiles((s)=>{if(s.isLine()&&s.children.length&&s.length<=20){let o=0,a;for(let l of s.children){if(!l.isText()||/[^ -~]/.test(l.text))return;let c=ro(l.dom);if(c.length!=1)return;o+=c[0].width,a=c[0].height}if(o)return{lineHeight:s.dom.getBoundingClientRect().height,charWidth:o/s.length,textHeight:a}}});if(e)return e;let t=document.createElement("div"),i,n,r;return t.className="cm-line",t.style.width="99999px",t.style.position="absolute",t.textContent="abc def ghi jkl mno pqr stu",this.view.observer.ignore(()=>{this.tile.dom.appendChild(t);let s=ro(t.firstChild)[0];i=t.getBoundingClientRect().height,n=s&&s.width?s.width/27:7,r=s&&s.height?s.height:i,t.remove()}),{lineHeight:i,charWidth:n,textHeight:r}}computeBlockGapDeco(){let e=[],t=this.view.viewState;for(let i=0,n=0;;n++){let r=n==t.viewports.length?null:t.viewports[n],s=r?r.from-1:this.view.state.doc.length;if(s>i){let o=(t.lineBlockAt(s).bottom-t.lineBlockAt(i).top)/this.view.scaleY;e.push(le.replace({widget:new _r(o),block:!0,inclusive:!0,isBlockGap:!0}).range(i,s))}if(!r)break;i=r.to+1}return le.set(e)}updateDeco(){let e=1,t=this.view.state.facet(yo).map((r)=>(this.dynamicDecorationMap[e++]=typeof r=="function")?r(this.view):r),i=!1,n=this.view.state.facet(ac).map((r,s)=>{let o=typeof r=="function";if(o)i=!0;return o?r(this.view):r});if(n.length)this.dynamicDecorationMap[e++]=i,t.push(se.join(n));this.decorations=[this.editContextFormatting,...t,this.computeBlockGapDeco(),this.view.viewState.lineGapDeco];while(e<this.decorations.length)this.dynamicDecorationMap[e++]=!1;this.blockWrappers=this.view.state.facet(rg).map((r)=>typeof r=="function"?r(this.view):r)}scrollIntoView(e){if(e.isSnapshot){let o=this.view.viewState.lineBlockAt(e.range.head);this.view.scrollDOM.scrollTop=o.top-e.yMargin,this.view.scrollDOM.scrollLeft=e.xMargin;return}for(let o of this.view.state.facet(tg))try{if(o(this.view,e.range,e))return!0}catch(a){Ft(this.view.state,a,"scroll handler")}let{range:t}=e,i=this.coordsAt(t.head,t.assoc||(t.head>t.anchor?-1:1)),n;if(!i)return;if(!t.empty&&(n=this.coordsAt(t.anchor,t.anchor>t.head?-1:1)))i={left:Math.min(i.left,n.left),top:Math.min(i.top,n.top),right:Math.max(i.right,n.right),bottom:Math.max(i.bottom,n.bottom)};let{offsetWidth:r,offsetHeight:s}=this.view.scrollDOM;if(N1(this.view.scrollDOM,i,cg(this.view),t.head<t.anchor?-1:1,e.x,e.y,Math.max(Math.min(e.xMargin,r),-r),Math.max(Math.min(e.yMargin,s),-s),this.view.textDirection==Le.LTR),window.visualViewport&&window.innerHeight-window.visualViewport.height>1&&(i.top>window.visualViewport.offsetTop+window.visualViewport.height||i.bottom<window.visualViewport.offsetTop)){let o=this.view.docView.lineAt(t.head,1);if(o){let a=Pp(o.dom);o.dom.scrollIntoView({block:"nearest"}),Bp(a,!1)}}}lineHasWidget(e){let t=(i)=>i.isWidget()||i.children.some(t);return t(this.tile.resolveBlock(e,1).tile)}destroy(){ql(this.tile)}}function ql(e,t){let i=t===null||t===void 0?void 0:t.get(e);if(i!=1){if(i==null)e.destroy();for(let n of e.children)ql(n,t)}}function ox(e){return Be(e.node)&&e.node.firstChild&&(e.offset==0||e.node.childNodes[e.offset-1].contentEditable=="false")&&(e.offset==e.node.childNodes.length||e.node.childNodes[e.offset].contentEditable=="false")}function wg(e,t){let i=e.observer.selectionRange;if(!i.focusNode)return null;let n=Vp(i.focusNode,i.focusOffset),r=qp(i.focusNode,i.focusOffset),s=n||r;if(r&&n&&r.node!=n.node){let a=Me.get(r.node);if(!a||a.isText()&&a.text!=r.node.nodeValue)s=r;else if(e.docView.lastCompositionAfterCursor){let l=Me.get(n.node);if(!(!l||l.isText()&&l.text!=n.node.nodeValue))s=r}}if(e.docView.lastCompositionAfterCursor=s!=n,!s)return null;let o=t-s.offset;return{from:o,to:o+s.node.nodeValue.length,node:s.node}}function ax(e,t,i){let n=wg(e,i);if(!n)return null;let{node:r,from:s,to:o}=n,a=r.nodeValue;if(/[\n\r]/.test(a))return null;if(e.state.doc.sliceString(n.from,n.to)!=a)return null;let l=t.invertedDesc;return{range:new yt(l.mapPos(s),l.mapPos(o),s,o),text:r}}function lx(e,t){if(!Be(e))return 0;return(t&&e.childNodes[t-1].contentEditable=="false"?1:0)|(t<e.childNodes.length&&e.childNodes[t].contentEditable=="false"?2:0)}var cx=class{constructor(){this.changes=[]}compareRange(t,i){Rn(t,i,this.changes)}comparePoint(t,i){Rn(t,i,this.changes)}boundChange(t){Rn(t,t,this.changes)}};function hx(e,t,i){let n=new cx;return se.compare(e,t,i,n),n.changes}class bg{constructor(){this.changes=[]}compareRange(e,t){Rn(e,t,this.changes)}comparePoint(){}boundChange(e){Rn(e,e,this.changes)}}function dx(e,t,i){let n=new bg;return se.compare(e,t,i,n),n.changes}function ux(e,t){for(let i=e;i&&i!=t;i=i.assignedSlot||i.parentNode)if(Be(i)&&i.contentEditable=="false")return!0;return!1}function fx(e,t){let i=!1;if(t)e.iterChangedRanges((n,r)=>{if(n<t.to&&r>t.from)i=!0});return i}function px(e,t,i=1){let n=e.charCategorizer(t),r=e.doc.lineAt(t),s=t-r.from;if(r.length==0)return G.cursor(t);if(s==0)i=1;else if(s==r.length)i=-1;let o=s,a=s;if(i<0)o=st(r.text,s,!1);else a=st(r.text,s);let l=n(r.text.slice(o,a));while(o>0){let c=st(r.text,o,!1);if(n(r.text.slice(c,o))!=l)break;o=c}while(a<r.length){let c=st(r.text,a);if(n(r.text.slice(a,c))!=l)break;a=c}return G.undirectionalRange(o+r.from,a+r.from)}function gx(e,t,i,n,r){let s=Math.round((n-t.left)*e.defaultCharacterWidth);if(e.lineWrapping&&i.height>e.defaultLineHeight*1.5){let a=e.viewState.heightOracle.textHeight,l=Math.floor((r-i.top-(e.defaultLineHeight-a)*0.5)/a);s+=l*e.viewState.heightOracle.lineLength}let o=e.state.sliceDoc(i.from,i.to);return i.from+jf(o,s,e.state.tabSize)}function mx(e,t,i){let n=e.lineBlockAt(t);if(Array.isArray(n.type)){let r;for(let s of n.type){if(s.from>t)break;if(s.to<t)continue;if(s.from<t&&s.to>t)return s;if(!r||s.type==at.Text&&(r.type!=s.type||(i<0?s.from<t:s.to>t)))r=s}return r||n}return n}function wx(e,t,i,n){let r=mx(e,t.head,t.assoc||-1),s=!n||r.type!=at.Text||!(e.lineWrapping||r.widgetLineBreaks)?null:e.coordsAtPos(t.assoc<0&&t.head>r.from?t.head-1:t.head);if(s){let o=e.dom.getBoundingClientRect(),a=e.textDirectionAt(r.from),l=e.posAndSideAtCoords({x:i==(a==Le.LTR)?o.right-1:o.left+1,y:(s.top+s.bottom)/2});if(l)return G.cursor(l.pos,l.assoc)}return G.cursor(i?r.to:r.from,i?1:-1)}function lp(e,t,i,n){let r=e.state.doc.lineAt(t.head),s=e.bidiSpans(r),o=e.textDirectionAt(r.from);for(let a=t,l=null;;){let c=Q1(r,s,o,a,i),h=Kp;if(!c){if(r.number==(i?e.state.doc.lines:1))return a;h=`
`,r=e.state.doc.line(r.number+(i?1:-1)),s=e.bidiSpans(r),c=i?G.cursor(r.from,-1):G.cursor(r.to,1)}if(!l){if(!n)return c;l=n(h)}else if(!l(h))return a;a=c}}function bx(e,t,i){let n=e.state.charCategorizer(t),r=n(i);return(s)=>{let o=n(s);if(r==Ie.Space)r=o;return r==o}}function vx(e,t,i,n){let r=t.head,s=i?1:-1;if(r==(i?e.state.doc.length:0))return G.cursor(r,t.assoc);let o=t.goalColumn,a,l=e.contentDOM.getBoundingClientRect(),c=e.coordsAtPos(r,t.assoc||((t.empty?i:t.head==t.from)?1:-1)),h=e.documentTop;if(c){if(o==null)o=c.left-l.left;a=s<0?c.top:c.bottom}else{let m=e.viewState.lineBlockAt(r);if(o==null)o=Math.min(l.right-l.left,e.defaultCharacterWidth*(r-m.from));a=(s<0?m.top:m.bottom)+h}let d=l.left+o,u=e.viewState.heightOracle.textHeight>>1,f=n!==null&&n!==void 0?n:u;for(let m=0;;m+=u){let b=a+(f+m)*s,v=Wl(e,{x:d,y:b},!1,s);if(i?b>l.bottom:b<l.top)return G.cursor(v.pos,v.assoc);let y=e.coordsAtPos(v.pos,v.assoc),x=y?(y.top+y.bottom)/2:0;if(!y||(i?x>a:x<a))return G.cursor(v.pos,v.assoc,void 0,o)}}function zr(e,t,i){for(;;){let n=0;for(let r of e)r.between(t-1,t+1,(s,o,a)=>{if(t>s&&t<o){let l=n||i||(t-s<o-t?-1:1);t=l<0?s:o,n=l}});if(!n)return t}}function vg(e,t){let i=null;for(let n=0;n<t.ranges.length;n++){let r=t.ranges[n],s=null;if(r.empty){let o=zr(e,r.from,0);if(o!=r.from)s=G.cursor(o,-1)}else{let o=zr(e,r.from,-1),a=zr(e,r.to,1);if(o!=r.from||a!=r.to)if(r.undirectional)s=G.undirectionalRange(r.from,r.to);else s=G.range(r.from==r.anchor?o:a,r.from==r.head?o:a)}if(s){if(!i)i=t.ranges.slice();i[n]=s}}return i?G.create(i,t.mainIndex):t}function El(e,t,i){let n=zr(e.state.facet(Gr).map((r)=>r(e)),i.from,t.head>i.from?-1:1);return n==i.from?i:G.cursor(n,n<i.from?1:-1)}class Et{constructor(e,t){this.pos=e,this.assoc=t}}function Wl(e,t,i,n){let r=e.contentDOM.getBoundingClientRect(),s=r.top+e.viewState.paddingTop,{x:o,y:a}=t,l=a-s,c;for(;;){if(l<0)return new Et(0,1);if(l>e.viewState.docHeight)return new Et(e.state.doc.length,-1);if(c=e.elementAtHeight(l),n==null)break;if(c.type==at.Text){if(n<0?c.to<e.viewport.from:c.from>e.viewport.to)break;let u=e.docView.coordsAt(n<0?c.from:c.to,n>0?-1:1);if(u&&(n<0?u.top<=l+s:u.bottom>=l+s))break}let d=e.viewState.heightOracle.textHeight/2;l=n>0?c.bottom+d:c.top-d}if(e.viewport.from>=c.to||e.viewport.to<=c.from){if(i)return null;if(c.type==at.Text){let d=gx(e,r,c,o,a);return new Et(d,d==c.from?1:-1)}}if(c.type!=at.Text)return l<(c.top+c.bottom)/2?new Et(c.from,1):new Et(c.to,-1);let h=e.docView.lineAt(c.from,2);if(!h||h.length!=c.length)h=e.docView.lineAt(c.from,-2);return new yg(e,o,a,e.textDirectionAt(c.from)).scanTile(h,c.from)}class yg{constructor(e,t,i,n){this.view=e,this.x=t,this.y=i,this.baseDir=n,this.line=null,this.spans=null}bidiSpansAt(e){if(!this.line||this.line.from>e||this.line.to<e)this.line=this.view.state.doc.lineAt(e),this.spans=this.view.bidiSpans(this.line);return this}baseDirAt(e,t){let{line:i,spans:n}=this.bidiSpansAt(e);return n[Rt.find(n,e-i.from,-1,t)].level==this.baseDir}dirAt(e,t){let{line:i,spans:n}=this.bidiSpansAt(e);return n[Rt.find(n,e-i.from,-1,t)].dir}bidiIn(e,t){let{spans:i,line:n}=this.bidiSpansAt(e);return i.length>1||i.length&&(i[0].level!=this.baseDir||i[0].to+n.from<t)}scan(e,t,i=!1){let n=0,r=e.length-1,s=new Set,o=this.bidiIn(e[0],e[r]),a,l,c=-1,h=1e9,d;e:while(n<r){let f=r-n,m=n+r>>1;t:if(s.has(m)){for(let y=1;y<f;y++){let x=m+y;if(x>=r)x-=f;if(!s.has(x)){m=x;break t}}break e}s.add(m);let b=t(m),v=0;if(b)for(let y=0;y<b.length;y++){let x=b[y];if(x.width==0&&b.length>1)continue;if(x.bottom<this.y){if(!a||a.bottom<x.bottom)a=x;v=1}else if(x.top>this.y){if(!l||l.top>x.top)l=x;v=-1}else{let S=x.left>this.x?this.x-x.left:x.right<this.x?this.x-x.right:0,I=Math.abs(S);if(I<h)c=m,h=I,d=x;if(S)v=S<0==(this.baseDir==Le.LTR)?-1:1}}if(v==-1&&(!o||this.baseDirAt(e[m],1)))r=m;else if(v==1&&(!o||this.baseDirAt(e[m+1],-1)))n=m+1}if(!d){if(!l&&!a)return{i:0,after:!1};let f=a&&(!l||this.y-a.bottom<l.top-this.y)?a:l;return this.y=(f.top+f.bottom)/2,this.scan(e,t,!0)}if(h&&!i){let{top:f,bottom:m}=d;if(a&&a.bottom>(f+f+m)/3)return this.y=a.bottom-1,this.scan(e,t,!0);if(l&&l.top<(f+m+m)/3)return this.y=l.top+1,this.scan(e,t,!0)}let u=(o?this.dirAt(e[c],1):this.baseDir)==Le.LTR;return{i:c,after:this.x>(d.left+d.right)/2==u}}scanText(e,t){let i=[];for(let r=0;r<e.length;r=st(e.text,r))i.push(t+r);i.push(t+e.length);let n=this.scan(i,(r)=>{let s=i[r]-t,o=i[r+1]-t;return Hr(e.dom,s,o).getClientRects()});return n.after?new Et(i[n.i+1],-1):new Et(i[n.i],1)}scanTile(e,t){if(!e.length)return new Et(t,1);if(e.children.length==1){let o=e.children[0];if(o.isText())return this.scanText(o,t);else if(o.isComposite())return this.scanTile(o,t)}let i=[t];for(let o=0,a=t;o<e.children.length;o++)i.push(a+=e.children[o].length);let n=this.scan(i,(o)=>{let a=e.children[o];if(a.flags&48)return null;return(Be(a.dom)?a.dom:Hr(a.dom,0,a.length)).getClientRects()}),r=e.children[n.i],s=i[n.i];if(r.isText())return this.scanText(r,s);if(r.isComposite())return this.scanTile(r,s);return n.after?new Et(i[n.i+1],-1):new Et(s,1)}}var En="￿";class xg{constructor(e,t){this.points=e,this.text="",this.afterBreak=!0,this.lineSeparator=t.state.facet(ae.lineSeparator)}append(e){if(this.text+=e,e.length)this.afterBreak=!1}lineBreak(){this.text+=En,this.afterBreak=!0}readRange(e,t,i){for(let n=e;n;)if(t){let r=n.nextSibling;if(!r){n=n.parentNode;let s=Me.get(n);if(s&&!s.parent)break;if(this.findPointAtEnd(n),(s?s.breakAfter:Fn(n))&&!cp(n,i))this.lineBreak()}else if(r==i)break;else n=r,t=!1}else{this.findPointBefore(n);let r=Me.get(n),s=r&&r.overrideDOMText;if(s!=null){this.findPointInside(n,s.length);for(let o=s.iter();!o.next().done;)if(o.lineBreak)this.lineBreak();else this.append(o.value)}else if(zn(n))this.readTextNode(n);else if(n.nodeName=="BR"){if(n.nextSibling)this.lineBreak()}else if(Be(n)){if((r?r.isBlock():Fn(n))&&!this.afterBreak)this.lineBreak();let o=n.firstChild;if(o){if(o==i)break;n=o;continue}else if(r?r.breakAfter:Fn(n)&&!cp(n,i))this.lineBreak()}t=!0}return this}readTextNode(e){let t=e.nodeValue;for(let i of this.points)if(i.node==e)i.pos=this.text.length+Math.min(i.offset,t.length);for(let i=0,n=this.lineSeparator?null:/\r\n?|\n/g;;){let r=-1,s=1,o;if(this.lineSeparator)r=t.indexOf(this.lineSeparator,i),s=this.lineSeparator.length;else if(o=n.exec(t))r=o.index,s=o[0].length;if(this.append(t.slice(i,r<0?t.length:r)),r<0)break;if(this.lineBreak(),s>1){for(let a of this.points)if(a.node==e&&a.pos>this.text.length)a.pos-=s-1}i=r+s}}findPointBefore(e){let t=e.parentNode;for(let i of this.points)if(i.node==t&&t.childNodes[i.offset]==e)i.pos=this.text.length}findPointAtEnd(e){for(let t of this.points)if(t.node==e&&t.offset==e.childNodes.length)t.pos=this.text.length}findPointInside(e,t){for(let i of this.points)if(zn(e)?i.node==e:e.contains(i.node))i.pos=this.text.length+(yx(e,i.node,i.offset)?t:0)}}function yx(e,t,i){for(;;){if(!t||i<di(t))return!1;if(t==e)return!0;i=Ai(t)+1,t=t.parentNode}}function cp(e,t){let i;for(let n=e.nextSibling;n&&e!=t;n=n.nextSibling){let r=Me.get(e);if(!(r===null||r===void 0?void 0:r.isWidget()))return!1;if(r)(i||(i=[])).push(r)}if(i)for(let n of i){let r=n.overrideDOMText;if(r===null||r===void 0?void 0:r.length)return!1}return!0}class Gl{constructor(e,t){this.node=e,this.offset=t,this.pos=-1}}class kg{constructor(e,t,i,n){this.typeOver=n,this.bounds=null,this.text="",this.domChanged=t>-1;let{impreciseHead:r,impreciseAnchor:s}=e.docView,o=e.state.selection;if(e.state.readOnly&&t>-1)this.newSel=null;else if(t>-1&&(this.bounds=xx(e.docView.tile,t,i))){let a=r||s?[]:Sx(e),l=new xg(a,e);if(this.bounds.startDOM)l.readRange(this.bounds.startDOM,!0,this.bounds.endDOM);else if(e.contentDOM.firstChild)l.readRange(e.contentDOM.firstChild,!1,this.bounds.endDOM);this.text=l.text,this.newSel=Cx(a,this.bounds.from)}else{let a=e.observer.selectionRange,l=r&&r.node==a.focusNode&&r.offset==a.focusOffset||!Dl(e.contentDOM,a.focusNode)?o.main.head:e.docView.posFromDOM(a.focusNode,a.focusOffset),c=s&&s.node==a.anchorNode&&s.offset==a.anchorOffset||!Dl(e.contentDOM,a.anchorNode)?o.main.anchor:e.docView.posFromDOM(a.anchorNode,a.anchorOffset),h=e.viewport;if((Y.ios||Y.chrome)&&l!=c&&Math.min(l,c)<=o.main.from&&Math.max(l,c)>=o.main.to&&(h.from>0||h.to<e.state.doc.length)){let d=Math.min(l,c),u=Math.max(l,c),f=h.from-d,m=h.to-u;if((f==0||f==1||d==0)&&(m==0||m==-1||u==e.state.doc.length))l=0,c=e.state.doc.length}if(e.inputState.composing>-1&&o.ranges.length>1)this.newSel=o.replaceRange(G.range(c,l));else if(e.lineWrapping&&c==l&&!(o.main.empty&&o.main.head==l)&&e.inputState.lastTouchTime>Date.now()-100){let d=e.coordsAtPos(l,-1),u=0;if(d)u=e.inputState.lastTouchY<=d.bottom?-1:1;this.newSel=G.create([G.cursor(l,u)])}else this.newSel=G.single(c,l)}}}function xx(e,t,i){let n=null,r=null,s=(o,a)=>{for(let l=0;l<o.children.length&&!r;l++){let c=o.children[l],h=a+c.length;if(c.dom.parentNode==o.dom){if(h<t)n=c;else if(a>i)r=c;else if(a<t||h>i)s(c,a)}a=h+c.breakAfter}};return s(e,0),{from:n?n.posAtEnd+n.breakAfter:0,to:r?r.posAtStart:e.length,startDOM:n?n.dom:null,endDOM:r?r.dom:null}}function Sg(e,t){let i,{newSel:n}=t,{state:r}=e,s=r.selection.main,o=e.inputState.lastKeyTime>Date.now()-100?e.inputState.lastKeyCode:-1;if(t.bounds){let{from:a,to:l}=t.bounds,c=s.from,h=null;if(o===8||Y.android&&t.text.length<l-a)c=s.to,h="end";let d=r.doc.sliceString(a,l,En),u,f;if(!s.empty&&s.from>=a&&s.to<=l&&(t.typeOver||d!=t.text)&&d.slice(0,s.from-a)==t.text.slice(0,s.from-a)&&d.slice(s.to-a)==t.text.slice(u=t.text.length-(d.length-(s.to-a))))i={from:s.from,to:s.to,insert:he.of(t.text.slice(s.from-a,u).split(En))};else if(f=Cg(d,t.text,c-a,h)){if(Y.chrome&&o==13&&f.toB==f.from+2&&t.text.slice(f.from,f.toB)==En+En)f.toB--;i={from:a+f.from,to:a+f.toA,insert:he.of(t.text.slice(f.from,f.toB).split(En))}}}else if(n&&(!e.hasFocus&&r.facet(ci)||jl(n,s)))n=null;if(!i&&!n)return!1;if((Y.mac||Y.android)&&i&&i.from==i.to&&i.from==s.head-1&&/^\. ?$/.test(i.insert.toString())&&e.contentDOM.getAttribute("autocorrect")=="off"){if(n&&i.insert.length==2)n=G.single(n.main.anchor-1,n.main.head-1);i={from:i.from,to:i.to,insert:he.of([i.insert.toString().replace("."," ")])}}else if(r.doc.lineAt(s.from).to<s.to&&e.docView.lineHasWidget(s.to)&&e.inputState.insertingTextAt>Date.now()-50)i={from:s.from,to:s.to,insert:r.toText(e.inputState.insertingText)};else if(Y.chrome&&i&&i.from==i.to&&i.from==s.head&&i.insert.toString()==`
 `&&e.lineWrapping){if(n)n=G.single(n.main.anchor-1,n.main.head-1);i={from:s.from,to:s.to,insert:he.of([" "])}}if(i)return lc(e,i,n,o);else if(n&&!jl(n,s)){let a=!1,l="select";if(e.inputState.lastSelectionTime>Date.now()-50){if(e.inputState.lastSelectionOrigin=="select")a=!0;if(l=e.inputState.lastSelectionOrigin,l=="select.pointer")n=vg(r.facet(Gr).map((c)=>c(e)),n)}return e.dispatch({selection:n,scrollIntoView:a,userEvent:l}),!0}else return!1}function lc(e,t,i,n=-1){if(Y.ios&&e.inputState.flushIOSKey(t))return!0;let r=e.state.selection.main;if(Y.android&&(t.to==r.to&&(t.from==r.from||t.from==r.from-1&&e.state.sliceDoc(t.from,r.from)==" ")&&t.insert.length==1&&t.insert.lines==2&&In(e.contentDOM,"Enter",13)||(t.from==r.from-1&&t.to==r.to&&t.insert.length==0||n==8&&t.insert.length<t.to-t.from&&t.to>r.head)&&In(e.contentDOM,"Backspace",8)||t.from==r.from&&t.to==r.to+1&&t.insert.length==0&&In(e.contentDOM,"Delete",46)))return!0;let s=t.insert.toString();if(e.inputState.composing>=0)e.inputState.composing++;let o,a=()=>o||(o=kx(e,t,i));if(!e.state.facet(Zp).some((l)=>l(e,t.from,t.to,s,a)))e.dispatch(a());return!0}function kx(e,t,i){let n,r=e.state,s=r.selection.main,o=-1;if(t.from==t.to&&t.from<s.from||t.from>s.to){let l=t.from<s.from?-1:1,c=l<0?s.from:s.to,h=zr(r.facet(Gr).map((d)=>d(e)),c,l);if(t.from==h)o=h}if(o>-1)n={changes:t,selection:G.cursor(t.from+t.insert.length,-1)};else if(t.from>=s.from&&t.to<=s.to&&t.to-t.from>=(s.to-s.from)/3&&(!i||i.main.empty&&i.main.from==t.from+t.insert.length)&&e.inputState.composing<0){let l=s.from<t.from?r.sliceDoc(s.from,t.from):"",c=s.to>t.to?r.sliceDoc(t.to,s.to):"";n=r.replaceSelection(e.state.toText(l+t.insert.sliceString(0,void 0,e.state.lineBreak)+c))}else{let l=r.changes(t),c=i&&i.main.to<=l.newLength?i.main:void 0;if(r.selection.ranges.length>1&&(e.inputState.composing>=0||e.inputState.compositionPendingChange)&&t.to<=s.to+10&&t.to>=s.to-10){let h=e.state.sliceDoc(t.from,t.to),d,u=i&&wg(e,i.main.head);if(u){let m=t.insert.length-(t.to-t.from);d={from:u.from,to:u.to-m}}else d=e.state.doc.lineAt(s.head);let f=s.to-t.to;n=r.changeByRange((m)=>{if(m.from==s.from&&m.to==s.to)return{changes:l,range:c||m.map(l)};let b=m.to-f,v=b-h.length;if(e.state.sliceDoc(v,b)!=h||b>=d.from&&v<=d.to)return{range:m};let y=r.changes({from:v,to:b,insert:t.insert}),x=m.to-s.to;return{changes:y,range:!c?m.map(y):G.range(Math.max(0,c.anchor+x),Math.max(0,c.head+x))}})}else n={changes:l,selection:c&&r.selection.replaceRange(c)}}let a="input.type";if(e.composing||e.inputState.compositionPendingChange&&e.inputState.compositionEndedAt>Date.now()-50){if(e.inputState.compositionPendingChange=!1,a+=".compose",e.inputState.compositionFirstChange)a+=".start",e.inputState.compositionFirstChange=!1}return r.update(n,{userEvent:a,scrollIntoView:!0})}function Cg(e,t,i,n){let r=Math.min(e.length,t.length),s=0;while(s<r&&e.charCodeAt(s)==t.charCodeAt(s))s++;if(s==r&&e.length==t.length)return null;let o=e.length,a=t.length;while(o>0&&a>0&&e.charCodeAt(o-1)==t.charCodeAt(a-1))o--,a--;if(n=="end"){let l=Math.max(0,s-Math.min(o,a));i-=o+l-s}if(o<s&&e.length<t.length){let l=i<=s&&i>=o?s-i:0;s-=l,a=s+(a-o),o=s}else if(a<s){let l=i<=s&&i>=a?s-i:0;s-=l,o=s+(o-a),a=s}return{from:s,toA:o,toB:a}}function Sx(e){let t=[];if(e.root.activeElement!=e.contentDOM)return t;let{anchorNode:i,anchorOffset:n,focusNode:r,focusOffset:s}=e.observer.selectionRange;if(i){if(t.push(new Gl(i,n)),r!=i||s!=n)t.push(new Gl(r,s))}return t}function Cx(e,t){if(e.length==0)return null;let i=e[0].pos,n=e.length==2?e[1].pos:i;return i<0||n<0?null:i==n?G.create([G.cursor(n+t,-1)]):G.single(i+t,n+t)}function jl(e,t){return t.head==e.main.head&&t.anchor==e.main.anchor}class Lg{setSelectionOrigin(e){this.lastSelectionOrigin=e,this.lastSelectionTime=Date.now()}constructor(e){if(this.view=e,this.lastKeyCode=0,this.lastKeyTime=0,this.touchActive=!1,this.lastTouchTime=0,this.lastTouchX=0,this.lastTouchY=0,this.lastFocusTime=0,this.lastScrollTop=0,this.lastScrollLeft=0,this.lastWheelEvent=0,this.pendingIOSKey=void 0,this.lastIOSMomentumScroll=0,this.tabFocusMode=-1,this.lastSelectionOrigin=null,this.lastSelectionTime=0,this.lastContextMenu=0,this.scrollHandlers=[],this.handlers=Object.create(null),this.composing=-1,this.compositionFirstChange=null,this.compositionEndedAt=0,this.compositionPendingKey=!1,this.compositionPendingChange=!1,this.insertingText="",this.insertingTextAt=0,this.mouseSelection=null,this.draggedContent=null,this.androidSelection=-1,this.androidSelectionNeedsFlush=!1,this.contentOffset=null,this.handleEvent=this.handleEvent.bind(this),this.notifiedFocused=e.hasFocus,Y.safari)e.contentDOM.addEventListener("input",()=>null);if(Y.gecko)Hx(e.contentDOM.ownerDocument)}handleEvent(e){if(!Fx(this.view,e)||this.ignoreDuringComposition(e))return;if(e.type=="keydown"&&this.keydown(e))return;if(this.view.updateState!=0)Promise.resolve().then(()=>this.runHandlers(e.type,e));else this.runHandlers(e.type,e)}runHandlers(e,t){let i=this.handlers[e];if(i){for(let n of i.observers)n(this.view,t);for(let n of i.handlers){if(t.defaultPrevented)break;if(n(this.view,t)){t.preventDefault();break}}}}ensureHandlers(e){let t=Mx(e),i=this.handlers,n=this.view.contentDOM;for(let r in t)if(r!="scroll"){let s=!t[r].handlers.length,o=i[r];if(o&&s!=!o.handlers.length)n.removeEventListener(r,this.handleEvent),o=null;if(!o)n.addEventListener(r,this.handleEvent,{passive:s})}for(let r in i)if(r!="scroll"&&!t[r])n.removeEventListener(r,this.handleEvent);this.handlers=t}keydown(e){if(this.lastKeyCode=e.keyCode,this.lastKeyTime=Date.now(),this.composing>=0&&e.isComposing===!1)zg(this.view);if(e.keyCode==9&&this.tabFocusMode>-1&&(!this.tabFocusMode||Date.now()<=this.tabFocusMode))return!0;if(this.tabFocusMode>0&&e.keyCode!=27&&Ag.indexOf(e.keyCode)<0)this.tabFocusMode=-1;if(Y.android&&Y.chrome&&!e.synthetic&&(e.keyCode==13||e.keyCode==8))return this.view.observer.delayAndroidKey(e.key,e.keyCode),!0;if(Y.ios&&!e.synthetic&&!e.altKey&&!e.metaKey&&(Mg.some((t)=>t.keyCode==e.keyCode)&&!e.ctrlKey||Ax.indexOf(e.key)>-1&&e.ctrlKey)){let t={ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,shiftKey:e.shiftKey};if(t.shiftKey&&Y.ios&&!/^(off|none)$/.test(this.view.contentDOM.autocapitalize)&&Lx(this.view.win))t.shiftKey=!1;let i=this.pendingIOSKey={key:e.key,keyCode:e.keyCode,mods:t};return setTimeout(()=>{if(this.pendingIOSKey==i)this.flushIOSKey()},50),!0}if(e.keyCode!=229)this.view.observer.forceFlush();return!1}flushIOSKey(e){let t=this.pendingIOSKey;if(!t||this.view.observer.pendingRecords().length)return!1;if(t.key=="Enter"&&e&&e.from<e.to&&/^\S+$/.test(e.insert.toString()))return!1;return this.pendingIOSKey=void 0,In(this.view.contentDOM,t.key,t.keyCode,t.mods)}offsetContentBy(e,t){if(this.contentOffset)this.contentOffset.offset+=e;else this.contentOffset={offset:e,scroller:t,timeout:0};this.view.scrollDOM.style.setProperty("--scroll-offset",-e+"px"),this.scheduleContentOffsetClear()}scheduleContentOffsetClear(){if(this.contentOffset)this.view.win.clearTimeout(this.contentOffset.timeout),this.contentOffset.timeout=this.view.win.setTimeout(()=>this.clearContentOffset(),300)}clearContentOffset(){let e=this.contentOffset;if(e)if(this.contentOffset=null,this.view.win.clearTimeout(e.timeout),this.view.scrollDOM.style.removeProperty("--scroll-offset"),e.scroller)e.scroller.scrollTop+=e.offset;else this.view.win.scrollBy(0,e.offset)}ignoreDuringComposition(e){if(!/^key/.test(e.type)||e.synthetic)return!1;if(this.composing>0)return!0;if(Y.safari&&!Y.ios&&this.compositionPendingKey&&Date.now()-this.compositionEndedAt<100)return this.compositionPendingKey=!1,!0;return!1}startMouseSelection(e){if(this.mouseSelection)this.mouseSelection.destroy();this.mouseSelection=e}update(e){if(this.view.observer.update(e),this.mouseSelection)this.mouseSelection.update(e);if(this.draggedContent&&e.docChanged)this.draggedContent=this.draggedContent.map(e.changes);if(e.transactions.length)this.lastKeyCode=this.lastSelectionTime=0}destroy(){if(this.mouseSelection)this.mouseSelection.destroy();if(this.contentOffset)this.view.win.clearTimeout(this.contentOffset.timeout)}scheduleAndroidSelectionEnd(){this.view.win.clearTimeout(this.androidSelection),this.androidSelection=this.view.win.setTimeout(()=>this.endAndroidSelection(),1000)}endAndroidSelection(){if(this.androidSelection>-1){if(this.view.win.clearTimeout(this.androidSelection),this.androidSelection=-1,this.androidSelectionNeedsFlush)this.androidSelectionNeedsFlush=!1,this.view.docView.updateSelection(!0)}}}function Lx(e){if(!e.visualViewport)return!1;return e.visualViewport.height*e.visualViewport.scale/e.document.documentElement.clientHeight<0.85}function hp(e,t){return(i,n)=>{try{return t.call(e,n,i)}catch(r){Ft(i.state,r)}}}function Mx(e){let t=Object.create(null);function i(n){return t[n]||(t[n]={observers:[],handlers:[]})}for(let n of e){let r=n.spec,s=r&&r.plugin.domEventHandlers,o=r&&r.plugin.domEventObservers;if(s)for(let a in s){let l=s[a];if(l)i(a).handlers.push(hp(n.value,l))}if(o)for(let a in o){let l=o[a];if(l)i(a).observers.push(hp(n.value,l))}}for(let n in It)i(n).handlers.push(It[n]);for(let n in Ue)i(n).observers.push(Ue[n]);return t}var Mg=[{key:"Backspace",keyCode:8,inputType:"deleteContentBackward"},{key:"Enter",keyCode:13,inputType:"insertParagraph"},{key:"Enter",keyCode:13,inputType:"insertLineBreak"},{key:"Delete",keyCode:46,inputType:"deleteContentForward"}],Ax="dthko",Ag=[16,17,18,20,91,92,224,225],Zs=6;function Js(e){return Math.max(0,e)*0.7+8}function Ex(e,t){return Math.max(Math.abs(e.clientX-t.clientX),Math.abs(e.clientY-t.clientY))}class Eg{constructor(e,t,i,n){this.view=e,this.startEvent=t,this.style=i,this.mustSelect=n,this.scrollSpeed={x:0,y:0},this.scrolling=-1,this.lastEvent=t,this.scrollParents=zp(e.contentDOM),this.atoms=e.state.facet(Gr).map((s)=>s(e));let r=e.contentDOM.ownerDocument;r.addEventListener("mousemove",this.move=this.move.bind(this)),r.addEventListener("mouseup",this.up=this.up.bind(this)),this.extend=t.shiftKey,this.multiple=e.state.facet(ae.allowMultipleSelections)&&Tx(e,t),this.dragging=Rx(e,t)&&Rg(t)==1?null:!1}start(e){if(this.dragging===!1)this.select(e)}move(e){if(e.buttons==0)return this.destroy();if(this.dragging||this.dragging==null&&Ex(this.startEvent,e)<10)return;this.select(this.lastEvent=e);let t=0,i=0,n=0,r=0,s=this.view.win.innerWidth,o=this.view.win.innerHeight;if(this.scrollParents.x)({left:n,right:s}=this.scrollParents.x.getBoundingClientRect());if(this.scrollParents.y)({top:r,bottom:o}=this.scrollParents.y.getBoundingClientRect());let a=Ip({left:n,right:s,top:r,bottom:o},cg(this.view));if(e.clientX<=a.left+Zs)t=-Js(a.left-e.clientX);else if(e.clientX>=a.right-Zs)t=Js(e.clientX-a.right);if(e.clientY<=a.top+Zs)i=-Js(a.top-e.clientY);else if(e.clientY>=a.bottom-Zs)i=Js(e.clientY-a.bottom);this.setScrollSpeed(t,i)}up(e){if(this.dragging==null)this.select(this.lastEvent);if(!this.dragging)e.preventDefault();this.destroy()}destroy(){this.setScrollSpeed(0,0);let e=this.view.contentDOM.ownerDocument;e.removeEventListener("mousemove",this.move),e.removeEventListener("mouseup",this.up),this.view.inputState.mouseSelection=this.view.inputState.draggedContent=null}setScrollSpeed(e,t){if(this.scrollSpeed={x:e,y:t},e||t){if(this.scrolling<0)this.scrolling=setInterval(()=>this.scroll(),50)}else if(this.scrolling>-1)clearInterval(this.scrolling),this.scrolling=-1}scroll(){let{x:e,y:t}=this.scrollSpeed;if(e&&this.scrollParents.x)this.scrollParents.x.scrollLeft+=e,e=0;if(t&&this.scrollParents.y)this.scrollParents.y.scrollTop+=t,t=0;if(e||t)this.view.win.scrollBy(e,t);if(this.dragging===!1)this.select(this.lastEvent)}select(e){let{view:t}=this,i=vg(this.atoms,this.style.get(e,this.extend,this.multiple));if(this.mustSelect||!i.eq(t.state.selection,this.dragging===!1))this.view.dispatch({selection:i,userEvent:"select.pointer"});this.mustSelect=!1}update(e){if(e.transactions.some((t)=>t.isUserEvent("input.type")))this.destroy();else if(this.style.update(e))setTimeout(()=>this.select(this.lastEvent),20)}}function Tx(e,t){let i=e.state.facet(Up);return i.length?i[0](t):Y.mac?t.metaKey:t.ctrlKey}function Ox(e,t){let i=e.state.facet(Yp);return i.length?i[0](t):Y.mac?!t.altKey:!t.ctrlKey}function Rx(e,t){let{main:i}=e.state.selection;if(i.empty)return!1;let n=Br(e.root);if(!n||n.rangeCount==0)return!0;let r=n.getRangeAt(0).getClientRects();for(let s=0;s<r.length;s++){let o=r[s];if(o.left<=t.clientX&&o.right>=t.clientX&&o.top<=t.clientY&&o.bottom>=t.clientY)return!0}return!1}function Fx(e,t){if(!t.bubbles)return!0;if(t.defaultPrevented)return!1;for(let i=t.target,n;i!=e.contentDOM;i=i.parentNode)if(!i||i.nodeType==11||(n=Me.get(i))&&n.isWidget()&&!n.isHidden&&n.widget.ignoreEvent(t))return!1;return!0}var It=Object.create(null),Ue=Object.create(null),Tg=Y.ie&&Y.ie_version<15||Y.ios&&Y.webkit_version<604;function Ix(e){let t=e.dom.parentNode;if(!t)return;let i=t.appendChild(document.createElement("textarea"));i.style.cssText="position: fixed; left: -10000px; top: 10px",i.focus(),setTimeout(()=>{e.focus(),i.remove(),Og(e,i.value)},50)}function xo(e,t,i){for(let n of e.facet(t))i=n(i,e);return i}function Og(e,t){t=xo(e.state,rc,t);let{state:i}=e,n,r=1,s=i.toText(t),o=s.lines==i.selection.ranges.length;if($l!=null&&i.selection.ranges.every((l)=>l.empty)&&$l==s.toString()){let l=-1;n=i.changeByRange((c)=>{let h=i.doc.lineAt(c.from);if(h.from==l)return{range:c};l=h.from;let d=i.toText((o?s.line(r++).text:t)+i.lineBreak);return{changes:{from:h.from,insert:d},range:G.cursor(c.from+d.length,-1)}})}else if(o)n=i.changeByRange((l)=>{let c=s.line(r++);return{changes:{from:l.from,to:l.to,insert:c.text},range:G.cursor(l.from+c.length,-1)}});else n=i.replaceSelection(s);e.dispatch(n,{userEvent:"input.paste",scrollIntoView:!0})}Ue.scroll=(e)=>{let t=e.inputState;if(t.lastScrollTop=e.scrollDOM.scrollTop,t.lastScrollLeft=e.scrollDOM.scrollLeft,Y.ios){if(!t.touchActive)t.lastIOSMomentumScroll=Date.now();e.inputState.scheduleContentOffsetClear()}};Ue.wheel=Ue.mousewheel=(e)=>{e.inputState.lastWheelEvent=Date.now()};It.keydown=(e,t)=>{if(e.inputState.setSelectionOrigin("select"),t.keyCode==27&&e.inputState.tabFocusMode!=0)e.inputState.tabFocusMode=Date.now()+2000;return!1};Ue.touchstart=(e,t)=>{let i=e.inputState,n=t.targetTouches[0];if(i.touchActive=!0,i.lastTouchTime=Date.now(),n)i.lastTouchX=n.clientX,i.lastTouchY=n.clientY;i.setSelectionOrigin("select.pointer")};Ue.touchmove=(e)=>{e.inputState.setSelectionOrigin("select.pointer")};Ue.touchend=Ue.touchcancel=(e,t)=>{e.inputState.touchActive=!1};It.mousedown=(e,t)=>{if(e.observer.flush(),e.inputState.lastTouchTime>Date.now()-2000)return!1;let i=null;for(let n of e.state.facet(Qp))if(i=n(e,t),i)break;if(!i&&t.button==0)i=zx(e,t);if(i){let n=!e.hasFocus;if(e.inputState.startMouseSelection(new Eg(e,t,i,n)),n)e.observer.ignore(()=>{Hp(e.contentDOM);let s=e.root.activeElement;if(s&&!s.contains(e.contentDOM))s.blur()});let r=e.inputState.mouseSelection;if(r)return r.start(t),r.dragging===!1}else e.inputState.setSelectionOrigin("select.pointer");return!1};function dp(e,t,i,n){if(n==1)return G.cursor(t,i);else if(n==2)return px(e.state,t,i);else{let r=e.docView.lineAt(t,i),s=e.state.doc.lineAt(r?r.posAtEnd:t),o=r?r.posAtStart:s.from,a=r?r.posAtEnd:s.to;if(a<e.state.doc.length&&a==s.to)a++;return G.undirectionalRange(o,a)}}var _x=Y.ie&&Y.ie_version<=11,up=null,fp=0,pp=0;function Rg(e){if(!_x)return e.detail;let t=up,i=pp;return up=e,pp=Date.now(),fp=!t||i>Date.now()-400&&Math.abs(t.clientX-e.clientX)<2&&Math.abs(t.clientY-e.clientY)<2?(fp+1)%3:1}function zx(e,t){let i=e.posAndSideAtCoords({x:t.clientX,y:t.clientY},!1),n=Rg(t),r=e.state.selection;return{update(s){if(s.docChanged)i.pos=s.changes.mapPos(i.pos),r=r.map(s.changes)},get(s,o,a){let l=e.posAndSideAtCoords({x:s.clientX,y:s.clientY},!1),c,h=dp(e,l.pos,l.assoc,n);if(i.pos!=l.pos&&!o){let d=dp(e,i.pos,i.assoc,n),u=Math.min(d.from,h.from),f=Math.max(d.to,h.to);h=u<h.from?G.range(u,f,h.assoc):G.range(f,u,h.assoc)}if(o)return r.replaceRange(r.main.extend(h.from,h.to,h.assoc));else if(a&&n==1&&r.ranges.length>1&&(c=Dx(r,l.pos)))return c;else if(a)return r.addRange(h);else return G.create([h])}}}function Dx(e,t){for(let i=0;i<e.ranges.length;i++){let{from:n,to:r}=e.ranges[i];if(n<=t&&r>=t)return G.create(e.ranges.slice(0,i).concat(e.ranges.slice(i+1)),e.mainIndex==i?0:e.mainIndex-(e.mainIndex>i?1:0))}return null}It.dragstart=(e,t)=>{let{selection:{main:i}}=e.state;if(t.target.draggable){let r=e.docView.tile.nearest(t.target);if(r&&r.isWidget()){let s=r.posAtStart,o=s+r.length;if(s>=i.to||o<=i.from)i=G.undirectionalRange(s,o)}}let{inputState:n}=e;if(n.mouseSelection)n.mouseSelection.dragging=!0;if(n.draggedContent=i,t.dataTransfer)t.dataTransfer.setData("Text",xo(e.state,sc,e.state.sliceDoc(i.from,i.to))),t.dataTransfer.effectAllowed="copyMove";return!1};It.dragend=(e)=>(e.inputState.draggedContent=null,!1);function gp(e,t,i,n){if(i=xo(e.state,rc,i),!i)return;let r=e.posAtCoords({x:t.clientX,y:t.clientY},!1),{draggedContent:s}=e.inputState,o=n&&s&&Ox(e,t)?{from:s.from,to:s.to}:null,a={from:r,insert:i},l=e.state.changes(o?[o,a]:a);e.focus(),e.dispatch({changes:l,selection:{anchor:l.mapPos(r,-1),head:l.mapPos(r,1)},userEvent:o?"move.drop":"input.drop"}),e.inputState.draggedContent=null}It.drop=(e,t)=>{if(!t.dataTransfer)return!1;if(e.state.readOnly)return!0;let i=t.dataTransfer.files;if(i&&i.length){let n=Array(i.length),r=0,s=()=>{if(++r==i.length)gp(e,t,n.filter((o)=>o!=null).join(e.state.lineBreak),!1)};for(let o=0;o<i.length;o++){let a=new FileReader;a.onerror=s,a.onload=()=>{if(!/[\x00-\x08\x0e-\x1f]{2}/.test(a.result))n[o]=a.result;s()},a.readAsText(i[o])}return!0}else{let n=t.dataTransfer.getData("Text");if(n)return gp(e,t,n,!0),!0}return!1};It.paste=(e,t)=>{if(e.state.readOnly)return!0;e.observer.flush();let i=Tg?null:t.clipboardData;if(i)return Og(e,i.getData("text/plain")||i.getData("text/uri-list")),!0;else return Ix(e),!1};function Px(e,t){let i=e.dom.parentNode;if(!i)return;let n=i.appendChild(document.createElement("textarea"));n.style.cssText="position: fixed; left: -10000px; top: 10px",n.value=t,n.focus(),n.selectionEnd=t.length,n.selectionStart=0,setTimeout(()=>{n.remove(),e.focus()},50)}function Bx(e){let t=[],i=[],n=!1;for(let r of e.selection.ranges)if(!r.empty)t.push(e.sliceDoc(r.from,r.to)),i.push(r);if(!t.length){let r=-1;for(let{from:s}of e.selection.ranges){let o=e.doc.lineAt(s);if(o.number>r)t.push(o.text),i.push({from:o.from,to:Math.min(e.doc.length,o.to+1)});r=o.number}n=!0}return{text:xo(e,sc,t.join(e.lineBreak)),ranges:i,linewise:n}}var $l=null;It.copy=It.cut=(e,t)=>{if(!Fr(e.contentDOM,e.observer.selectionRange))return!1;let{text:i,ranges:n,linewise:r}=Bx(e.state);if(!i&&!r)return!1;if($l=r?i:null,t.type=="cut"&&!e.state.readOnly)e.dispatch({changes:n,scrollIntoView:!0,userEvent:"delete.cut"});let s=Tg?null:t.clipboardData;if(s)return s.clearData(),s.setData("text/plain",i),!0;else return Px(e,i),!1};var Fg=Li.define();function Ig(e,t){let i=[];for(let n of e.facet(Jp)){let r=n(e,t);if(r)i.push(r)}return i.length?e.update({effects:i,annotations:Fg.of(!0)}):null}function _g(e){setTimeout(()=>{let t=e.hasFocus;if(t!=e.inputState.notifiedFocused){let i=Ig(e.state,t);if(i)e.dispatch(i);else e.update([])}},10)}Ue.focus=(e)=>{if(e.inputState.lastFocusTime=Date.now(),!e.scrollDOM.scrollTop&&(e.inputState.lastScrollTop||e.inputState.lastScrollLeft))e.scrollDOM.scrollTop=e.inputState.lastScrollTop,e.scrollDOM.scrollLeft=e.inputState.lastScrollLeft;_g(e)};Ue.blur=(e)=>{e.observer.clearSelectionRange(),_g(e)};Ue.compositionstart=Ue.compositionupdate=(e,t)=>{if(e.observer.editContext)return;if(e.inputState.compositionFirstChange==null)e.inputState.compositionFirstChange=!0;if(e.inputState.composing<0){let{main:i}=e.state.selection;if(!i.empty&&e.lineBlockAt(i.from).from!=e.lineBlockAt(i.to).from&&!e.state.readOnly)e.dispatch({changes:e.state.selection.ranges.filter((n)=>!n.empty).map((n)=>({from:n.from,to:n.to})),userEvent:"input"});e.inputState.composing=0}};var zg=Ue.compositionend=(e)=>{if(e.observer.editContext)return;if(e.inputState.composing=-1,e.inputState.compositionEndedAt=Date.now(),e.inputState.compositionPendingKey=!0,e.inputState.compositionPendingChange=e.observer.pendingRecords().length>0,e.inputState.compositionFirstChange=null,Y.chrome&&Y.android)e.observer.flushSoon();else if(e.inputState.compositionPendingChange)Promise.resolve().then(()=>e.observer.flush());else setTimeout(()=>{if(e.inputState.composing<0&&e.docView.hasComposition)e.update([])},50)};Ue.contextmenu=(e)=>{e.inputState.endAndroidSelection(),e.inputState.lastContextMenu=Date.now()};It.beforeinput=(e,t)=>{var i,n;if(e.inputState.composing>=0&&t.isComposing===!1)zg(e);if(t.inputType=="insertText"||t.inputType=="insertCompositionText")e.inputState.insertingText=t.data,e.inputState.insertingTextAt=Date.now();if(t.inputType=="insertReplacementText"&&e.observer.editContext){let s=(i=t.dataTransfer)===null||i===void 0?void 0:i.getData("text/plain"),o=t.getTargetRanges();if(s&&o.length){let a=o[0],l=e.posAtDOM(a.startContainer,a.startOffset),c=e.posAtDOM(a.endContainer,a.endOffset);return lc(e,{from:l,to:c,insert:e.state.toText(s)},null),!0}}let r;if(Y.chrome&&Y.android&&(r=Mg.find((s)=>s.inputType==t.inputType))){if(e.observer.delayAndroidKey(r.key,r.keyCode),r.key=="Backspace"||r.key=="Delete"){let s=((n=window.visualViewport)===null||n===void 0?void 0:n.height)||0;setTimeout(()=>{var o;if((((o=window.visualViewport)===null||o===void 0?void 0:o.height)||0)>s+10&&e.hasFocus)e.contentDOM.blur(),e.focus()},100)}}if(Y.ios&&t.inputType=="deleteContentForward")e.observer.flushSoon();if(Y.safari&&t.inputType=="insertText"&&e.inputState.composing>=0)setTimeout(()=>Ue.compositionend(e,t),20);return!1};var mp=new Set;function Hx(e){if(!mp.has(e))mp.add(e),e.addEventListener("copy",()=>{}),e.addEventListener("cut",()=>{})}var wp=["pre-wrap","normal","pre-line","break-spaces"],Bn=!1;function bp(){Bn=!1}class Dg{constructor(e){this.lineWrapping=e,this.doc=he.empty,this.heightSamples={},this.lineHeight=14,this.charWidth=7,this.textHeight=14,this.lineLength=30}heightForGap(e,t){let i=this.doc.lineAt(t).number-this.doc.lineAt(e).number+1;if(this.lineWrapping)i+=Math.max(0,Math.ceil((t-e-i*this.lineLength*0.5)/this.lineLength));return this.lineHeight*i}heightForLine(e){if(!this.lineWrapping)return this.lineHeight;return(1+Math.max(0,Math.ceil((e-this.lineLength)/Math.max(1,this.lineLength-5))))*this.lineHeight}setDoc(e){return this.doc=e,this}mustRefreshForWrapping(e){return wp.indexOf(e)>-1!=this.lineWrapping}mustRefreshForHeights(e){let t=!1;for(let i=0;i<e.length;i++){let n=e[i];if(n<0)i++;else if(!this.heightSamples[Math.floor(n*10)])t=!0,this.heightSamples[Math.floor(n*10)]=!0}return t}refresh(e,t,i,n,r,s){let o=wp.indexOf(e)>-1,a=Math.abs(t-this.lineHeight)>0.3||this.lineWrapping!=o;if(this.lineWrapping=o,this.lineHeight=t,this.charWidth=i,this.textHeight=n,this.lineLength=r,a){this.heightSamples={};for(let l=0;l<s.length;l++){let c=s[l];if(c<0)l++;else this.heightSamples[Math.floor(c*10)]=!0}}return a}}class Pg{constructor(e,t,i){this.from=e,this.heights=t,this.gaps=i,this.index=0}get more(){return this.index<this.heights.length}hasGap(e,t){if(this.gaps){for(let i of this.gaps)if(i.from<t&&i.to>e)return!0}return!1}}class Tt{constructor(e,t,i,n,r){this.from=e,this.length=t,this.top=i,this.height=n,this._content=r}get type(){return typeof this._content=="number"?at.Text:Array.isArray(this._content)?this._content:this._content.type}get to(){return this.from+this.length}get bottom(){return this.top+this.height}get widget(){return this._content instanceof $i?this._content.widget:null}get widgetLineBreaks(){return typeof this._content=="number"?this._content:0}join(e){let t=(Array.isArray(this._content)?this._content:[this]).concat(Array.isArray(e._content)?e._content:[e]);return new Tt(this.from,this.length+e.length,this.top,this.height+e.height,t)}}var we=function(e){return e[e.ByPos=0]="ByPos",e[e.ByHeight=1]="ByHeight",e[e.ByPosNoHeight=2]="ByPosNoHeight",e}(we||(we={})),oo=0.001;class Ze{constructor(e,t,i=2){this.length=e,this.height=t,this.flags=i}get outdated(){return(this.flags&2)>0}set outdated(e){this.flags=(e?2:0)|this.flags&-3}setHeight(e){if(this.height!=e){if(Math.abs(this.height-e)>oo)Bn=!0;this.height=e}}replace(e,t,i){return Ze.of(i)}decomposeLeft(e,t){t.push(this)}decomposeRight(e,t){t.push(this)}applyChanges(e,t,i,n){let r=this,s=i.doc;for(let o=n.length-1;o>=0;o--){let{fromA:a,toA:l,fromB:c,toB:h}=n[o],d=r.lineAt(a,we.ByPosNoHeight,i.setDoc(t),0,0),u=d.to>=l?d:r.lineAt(l,we.ByPosNoHeight,i,0,0);h+=u.to-l,l=u.to;while(o>0&&d.from<=n[o-1].toA)if(a=n[o-1].fromA,c=n[o-1].fromB,o--,a<d.from)d=r.lineAt(a,we.ByPosNoHeight,i,0,0);c+=d.from-a,a=d.from;let f=hc.build(i.setDoc(s),e,c,h);r=go(r,r.replace(a,l,f))}return r.updateHeight(i,0)}static empty(){return new pt(0,0,0)}static of(e){if(e.length==1)return e[0];let t=0,i=e.length,n=0,r=0;for(;;)if(t==i)if(n>r*2){let o=e[t-1];if(o.break)e.splice(--t,1,o.left,null,o.right);else e.splice(--t,1,o.left,o.right);i+=1+o.break,n-=o.size}else if(r>n*2){let o=e[i];if(o.break)e.splice(i,1,o.left,null,o.right);else e.splice(i,1,o.left,o.right);i+=2+o.break,r-=o.size}else break;else if(n<r){let o=e[t++];if(o)n+=o.size}else{let o=e[--i];if(o)r+=o.size}let s=!1;if(e[t-1]==null)s=!0,t--;else if(e[t]==null)s=!0,i++;return new Bg(Ze.of(e.slice(0,t)),s,Ze.of(e.slice(i)))}}function go(e,t){if(e==t)return e;if(e.constructor!=t.constructor)Bn=!0;return t}Ze.prototype.size=1;var Nx=le.replace({});class cc extends Ze{constructor(e,t,i){super(e,t);this.deco=i,this.spaceAbove=0}mainBlock(e,t){return new Tt(t,this.length,e+this.spaceAbove,this.height-this.spaceAbove,this.deco||0)}blockAt(e,t,i,n){return this.spaceAbove&&e<i+this.spaceAbove?new Tt(n,0,i,this.spaceAbove,Nx):this.mainBlock(i,n)}lineAt(e,t,i,n,r){let s=this.mainBlock(n,r);return this.spaceAbove?this.blockAt(0,i,n,r).join(s):s}forEachLine(e,t,i,n,r,s){if(e<=r+this.length&&t>=r)s(this.lineAt(0,we.ByPos,i,n,r))}setMeasuredHeight(e){let t=e.heights[e.index++];if(t<0)this.spaceAbove=-t,t=e.heights[e.index++];else this.spaceAbove=0;this.setHeight(t)}updateHeight(e,t=0,i=!1,n){if(n&&n.from<=t&&n.more)this.setMeasuredHeight(n);return this.outdated=!1,this}toString(){return`block(${this.length})`}}class pt extends cc{constructor(e,t,i){super(e,t,null);this.collapsed=0,this.widgetHeight=0,this.breaks=0,this.spaceAbove=i}mainBlock(e,t){return new Tt(t,this.length,e+this.spaceAbove,this.height-this.spaceAbove,this.breaks)}replace(e,t,i){let n=i[0];if(i.length==1&&(n instanceof pt||n instanceof je&&n.flags&4)&&Math.abs(this.length-n.length)<10){if(n instanceof je)n=new pt(n.length,this.height,this.spaceAbove);else n.height=this.height;if(!this.outdated)n.outdated=!1;return n}else return Ze.of(i)}updateHeight(e,t=0,i=!1,n){let r=!1;if(n&&n.from<=t&&n.more)this.setMeasuredHeight(n),r=n.hasGap(t,t+this.length);else if(i||this.outdated)r=!0;if(r)this.spaceAbove=0,this.setHeight(Math.max(this.widgetHeight,e.heightForLine(this.length-this.collapsed))+this.breaks*e.lineHeight);return this.outdated=!1,this}toString(){return`line(${this.length}${this.collapsed?-this.collapsed:""}${this.widgetHeight?":"+this.widgetHeight:""})`}}class je extends Ze{constructor(e){super(e,0)}heightMetrics(e,t){let i=e.doc.lineAt(t).number,n=e.doc.lineAt(t+this.length).number,r=n-i+1,s,o=0;if(e.lineWrapping){let a=Math.min(this.height,e.lineHeight*r);if(s=a/r,this.length>r+1)o=(this.height-a)/(this.length-r-1)}else s=this.height/r;return{firstLine:i,lastLine:n,perLine:s,perChar:o}}blockAt(e,t,i,n){let{firstLine:r,lastLine:s,perLine:o,perChar:a}=this.heightMetrics(t,n);if(t.lineWrapping){let l=n+(e<t.lineHeight?0:Math.round(Math.max(0,Math.min(1,(e-i)/this.height))*this.length)),c=t.doc.lineAt(l),h=o+c.length*a,d=Math.max(i,e-h/2);return new Tt(c.from,c.length,d,h,0)}else{let l=Math.max(0,Math.min(s-r,Math.floor((e-i)/o))),{from:c,length:h}=t.doc.line(r+l);return new Tt(c,h,i+o*l,o,0)}}lineAt(e,t,i,n,r){if(t==we.ByHeight)return this.blockAt(e,i,n,r);if(t==we.ByPosNoHeight){let{from:u,to:f}=i.doc.lineAt(e);return new Tt(u,f-u,0,0,0)}let{firstLine:s,perLine:o,perChar:a}=this.heightMetrics(i,r),l=i.doc.lineAt(e),c=o+l.length*a,h=l.number-s,d=n+o*h+a*(l.from-r-h);return new Tt(l.from,l.length,Math.max(n,Math.min(d,n+this.height-c)),c,0)}forEachLine(e,t,i,n,r,s){e=Math.max(e,r),t=Math.min(t,r+this.length);let{firstLine:o,perLine:a,perChar:l}=this.heightMetrics(i,r);for(let c=e,h=n;c<=t;){let d=i.doc.lineAt(c);if(c==e){let f=d.number-o;h+=a*f+l*(e-r-f)}let u=a+l*d.length;s(new Tt(d.from,d.length,h,u,0)),h+=u,c=d.to+1}}replace(e,t,i){let n=this.length-t;if(n>0){let r=i[i.length-1];if(r instanceof je)i[i.length-1]=new je(r.length+n);else i.push(null,new je(n-1))}if(e>0){let r=i[0];if(r instanceof je)i[0]=new je(e+r.length);else i.unshift(new je(e-1),null)}return Ze.of(i)}decomposeLeft(e,t){t.push(new je(e-1),null)}decomposeRight(e,t){t.push(null,new je(this.length-e-1))}updateHeight(e,t=0,i=!1,n){let r=t+this.length;if(n&&n.from<=t+this.length&&n.more){let s=[],o=Math.max(t,n.from),a=-1;if(n.from>t)s.push(new je(n.from-t-1).updateHeight(e,t));while(o<=r&&n.more){let c=e.doc.lineAt(o).length;if(s.length)s.push(null);let h=n.heights[n.index++],d=0;if(h<0)d=-h,h=n.heights[n.index++];if(a==-1)a=h;else if(Math.abs(h-a)>=oo)a=-2;let u=new pt(c,h,d);u.outdated=!1,s.push(u),o+=c+1}if(o<=r)s.push(null,new je(r-o).updateHeight(e,o));let l=Ze.of(s);if(a<0||Math.abs(l.height-this.height)>=oo||Math.abs(a-this.heightMetrics(e,t).perLine)>=oo)Bn=!0;return go(this,l)}else if(i||this.outdated)this.setHeight(e.heightForGap(t,t+this.length)),this.outdated=!1;return this}toString(){return`gap(${this.length})`}}class Bg extends Ze{constructor(e,t,i){super(e.length+(t?1:0)+i.length,e.height+i.height,(t?1:0)|(e.outdated||i.outdated?2:0));this.left=e,this.right=i,this.size=e.size+i.size}get break(){return this.flags&1}blockAt(e,t,i,n){let r=i+this.left.height;return e<r?this.left.blockAt(e,t,i,n):this.right.blockAt(e,t,r,n+this.left.length+this.break)}lineAt(e,t,i,n,r){let s=n+this.left.height,o=r+this.left.length+this.break,a=t==we.ByHeight?e<s:e<o,l=a?this.left.lineAt(e,t,i,n,r):this.right.lineAt(e,t,i,s,o);if(this.break||(a?l.to<o:l.from>o))return l;let c=t==we.ByPosNoHeight?we.ByPosNoHeight:we.ByPos;if(a)return l.join(this.right.lineAt(o,c,i,s,o));else return this.left.lineAt(o,c,i,n,r).join(l)}forEachLine(e,t,i,n,r,s){let o=n+this.left.height,a=r+this.left.length+this.break;if(this.break){if(e<a)this.left.forEachLine(e,t,i,n,r,s);if(t>=a)this.right.forEachLine(e,t,i,o,a,s)}else{let l=this.lineAt(a,we.ByPos,i,n,r);if(e<l.from)this.left.forEachLine(e,Math.min(t,l.from-1),i,n,r,s);if(l.to>=e&&l.from<=t)s(l);if(t>l.to)this.right.forEachLine(Math.max(e,l.to+1),t,i,o,a,s)}}replace(e,t,i){let n=this.left.length+this.break;if(t<n)return this.balanced(this.left.replace(e,t,i),this.right);if(e>this.left.length)return this.balanced(this.left,this.right.replace(e-n,t-n,i));let r=[];if(e>0)this.decomposeLeft(e,r);let s=r.length;for(let o of i)r.push(o);if(e>0)vp(r,s-1);if(t<this.length){let o=r.length;this.decomposeRight(t,r),vp(r,o)}return Ze.of(r)}decomposeLeft(e,t){let i=this.left.length;if(e<=i)return this.left.decomposeLeft(e,t);if(t.push(this.left),this.break){if(i++,e>=i)t.push(null)}if(e>i)this.right.decomposeLeft(e-i,t)}decomposeRight(e,t){let i=this.left.length,n=i+this.break;if(e>=n)return this.right.decomposeRight(e-n,t);if(e<i)this.left.decomposeRight(e,t);if(this.break&&e<n)t.push(null);t.push(this.right)}balanced(e,t){if(e.size>2*t.size||t.size>2*e.size)return Ze.of(this.break?[e,null,t]:[e,t]);return this.left=go(this.left,e),this.right=go(this.right,t),this.setHeight(e.height+t.height),this.outdated=e.outdated||t.outdated,this.size=e.size+t.size,this.length=e.length+this.break+t.length,this}updateHeight(e,t=0,i=!1,n){let{left:r,right:s}=this,o=t+r.length+this.break,a=null;if(n&&n.from<=t+r.length&&n.more)a=r=r.updateHeight(e,t,i,n);else r.updateHeight(e,t,i);if(n&&n.from<=o+s.length&&n.more)a=s=s.updateHeight(e,o,i,n);else s.updateHeight(e,o,i);if(a)return this.balanced(r,s);return this.height=this.left.height+this.right.height,this.outdated=!1,this}toString(){return this.left+(this.break?" ":"-")+this.right}}function vp(e,t){let i,n;if(e[t]==null&&(i=e[t-1])instanceof je&&(n=e[t+1])instanceof je)e.splice(t-1,3,new je(i.length+1+n.length))}var Vx=5;class hc{constructor(e,t){this.pos=e,this.oracle=t,this.nodes=[],this.lineStart=-1,this.lineEnd=-1,this.covering=null,this.writtenTo=e}get isCovered(){return this.covering&&this.nodes[this.nodes.length-1]==this.covering}span(e,t){if(this.lineStart>-1){let i=Math.min(t,this.lineEnd),n=this.nodes[this.nodes.length-1];if(n instanceof pt)n.length+=i-this.pos;else if(i>this.pos||!this.isCovered)this.nodes.push(new pt(i-this.pos,-1,0));if(this.writtenTo=i,t>i)this.nodes.push(null),this.writtenTo++,this.lineStart=-1}this.pos=t}point(e,t,i){if(e<t||i.heightRelevant){let n=i.widget?i.widget.estimatedHeight:0,r=i.widget?i.widget.lineBreaks:0;if(n<0)n=this.oracle.lineHeight;let s=t-e;if(i.block)this.addBlock(new cc(s,n,i));else if(s||r||n>=Vx)this.addLineDeco(n,r,s)}else if(t>e)this.span(e,t);if(this.lineEnd>-1&&this.lineEnd<this.pos)this.lineEnd=this.oracle.doc.lineAt(this.pos).to}enterLine(){if(this.lineStart>-1)return;let{from:e,to:t}=this.oracle.doc.lineAt(this.pos);if(this.lineStart=e,this.lineEnd=t,this.writtenTo<e){if(this.writtenTo<e-1||this.nodes[this.nodes.length-1]==null)this.nodes.push(this.blankContent(this.writtenTo,e-1));this.nodes.push(null)}if(this.pos>e)this.nodes.push(new pt(this.pos-e,-1,0));this.writtenTo=this.pos}blankContent(e,t){let i=new je(t-e);if(this.oracle.doc.lineAt(e).to==t)i.flags|=4;return i}ensureLine(){this.enterLine();let e=this.nodes.length?this.nodes[this.nodes.length-1]:null;if(e instanceof pt)return e;let t=new pt(0,-1,0);return this.nodes.push(t),t}addBlock(e){this.enterLine();let t=e.deco;if(t&&t.startSide>0&&!this.isCovered)this.ensureLine();if(this.nodes.push(e),this.writtenTo=this.pos=this.pos+e.length,t&&t.endSide>0)this.covering=e}addLineDeco(e,t,i){let n=this.ensureLine();n.length+=i,n.collapsed+=i,n.widgetHeight=Math.max(n.widgetHeight,e),n.breaks+=t,this.writtenTo=this.pos=this.pos+i}finish(e){let t=this.nodes.length==0?null:this.nodes[this.nodes.length-1];if(this.lineStart>-1&&!(t instanceof pt)&&!this.isCovered)this.nodes.push(new pt(0,-1,0));else if(this.writtenTo<this.pos||t==null)this.nodes.push(this.blankContent(this.writtenTo,this.pos));let i=e;for(let n of this.nodes){if(n instanceof pt)n.updateHeight(this.oracle,i);i+=n?n.length:1}return this.nodes}static build(e,t,i,n){let r=new hc(i,e);return se.spans(t,i,n,r,0),r.finish(i)}}function qx(e,t,i){let n=new Hg;return se.compare(e,t,i,n,0),n.changes}class Hg{constructor(){this.changes=[]}compareRange(){}comparePoint(e,t,i,n){if(e<t||i&&i.heightRelevant||n&&n.heightRelevant)Rn(e,t,this.changes,5)}}function Wx(e,t){let i=e.getBoundingClientRect(),n=e.ownerDocument,r=n.defaultView||window,s=Math.max(0,i.left),o=Math.min(r.innerWidth,i.right),a=Math.max(0,i.top),l=Math.min(r.innerHeight,i.bottom);for(let c=e.parentNode;c&&c!=n.body;)if(Be(c)){let h=window.getComputedStyle(c);if((c.scrollHeight>c.clientHeight||c.scrollWidth>c.clientWidth)&&h.overflow!="visible"){let d=c.getBoundingClientRect();s=Math.max(s,d.left),o=Math.min(o,d.right),a=Math.max(a,d.top),l=Math.min(c==e.parentNode?r.innerHeight:l,d.bottom)}c=h.position=="absolute"||h.position=="fixed"?c.offsetParent:c.parentNode}else if(c.nodeType==11)c=c.host;else break;return{left:s-i.left,right:Math.max(s,o)-i.left,top:a-(i.top+t),bottom:Math.max(a,l)-(i.top+t)}}function Gx(e){let t=e.getBoundingClientRect(),i=e.ownerDocument.defaultView||window;return t.left<i.innerWidth&&t.right>0&&t.top<i.innerHeight&&t.bottom>0}function jx(e,t){let i=e.getBoundingClientRect();return{left:0,right:i.right-i.left,top:t,bottom:i.bottom-(i.top+t)}}class ao{constructor(e,t,i,n){this.from=e,this.to=t,this.size=i,this.displaySize=n}static same(e,t){if(e.length!=t.length)return!1;for(let i=0;i<e.length;i++){let n=e[i],r=t[i];if(n.from!=r.from||n.to!=r.to||n.size!=r.size)return!1}return!0}draw(e,t){return le.replace({widget:new Ng(this.displaySize*(t?e.scaleY:e.scaleX),t)}).range(this.from,this.to)}}class Ng extends Ei{constructor(e,t){super();this.size=e,this.vertical=t}eq(e){return e.size==this.size&&e.vertical==this.vertical}toDOM(){let e=document.createElement("div");if(this.vertical)e.style.height=this.size+"px";else e.style.width=this.size+"px",e.style.height="2px",e.style.display="inline-block";return e}get estimatedHeight(){return this.vertical?this.size:-1}}class Kl{constructor(e,t){this.view=e,this.state=t,this.pixelViewport={left:0,right:window.innerWidth,top:0,bottom:0},this.inView=!0,this.paddingTop=0,this.paddingBottom=0,this.contentDOMWidth=0,this.contentDOMHeight=0,this.editorHeight=0,this.editorWidth=0,this.scaleX=1,this.scaleY=1,this.scrollOffset=0,this.scrolledToBottom=!1,this.scrollAnchorPos=0,this.scrollAnchorHeight=-1,this.scaler=Ul,this.scrollTarget=null,this.printing=!1,this.mustMeasureContent=!0,this.defaultTextDirection=Le.LTR,this.visibleRanges=[],this.mustEnforceCursorAssoc=!1;let i=t.facet(oc).some((n)=>typeof n!="function"&&n.class=="cm-lineWrapping");this.heightOracle=new Dg(i),this.stateDeco=yp(t),this.heightMap=Ze.empty().applyChanges(this.stateDeco,he.empty,this.heightOracle.setDoc(t.doc),[new yt(0,0,0,t.doc.length)]);for(let n=0;n<2;n++)if(this.viewport=this.getViewport(0,null),!this.updateForViewport())break;this.updateViewportLines(),this.lineGaps=this.ensureLineGaps([]),this.lineGapDeco=le.set(this.lineGaps.map((n)=>n.draw(this,i))),this.scrollParent=e.scrollDOM,this.computeVisibleRanges()}updateForViewport(){let e=[this.viewport],{main:t}=this.state.selection;for(let i=0;i<=1;i++){let n=i?t.head:t.anchor;if(!e.some(({from:r,to:s})=>n>=r&&n<=s)){let{from:r,to:s}=this.lineBlockAt(n);e.push(new Tr(r,s))}}return this.viewports=e.sort((i,n)=>i.from-n.from),this.updateScaler()}updateScaler(){let e=this.scaler;return this.scaler=this.heightMap.height<=7000000?Ul:mo.get(this.heightOracle,this.heightMap,this.viewports),e.eq(this.scaler)?0:2}updateViewportLines(){this.viewportLines=[],this.heightMap.forEachLine(this.viewport.from,this.viewport.to,this.heightOracle.setDoc(this.state.doc),0,0,(e)=>{this.viewportLines.push(Or(e,this.scaler))})}update(e,t=null){this.state=e.state;let i=this.stateDeco;this.stateDeco=yp(this.state);let n=e.changedRanges,r=yt.extendWithRanges(n,qx(i,this.stateDeco,e?e.changes:Fe.empty(this.state.doc.length))),s=this.heightMap.height,o=this.scrolledToBottom?null:this.scrollAnchorAt(this.scrollOffset);if(bp(),this.heightMap=this.heightMap.applyChanges(this.stateDeco,e.startState.doc,this.heightOracle.setDoc(this.state.doc),r),this.heightMap.height!=s||Bn)e.flags|=2;if(o)this.scrollAnchorPos=e.changes.mapPos(o.from,-1),this.scrollAnchorHeight=o.top;else this.scrollAnchorPos=-1,this.scrollAnchorHeight=s;let a=r.length?this.mapViewport(this.viewport,e.changes):this.viewport;if(t&&(t.range.head<a.from||t.range.head>a.to)||!this.viewportIsAppropriate(a))a=this.getViewport(0,t);let l=a.from!=this.viewport.from||a.to!=this.viewport.to;if(this.viewport=a,e.flags|=this.updateForViewport(),l||!e.changes.empty||e.flags&2)this.updateViewportLines();if(this.lineGaps.length||this.viewport.to-this.viewport.from>4000)this.updateLineGaps(this.ensureLineGaps(this.mapLineGaps(this.lineGaps,e.changes)));if(e.flags|=this.computeVisibleRanges(e.changes),t)this.scrollTarget=t;if(!this.mustEnforceCursorAssoc&&(e.selectionSet||e.focusChanged)&&e.view.lineWrapping&&e.state.selection.main.empty&&e.state.selection.main.assoc&&!e.state.facet(Z1))this.mustEnforceCursorAssoc=!0}measure(){let{view:e}=this,t=e.contentDOM,i=window.getComputedStyle(t),n=this.heightOracle,r=i.whiteSpace;this.defaultTextDirection=i.direction=="rtl"?Le.RTL:Le.LTR;let s=this.heightOracle.mustRefreshForWrapping(r)||this.mustMeasureContent==="refresh",o=t.getBoundingClientRect(),a=s||this.mustMeasureContent||this.contentDOMHeight!=o.height;this.contentDOMHeight=o.height,this.mustMeasureContent=!1;let l=0,c=0;if(o.width&&o.height){let{scaleX:R,scaleY:L}=_p(t,o);if(R>0.005&&Math.abs(this.scaleX-R)>0.005||L>0.005&&Math.abs(this.scaleY-L)>0.005)this.scaleX=R,this.scaleY=L,l|=16,s=a=!0}let h=(parseInt(i.paddingTop)||0)*this.scaleY,d=(parseInt(i.paddingBottom)||0)*this.scaleY;if(this.paddingTop!=h||this.paddingBottom!=d)this.paddingTop=h,this.paddingBottom=d,l|=18;if(this.editorWidth!=e.scrollDOM.clientWidth){if(n.lineWrapping)a=!0;this.editorWidth=e.scrollDOM.clientWidth,l|=16}let u=zp(this.view.contentDOM,!1).y;if(u!=this.scrollParent)this.scrollParent=u,this.scrollAnchorHeight=-1,this.scrollOffset=0;let f=this.getScrollOffset();if(this.scrollOffset!=f)this.scrollAnchorHeight=-1,this.scrollOffset=f;this.scrolledToBottom=Np(this.scrollParent||e.win);let m=(this.printing?jx:Wx)(t,this.paddingTop),b=m.top-this.pixelViewport.top,v=m.bottom-this.pixelViewport.bottom;this.pixelViewport=m;let y=this.pixelViewport.bottom>this.pixelViewport.top&&this.pixelViewport.right>this.pixelViewport.left;if(y!=this.inView){if(this.inView=y,y)a=!0}if(!this.inView&&!this.scrollTarget&&!Gx(e.dom))return 0;let x=o.width,S=this.contentDOMWidth;if(S!=x||this.editorHeight!=e.scrollDOM.clientHeight)this.contentDOMWidth=o.width,this.editorHeight=e.scrollDOM.clientHeight,l|=16;if(a){let R=e.docView.measureVisibleLineHeights(this.viewport);if(n.mustRefreshForHeights(R))s=!0;if(s||n.lineWrapping&&Math.abs(x-S)>n.charWidth){let{lineHeight:L,charWidth:A,textHeight:V}=e.docView.measureTextSize();if(s=L>0&&n.refresh(r,L,A,V,Math.max(5,x/A),R),s)e.docView.minWidth=0,l|=16}if(b>0&&v>0)c=Math.max(b,v);else if(b<0&&v<0)c=Math.min(b,v);bp();for(let L of this.viewports){let A=L.from==this.viewport.from?R:e.docView.measureVisibleLineHeights(L),V=this.lineGaps.length&&this.heightOracle.lineWrapping?this.lineGaps:null;this.heightMap=(s?Ze.empty().applyChanges(this.stateDeco,he.empty,this.heightOracle,[new yt(0,0,0,e.state.doc.length)]):this.heightMap).updateHeight(n,0,s,new Pg(L.from,A,V))}if(Bn)l|=2}let I=!this.viewportIsAppropriate(this.viewport,c)||this.scrollTarget&&(this.scrollTarget.range.head<this.viewport.from||this.scrollTarget.range.head>this.viewport.to);if(I){if(l&2)l|=this.updateScaler();this.viewport=this.getViewport(c,this.scrollTarget),l|=this.updateForViewport()}if(l&2||I)this.updateViewportLines();if(this.lineGaps.length||this.viewport.to-this.viewport.from>4000)this.updateLineGaps(this.ensureLineGaps(s?[]:this.lineGaps,e));if(l|=this.computeVisibleRanges(),this.mustEnforceCursorAssoc&&this.view.hasFocus)this.mustEnforceCursorAssoc=!1,e.docView.enforceCursorAssoc();return l}setMustMeasure(){if(!this.mustMeasureContent)this.mustMeasureContent=!0}get visibleTop(){return this.scaler.fromDOM(this.pixelViewport.top)}get visibleBottom(){return this.scaler.fromDOM(this.pixelViewport.bottom)}getViewport(e,t){let i=0.5-Math.max(-0.5,Math.min(0.5,e/1000/2)),n=this.heightMap,r=this.heightOracle,{visibleTop:s,visibleBottom:o}=this,a=new Tr(n.lineAt(s-i*1000,we.ByHeight,r,0,0).from,n.lineAt(o+(1-i)*1000,we.ByHeight,r,0,0).to);if(t){let{head:l}=t.range;if(l<a.from||l>a.to){let c=Math.min(this.editorHeight,this.pixelViewport.bottom-this.pixelViewport.top),h=n.lineAt(l,we.ByPos,r,0,0),d;if(t.y=="center")d=(h.top+h.bottom)/2-c/2;else if(t.y=="start"||t.y=="nearest"&&l<a.from)d=h.top;else d=h.bottom-c;a=new Tr(n.lineAt(d-500,we.ByHeight,r,0,0).from,n.lineAt(d+c+500,we.ByHeight,r,0,0).to)}}return a}mapViewport(e,t){let i=t.mapPos(e.from,-1),n=t.mapPos(e.to,1);return new Tr(this.heightMap.lineAt(i,we.ByPos,this.heightOracle,0,0).from,this.heightMap.lineAt(n,we.ByPos,this.heightOracle,0,0).to)}viewportIsAppropriate({from:e,to:t},i=0){if(!this.inView)return!0;let{top:n}=this.heightMap.lineAt(e,we.ByPos,this.heightOracle,0,0),{bottom:r}=this.heightMap.lineAt(t,we.ByPos,this.heightOracle,0,0),{visibleTop:s,visibleBottom:o}=this;return(e==0||n<=s-Math.max(10,Math.min(-i,250)))&&(t==this.state.doc.length||r>=o+Math.max(10,Math.min(i,250)))&&(n>s-2000&&r<o+2000)}mapLineGaps(e,t){if(!e.length||t.empty)return e;let i=[];for(let n of e)if(!t.touchesRange(n.from,n.to))i.push(new ao(t.mapPos(n.from),t.mapPos(n.to),n.size,n.displaySize));return i}ensureLineGaps(e,t){let i=this.heightOracle.lineWrapping,n=i?1e4:2000,r=n>>1,s=n<<1;if(this.defaultTextDirection!=Le.LTR&&!i)return[];let o=[],a=(c,h,d,u)=>{if(h-c<r)return;let f=this.state.selection.main,m=[f.from];if(!f.empty)m.push(f.to);for(let v of m)if(v>c&&v<h){a(c,v-10,d,u),a(v+10,h,d,u);return}let b=Kx(e,(v)=>v.from>=d.from&&v.to<=d.to&&Math.abs(v.from-c)<r&&Math.abs(v.to-h)<r&&!m.some((y)=>v.from<y&&v.to>y));if(!b){if(h<d.to&&t&&i&&t.visibleRanges.some((x)=>x.from<=h&&x.to>=h)){let x=t.moveToLineBoundary(G.cursor(h),!1,!0).head;if(x>c)h=x}let v=this.gapSize(d,c,h,u),y=i||v<2000000?v:2000000;b=new ao(c,h,v,y)}o.push(b)},l=(c)=>{if(c.length<s||c.type!=at.Text)return;let h=$x(c.from,c.to,this.stateDeco);if(h.total<s)return;let d=this.scrollTarget?this.scrollTarget.range.head:null,u,f;if(i){let m=n/this.heightOracle.lineLength*this.heightOracle.lineHeight,b,v;if(d!=null){let y=to(h,d),x=((this.visibleBottom-this.visibleTop)/2+m)/c.height;b=y-x,v=y+x}else b=(this.visibleTop-c.top-m)/c.height,v=(this.visibleBottom-c.top+m)/c.height;u=eo(h,b),f=eo(h,v)}else{let m=h.total*this.heightOracle.charWidth,b=n*this.heightOracle.charWidth,v=0;if(m>2000000){for(let R of e)if(R.from>=c.from&&R.from<c.to&&R.size!=R.displaySize&&R.from*this.heightOracle.charWidth+v<this.pixelViewport.left)v=R.size-R.displaySize}let y=this.pixelViewport.left+v,x=this.pixelViewport.right+v,S,I;if(d!=null){let R=to(h,d),L=((x-y)/2+b)/m;S=R-L,I=R+L}else S=(y-b)/m,I=(x+b)/m;u=eo(h,S),f=eo(h,I)}if(u>c.from)a(c.from,u,c,h);if(f<c.to)a(f,c.to,c,h)};for(let c of this.viewportLines)if(Array.isArray(c.type))c.type.forEach(l);else l(c);return o}gapSize(e,t,i,n){let r=to(n,i)-to(n,t);if(this.heightOracle.lineWrapping)return e.height*r;else return n.total*this.heightOracle.charWidth*r}updateLineGaps(e){if(!ao.same(e,this.lineGaps))this.lineGaps=e,this.lineGapDeco=le.set(e.map((t)=>t.draw(this,this.heightOracle.lineWrapping)))}computeVisibleRanges(e){let t=this.stateDeco;if(this.lineGaps.length)t=t.concat(this.lineGapDeco);let i=[];se.spans(t,this.viewport.from,this.viewport.to,{span(r,s){i.push({from:r,to:s})},point(){}},20);let n=0;if(i.length!=this.visibleRanges.length)n=12;else for(let r=0;r<i.length&&!(n&8);r++){let s=this.visibleRanges[r],o=i[r];if(s.from!=o.from||s.to!=o.to){if(n|=4,!(e&&e.mapPos(s.from,-1)==o.from&&e.mapPos(s.to,1)==o.to))n|=8}}return this.visibleRanges=i,n}lineBlockAt(e){return e>=this.viewport.from&&e<=this.viewport.to&&this.viewportLines.find((t)=>t.from<=e&&t.to>=e)||Or(this.heightMap.lineAt(e,we.ByPos,this.heightOracle,0,0),this.scaler)}lineBlockAtHeight(e){return e>=this.viewportLines[0].top&&e<=this.viewportLines[this.viewportLines.length-1].bottom&&this.viewportLines.find((t)=>t.top<=e&&t.bottom>=e)||Or(this.heightMap.lineAt(this.scaler.fromDOM(e),we.ByHeight,this.heightOracle,0,0),this.scaler)}getScrollOffset(){return this.scrollParent==this.view.scrollDOM?this.scrollParent.scrollTop*this.scaleY:(this.scrollParent?this.scrollParent.getBoundingClientRect().top:0)-this.view.contentDOM.getBoundingClientRect().top}scrollAnchorAt(e){let t=this.lineBlockAtHeight(e+12-this.paddingTop);return t.from>=this.viewport.from||this.viewportLines[0].top-e>200?t:this.viewportLines[0]}elementAtHeight(e){return Or(this.heightMap.blockAt(this.scaler.fromDOM(e),this.heightOracle,0,0),this.scaler)}get docHeight(){return this.scaler.toDOM(this.heightMap.height)}get contentHeight(){return this.docHeight+this.paddingTop+this.paddingBottom}}class Tr{constructor(e,t){this.from=e,this.to=t}}function $x(e,t,i){let n=[],r=e,s=0;if(se.spans(i,e,t,{span(){},point(o,a){if(o>r)n.push({from:r,to:o}),s+=o-r;r=a}},20),r<t)n.push({from:r,to:t}),s+=t-r;return{total:s,ranges:n}}function eo({total:e,ranges:t},i){if(i<=0)return t[0].from;if(i>=1)return t[t.length-1].to;let n=Math.floor(e*i);for(let r=0;;r++){let{from:s,to:o}=t[r],a=o-s;if(n<=a)return s+n;n-=a}}function to(e,t){let i=0;for(let{from:n,to:r}of e.ranges){if(t<=r){i+=t-n;break}i+=r-n}return i/e.total}function Kx(e,t){for(let i of e)if(t(i))return i;return}var Ul={toDOM(e){return e},fromDOM(e){return e},scale:1,eq(e){return e==this}};function yp(e){let t=e.facet(yo).filter((n)=>typeof n!="function"),i=e.facet(ac).filter((n)=>typeof n!="function");if(i.length)t.push(se.join(i));return t}class mo{constructor(e,t){this.scale=e,this.viewports=t}static get(e,t,i){let n=0,r=0,s=0,o=i.map(({from:l,to:c})=>{let h=t.lineAt(l,we.ByPos,e,0,0).top,d=t.lineAt(c,we.ByPos,e,0,0).bottom;return n+=d-h,{from:l,to:c,top:h,bottom:d,domTop:0,domBottom:0}});if(t.height-n<10)return Ul;let a=(7000000-n)/(t.height-n);for(let l of o)l.domTop=s+(l.top-r)*a,s=l.domBottom=l.domTop+(l.bottom-l.top),r=l.bottom;return new mo(a,o)}toDOM(e){for(let t=0,i=0,n=0;;t++){let r=t<this.viewports.length?this.viewports[t]:null;if(!r||e<r.top)return n+(e-i)*this.scale;if(e<=r.bottom)return r.domTop+(e-r.top);i=r.bottom,n=r.domBottom}}fromDOM(e){for(let t=0,i=0,n=0;;t++){let r=t<this.viewports.length?this.viewports[t]:null;if(!r||e<r.domTop)return i+(e-n)/this.scale;if(e<=r.domBottom)return r.top+(e-r.domTop);i=r.bottom,n=r.domBottom}}eq(e){if(!(e instanceof mo))return!1;return this.scale==e.scale&&this.viewports.length==e.viewports.length&&this.viewports.every((t,i)=>t.from==e.viewports[i].from&&t.to==e.viewports[i].to)}}function Or(e,t){if(t.scale==1)return e;let i=t.toDOM(e.top),n=t.toDOM(e.bottom);return new Tt(e.from,e.length,i,n-i,Array.isArray(e._content)?e._content.map((r)=>Or(r,t)):e._content)}var io=Z.define({combine:(e)=>e.join(" ")}),Yl=Z.define({combine:(e)=>e.indexOf(!0)>-1}),Ql=At.newName(),Vg=At.newName(),qg=At.newName(),Wg={"&light":"."+Vg,"&dark":"."+qg};function Xl(e,t,i){return new At(t,{finish(n){return/&/.test(n)?n.replace(/&\w*/,(r)=>{if(r=="&")return e;if(!i||!i[r])throw RangeError(`Unsupported selector: ${r}`);return i[r]}):e+" "+n}})}var Ux=Xl("."+Ql,{"&":{position:"relative !important",boxSizing:"border-box","&.cm-focused":{outline:"1px dotted #212121"},display:"flex !important",flexDirection:"column"},".cm-scroller":{display:"flex !important",alignItems:"flex-start !important",fontFamily:"monospace",lineHeight:1.4,height:"100%",overflowX:"auto",position:"relative",zIndex:0,overflowAnchor:"none","--scroll-offset":"","& > *":{transform:"translateY(var(--scroll-offset))"}},".cm-content":{margin:0,flexGrow:2,flexShrink:0,display:"block",whiteSpace:"pre",wordWrap:"normal",boxSizing:"border-box",minHeight:"100%",padding:"4px 0",outline:"none","&[contenteditable=true]":{WebkitUserModify:"read-write-plaintext-only"}},".cm-lineWrapping":{whiteSpace_fallback:"pre-wrap",whiteSpace:"break-spaces",wordBreak:"break-word",overflowWrap:"anywhere",flexShrink:1},"&light .cm-content":{caretColor:"black"},"&dark .cm-content":{caretColor:"white"},".cm-line":{display:"block",padding:"0 2px 0 6px"},".cm-wrapper-partial-top":{borderTopWidth:"0 !important",paddingTop:"0 !important"},".cm-layer":{userSelect:"none",position:"absolute",left:0,top:0,contain:"size style","& > *":{position:"absolute"}},"&light .cm-selectionBackground":{background:"#d9d9d9"},"&dark .cm-selectionBackground":{background:"#222"},"&light.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":{background:"#d7d4f0"},"&dark.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":{background:"#233"},".cm-cursorLayer":{pointerEvents:"none"},"&.cm-focused > .cm-scroller > .cm-cursorLayer":{animation:"steps(1) cm-blink 1.2s infinite"},"@keyframes cm-blink":{"0%":{},"50%":{opacity:0},"100%":{}},"@keyframes cm-blink2":{"0%":{},"50%":{opacity:0},"100%":{}},".cm-cursor, .cm-dropCursor":{borderLeft:"1.2px solid black",marginLeft:"-0.6px",pointerEvents:"none"},".cm-cursor":{display:"none"},"&dark .cm-cursor":{borderLeftColor:"#ddd"},".cm-selectionHandle":{backgroundColor:"currentColor",width:"1.5px",display:"none"},".cm-selectionHandle-start::before, .cm-selectionHandle-end::before":{content:'""',backgroundColor:"inherit",borderRadius:"50%",width:"8px",height:"8px",position:"absolute",left:"-3.25px"},".cm-selectionHandle-start::before":{top:"-8px"},".cm-selectionHandle-end::before":{bottom:"-8px"},".cm-dropCursor":{position:"absolute"},"&.cm-focused > .cm-scroller > .cm-cursorLayer .cm-cursor":{display:"block"},"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionHandle":{display:"block"},".cm-iso":{unicodeBidi:"isolate"},".cm-announced":{position:"fixed",top:"-10000px"},"@media print":{".cm-announced":{display:"none"}},"&light .cm-activeLine":{backgroundColor:"#cceeff44"},"&dark .cm-activeLine":{backgroundColor:"#99eeff33"},"&light .cm-specialChar":{color:"red"},"&dark .cm-specialChar":{color:"#f78"},".cm-gutters":{flexShrink:0,display:"flex",height:"100%",boxSizing:"border-box",zIndex:200},".cm-gutters-before":{insetInlineStart:0},".cm-gutters-after":{insetInlineEnd:0},"&light .cm-gutters":{backgroundColor:"#f5f5f5",color:"#6c6c6c",border:"0px solid #ddd","&.cm-gutters-before":{borderRightWidth:"1px"},"&.cm-gutters-after":{borderLeftWidth:"1px"}},"&dark .cm-gutters":{backgroundColor:"#333338",color:"#ccc"},".cm-gutter":{display:"flex !important",flexDirection:"column",flexShrink:0,boxSizing:"border-box",minHeight:"100%",overflow:"hidden"},".cm-gutterElement":{boxSizing:"border-box"},".cm-lineNumbers .cm-gutterElement":{padding:"0 3px 0 5px",minWidth:"20px",textAlign:"right",whiteSpace:"nowrap"},"&light .cm-activeLineGutter":{backgroundColor:"#e2f2ff"},"&dark .cm-activeLineGutter":{backgroundColor:"#222227"},".cm-panels":{boxSizing:"border-box",position:"sticky",left:0,right:0,zIndex:300},"&light .cm-panels":{backgroundColor:"#f5f5f5",color:"black"},".cm-panels-top":{top:"0"},".cm-panels-bottom":{bottom:"0"},"&light .cm-panels-top":{borderBottom:"1px solid #ddd"},"&light .cm-panels-bottom":{borderTop:"1px solid #ddd"},"&dark .cm-panels":{backgroundColor:"#333338",color:"white"},".cm-dialog":{padding:"2px 19px 4px 6px",position:"relative","& label":{fontSize:"80%"}},".cm-dialog-close":{position:"absolute",top:"3px",right:"4px",backgroundColor:"inherit",border:"none",font:"inherit",fontSize:"14px",padding:"0"},".cm-tab":{display:"inline-block",overflow:"hidden",verticalAlign:"bottom"},".cm-widgetBuffer":{verticalAlign:"baseline",height:"1em",width:0,display:"inline"},".cm-placeholder":{color:"#888",display:"inline-block",verticalAlign:"top",userSelect:"none"},".cm-highlightSpace":{background:"radial-gradient(circle at 50% 55%, #aaa 20%, transparent 0) no-repeat",backgroundSize:".4em",backgroundPosition:"calc(min(50%, 0px)) center"},".cm-highlightTab":{backgroundImage:`url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="20"><path stroke="%23888" stroke-width="1" fill="none" d="M1 10H196L190 5M190 15L196 10M197 4L197 16"/></svg>')`,backgroundSize:"auto 100%",backgroundPosition:"right 90%",backgroundRepeat:"no-repeat"},".cm-trailingSpace":{backgroundColor:"#ff332255"},".cm-button":{verticalAlign:"middle",color:"inherit",fontSize:"70%",padding:".2em 1em",borderRadius:"1px"},"&light .cm-button":{backgroundImage:"linear-gradient(#eff1f5, #d9d9df)",border:"1px solid #888","&:active":{backgroundImage:"linear-gradient(#b4b4b4, #d0d3d6)"}},"&dark .cm-button":{backgroundImage:"linear-gradient(#393939, #111)",border:"1px solid #888","&:active":{backgroundImage:"linear-gradient(#111, #333)"}},".cm-textfield":{verticalAlign:"middle",color:"inherit",fontSize:"70%",border:"1px solid silver",padding:".2em .5em"},"&light .cm-textfield":{backgroundColor:"white"},"&dark .cm-textfield":{border:"1px solid #555",backgroundColor:"inherit"}},Wg),Yx={childList:!0,characterData:!0,subtree:!0,attributes:!0,characterDataOldValue:!0},Tl=Y.ie&&Y.ie_version<=11;class Gg{constructor(e){if(this.view=e,this.active=!1,this.editContext=null,this.selectionRange=new Dp,this.selectionChanged=!1,this.delayedFlush=-1,this.resizeTimeout=-1,this.queue=[],this.delayedAndroidKey=null,this.flushingAndroidKey=-1,this.lastChange=0,this.scrollTargets=[],this.intersection=null,this.resizeScroll=null,this.intersecting=!1,this.gapIntersection=null,this.gaps=[],this.printQuery=null,this.parentCheck=-1,this.dom=e.contentDOM,this.observer=new MutationObserver((t)=>{for(let i of t)this.queue.push(i);if((Y.ie&&Y.ie_version<=11||Y.ios&&e.composing)&&t.some((i)=>i.type=="childList"&&i.removedNodes.length||i.type=="characterData"&&i.oldValue.length>i.target.nodeValue.length))this.flushSoon();else if(Y.ios&&t.some((i)=>i.type=="childList"&&Array.prototype.some.call(i.addedNodes,Fn)))this.flushSoon();else this.flush()}),window.EditContext&&Y.android&&e.constructor.EDIT_CONTEXT!==!1&&!(Y.chrome&&Y.chrome_version<126)){if(this.editContext=new jg(e),e.state.facet(ci))e.contentDOM.editContext=this.editContext.editContext}if(Tl)this.onCharData=(t)=>{this.queue.push({target:t.target,type:"characterData",oldValue:t.prevValue}),this.flushSoon()};if(this.onSelectionChange=this.onSelectionChange.bind(this),this.onResize=this.onResize.bind(this),this.onPrint=this.onPrint.bind(this),this.onScroll=this.onScroll.bind(this),this.onScrollEnd=this.onScrollEnd.bind(this),window.matchMedia)this.printQuery=window.matchMedia("print");if(typeof ResizeObserver=="function")this.resizeScroll=new ResizeObserver(()=>{var t;if(((t=this.view.docView)===null||t===void 0?void 0:t.lastUpdate)<Date.now()-75)this.onResize()}),this.resizeScroll.observe(e.scrollDOM);if(this.addWindowListeners(this.win=e.win),this.start(),typeof IntersectionObserver=="function")this.intersection=new IntersectionObserver((t)=>{if(this.parentCheck<0)this.parentCheck=setTimeout(this.listenForScroll.bind(this),1000);if(t.length>0&&t[t.length-1].intersectionRatio>0!=this.intersecting){if(this.intersecting=!this.intersecting,this.intersecting!=this.view.inView)this.onScrollChanged(document.createEvent("Event"))}},{threshold:[0,0.001]}),this.intersection.observe(this.dom),this.gapIntersection=new IntersectionObserver((t)=>{if(t.length>0&&t[t.length-1].intersectionRatio>0)this.onScrollChanged(document.createEvent("Event"))},{});this.listenForScroll(),this.readSelectionRange()}onScrollChanged(e){if(this.view.inputState.runHandlers("scroll",e),this.intersecting)this.view.measure()}onScroll(e){if(this.intersecting)this.flush(this.pendingRecords().length>0);if(this.editContext)this.view.requestMeasure(this.editContext.measureReq);this.onScrollChanged(e)}onScrollEnd(e){if(Y.ios)this.view.inputState.clearContentOffset()}onResize(){if(this.resizeTimeout<0)this.resizeTimeout=setTimeout(()=>{this.resizeTimeout=-1,this.view.requestMeasure()},50)}onPrint(e){if((e.type=="change"||!e.type)&&!e.matches)return;this.view.viewState.printing=!0,this.view.measure(),setTimeout(()=>{this.view.viewState.printing=!1,this.view.requestMeasure()},500)}updateGaps(e){if(this.gapIntersection&&(e.length!=this.gaps.length||this.gaps.some((t,i)=>t!=e[i]))){this.gapIntersection.disconnect();for(let t of e)this.gapIntersection.observe(t);this.gaps=e}}onSelectionChange(e){let t=this.selectionChanged;if(!this.readSelectionRange()||this.delayedAndroidKey)return;let{view:i}=this,n=this.selectionRange;if(i.state.facet(ci)?i.root.activeElement!=this.dom:!Fr(this.dom,n))return;let r=n.anchorNode&&i.docView.tile.nearest(n.anchorNode);if(r&&r.isWidget()&&r.widget.ignoreEvent(e)){if(!t)this.selectionChanged=!1;return}if((Y.ie&&Y.ie_version<=11||Y.android&&Y.chrome)&&!i.state.selection.main.empty&&n.focusNode&&Ir(n.focusNode,n.focusOffset,n.anchorNode,n.anchorOffset))this.flushSoon();else this.flush(!1)}readSelectionRange(){let{view:e}=this,t=e.dom.isConnected?Br(e.root):null;if(!t)return!1;let i=Y.safari&&e.root.nodeType==11&&e.root.activeElement==this.dom&&Qx(this.view,t)||t;if(!i||this.selectionRange.eq(i))return!1;let n=Fr(this.dom,i);if(n&&!this.selectionChanged&&e.inputState.lastFocusTime>Date.now()-200&&e.inputState.lastTouchTime<Date.now()-300&&q1(this.dom,i)&&this.view.updateState==0)return this.view.inputState.lastFocusTime=0,e.docView.updateSelection(),!1;if(this.selectionRange.setRange(i),n)this.selectionChanged=!0;return!0}setSelectionRange(e,t){this.selectionRange.set(e.node,e.offset,t.node,t.offset),this.selectionChanged=!1}clearSelectionRange(){this.selectionRange.set(null,0,null,0)}listenForScroll(){this.parentCheck=-1;let e=0,t=null;for(let i=this.dom;i;)if(Be(i)){if(!t&&e<this.scrollTargets.length&&this.scrollTargets[e]==i)e++;else if(!t)t=this.scrollTargets.slice(0,e);if(t)t.push(i);i=i.assignedSlot||i.parentNode}else if(i.nodeType==11)i=i.host;else break;if(e<this.scrollTargets.length&&!t)t=this.scrollTargets.slice(0,e);if(t){for(let i of this.scrollTargets)i.removeEventListener("scroll",this.onScroll),i.removeEventListener("scrollend",this.onScrollEnd);for(let i of this.scrollTargets=t)i.addEventListener("scroll",this.onScroll),i.addEventListener("scrollend",this.onScrollEnd)}}ignore(e){if(!this.active)return e();try{return this.stop(),e()}finally{this.start(),this.clear()}}start(){if(this.active)return;if(this.observer.observe(this.dom,Yx),Tl)this.dom.addEventListener("DOMCharacterDataModified",this.onCharData);this.active=!0}stop(){if(!this.active)return;if(this.active=!1,this.observer.disconnect(),Tl)this.dom.removeEventListener("DOMCharacterDataModified",this.onCharData)}clear(){this.processRecords(),this.queue.length=0,this.selectionChanged=!1}delayAndroidKey(e,t){var i;if(!this.delayedAndroidKey){let n=()=>{let r=this.delayedAndroidKey;if(r){if(this.clearDelayedAndroidKey(),this.view.inputState.lastKeyCode=r.keyCode,this.view.inputState.lastKeyTime=Date.now(),!this.flush()&&r.force)In(this.dom,r.key,r.keyCode)}};this.flushingAndroidKey=this.view.win.requestAnimationFrame(n)}if(!this.delayedAndroidKey||e=="Enter")this.delayedAndroidKey={key:e,keyCode:t,force:this.lastChange<Date.now()-50||!!((i=this.delayedAndroidKey)===null||i===void 0?void 0:i.force)}}clearDelayedAndroidKey(){this.win.cancelAnimationFrame(this.flushingAndroidKey),this.delayedAndroidKey=null,this.flushingAndroidKey=-1}flushSoon(){if(this.delayedFlush<0)this.delayedFlush=this.view.win.requestAnimationFrame(()=>{this.delayedFlush=-1,this.flush()})}clearDelayedFlush(){if(this.delayedFlush>=0)this.view.win.cancelAnimationFrame(this.delayedFlush),this.delayedFlush=-1}forceFlush(){this.clearDelayedFlush(),this.flush()}pendingRecords(){for(let e of this.observer.takeRecords())this.queue.push(e);return this.queue}processRecords(){let e=this.pendingRecords();if(e.length)this.queue=[],this.view.viewState.setMustMeasure();let t=-1,i=-1,n=!1;for(let r of e){let s=this.readMutation(r);if(!s)continue;if(s.typeOver)n=!0;if(t==-1)({from:t,to:i}=s);else t=Math.min(s.from,t),i=Math.max(s.to,i)}return{from:t,to:i,typeOver:n}}readChange(){let{from:e,to:t,typeOver:i}=this.processRecords(),n=this.selectionChanged&&Fr(this.dom,this.selectionRange);if(e<0&&!n)return null;if(e>-1)this.lastChange=Date.now();this.view.inputState.lastFocusTime=0,this.selectionChanged=!1;let r=new kg(this.view,e,t,i);return this.view.docView.domChanged={newSel:r.newSel?r.newSel.main:null},r}flush(e=!0){if(this.delayedFlush>=0||this.delayedAndroidKey)return!1;if(e)this.readSelectionRange();let t=this.selectionChanged,i=this.readChange();if(!i)return this.view.requestMeasure(),!1;let n=this.view.state;if(Y.android&&Y.chrome&&!i.domChanged&&i.newSel&&(i.newSel.main.from==n.selection.main.from||i.newSel.main.to==n.selection.main.to))this.view.inputState.scheduleAndroidSelectionEnd();let r=Sg(this.view,i);if(this.view.state==n&&(i.domChanged||t))this.view.update([]);return r}readMutation(e){let t=this.view.docView.tile.nearest(e.target);if(!t||t.isWidget())return null;if(t.markDirty(e.type=="attributes"),e.type=="childList"){let i=xp(t,e.previousSibling||e.target.previousSibling,-1),n=xp(t,e.nextSibling||e.target.nextSibling,1);return{from:i?t.posAfter(i):t.posAtStart,to:n?t.posBefore(n):t.posAtEnd,typeOver:!1}}else if(e.type=="characterData")return{from:t.posAtStart,to:t.posAtEnd,typeOver:e.target.nodeValue==e.oldValue};else return null}setWindow(e){if(e!=this.win)this.removeWindowListeners(this.win),this.win=e,this.addWindowListeners(this.win)}addWindowListeners(e){if(e.addEventListener("resize",this.onResize),this.printQuery)if(this.printQuery.addEventListener)this.printQuery.addEventListener("change",this.onPrint);else this.printQuery.addListener(this.onPrint);else e.addEventListener("beforeprint",this.onPrint);e.addEventListener("scroll",this.onScroll),e.addEventListener("scrollend",this.onScrollEnd),e.document.addEventListener("selectionchange",this.onSelectionChange)}removeWindowListeners(e){if(e.removeEventListener("scroll",this.onScroll),e.removeEventListener("scrollend",this.onScrollEnd),e.removeEventListener("resize",this.onResize),this.printQuery)if(this.printQuery.removeEventListener)this.printQuery.removeEventListener("change",this.onPrint);else this.printQuery.removeListener(this.onPrint);else e.removeEventListener("beforeprint",this.onPrint);e.document.removeEventListener("selectionchange",this.onSelectionChange)}update(e){if(this.editContext){if(this.editContext.update(e),e.startState.facet(ci)!=e.state.facet(ci))e.view.contentDOM.editContext=e.state.facet(ci)?this.editContext.editContext:null}}destroy(){var e,t,i;this.stop(),(e=this.intersection)===null||e===void 0||e.disconnect(),(t=this.gapIntersection)===null||t===void 0||t.disconnect(),(i=this.resizeScroll)===null||i===void 0||i.disconnect();for(let n of this.scrollTargets)n.removeEventListener("scroll",this.onScroll),n.removeEventListener("scrollend",this.onScrollEnd);if(this.removeWindowListeners(this.win),clearTimeout(this.parentCheck),clearTimeout(this.resizeTimeout),this.win.cancelAnimationFrame(this.delayedFlush),this.win.cancelAnimationFrame(this.flushingAndroidKey),this.editContext)this.view.contentDOM.editContext=null,this.editContext.destroy()}}function xp(e,t,i){while(t){let n=Me.get(t);if(n&&n.parent==e)return n;let r=t.parentNode;t=r!=e.dom?r:i>0?t.nextSibling:t.previousSibling}return null}function kp(e,t){let{startContainer:i,startOffset:n,endContainer:r,endOffset:s}=t,o=e.docView.domAtPos(e.state.selection.main.anchor,1);if(Ir(o.node,o.offset,r,s))[i,n,r,s]=[r,s,i,n];return{anchorNode:i,anchorOffset:n,focusNode:r,focusOffset:s}}function Qx(e,t){if(t.getComposedRanges){let r=t.getComposedRanges(e.root)[0];if(r)return kp(e,r)}let i=null;function n(r){r.preventDefault(),r.stopImmediatePropagation(),i=r.getTargetRanges()[0]}return e.contentDOM.addEventListener("beforeinput",n,!0),e.dom.ownerDocument.execCommand("indent"),e.contentDOM.removeEventListener("beforeinput",n,!0),i?kp(e,i):null}class jg{constructor(e){this.from=0,this.to=0,this.pendingContextChange=null,this.handlers=Object.create(null),this.composing=null,this.resetRange(e.state);let t=this.editContext=new window.EditContext({text:e.state.doc.sliceString(this.from,this.to),selectionStart:this.toContextPos(Math.max(this.from,Math.min(this.to,e.state.selection.main.anchor))),selectionEnd:this.toContextPos(e.state.selection.main.head)});this.handlers.textupdate=(i)=>{let n=e.state.selection.main,{anchor:r,head:s}=n,o=this.toEditorPos(i.updateRangeStart),a=this.toEditorPos(i.updateRangeEnd);if(e.inputState.composing>=0&&!this.composing)this.composing={contextBase:i.updateRangeStart,editorBase:o,drifted:!1};let l=a-o>i.text.length;if(o==this.from&&r<this.from)o=r;else if(a==this.to&&r>this.to)a=r;let c=Cg(e.state.sliceDoc(o,a),i.text,(l?n.from:n.to)-o,l?"end":null);if(!c){let d=G.single(this.toEditorPos(i.selectionStart),this.toEditorPos(i.selectionEnd));if(!jl(d,n))e.dispatch({selection:d,userEvent:"select"});return}let h={from:c.from+o,to:c.toA+o,insert:he.of(i.text.slice(c.from,c.toB).split(`
`))};if((Y.mac||Y.android)&&h.from==s-1&&/^\. ?$/.test(i.text)&&e.contentDOM.getAttribute("autocorrect")=="off")h={from:o,to:a,insert:he.of([i.text.replace("."," ")])};if(this.pendingContextChange=h,!e.state.readOnly){let d=this.to-this.from+(h.to-h.from+h.insert.length);lc(e,h,G.single(this.toEditorPos(i.selectionStart,d),this.toEditorPos(i.selectionEnd,d)))}if(this.pendingContextChange)this.revertPending(e.state),this.setSelection(e.state);if(h.from<h.to&&!h.insert.length&&e.inputState.composing>=0&&!/[\\p{Alphabetic}\\p{Number}_]/.test(t.text.slice(Math.max(0,i.updateRangeStart-1),Math.min(t.text.length,i.updateRangeStart+1))))this.handlers.compositionend(i)},this.handlers.characterboundsupdate=(i)=>{let n=[],r=null;for(let s=this.toEditorPos(i.rangeStart),o=this.toEditorPos(i.rangeEnd);s<o;s++){let a=e.coordsForChar(s);r=a&&new DOMRect(a.left,a.top,a.right-a.left,a.bottom-a.top)||r||new DOMRect,n.push(r)}t.updateCharacterBounds(i.rangeStart,n)},this.handlers.textformatupdate=(i)=>{let n=[];for(let r of i.getTextFormats()){let{underlineStyle:s,underlineThickness:o}=r;if(!/none/i.test(s)&&!/none/i.test(o)){let a=this.toEditorPos(r.rangeStart),l=this.toEditorPos(r.rangeEnd);if(a<l){let c=`text-decoration: underline ${/^[a-z]/.test(s)?s+" ":s=="Dashed"?"dashed ":s=="Squiggle"?"wavy ":""}${/thin/i.test(o)?1:2}px`;n.push(le.mark({attributes:{style:c}}).range(a,l))}}}e.dispatch({effects:ig.of(le.set(n))})},this.handlers.compositionstart=()=>{if(e.inputState.composing<0)e.inputState.composing=0,e.inputState.compositionFirstChange=!0},this.handlers.compositionend=()=>{if(e.inputState.composing=-1,e.inputState.compositionFirstChange=null,this.composing){let{drifted:i}=this.composing;if(this.composing=null,i)this.reset(e.state)}};for(let i in this.handlers)t.addEventListener(i,this.handlers[i]);this.measureReq={read:(i)=>{let n=Br(i.root);if(n&&n.rangeCount)this.editContext.updateSelectionBounds(n.getRangeAt(0).getBoundingClientRect())}}}applyEdits(e){let t=0,i=!1,n=this.pendingContextChange;if(e.changes.iterChanges((r,s,o,a,l)=>{if(i)return;let c=l.length-(s-r);if(n&&s>=n.to)if(n.from==r&&n.to==s&&n.insert.eq(l)){n=this.pendingContextChange=null,t+=c,this.to+=c;return}else n=null,this.revertPending(e.state);if(r+=t,s+=t,s<=this.from)this.from+=c,this.to+=c;else if(r<this.to){if(r<this.from||s>this.to||this.to-this.from+l.length>30000){i=!0;return}this.editContext.updateText(this.toContextPos(r),this.toContextPos(s),l.toString()),this.to+=c}t+=c}),n&&!i)this.revertPending(e.state);return!i}update(e){let t=this.pendingContextChange,i=e.startState.selection.main;if(this.composing&&(this.composing.drifted||!e.changes.touchesRange(i.from,i.to)&&e.transactions.some((n)=>!n.isUserEvent("input.type")&&n.changes.touchesRange(this.from,this.to))))this.composing.drifted=!0,this.composing.editorBase=e.changes.mapPos(this.composing.editorBase);else if(!this.applyEdits(e)||!this.rangeIsValid(e.state))this.pendingContextChange=null,this.reset(e.state);else if(e.docChanged||e.selectionSet||t)this.setSelection(e.state);if(e.geometryChanged||e.docChanged||e.selectionSet)e.view.requestMeasure(this.measureReq)}resetRange(e){let{head:t}=e.selection.main;this.from=Math.max(0,t-1e4),this.to=Math.min(e.doc.length,t+1e4)}reset(e){this.resetRange(e),this.editContext.updateText(0,this.editContext.text.length,e.doc.sliceString(this.from,this.to)),this.setSelection(e)}revertPending(e){let t=this.pendingContextChange;this.pendingContextChange=null,this.editContext.updateText(this.toContextPos(t.from),this.toContextPos(t.from+t.insert.length),e.doc.sliceString(t.from,t.to))}setSelection(e){let{main:t}=e.selection,i=this.toContextPos(Math.max(this.from,Math.min(this.to,t.anchor))),n=this.toContextPos(t.head);if(this.editContext.selectionStart!=i||this.editContext.selectionEnd!=n)this.editContext.updateSelection(i,n)}rangeIsValid(e){let{head:t}=e.selection.main;return!(this.from>0&&t-this.from<500||this.to<e.doc.length&&this.to-t<500||this.to-this.from>30000)}toEditorPos(e,t=this.to-this.from){e=Math.min(e,t);let i=this.composing;return i&&i.drifted?i.editorBase+(e-i.contextBase):e+this.from}toContextPos(e){let t=this.composing;return t&&t.drifted?t.contextBase+(e-t.editorBase):e-this.from}destroy(){for(let e in this.handlers)this.editContext.removeEventListener(e,this.handlers[e])}}class J{get state(){return this.viewState.state}get viewport(){return this.viewState.viewport}get visibleRanges(){return this.viewState.visibleRanges}get inView(){return this.viewState.inView}get composing(){return!!this.inputState&&this.inputState.composing>0}get compositionStarted(){return!!this.inputState&&this.inputState.composing>=0}get root(){return this._root}get win(){return this.dom.ownerDocument.defaultView||window}constructor(e={}){var t;if(this.plugins=[],this.pluginMap=new Map,this.editorAttrs={},this.contentAttrs={},this.bidiCache=[],this.destroyed=!1,this.updateState=2,this.measureScheduled=-1,this.measureRequests=[],this.clearAnnouncement=-1,this.contentDOM=document.createElement("div"),this.scrollDOM=document.createElement("div"),this.scrollDOM.tabIndex=-1,this.scrollDOM.className="cm-scroller",this.scrollDOM.appendChild(this.contentDOM),this.announceDOM=document.createElement("div"),this.announceDOM.className="cm-announced",this.announceDOM.setAttribute("aria-live","polite"),this.dom=document.createElement("div"),this.dom.appendChild(this.announceDOM),this.dom.appendChild(this.scrollDOM),e.parent)e.parent.appendChild(this.dom);let{dispatch:i}=e;if(this.dispatchTransactions=e.dispatchTransactions||i&&((n)=>n.forEach((r)=>i(r,this)))||((n)=>this.update(n)),this.dispatch=this.dispatch.bind(this),this._root=e.root||V1(e.parent)||document,this.viewState=new Kl(this,e.state||ae.create(e)),e.scrollTo&&e.scrollTo.is(Xs))this.viewState.scrollTarget=e.scrollTo.value.clip(this.viewState.state);this.plugins=this.state.facet(Tn).map((n)=>new so(n));for(let n of this.plugins)n.update(this);if(this.observer=new Gg(this),this.inputState=new Lg(this),this.inputState.ensureHandlers(this.plugins),this.docView=new Vl(this),this.mountStyles(),this.updateAttrs(),this.updateState=0,this.requestMeasure(),(t=document.fonts)===null||t===void 0?void 0:t.ready)document.fonts.ready.then(()=>{this.viewState.mustMeasureContent="refresh",this.requestMeasure()})}dispatch(...e){let t=e.length==1&&e[0]instanceof Ge?e:e.length==1&&Array.isArray(e[0])?e[0]:[this.state.update(...e)];this.dispatchTransactions(t,this)}update(e){if(this.updateState!=0)throw Error("Calls to EditorView.update are not allowed while an update is in progress");let t=!1,i=!1,n,r=this.state;for(let d of e){if(d.startState!=r)throw RangeError("Trying to update state with a transaction that doesn't start from the previous state.");r=d.state}if(this.destroyed){this.viewState.state=r;return}let s=this.hasFocus,o=0,a=null;if(e.some((d)=>d.annotation(Fg)))this.inputState.notifiedFocused=s,o=1;else if(s!=this.inputState.notifiedFocused){if(this.inputState.notifiedFocused=s,a=Ig(r,s),!a)o=1}let l=this.observer.delayedAndroidKey,c=null;if(l)this.observer.clearDelayedAndroidKey(),c=this.observer.readChange();else if(this.observer.delayedFlush>-1)this.observer.clearDelayedFlush(),c=this.observer.readChange();else this.observer.clear();if(c&&!this.state.doc.eq(r.doc)||!this.state.selection.eq(r.selection))c=null;if(r.facet(ae.phrases)!=this.state.facet(ae.phrases))return this.setState(r);n=fo.create(this,r,e),n.flags|=o;let h=this.viewState.scrollTarget;try{this.updateState=2;for(let d of e){if(h)h=h.map(d.changes);if(d.scrollIntoView){let{main:u}=d.state.selection,{x:f,y:m}=this.state.facet(J.cursorScrollMargin);h=new _n(u.empty?u:G.cursor(u.head,u.head>u.anchor?-1:1),"nearest","nearest",m,f)}for(let u of d.effects)if(u.is(Xs))h=u.value.clip(this.state)}if(this.viewState.update(n,h),this.bidiCache=wo.update(this.bidiCache,n.changes),!n.empty)this.updatePlugins(n),this.inputState.update(n);if(t=this.docView.update(n),this.state.facet(Er)!=this.styleModules)this.mountStyles();i=this.updateAttrs(),this.showAnnouncements(e),this.docView.updateSelection(t,e.some((d)=>d.isUserEvent("select.pointer")))}finally{this.updateState=0}if(n.startState.facet(io)!=n.state.facet(io))this.viewState.setMustMeasure();if(t||i||h||this.viewState.mustEnforceCursorAssoc||this.viewState.mustMeasureContent)this.requestMeasure();if(t)this.docViewUpdate();if(!n.empty)for(let d of this.state.facet(Nl))try{d(n)}catch(u){Ft(this.state,u,"update listener")}if(a||c)Promise.resolve().then(()=>{if(a&&this.state==a.startState)this.dispatch(a);if(c){if(!Sg(this,c)&&l.force)In(this.contentDOM,l.key,l.keyCode)}})}setState(e){var t;if(this.updateState!=0)throw Error("Calls to EditorView.setState are not allowed while an update is in progress");if(this.destroyed){this.viewState.state=e;return}this.updateState=2;let i=this.hasFocus;try{for(let n of this.plugins)n.destroy(this);this.measureRequests=[],this.viewState=new Kl(this,e),this.plugins=e.facet(Tn).map((n)=>new so(n)),this.pluginMap.clear();for(let n of this.plugins)n.update(this);this.docView.destroy(),this.docView=new Vl(this),this.inputState.ensureHandlers(this.plugins),(t=this.inputState.mouseSelection)===null||t===void 0||t.destroy(),this.inputState.draggedContent=null,this.mountStyles(),this.updateAttrs(),this.bidiCache=[]}finally{this.updateState=0}if(i)this.focus();this.requestMeasure()}updatePlugins(e){let t=e.startState.facet(Tn),i=e.state.facet(Tn);if(t!=i){let n=[];for(let r of i){let s=t.indexOf(r);if(s<0)n.push(new so(r));else{let o=this.plugins[s];o.mustUpdate=e,n.push(o)}}for(let r of this.plugins)if(r.mustUpdate!=e)r.destroy(this);this.plugins=n,this.pluginMap.clear()}else for(let n of this.plugins)n.mustUpdate=e;for(let n=0;n<this.plugins.length;n++)this.plugins[n].update(this);if(t!=i)this.inputState.ensureHandlers(this.plugins)}docViewUpdate(){for(let e of this.plugins){let t=e.value;if(t&&t.docViewUpdate)try{t.docViewUpdate(this)}catch(i){Ft(this.state,i,"doc view update listener")}}}measure(e=!0){if(this.destroyed)return;if(this.measureScheduled>-1)this.win.cancelAnimationFrame(this.measureScheduled);if(this.observer.delayedAndroidKey){this.measureScheduled=-1,this.requestMeasure();return}if(this.measureScheduled=0,e)this.observer.forceFlush();let t=null,i=this.viewState.scrollParent,n=this.viewState.getScrollOffset(),{scrollAnchorPos:r,scrollAnchorHeight:s,scaleY:o}=this.viewState;if(Math.abs(n-this.viewState.scrollOffset)>1)s=-1;this.viewState.scrollAnchorHeight=-1;try{for(let a=0;;a++){if(s<0){if(Np(i||this.win))r=-1,s=this.viewState.heightMap.height/this.viewState.scaleY;else{let f=this.viewState.scrollAnchorAt(n);r=f.from,s=f.top}o=this.viewState.scaleY}this.updateState=1;let l=this.viewState.measure();if(!l&&!this.measureRequests.length&&this.viewState.scrollTarget==null)break;if(a>5){console.warn(this.measureRequests.length?"Measure loop restarted more than 5 times":"Viewport failed to stabilize");break}let c=[];if(!(l&4))[this.measureRequests,c]=[c,this.measureRequests];let h=c.map((f)=>{try{return f.read(this)}catch(m){return Ft(this.state,m),Sp}}),d=fo.create(this,this.state,[]),u=!1;if(d.flags|=l,!t)t=d;else t.flags|=l;if(this.updateState=2,!d.empty){if(this.updatePlugins(d),this.inputState.update(d),this.updateAttrs(),u=this.docView.update(d),u)this.docViewUpdate()}for(let f=0;f<c.length;f++)if(h[f]!=Sp)try{let m=c[f];if(m.write)m.write(h[f],this)}catch(m){Ft(this.state,m)}if(u)this.docView.updateSelection(!0);if(!d.viewportChanged&&this.measureRequests.length==0){if(this.viewState.editorHeight)if(this.viewState.scrollTarget){this.docView.scrollIntoView(this.viewState.scrollTarget),this.viewState.scrollTarget=null,s=-1;continue}else{let m=(r<0?this.viewState.heightMap.height:this.viewState.lineBlockAt(r).top)/this.viewState.scaleY-s/o;if((m>1||m<-1)&&(i==this.scrollDOM||this.hasFocus||Math.max(this.inputState.lastWheelEvent,this.inputState.lastTouchTime)>Date.now()-100)){if(n=n+m,Y.ios&&this.inputState.lastIOSMomentumScroll>Date.now()-100)this.inputState.offsetContentBy(m,i);else if(!i)this.win.scrollBy(0,m);else if(r<0)i.scrollTop=i.scrollHeight;else i.scrollTop+=m;s=-1;continue}}break}}}finally{this.updateState=0,this.measureScheduled=-1}if(t&&!t.empty)for(let a of this.state.facet(Nl))a(t)}get themeClasses(){return Ql+" "+(this.state.facet(Yl)?qg:Vg)+" "+this.state.facet(io)}updateAttrs(){let e=Cp(this,ng,{class:"cm-editor"+(this.hasFocus?" cm-focused ":" ")+this.themeClasses}),t={spellcheck:"false",autocorrect:"off",autocapitalize:"off",writingsuggestions:"false",translate:"no",contenteditable:!this.state.facet(ci)?"false":"true",class:"cm-content",style:`${Y.tabSize}: ${this.state.tabSize}`,role:"textbox","aria-multiline":"true"};if(this.state.readOnly)t["aria-readonly"]="true";Cp(this,oc,t);let i=this.observer.ignore(()=>{let n=ip(this.contentDOM,this.contentAttrs,t),r=ip(this.dom,this.editorAttrs,e);return n||r});return this.editorAttrs=e,this.contentAttrs=t,i}showAnnouncements(e){let t=!0;for(let i of e)for(let n of i.effects)if(n.is(J.announce)){if(t)this.announceDOM.textContent="",this.win.clearTimeout(this.clearAnnouncement),this.clearAnnouncement=this.win.setTimeout(()=>{this.announceDOM.textContent=" "},200),t=!1;let r=this.announceDOM.appendChild(document.createElement("div"));r.textContent=n.value}}mountStyles(){this.styleModules=this.state.facet(Er);let e=this.state.facet(J.cspNonce);At.mount(this.root,this.styleModules.concat(Ux).reverse(),e?{nonce:e}:void 0)}readMeasured(){if(this.updateState==2)throw Error("Reading the editor layout isn't allowed during an update");if(this.updateState==0&&this.measureScheduled>-1)this.measure(!1)}requestMeasure(e){if(this.measureScheduled<0)this.measureScheduled=this.win.requestAnimationFrame(()=>this.measure());if(e){if(this.measureRequests.indexOf(e)>-1)return;if(e.key!=null){for(let t=0;t<this.measureRequests.length;t++)if(this.measureRequests[t].key===e.key){this.measureRequests[t]=e;return}}this.measureRequests.push(e)}}plugin(e){let t=this.pluginMap.get(e);if(t===void 0||t&&t.plugin!=e)this.pluginMap.set(e,t=this.plugins.find((i)=>i.plugin==e)||null);return t&&t.update(this).value}get documentTop(){return this.contentDOM.getBoundingClientRect().top+this.viewState.paddingTop}get documentPadding(){return{top:this.viewState.paddingTop,bottom:this.viewState.paddingBottom}}get scaleX(){return this.viewState.scaleX}get scaleY(){return this.viewState.scaleY}elementAtHeight(e){return this.readMeasured(),this.viewState.elementAtHeight(e)}lineBlockAtHeight(e){return this.readMeasured(),this.viewState.lineBlockAtHeight(e)}get viewportLineBlocks(){return this.viewState.viewportLines}lineBlockAt(e){return this.viewState.lineBlockAt(e)}get contentHeight(){return this.viewState.contentHeight}moveByChar(e,t,i){return El(this,e,lp(this,e,t,i))}moveByGroup(e,t){return El(this,e,lp(this,e,t,(i)=>bx(this,e.head,i)))}visualLineSide(e,t){return t?G.cursor(e.to,1):G.cursor(e.from,-1)}moveToLineBoundary(e,t,i=!0){return wx(this,e,t,i)}moveVertically(e,t,i){return El(this,e,vx(this,e,t,i))}domAtPos(e,t=1){return this.docView.domAtPos(e,t)}posAtDOM(e,t=0){return this.docView.posFromDOM(e,t)}posAtCoords(e,t=!0){this.readMeasured();let i=Wl(this,e,t);return i&&i.pos}posAndSideAtCoords(e,t=!0){return this.readMeasured(),Wl(this,e,t)}coordsAtPos(e,t=1){this.readMeasured();let i=this.state.doc.lineAt(e),n=this.bidiSpans(i),r=n[Rt.find(n,e-i.from,-1,t)];if(i.length&&(e==i.from&&t<0||e==i.to&&t>0)&&r.dir!=this.textDirectionAt(i.from))if(e==i.to)e=i.from+r.from,t=1;else e=i.from+r.to,t=-1;return this.docView.coordsAt(e,t,r.dir==Le.RTL)}coordsForChar(e){return this.readMeasured(),this.docView.coordsForChar(e)}get defaultCharacterWidth(){return this.viewState.heightOracle.charWidth}get defaultLineHeight(){return this.viewState.heightOracle.lineHeight}get textDirection(){return this.viewState.defaultTextDirection}textDirectionAt(e){if(!this.state.facet(eg)||e<this.viewport.from||e>this.viewport.to)return this.textDirection;return this.readMeasured(),this.docView.textDirectionAt(e)}get lineWrapping(){return this.viewState.heightOracle.lineWrapping}bidiSpans(e){if(e.length>Xx)return $p(e.length);let t=this.textDirectionAt(e.from),i;for(let r of this.bidiCache)if(r.from==e.from&&r.dir==t&&(r.fresh||jp(r.isolates,i=sp(this,e))))return r.order;if(!i)i=sp(this,e);let n=Y1(e.text,t,i);return this.bidiCache.push(new wo(e.from,e.to,t,i,!0,n)),n}get hasFocus(){var e;return(this.dom.ownerDocument.hasFocus()||Y.safari&&((e=this.inputState)===null||e===void 0?void 0:e.lastContextMenu)>Date.now()-30000)&&this.root.activeElement==this.contentDOM}focus(){this.observer.ignore(()=>{Hp(this.contentDOM),this.docView.updateSelection()})}setRoot(e){if(this._root!=e)this._root=e,this.observer.setWindow((e.nodeType==9?e:e.ownerDocument).defaultView||window),this.mountStyles()}destroy(){if(this.root.activeElement==this.contentDOM)this.contentDOM.blur();for(let e of this.plugins)e.destroy(this);if(this.plugins=[],this.inputState.destroy(),this.docView.destroy(),this.dom.remove(),this.observer.destroy(),this.win.clearTimeout(this.clearAnnouncement),this.measureScheduled>-1)this.win.cancelAnimationFrame(this.measureScheduled);this.destroyed=!0}static scrollIntoView(e,t={}){var i,n,r,s;return Xs.of(new _n(typeof e=="number"?G.cursor(e):e,(i=t.y)!==null&&i!==void 0?i:"nearest",(n=t.x)!==null&&n!==void 0?n:"nearest",(r=t.yMargin)!==null&&r!==void 0?r:5,(s=t.xMargin)!==null&&s!==void 0?s:5))}scrollSnapshot(){let{scrollTop:e,scrollLeft:t}=this.scrollDOM,i=this.viewState.scrollAnchorAt(e);return Xs.of(new _n(G.cursor(i.from),"start","start",i.top-e,t,!0))}setTabFocusMode(e){if(e==null)this.inputState.tabFocusMode=this.inputState.tabFocusMode<0?0:-1;else if(typeof e=="boolean")this.inputState.tabFocusMode=e?0:-1;else if(this.inputState.tabFocusMode!=0)this.inputState.tabFocusMode=Date.now()+e}static domEventHandlers(e){return gt.define(()=>({}),{eventHandlers:e})}static domEventObservers(e){return gt.define(()=>({}),{eventObservers:e})}static theme(e,t){let i=At.newName(),n=[io.of(i),Er.of(Xl(`.${i}`,e))];if(t&&t.dark)n.push(Yl.of(!0));return n}static baseTheme(e){return Ci.lowest(Er.of(Xl("."+Ql,e,Wg)))}static findFromDOM(e){var t;let i=e.querySelector(".cm-content"),n=i&&Me.get(i)||Me.get(e);return((t=n===null||n===void 0?void 0:n.root)===null||t===void 0?void 0:t.view)||null}}J.styleModule=Er;J.inputHandler=Zp;J.clipboardInputFilter=rc;J.clipboardOutputFilter=sc;J.scrollHandler=tg;J.focusChangeEffect=Jp;J.perLineTextDirection=eg;J.exceptionSink=Xp;J.updateListener=Nl;J.editable=ci;J.mouseSelectionStyle=Qp;J.dragMovesSelection=Yp;J.clickAddsSelectionRange=Up;J.decorations=yo;J.blockWrappers=rg;J.outerDecorations=ac;J.atomicRanges=Gr;J.bidiIsolatedRanges=sg;J.cursorScrollMargin=Z.define({combine:(e)=>{let t=5,i=5;for(let n of e)if(typeof n=="number")t=i=n;else({x:t,y:i}=n);return{x:t,y:i}}});J.coveredMargins=lg;J.scrollMargins=ag;J.darkTheme=Yl;J.cspNonce=Z.define({combine:(e)=>e.length?e[0]:""});J.contentAttributes=oc;J.editorAttributes=ng;J.lineWrapping=J.contentAttributes.of({class:"cm-lineWrapping"});J.announce=fe.define();var Xx=4096,Sp={};class wo{constructor(e,t,i,n,r,s){this.from=e,this.to=t,this.dir=i,this.isolates=n,this.fresh=r,this.order=s}static update(e,t){if(t.empty&&!e.some((r)=>r.fresh))return e;let i=[],n=e.length?e[e.length-1].dir:Le.LTR;for(let r=Math.max(0,e.length-10);r<e.length;r++){let s=e[r];if(s.dir==n&&!t.touchesRange(s.from,s.to))i.push(new wo(t.mapPos(s.from,1),t.mapPos(s.to,-1),s.dir,s.isolates,!1,s.order))}return i}}function Cp(e,t,i){for(let n=e.state.facet(t),r=n.length-1;r>=0;r--){let s=n[r],o=typeof s=="function"?s(e):s;if(o)vo(o,i)}return i}var Zx=Y.mac?"mac":Y.windows?"win":Y.linux?"linux":"key";function Jx(e,t){let i=e.split(/-(?!$)/),n=i[i.length-1];if(n=="Space")n=" ";let r,s,o,a;for(let l=0;l<i.length-1;++l){let c=i[l];if(/^(cmd|meta|m)$/i.test(c))a=!0;else if(/^a(lt)?$/i.test(c))r=!0;else if(/^(c|ctrl|control)$/i.test(c))s=!0;else if(/^s(hift)?$/i.test(c))o=!0;else if(/^mod$/i.test(c))if(t=="mac")a=!0;else s=!0;else throw Error("Unrecognized modifier name: "+c)}if(r)n="Alt-"+n;if(s)n="Ctrl-"+n;if(a)n="Meta-"+n;if(o)n="Shift-"+n;return n}function no(e,t,i){if(t.altKey)e="Alt-"+e;if(t.ctrlKey)e="Ctrl-"+e;if(t.metaKey)e="Meta-"+e;if(i!==!1&&t.shiftKey)e="Shift-"+e;return e}var ek=Ci.default(J.domEventHandlers({keydown(e,t){return Ug($g(t.state),e,t,"editor")}})),dc=Z.define({enables:ek}),Lp=new WeakMap;function $g(e){let t=e.facet(dc),i=Lp.get(t);if(!i)Lp.set(t,i=ik(t.reduce((n,r)=>n.concat(r),[])));return i}function Kg(e,t,i){return Ug($g(e.state),t,e,i)}var Mi=null,tk=4000;function ik(e,t=Zx){let i=Object.create(null),n=Object.create(null),r=(o,a)=>{let l=n[o];if(l==null)n[o]=a;else if(l!=a)throw Error("Key binding "+o+" is used both as a regular binding and as a multi-stroke prefix")},s=(o,a,l,c,h)=>{var d,u;let f=i[o]||(i[o]=Object.create(null)),m=a.split(/ (?!$)/).map((y)=>Jx(y,t));for(let y=1;y<m.length;y++){let x=m.slice(0,y).join(" ");if(r(x,!0),!f[x])f[x]={preventDefault:!0,stopPropagation:!1,run:[(S)=>{let I=Mi={view:S,prefix:x,scope:o};return setTimeout(()=>{if(Mi==I)Mi=null},tk),!0}]}}let b=m.join(" ");r(b,!1);let v=f[b]||(f[b]={preventDefault:!1,stopPropagation:!1,run:((u=(d=f._any)===null||d===void 0?void 0:d.run)===null||u===void 0?void 0:u.slice())||[]});if(l)v.run.push(l);if(c)v.preventDefault=!0;if(h)v.stopPropagation=!0};for(let o of e){let a=o.scope?o.scope.split(" "):["editor"];if(o.any)for(let c of a){let h=i[c]||(i[c]=Object.create(null));if(!h._any)h._any={preventDefault:!1,stopPropagation:!1,run:[]};let{any:d}=o;for(let u in h)h[u].run.push((f)=>d(f,Zl))}let l=o[t]||o.key;if(!l)continue;for(let c of a)if(s(c,l,o.run,o.preventDefault,o.stopPropagation),o.shift)s(c,"Shift-"+l,o.shift,o.preventDefault,o.stopPropagation)}return i}var Zl=null;function Ug(e,t,i,n){Zl=t;let r=Xf(t),s=Ys(r,0),o=Qs(s)==r.length&&r!=" ",a="",l=!1,c=!1,h=!1;if(Mi&&Mi.view==i&&Mi.scope==n){if(a=Mi.prefix+" ",Ag.indexOf(t.keyCode)<0)c=!0,Mi=null}let d=new Set,u=(v)=>{if(v){for(let y of v.run)if(!d.has(y)){if(d.add(y),y(i)){if(v.stopPropagation)h=!0;return!0}}if(v.preventDefault){if(v.stopPropagation)h=!0;c=!0}}return!1},f=e[n],m,b;if(f){if(u(f[a+no(r,t,!o)]))l=!0;else if(o&&(t.altKey||t.metaKey||t.ctrlKey)&&!(Y.windows&&t.ctrlKey&&t.altKey)&&!(Y.mac&&t.altKey&&!(t.ctrlKey||t.metaKey))&&(m=li[t.keyCode])&&m!=r){if(u(f[a+no(m,t,!0)]))l=!0;else if(t.shiftKey&&(b=An[t.keyCode])!=r&&b!=m&&u(f[a+no(b,t,!1)]))l=!0}else if(o&&t.shiftKey&&u(f[a+no(r,t,!0)]))l=!0;if(!l&&u(f._any))l=!0}if(c)l=!0;if(l&&h)t.stopPropagation();return Zl=null,l}var Mp=!Y.ios;var nk=Y.gecko&&Y.gecko_version==153?"#ffffff01":"transparent",lT=Ci.highest(J.theme({".cm-line":{...Mp?{"& ::selection, &::selection":{backgroundColor:`${nk} !important`}}:{},caretColor:"transparent !important"},".cm-content":{caretColor:"transparent !important","& :focus":{caretColor:"initial !important",...Mp?{"&::selection, & ::selection":{backgroundColor:"Highlight !important"}}:{}}}}));var cT=/x/.unicode!=null?"gu":"g";var Ap=Z.define({combine(e){let t,i;for(let n of e)t=t||n.topContainer,i=i||n.bottomContainer;return{topContainer:t,bottomContainer:i}}});function ko(e,t){let i=e.plugin(Yg),n=i?i.specs.indexOf(t):-1;return n>-1?i.panels[n]:null}var Yg=gt.fromClass(class{constructor(e){this.input=e.state.facet(Vr),this.specs=this.input.filter((i)=>i),this.panels=this.specs.map((i)=>i(e));let t=e.state.facet(Ap);this.top=new Rr(e,!0,t.topContainer),this.bottom=new Rr(e,!1,t.bottomContainer),this.top.sync(this.panels.filter((i)=>i.top)),this.bottom.sync(this.panels.filter((i)=>!i.top));for(let i of this.panels)if(i.dom.classList.add("cm-panel"),i.mount)i.mount()}update(e){let t=e.state.facet(Ap);if(this.top.container!=t.topContainer)this.top.sync([]),this.top=new Rr(e.view,!0,t.topContainer);if(this.bottom.container!=t.bottomContainer)this.bottom.sync([]),this.bottom=new Rr(e.view,!1,t.bottomContainer);this.top.syncClasses(),this.bottom.syncClasses();let i=e.state.facet(Vr);if(i!=this.input){let n=i.filter((l)=>l),r=[],s=[],o=[],a=[];for(let l of n){let c=this.specs.indexOf(l),h;if(c<0)h=l(e.view),a.push(h);else if(h=this.panels[c],h.update)h.update(e);r.push(h),(h.top?s:o).push(h)}this.specs=n,this.panels=r,this.top.sync(s),this.bottom.sync(o);for(let l of a)if(l.dom.classList.add("cm-panel"),l.mount)l.mount()}else for(let n of this.panels)if(n.update)n.update(e)}destroy(){this.top.sync([]),this.bottom.sync([])}},{provide:(e)=>J.coveredMargins.of((t)=>{let i=t.plugin(e);if(!i)return null;let n,r,s;if(i.top.dom&&!i.top.container)n=i.top.dom.getBoundingClientRect().bottom,s=i.top.dom;if(i.bottom.dom&&!i.bottom.container)r=i.bottom.dom.getBoundingClientRect().top,s=i.bottom.dom;return s?{top:n,bottom:r,elt:s}:null})});class Rr{constructor(e,t,i){this.view=e,this.top=t,this.container=i,this.dom=void 0,this.classes="",this.panels=[],this.syncClasses()}sync(e){for(let t of this.panels)if(t.destroy&&e.indexOf(t)<0)t.destroy();this.panels=e,this.syncDOM()}syncDOM(){if(this.panels.length==0){if(this.dom)this.dom.remove(),this.dom=void 0;return}if(!this.dom){this.dom=document.createElement("div"),this.dom.className=this.top?"cm-panels cm-panels-top":"cm-panels cm-panels-bottom";let t=this.container||this.view.dom;t.insertBefore(this.dom,this.top?t.firstChild:null)}let e=this.dom.firstChild;for(let t of this.panels)if(t.dom.parentNode==this.dom){while(e!=t.dom)e=Ep(e);e=e.nextSibling}else this.dom.insertBefore(t.dom,e);while(e)e=Ep(e)}syncClasses(){if(!this.container||this.classes==this.view.themeClasses)return;for(let e of this.classes.split(" "))if(e)this.container.classList.remove(e);for(let e of(this.classes=this.view.themeClasses).split(" "))if(e)this.container.classList.add(e)}}function Ep(e){let t=e.nextSibling;return e.remove(),t}var Vr=Z.define({enables:Yg});function Qg(e,t){let i,n=new Promise((o)=>i=o),r=(o)=>rk(o,t,i);if(e.state.field(lo,!1))e.dispatch({effects:Zg.of(r)});else e.dispatch({effects:fe.appendConfig.of(lo.init(()=>[r]))});let s=Jg.of(r);return{close:s,result:n.then((o)=>((e.win.queueMicrotask||((l)=>e.win.setTimeout(l,10)))(()=>{if(e.state.field(lo).indexOf(r)>-1)e.dispatch({effects:s})}),o))}}function Xg(e,t){let i=e.state.field(lo,!1)||[];for(let n of i){let r=ko(e,n);if(r&&r.dom.classList.contains(t))return r}return null}var lo=ft.define({create(){return[]},update(e,t){for(let i of t.effects)if(i.is(Zg))e=[i.value].concat(e);else if(i.is(Jg))e=e.filter((n)=>n!=i.value);return e},provide:(e)=>Vr.computeN([e],(t)=>t.field(e))}),Zg=fe.define(),Jg=fe.define();function rk(e,t,i){let n=t.content?t.content(e,()=>a(null)):null;if(!n){if(n=Te("form"),t.input){let l=Te("input",t.input);if(/^(text|password|number|email|tel|url)$/.test(l.type))l.classList.add("cm-textfield");if(!l.name)l.name="input";n.appendChild(Te("label",(t.label||"")+": ",l))}else n.appendChild(document.createTextNode(t.label||""));n.appendChild(document.createTextNode(" ")),n.appendChild(Te("button",{class:"cm-button",type:"submit"},t.submitLabel||"OK"))}let r=n.nodeName=="FORM"?[n]:n.querySelectorAll("form");for(let l=0;l<r.length;l++){let c=r[l];c.addEventListener("keydown",(h)=>{if(h.keyCode==27)h.preventDefault(),a(null);else if(h.keyCode==13)h.preventDefault(),a(c)}),c.addEventListener("submit",(h)=>{h.preventDefault(),a(c)})}let s=Te("div",n,Te("button",{onclick:()=>a(null),"aria-label":e.state.phrase("close"),class:"cm-dialog-close",type:"button"},["×"]));if(t.class)s.className=t.class;s.classList.add("cm-dialog");let o=typeof t.focus=="string"?n.querySelector(t.focus):t.focus?n.querySelector("input")||n.querySelector("button"):null;function a(l){if(s.contains(s.ownerDocument.activeElement))e.focus();i(l)}return{dom:s,top:t.top,mount:()=>{if(o){if("select"in o)o.select();else if("focus"in o)o.focus()}},destroy:()=>i(null)}}class Kt extends ai{compare(e){return this==e||this.constructor==e.constructor&&this.eq(e)}eq(e){return!1}destroy(e){}}Kt.prototype.elementClass="";Kt.prototype.toDOM=void 0;Kt.prototype.mapMode=rt.TrackBefore;Kt.prototype.startSide=Kt.prototype.endSide=-1;Kt.prototype.point=!0;var Ol=Z.define(),sk=Z.define(),ok={class:"",renderEmptyElements:!1,elementStyle:"",markers:()=>se.empty,lineMarker:()=>null,widgetMarker:()=>null,lineMarkerChange:null,initialSpacer:null,updateSpacer:null,domEventHandlers:{},side:"before"},Dr=Z.define();function em(e){return[tm(),Dr.of({...ok,...e})]}var Jl=Z.define({combine:(e)=>e.some((t)=>t)});function tm(e){let t=[ak];if(e&&e.fixed===!1)t.push(Jl.of(!0));return t}var ak=gt.fromClass(class{constructor(e){this.view=e,this.domAfter=null,this.prevViewport=e.viewport,this.dom=document.createElement("div"),this.dom.className="cm-gutters cm-gutters-before",this.dom.setAttribute("aria-hidden","true"),this.dom.style.minHeight=this.view.contentHeight/this.view.scaleY+"px",this.gutters=e.state.facet(Dr).map((t)=>new tc(e,t)),this.fixed=!e.state.facet(Jl);for(let t of this.gutters)if(t.config.side=="after")this.getDOMAfter().appendChild(t.dom);else this.dom.appendChild(t.dom);if(this.fixed)this.dom.style.position="sticky";this.syncGutters(!1),e.scrollDOM.insertBefore(this.dom,e.contentDOM)}getDOMAfter(){if(!this.domAfter)this.domAfter=document.createElement("div"),this.domAfter.className="cm-gutters cm-gutters-after",this.domAfter.setAttribute("aria-hidden","true"),this.domAfter.style.minHeight=this.view.contentHeight/this.view.scaleY+"px",this.domAfter.style.position=this.fixed?"sticky":"",this.view.scrollDOM.appendChild(this.domAfter);return this.domAfter}update(e){if(this.updateGutters(e)){let t=this.prevViewport,i=e.view.viewport,n=Math.min(t.to,i.to)-Math.max(t.from,i.from);this.syncGutters(n<(i.to-i.from)*0.8)}if(e.geometryChanged){let t=this.view.contentHeight/this.view.scaleY+"px";if(this.dom.style.minHeight=t,this.domAfter)this.domAfter.style.minHeight=t}if(this.view.state.facet(Jl)!=!this.fixed){if(this.fixed=!this.fixed,this.dom.style.position=this.fixed?"sticky":"",this.domAfter)this.domAfter.style.position=this.fixed?"sticky":""}this.prevViewport=e.view.viewport}syncGutters(e){let t=this.dom.nextSibling;if(e){if(this.dom.remove(),this.domAfter)this.domAfter.remove()}let i=se.iter(this.view.state.facet(Ol),this.view.viewport.from),n=[],r=this.gutters.map((s)=>new im(s,this.view.viewport,-this.view.documentPadding.top));for(let s of this.view.viewportLineBlocks){if(n.length)n=[];if(Array.isArray(s.type)){let o=!0;for(let a of s.type)if(a.type==at.Text&&o){ec(i,n,a.from);for(let l of r)l.line(this.view,a,n);o=!1}else if(a.widget)for(let l of r)l.widget(this.view,a)}else if(s.type==at.Text){ec(i,n,s.from);for(let o of r)o.line(this.view,s,n)}else if(s.widget)for(let o of r)o.widget(this.view,s)}for(let s of r)s.finish();if(e){if(this.view.scrollDOM.insertBefore(this.dom,t),this.domAfter)this.view.scrollDOM.appendChild(this.domAfter)}}updateGutters(e){let t=e.startState.facet(Dr),i=e.state.facet(Dr),n=e.docChanged||e.heightChanged||e.viewportChanged||!se.eq(e.startState.facet(Ol),e.state.facet(Ol),e.view.viewport.from,e.view.viewport.to);if(t==i){for(let r of this.gutters)if(r.update(e))n=!0}else{n=!0;let r=[];for(let s of i){let o=t.indexOf(s);if(o<0)r.push(new tc(this.view,s));else this.gutters[o].update(e),r.push(this.gutters[o])}for(let s of this.gutters)if(s.dom.remove(),r.indexOf(s)<0)s.destroy();for(let s of r)if(s.config.side=="after")this.getDOMAfter().appendChild(s.dom);else this.dom.appendChild(s.dom);this.gutters=r}return n}destroy(){for(let e of this.gutters)e.destroy();if(this.dom.remove(),this.domAfter)this.domAfter.remove()}},{provide:(e)=>J.coveredMargins.of((t)=>{var i;let n=t.plugin(e);if(!n||n.gutters.length==0||!n.fixed)return null;let r=n.dom.getBoundingClientRect(),s=(i=n.domAfter)===null||i===void 0?void 0:i.getBoundingClientRect();return t.textDirection==Le.LTR?{left:r.right,right:s===null||s===void 0?void 0:s.left,elt:n.dom}:{right:r.left,left:s===null||s===void 0?void 0:s.right,elt:n.dom}})});function Tp(e){return Array.isArray(e)?e:[e]}function ec(e,t,i){while(e.value&&e.from<=i){if(e.from==i)t.push(e.value);e.next()}}class im{constructor(e,t,i){this.gutter=e,this.height=i,this.i=0,this.cursor=se.iter(e.markers,t.from)}addElement(e,t,i){let{gutter:n}=this,r=(t.top-this.height)/e.scaleY,s=t.height/e.scaleY;if(this.i==n.elements.length){let o=new uc(e,s,r,i);n.elements.push(o),n.dom.appendChild(o.dom)}else n.elements[this.i].update(e,s,r,i);this.height=t.bottom,this.i++}line(e,t,i){let n=[];if(ec(this.cursor,n,t.from),i.length)n=n.concat(i);let r=this.gutter.config.lineMarker(e,t,n);if(r)n.unshift(r);let s=this.gutter;if(n.length==0&&!s.config.renderEmptyElements)return;this.addElement(e,t,n)}widget(e,t){let i=this.gutter.config.widgetMarker(e,t.widget,t),n=i?[i]:null;for(let r of e.state.facet(sk)){let s=r(e,t.widget,t);if(s)(n||(n=[])).push(s)}if(n)this.addElement(e,t,n)}finish(){let e=this.gutter;while(e.elements.length>this.i){let t=e.elements.pop();e.dom.removeChild(t.dom),t.destroy()}}}class tc{constructor(e,t){this.view=e,this.config=t,this.elements=[],this.spacer=null,this.dom=document.createElement("div"),this.dom.className="cm-gutter"+(this.config.class?" "+this.config.class:"");for(let i in t.domEventHandlers)this.dom.addEventListener(i,(n)=>{let r=n.target,s;if(r!=this.dom&&this.dom.contains(r)){while(r.parentNode!=this.dom)r=r.parentNode;let a=r.getBoundingClientRect();s=(a.top+a.bottom)/2}else s=n.clientY;let o=e.lineBlockAtHeight(s-e.documentTop);if(t.domEventHandlers[i](e,o,n))n.preventDefault()});if(this.markers=Tp(t.markers(e)),t.initialSpacer)this.spacer=new uc(e,0,0,[t.initialSpacer(e)]),this.dom.appendChild(this.spacer.dom),this.spacer.dom.style.cssText+="visibility: hidden; pointer-events: none"}update(e){let t=this.markers;if(this.markers=Tp(this.config.markers(e.view)),this.spacer&&this.config.updateSpacer){let n=this.config.updateSpacer(this.spacer.markers[0],e);if(n!=this.spacer.markers[0])this.spacer.update(e.view,0,0,[n])}let i=e.view.viewport;return!se.eq(this.markers,t,i.from,i.to)||(this.config.lineMarkerChange?this.config.lineMarkerChange(e):!1)}destroy(){for(let e of this.elements)e.destroy()}}class uc{constructor(e,t,i,n){this.height=-1,this.above=0,this.markers=[],this.dom=document.createElement("div"),this.dom.className="cm-gutterElement",this.update(e,t,i,n)}update(e,t,i,n){if(this.height!=t)this.height=t,this.dom.style.height=t+"px";if(this.above!=i)this.dom.style.marginTop=(this.above=i)?i+"px":"";if(!lk(this.markers,n))this.setMarkers(e,n)}setMarkers(e,t){let i="cm-gutterElement",n=this.dom.firstChild;for(let r=0,s=0;;){let o=s,a=r<t.length?t[r++]:null,l=!1;if(a){let c=a.elementClass;if(c)i+=" "+c;for(let h=s;h<this.markers.length;h++)if(this.markers[h].compare(a)){o=h,l=!0;break}}else o=this.markers.length;while(s<o){let c=this.markers[s++];if(c.toDOM){c.destroy(n);let h=n.nextSibling;n.remove(),n=h}}if(!a)break;if(a.toDOM)if(l)n=n.nextSibling;else this.dom.insertBefore(a.toDOM(e),n);if(l)s++}this.dom.className=i,this.markers=t}destroy(){this.setMarkers(null,[])}}function lk(e,t){if(e.length!=t.length)return!1;for(let i=0;i<e.length;i++)if(!e[i].compare(t[i]))return!1;return!0}var ck=Z.define(),hk=Z.define(),On=Z.define({combine(e){return Mn(e,{formatNumber:String,domEventHandlers:{}},{domEventHandlers(t,i){let n=Object.assign({},t);for(let r in i){let s=n[r],o=i[r];n[r]=s?(a,l,c)=>s(a,l,c)||o(a,l,c):o}return n}})}});class co extends Kt{constructor(e){super();this.number=e}eq(e){return this.number==e.number}toDOM(){return document.createTextNode(this.number)}}function Rl(e,t){return e.state.facet(On).formatNumber(t,e.state)}var dk=Dr.compute([On],(e)=>({class:"cm-lineNumbers",renderEmptyElements:!1,markers(t){return t.state.facet(ck)},lineMarker(t,i,n){if(n.some((r)=>r.toDOM))return null;return new co(Rl(t,t.state.doc.lineAt(i.from).number))},widgetMarker:(t,i,n)=>{for(let r of t.state.facet(hk)){let s=r(t,i,n);if(s)return s}return null},lineMarkerChange:(t)=>t.startState.facet(On)!=t.state.facet(On),initialSpacer(t){return new co(Rl(t,Op(t.state.doc.lines)))},updateSpacer(t,i){let n=Rl(i.view,Op(i.view.state.doc.lines));return n==t.number?t:new co(n)},domEventHandlers:e.facet(On).domEventHandlers,side:"before"}));function fc(e={}){return[On.of(e),tm(),dk]}function Op(e){let t=9;while(t<e)t=t*10+9;return t}var pc,Hn=new oe;function uk(e){return Z.define({combine:e?(t)=>t.concat(e):void 0})}var fk=new oe;class xt{constructor(e,t,i=[],n=""){if(this.data=e,this.name=n,!ae.prototype.hasOwnProperty("tree"))Object.defineProperty(ae.prototype,"tree",{get(){return Ti(this)}});this.parser=t,this.extension=[Oi.of(this),ae.languageData.of((r,s,o)=>{let a=nm(r,s,o),l=a.type.prop(Hn);if(!l)return[];let c=r.facet(l),h=a.type.prop(fk);if(h){let d=a.resolve(s-a.from,o);for(let u of h)if(u.test(d,r)){let f=r.facet(u.facet);return u.type=="replace"?f:f.concat(c)}}return c})].concat(i)}isActiveAt(e,t,i=-1){return nm(e,t,i).type.prop(Hn)==this.data}findRegions(e){let t=e.facet(Oi);if((t===null||t===void 0?void 0:t.data)==this.data)return[{from:0,to:e.doc.length}];if(!t||!t.allowsNesting)return[];let i=[],n=(r,s)=>{if(r.prop(Hn)==this.data){i.push({from:s,to:s+r.length});return}let o=r.prop(oe.mounted);if(o){if(o.tree.prop(Hn)==this.data){if(o.overlay)for(let a of o.overlay)i.push({from:a.from+s,to:a.to+s});else i.push({from:s,to:s+r.length});return}else if(o.overlay){let a=i.length;if(n(o.tree,o.overlay[0].from+s),i.length>a)return}}for(let a=0;a<r.children.length;a++){let l=r.children[a];if(l instanceof ke)n(l,r.positions[a]+s)}};return n(Ti(e),0),i}get allowsNesting(){return!0}}xt.setState=fe.define();function nm(e,t,i){let n=e.facet(Oi),r=Ti(e).topNode;if(!n||n.allowsNesting){for(let s=r;s;s=s.enter(t,i,ve.ExcludeBuffers|ve.EnterBracketed))if(s.type.isTop)r=s}return r}class Ur extends xt{constructor(e,t,i){super(e,t,[],i);this.parser=t}static define(e){let t=uk(e.languageData);return new Ur(t,e.parser.configure({props:[Hn.add((i)=>i.isTop?t:void 0)]}),e.name)}configure(e,t){return new Ur(this.data,this.parser.configure(e),t||this.name)}get allowsNesting(){return this.parser.hasWrappers()}}function Ti(e){let t=e.field(xt.state,!1);return t?t.tree:ke.empty}class dm{constructor(e){this.doc=e,this.cursorPos=0,this.string="",this.cursor=e.iter()}get length(){return this.doc.length}syncTo(e){return this.string=this.cursor.next(e-this.cursorPos).value,this.cursorPos=e+this.string.length,this.cursorPos-this.string.length}chunk(e){return this.syncTo(e),this.string}get lineChunks(){return!0}read(e,t){let i=this.cursorPos-this.string.length;if(e<i||t>=this.cursorPos)return this.doc.sliceString(e,t);else return this.string.slice(e-i,t-i)}}var Kr=null;class Co{constructor(e,t,i=[],n,r,s,o,a){this.parser=e,this.state=t,this.fragments=i,this.tree=n,this.treeLen=r,this.viewport=s,this.skipped=o,this.scheduleOn=a,this.parse=null,this.tempSkipped=[]}static create(e,t,i){return new Co(e,t,[],ke.empty,0,i,[],null)}startParse(){return this.parser.startParse(new dm(this.state.doc),this.fragments)}work(e,t){if(t!=null&&t>=this.state.doc.length)t=void 0;if(this.tree!=ke.empty&&this.isDone(t!==null&&t!==void 0?t:this.state.doc.length))return this.takeTree(),!0;return this.withContext(()=>{var i;if(typeof e=="number"){let n=Date.now()+e;e=()=>Date.now()>n}if(!this.parse)this.parse=this.startParse();if(t!=null&&(this.parse.stoppedAt==null||this.parse.stoppedAt>t)&&t<this.state.doc.length)this.parse.stopAt(t);for(;;){let n=this.parse.advance();if(n)if(this.fragments=this.withoutTempSkipped(vi.addTree(n,this.fragments,this.parse.stoppedAt!=null)),this.treeLen=(i=this.parse.stoppedAt)!==null&&i!==void 0?i:this.state.doc.length,this.tree=n,this.parse=null,this.treeLen<(t!==null&&t!==void 0?t:this.state.doc.length))this.parse=this.startParse();else return!0;if(e())return!1}})}takeTree(){let e,t;if(this.parse&&(e=this.parse.parsedPos)>=this.treeLen){if(this.parse.stoppedAt==null||this.parse.stoppedAt>e)this.parse.stopAt(e);this.withContext(()=>{while(!(t=this.parse.advance()));}),this.treeLen=e,this.tree=t,this.fragments=this.withoutTempSkipped(vi.addTree(this.tree,this.fragments,!0)),this.parse=null}}withContext(e){let t=Kr;Kr=this;try{return e()}finally{Kr=t}}withoutTempSkipped(e){for(let t;t=this.tempSkipped.pop();)e=rm(e,t.from,t.to);return e}changes(e,t){let{fragments:i,tree:n,treeLen:r,viewport:s,skipped:o}=this;if(this.takeTree(),!e.empty){let a=[];if(e.iterChangedRanges((l,c,h,d)=>a.push({fromA:l,toA:c,fromB:h,toB:d})),i=vi.applyChanges(i,a),n=ke.empty,r=0,s={from:e.mapPos(s.from,-1),to:e.mapPos(s.to,1)},this.skipped.length){o=[];for(let l of this.skipped){let c=e.mapPos(l.from,1),h=e.mapPos(l.to,-1);if(c<h)o.push({from:c,to:h})}}}return new Co(this.parser,t,i,n,r,s,o,this.scheduleOn)}updateViewport(e){if(this.viewport.from==e.from&&this.viewport.to==e.to)return!1;this.viewport=e;let t=this.skipped.length;for(let i=0;i<this.skipped.length;i++){let{from:n,to:r}=this.skipped[i];if(n<e.to&&r>e.from)this.fragments=rm(this.fragments,n,r),this.skipped.splice(i--,1)}if(this.skipped.length>=t)return!1;return this.reset(),!0}reset(){if(this.parse)this.takeTree(),this.parse=null}skipUntilInView(e,t){this.skipped.push({from:e,to:t})}static getSkippingParser(e){return new class extends wr{createParse(t,i,n){let r=n[0].from,s=n[n.length-1].to;return{parsedPos:r,advance(){let a=Kr;if(a){for(let l of n)a.tempSkipped.push(l);if(e)a.scheduleOn=a.scheduleOn?Promise.all([a.scheduleOn,e]):e}return this.parsedPos=s,new ke($e.none,[],[],s-r)},stoppedAt:null,stopAt(){}}}}}isDone(e){e=Math.min(e,this.state.doc.length);let t=this.fragments;return this.treeLen>=e&&t.length&&t[0].from==0&&t[0].to>=e}static get(){return Kr}}function rm(e,t,i){return vi.applyChanges(e,[{fromA:t,toA:i,fromB:t,toB:i}])}class Nn{constructor(e){this.context=e,this.tree=e.tree}apply(e){if(!e.docChanged&&this.tree==this.context.tree)return this;let t=this.context.changes(e.changes,e.state),i=this.context.treeLen==e.startState.doc.length?void 0:Math.max(e.changes.mapPos(this.context.treeLen),t.viewport.to);if(!t.work(20,i))t.takeTree();return new Nn(t)}static init(e){let t=Math.min(3000,e.doc.length),i=Co.create(e.facet(Oi).parser,e,{from:0,to:t});if(!i.work(20,t))i.takeTree();return new Nn(i)}}xt.state=ft.define({create:Nn.init,update(e,t){for(let i of t.effects)if(i.is(xt.setState))return i.value;if(t.startState.facet(Oi)!=t.state.facet(Oi))return Nn.init(t.state);return e.apply(t)}});var um=(e)=>{let t=setTimeout(()=>e(),500);return()=>clearTimeout(t)};if(typeof requestIdleCallback<"u")um=(e)=>{let t=-1,i=setTimeout(()=>{t=requestIdleCallback(e,{timeout:400})},100);return()=>t<0?clearTimeout(i):cancelIdleCallback(t)};var gc=typeof navigator<"u"&&((pc=navigator.scheduling)===null||pc===void 0?void 0:pc.isInputPending)?()=>navigator.scheduling.isInputPending():null,pk=gt.fromClass(class{constructor(t){this.view=t,this.working=null,this.workScheduled=0,this.chunkEnd=-1,this.chunkBudget=-1,this.work=this.work.bind(this),this.scheduleWork()}update(t){let i=this.view.state.field(xt.state).context;if(i.updateViewport(t.view.viewport)||this.view.viewport.to>i.treeLen)this.scheduleWork();if(t.docChanged||t.selectionSet){if(this.view.hasFocus)this.chunkBudget+=50;this.scheduleWork()}this.checkAsyncSchedule(i)}scheduleWork(){if(this.working)return;let{state:t}=this.view,i=t.field(xt.state);if(i.tree!=i.context.tree||!i.context.isDone(t.doc.length))this.working=um(this.work)}work(t){this.working=null;let i=Date.now();if(this.chunkEnd<i&&(this.chunkEnd<0||this.view.hasFocus))this.chunkEnd=i+30000,this.chunkBudget=3000;if(this.chunkBudget<=0)return;let{state:n,viewport:{to:r}}=this.view,s=n.field(xt.state);if(s.tree==s.context.tree&&s.context.isDone(r+1e5))return;let o=Date.now()+Math.min(this.chunkBudget,100,t&&!gc?Math.max(25,t.timeRemaining()-5):1e9),a=s.context.treeLen<r&&n.doc.length>r+1000,l=s.context.work(()=>gc&&gc()||Date.now()>o,r+(a?0:1e5));if(this.chunkBudget-=Date.now()-i,l||this.chunkBudget<=0)s.context.takeTree(),this.view.dispatch({effects:xt.setState.of(new Nn(s.context))});if(this.chunkBudget>0&&!(l&&!a))this.scheduleWork();this.checkAsyncSchedule(s.context)}checkAsyncSchedule(t){if(t.scheduleOn)this.workScheduled++,t.scheduleOn.then(()=>this.scheduleWork()).catch((i)=>Ft(this.view.state,i)).then(()=>this.workScheduled--),t.scheduleOn=null}destroy(){if(this.working)this.working()}isWorking(){return!!(this.working||this.workScheduled>0)}},{eventHandlers:{focus(){this.scheduleWork()}}}),Oi=Z.define({combine(e){return e.length?e[0]:null},enables:(e)=>[xt.state,pk,J.contentAttributes.compute([e],(t)=>{let i=t.facet(e);return i&&i.name?{"data-language":i.name}:{}})]});class yc{constructor(e,t=[]){this.language=e,this.support=t,this.extension=[e,t]}}var fm=new oe;function xc({except:e,units:t=1}={}){return(i)=>{let n=e&&e.test(i.textAfter);return i.baseIndent+(n?0:t*i.unit)}}var gk=Z.define(),kc=new oe;function pm(e){let{firstChild:t,lastChild:i}=e;return t&&t.to<i.from?{from:t.to,to:i.type.isError?e.to:i.from}:null}function mk(e,t,i){let n=Ti(e);if(n.length<i)return null;let r=n.resolveStack(i,1),s=null;for(let o=r;o;o=o.next){let a=o.node;if(a.to<=i||a.from>i)continue;if(s&&a.from<t)break;let l=a.type.prop(kc);if(l&&(a.to<n.length-50||n.length==e.doc.length||!wk(a))){let c=l(a,e);if(c&&c.from<=i&&c.from>=t&&c.to>i)s=c}}return s}function wk(e){let t=e.lastChild;return t&&t.to==e.to&&t.type.isError}function sm(e,t,i){for(let n of e.facet(gk)){let r=n(e,t,i);if(r)return r}return mk(e,t,i)}function gm(e,t){let i=t.mapPos(e.from,1),n=t.mapPos(e.to,-1);return i>=n?void 0:{from:i,to:n}}var mm=fe.define({map:gm}),Sc=fe.define({map:gm});var Lo=ft.define({create(){return le.none},update(e,t){if(t.isUserEvent("delete"))t.changes.iterChangedRanges((n,r)=>e=om(e,n,r));e=e.map(t.changes);let i=[];for(let n of t.effects)if(n.is(mm)&&!bk(e,n.value.from,n.value.to))i.push(n.value);else if(n.is(Sc))e=e.update({filter:(r,s)=>n.value.from!=r||n.value.to!=s,filterFrom:n.value.from,filterTo:n.value.to});if(i.length){let{preparePlaceholder:n}=t.state.facet(Cc),r=i.map((s)=>(!n?am:le.replace({widget:new bm(n(t.state,s))})).range(s.from,s.to));e=e.update({add:r})}if(t.selection)e=om(e,t.selection.main.head);return e},provide:(e)=>J.decorations.from(e),toJSON(e,t){let i=[];return e.between(0,t.doc.length,(n,r)=>{i.push(n,r)}),i},fromJSON(e){if(!Array.isArray(e)||e.length%2)throw RangeError("Invalid JSON for fold state");let t=[];for(let i=0;i<e.length;){let n=e[i++],r=e[i++];if(typeof n!="number"||typeof r!="number")throw RangeError("Invalid JSON for fold state");t.push(am.range(n,r))}return le.set(t,!0)}});function om(e,t,i=t){let n=!1;return e.between(t,i,(r,s)=>{if(r<i&&s>t)n=!0}),!n?e:e.update({filterFrom:t,filterTo:i,filter:(r,s)=>r>=i||s<=t})}function bc(e,t,i){var n;let r=null;return(n=e.field(Lo,!1))===null||n===void 0||n.between(t,i,(s,o)=>{if(!r||r.from>s)r={from:s,to:o}}),r}function bk(e,t,i){let n=!1;return e.between(t,t,(r,s)=>{if(r==t&&s==i)n=!0}),n}var vk={placeholderDOM:null,preparePlaceholder:null,placeholderText:"…"},Cc=Z.define({combine(e){return Mn(e,vk)}});function yk(e){let t=[Lo,kk];if(e)t.push(Cc.of(e));return t}function wm(e,t){let{state:i}=e,n=i.facet(Cc),r=(o)=>{let a=e.lineBlockAt(e.posAtDOM(o.target)),l=bc(e.state,a.from,a.to);if(l)e.dispatch({effects:Sc.of(l)});o.preventDefault()};if(n.placeholderDOM)return n.placeholderDOM(e,r,t);let s=document.createElement("span");return s.textContent=n.placeholderText,s.setAttribute("aria-label",i.phrase("folded code")),s.title=i.phrase("unfold"),s.className="cm-foldPlaceholder",s.onclick=r,s}var am=le.replace({widget:new class extends Ei{toDOM(e){return wm(e,null)}}});class bm extends Ei{constructor(e){super();this.value=e}eq(e){return this.value==e.value}toDOM(e){return wm(e,this.value)}}var xk={openText:"⌄",closedText:"›",markerDOM:null,domEventHandlers:{},foldingChanged:()=>!1};class So extends Kt{constructor(e,t){super();this.config=e,this.open=t}eq(e){return this.config==e.config&&this.open==e.open}toDOM(e){if(this.config.markerDOM)return this.config.markerDOM(this.open);let t=document.createElement("span");return t.textContent=this.open?this.config.openText:this.config.closedText,t.title=e.state.phrase(this.open?"Fold line":"Unfold line"),t}}function vm(e={}){let t={...xk,...e},i=new So(t,!0),n=new So(t,!1),r=gt.fromClass(class{constructor(o){this.from=o.viewport.from,this.markers=this.buildMarkers(o)}update(o){if(o.docChanged||o.viewportChanged||o.startState.facet(Oi)!=o.state.facet(Oi)||o.startState.field(Lo,!1)!=o.state.field(Lo,!1)||Ti(o.startState)!=Ti(o.state)||t.foldingChanged(o))this.markers=this.buildMarkers(o.view)}buildMarkers(o){let a=new ut;for(let l of o.viewportLineBlocks){let c=bc(o.state,l.from,l.to)?n:sm(o.state,l.from,l.to)?i:null;if(c)a.add(l.from,l.from,c)}return a.finish()}}),{domEventHandlers:s}=t;return[r,em({class:"cm-foldGutter",markers(o){var a;return((a=o.plugin(r))===null||a===void 0?void 0:a.markers)||se.empty},initialSpacer(){return new So(t,!1)},domEventHandlers:{...s,click:(o,a,l)=>{if(s.click&&s.click(o,a,l))return!0;let c=bc(o.state,a.from,a.to);if(c)return o.dispatch({effects:Sc.of(c)}),!0;let h=sm(o.state,a.from,a.to);if(h)return o.dispatch({effects:mm.of(h)}),!0;return!1}}}),yk()]}var kk=J.baseTheme({".cm-foldPlaceholder":{backgroundColor:"#eee",border:"1px solid #ddd",color:"#888",borderRadius:".2em",margin:"0 1px",padding:"0 1px",cursor:"pointer"},".cm-foldGutter span":{padding:"0 1px",cursor:"pointer"}});class Vn{constructor(e,t){this.specs=e;let i;function n(o){let a=At.newName();return(i||(i=Object.create(null)))["."+a]=o,a}let r=typeof t.all=="string"?t.all:t.all?n(t.all):void 0,s=t.scope;this.scope=s instanceof xt?(o)=>o.prop(Hn)==s.data:s?(o)=>o==s:void 0,this.style=nl(e.map((o)=>({tag:o.tag,class:o.class||n(Object.assign({},o,{tag:null}))})),{all:r}).style,this.module=i?new At(i):null,this.themeType=t.themeType}static define(e,t){return new Vn(e,t||{})}}var vc=Z.define(),ym=Z.define({combine(e){return e.length?[e[0]]:null}});function mc(e){let t=e.facet(vc);return t.length?t:e.facet(ym)}function xm(e,t){let i=[Sk],n;if(e instanceof Vn){if(e.module)i.push(J.styleModule.of(e.module));n=e.themeType}if(t===null||t===void 0?void 0:t.fallback)i.push(ym.of(e));else if(n)i.push(vc.computeN([J.darkTheme],(r)=>r.facet(J.darkTheme)==(n=="dark")?[e]:[]));else i.push(vc.of(e));return i}class km{constructor(e){this.markCache=Object.create(null),this.tree=Ti(e.state),this.decorations=this.buildDeco(e,mc(e.state)),this.decoratedTo=e.viewport.to}update(e){let t=Ti(e.state),i=mc(e.state),n=i!=mc(e.startState),{viewport:r}=e.view,s=e.changes.mapPos(this.decoratedTo,1);if(t.length<r.to&&!n&&t.type==this.tree.type&&s>=r.to)this.decorations=this.decorations.map(e.changes),this.decoratedTo=s;else if(t!=this.tree||e.viewportChanged||n)this.tree=t,this.decorations=this.buildDeco(e.view,i),this.decoratedTo=r.to}buildDeco(e,t){if(!t||!this.tree.length)return le.none;let i=new ut;for(let{from:n,to:r}of e.visibleRanges)gf(this.tree,t,(s,o,a)=>{i.add(s,o,this.markCache[a]||(this.markCache[a]=le.mark({class:a})))},n,r);return i.finish()}}var Sk=Ci.high(gt.fromClass(km,{decorations:(e)=>e.decorations})),vT=Vn.define([{tag:N.meta,color:"#404740"},{tag:N.link,textDecoration:"underline"},{tag:N.heading,textDecoration:"underline",fontWeight:"bold"},{tag:N.emphasis,fontStyle:"italic"},{tag:N.strong,fontWeight:"bold"},{tag:N.strikethrough,textDecoration:"line-through"},{tag:N.keyword,color:"#708"},{tag:[N.atom,N.bool,N.url,N.contentSeparator,N.labelName],color:"#219"},{tag:[N.literal,N.inserted],color:"#164"},{tag:[N.string,N.deleted],color:"#a11"},{tag:[N.regexp,N.escape,N.special(N.string)],color:"#e40"},{tag:N.definition(N.variableName),color:"#00f"},{tag:N.local(N.variableName),color:"#30a"},{tag:[N.typeName,N.namespace],color:"#085"},{tag:N.className,color:"#167"},{tag:[N.special(N.variableName),N.macroName],color:"#256"},{tag:N.definition(N.propertyName),color:"#00c"},{tag:N.comment,color:"#940"},{tag:N.invalid,color:"#f00"}]);var Ck=Object.create(null),lm=[$e.none];var cm=[],hm=Object.create(null),Lk=Object.create(null);for(let[e,t]of[["variable","variableName"],["variable-2","variableName.special"],["string-2","string.special"],["def","variableName.definition"],["tag","tagName"],["attribute","attributeName"],["type","typeName"],["builtin","variableName.standard"],["qualifier","modifier"],["error","invalid"],["header","heading"],["property","propertyName"]])Lk[e]=Mk(Ck,t);function wc(e,t){if(cm.indexOf(e)>-1)return;cm.push(e),console.warn(t)}function Mk(e,t){let i=[];for(let a of t.split(" ")){let l=[];for(let c of a.split(".")){let h=e[c]||N[c];if(!h)wc(c,`Unknown highlighting tag ${c}`);else if(typeof h=="function")if(!l.length)wc(c,`Modifier ${c} used at start of tag`);else l=l.map(h);else if(l.length)wc(c,`Tag ${c} used as modifier`);else l=Array.isArray(h)?h:[h]}for(let c of l)i.push(c)}if(!i.length)return 0;let n=t.replace(/ /g,"_"),r=n+" "+i.map((a)=>a.id),s=hm[r];if(s)return s.id;let o=hm[r]=$e.define({id:lm.length,name:n,props:[Vs({[n]:i})]});return lm.push(o),o.id}var yT={rtl:le.mark({class:"cm-iso",inclusive:!0,attributes:{dir:"rtl"},bidiIsolate:Le.RTL}),ltr:le.mark({class:"cm-iso",inclusive:!0,attributes:{dir:"ltr"},bidiIsolate:Le.LTR}),auto:le.mark({class:"cm-iso",inclusive:!0,attributes:{dir:"auto"},bidiIsolate:null})};var Ak=Ur.define({name:"json",parser:wf.configure({props:[fm.add({Object:xc({except:/^\s*\}/}),Array:xc({except:/^\s*\]/})}),kc.add({"Object Array":pm})]}),languageData:{closeBrackets:{brackets:["[","{",'"']},indentOnInput:/^\s*[\}\]]$/}});function Sm(){return new yc(Ak)}var Cm=typeof String.prototype.normalize=="function"?(e)=>e.normalize("NFKD"):(e)=>e;class jn{constructor(e,t,i=0,n=e.length,r,s){this.test=s,this.value={from:0,to:0,precise:!1},this.done=!1,this.matches=[],this.buffer="",this.bufferPos=0,this.iter=e.iterRange(i,n),this.bufferStart=i,this.normalize=r?(o)=>r(Cm(o)):Cm,this.query=this.normalize(t)}peek(){if(this.bufferPos==this.buffer.length){if(this.bufferStart+=this.buffer.length,this.iter.next(),this.iter.done)return-1;this.bufferPos=0,this.buffer=this.iter.value}return Ys(this.buffer,this.bufferPos)}next(){while(this.matches.length)this.matches.pop();return this.nextOverlapping()}nextOverlapping(){for(;;){let e=this.peek();if(e<0)return this.done=!0,this;let t=Ff(e),i=this.bufferStart+this.bufferPos;this.bufferPos+=Qs(e);let n=this.normalize(t);if(n.length)for(let r=0,s=i,o=!0;;r++){let a=n.charCodeAt(r),l=this.match(a,s,o,this.bufferPos+this.bufferStart,r==n.length-1);if(l)return this.value=l,this;if(r==n.length-1)break;if(o&&r<t.length&&t.charCodeAt(r)==a)s++;else o=!1}}}match(e,t,i,n,r){let s=null;for(let o=0;o<this.matches.length;){let a=this.matches[o],l=!1;if(this.query.charCodeAt(a.index)==e)if(a.index==this.query.length-1)s={from:a.from,to:n,precise:r&&a.precise};else a.index++,l=!0;if(l)o++;else this.matches.splice(o,1)}if(this.query.charCodeAt(0)==e)if(this.query.length==1)s={from:t,to:n,precise:i&&r};else this.matches.push({from:t,index:1,precise:i});if(s&&this.test&&!this.test(s.from,s.to,this.buffer,this.bufferStart))s=null;return s}}if(typeof Symbol<"u")jn.prototype[Symbol.iterator]=function(){return this};var Mm={from:-1,to:-1,match:/.*/.exec(""),precise:!0},Ec="gm"+(/x/.unicode==null?"":"u");class Tc{constructor(e,t,i,n=0,r=e.length){if(this.text=e,this.to=r,this.curLine="",this.done=!1,this.value=Mm,/\\[sWDnr]|\n|\r|\[\^/.test(t))return new Oc(e,t,i,n,r);this.re=new RegExp(t,Ec+((i===null||i===void 0?void 0:i.ignoreCase)?"i":"")),this.test=i===null||i===void 0?void 0:i.test,this.iter=e.iter();let s=e.lineAt(n);this.curLineStart=s.from,this.matchPos=To(e,n),this.getLine(this.curLineStart)}getLine(e){if(this.iter.next(e),this.iter.lineBreak)this.curLine="";else{if(this.curLine=this.iter.value,this.curLineStart+this.curLine.length>this.to)this.curLine=this.curLine.slice(0,this.to-this.curLineStart);this.iter.next()}}nextLine(){if(this.curLineStart=this.curLineStart+this.curLine.length+1,this.curLineStart>this.to)this.curLine="";else this.getLine(0)}next(){for(let e=this.matchPos-this.curLineStart;;){this.re.lastIndex=e;let t=this.matchPos<=this.to&&this.re.exec(this.curLine);if(t){let i=this.curLineStart+t.index,n=i+t[0].length;if(this.matchPos=To(this.text,n+(i==n?1:0)),i==this.curLineStart+this.curLine.length)this.nextLine();if((i<n||i>this.value.to)&&(!this.test||this.test(i,n,t)))return this.value={from:i,to:n,precise:!0,match:t},this;e=this.matchPos-this.curLineStart}else if(this.curLineStart+this.curLine.length<this.to)this.nextLine(),e=0;else return this.done=!0,this}}}var Lc=new WeakMap;class Gn{constructor(e,t){this.from=e,this.text=t}get to(){return this.from+this.text.length}static get(e,t,i){let n=Lc.get(e);if(!n||n.from>=i||n.to<=t){let o=new Gn(t,e.sliceString(t,i));return Lc.set(e,o),o}if(n.from==t&&n.to==i)return n;let{text:r,from:s}=n;if(s>t)r=e.sliceString(t,s)+r,s=t;if(n.to<i)r+=e.sliceString(n.to,i);return Lc.set(e,new Gn(s,r)),new Gn(t,r.slice(t-s,i-s))}}class Oc{constructor(e,t,i,n,r){this.text=e,this.to=r,this.done=!1,this.value=Mm,this.matchPos=To(e,n),this.re=new RegExp(t,Ec+((i===null||i===void 0?void 0:i.ignoreCase)?"i":"")),this.test=i===null||i===void 0?void 0:i.test,this.flat=Gn.get(e,n,this.chunkEnd(n+5000))}chunkEnd(e){return e>=this.to?this.to:this.text.lineAt(e).to}next(){for(;;){let e=this.re.lastIndex=this.matchPos-this.flat.from,t=this.re.exec(this.flat.text);if(t&&!t[0]&&t.index==e)this.re.lastIndex=e+1,t=this.re.exec(this.flat.text);if(t){let i=this.flat.from+t.index,n=i+t[0].length;if(this.flat.to>=this.to||t.index+t[0].length<=this.flat.text.length-10){if(this.matchPos=To(this.text,n+(i==n?1:0)),this.test&&!this.test(i,n,t))continue;return this.value={from:i,to:n,precise:!0,match:t},this}}if(this.flat.to==this.to)return this.done=!0,this;this.flat=Gn.get(this.text,this.flat.from,this.chunkEnd(this.flat.from+this.flat.text.length*2))}}}if(typeof Symbol<"u")Tc.prototype[Symbol.iterator]=Oc.prototype[Symbol.iterator]=function(){return this};function Ek(e){try{return new RegExp(e,Ec),!0}catch(t){return!1}}function To(e,t){if(t>=e.length)return t;let i=e.lineAt(t),n;while(t<i.to&&(n=i.text.charCodeAt(t-i.from))>=56320&&n<57344)t++;return t}var Tk=(e)=>{let t=Xg(e,"cm-goto-line");if(t){let o=t.dom.querySelector("input[type=text]");if(o)o.select();return!0}let{state:i}=e,n=String(i.doc.lineAt(e.state.selection.main.head).number),{close:r,result:s}=Qg(e,{class:"cm-goto-line",label:i.phrase("Go to line"),input:{type:"text",name:"line",value:n},focus:!0,submitLabel:i.phrase("go")});return s.then((o)=>{let a=o&&/^([+-])?(\d+)?(:\d+)?(%)?$/.exec(o.elements.line.value);if(!a){e.dispatch({effects:r});return}let l=i.doc.lineAt(i.selection.main.head),[,c,h,d,u]=a,f=d?+d.slice(1):0,m=h?+h:l.number;if(h&&u){let y=m/100;if(c)y=y*(c=="-"?-1:1)+l.number/i.doc.lines;m=Math.round(i.doc.lines*y)}else if(h&&c)m=m*(c=="-"?-1:1)+l.number;let b=i.doc.line(Math.max(1,Math.min(i.doc.lines,m))),v=G.cursor(b.from+Math.max(0,Math.min(f,b.length)));e.dispatch({effects:[r,J.scrollIntoView(v.from,{y:"center"})],selection:v})}),!0};var Ok=({state:e,dispatch:t})=>{let{selection:i}=e,n=G.create(i.ranges.map((r)=>e.wordAt(r.head)||G.cursor(r.head)),i.mainIndex);if(n.eq(i))return!1;return t(e.update({selection:n})),!0};function Rk(e,t){let{main:i,ranges:n}=e.selection,r=e.wordAt(i.head),s=r&&r.from==i.from&&r.to==i.to;for(let o=!1,a=new jn(e.doc,t,n[n.length-1].to);;)if(a.next(),a.done){if(o)return null;a=new jn(e.doc,t,0,Math.max(0,n[n.length-1].from-1)),o=!0}else{if(o&&n.some((l)=>l.from==a.value.from))continue;if(s){let l=e.wordAt(a.value.from);if(!l||l.from!=a.value.from||l.to!=a.value.to)continue}return a.value}}var Fk=({state:e,dispatch:t})=>{let{ranges:i}=e.selection;if(i.some((s)=>s.from===s.to))return Ok({state:e,dispatch:t});let n=e.sliceDoc(i[0].from,i[0].to);if(e.selection.ranges.some((s)=>e.sliceDoc(s.from,s.to)!=n))return!1;let r=Rk(e,n);if(!r)return!1;return t(e.update({selection:e.selection.addRange(G.range(r.from,r.to),!1),effects:J.scrollIntoView(r.to)})),!0},Yi=Z.define({combine(e){return Mn(e,{top:!1,caseSensitive:!1,literal:!1,regexp:!1,wholeWord:!1,createPanel:(t)=>new _m(t),scrollToMatch:(t)=>J.scrollIntoView(t)})}});function Am(e){return e?[Yi.of(e),Ac]:Ac}class Rc{constructor(e){this.search=e.search,this.caseSensitive=!!e.caseSensitive,this.literal=!!e.literal,this.regexp=!!e.regexp,this.replace=e.replace||"",this.valid=!!this.search&&(!this.regexp||Ek(this.search)),this.unquoted=this.unquote(this.search),this.wholeWord=!!e.wholeWord,this.test=e.test}unquote(e){return this.literal?e:e.replace(/\\([nrt\\])/g,(t,i)=>i=="n"?`
`:i=="r"?"\r":i=="t"?"\t":"\\")}eq(e){return this.search==e.search&&this.replace==e.replace&&this.caseSensitive==e.caseSensitive&&this.regexp==e.regexp&&this.wholeWord==e.wholeWord&&this.test==e.test}create(){return this.regexp?new Tm(this):new Em(this)}getCursor(e,t=0,i){let n=e.doc?e:ae.create({doc:e});if(i==null)i=n.doc.length;return this.regexp?Wn(this,n,t,i):qn(this,n,t,i)}}class Fc{constructor(e){this.spec=e}}function Ik(e,t,i){return(n,r,s,o)=>{if(i&&!i(n,r,s,o))return!1;let a=n>=o&&r<=o+s.length?s.slice(n-o,r-o):t.doc.sliceString(n,r);return e(a,t,n,r)}}function qn(e,t,i,n){let r;if(e.wholeWord)r=_k(t.doc,t.charCategorizer(t.selection.main.head));if(e.test)r=Ik(e.test,t,r);return new jn(t.doc,e.unquoted,i,n,e.caseSensitive?void 0:(s)=>s.toLowerCase(),r)}function _k(e,t){return(i,n,r,s)=>{if(s>=i||s+r.length<=n)s=Math.max(0,i-2),r=e.sliceString(s,Math.min(e.length,n+2));return(t(Oo(r,i-s))!=Ie.Word||t(Ro(r,i-s))!=Ie.Word)&&(t(Ro(r,n-s))!=Ie.Word||t(Oo(r,n-s))!=Ie.Word)}}class Em extends Fc{constructor(e){super(e)}nextMatch(e,t,i){let n=qn(this.spec,e,i,e.doc.length).nextOverlapping();if(n.done){let r=Math.min(e.doc.length,t+this.spec.unquoted.length);n=qn(this.spec,e,0,r).nextOverlapping()}return n.done||n.value.from==t&&n.value.to==i?null:n.value}prevMatchInRange(e,t,i){for(let n=i;;){let r=Math.max(t,n-1e4-this.spec.unquoted.length),s=qn(this.spec,e,r,n),o=null;while(!s.nextOverlapping().done)o=s.value;if(o)return o;if(r==t)return null;n-=1e4}}prevMatch(e,t,i){let n=this.prevMatchInRange(e,0,t);if(!n)n=this.prevMatchInRange(e,Math.max(0,i-this.spec.unquoted.length),e.doc.length);return n&&(n.from!=t||n.to!=i)?n:null}getReplacement(e){return this.spec.unquote(this.spec.replace)}matchAll(e,t){let i=qn(this.spec,e,0,e.doc.length),n=[];while(!i.next().done){if(n.length>=t)return null;n.push(i.value)}return n}highlight(e,t,i,n){let r=qn(this.spec,e,Math.max(0,t-this.spec.unquoted.length),Math.min(i+this.spec.unquoted.length,e.doc.length));while(!r.next().done)n(r.value.from,r.value.to)}}function zk(e,t,i){return(n,r,s)=>(!i||i(n,r,s))&&e(s[0],t,n,r)}function Wn(e,t,i,n){let r;if(e.wholeWord)r=Dk(t.charCategorizer(t.selection.main.head));if(e.test)r=zk(e.test,t,r);return new Tc(t.doc,e.search,{ignoreCase:!e.caseSensitive,test:r},i,n)}function Oo(e,t){return e.slice(st(e,t,!1),t)}function Ro(e,t){return e.slice(t,st(e,t))}function Dk(e){return(t,i,n)=>!n[0].length||(e(Oo(n.input,n.index))!=Ie.Word||e(Ro(n.input,n.index))!=Ie.Word)&&(e(Ro(n.input,n.index+n[0].length))!=Ie.Word||e(Oo(n.input,n.index+n[0].length))!=Ie.Word)}class Tm extends Fc{nextMatch(e,t,i){let n=Wn(this.spec,e,i,e.doc.length).next();if(n.done)n=Wn(this.spec,e,0,t).next();return n.done?null:n.value}prevMatchInRange(e,t,i){for(let n=1;;n++){let r=Math.max(t,i-n*1e4),s=Wn(this.spec,e,r,i),o=null;while(!s.next().done)o=s.value;if(o&&(r==t||o.from>r+10))return o;if(r==t)return null}}prevMatch(e,t,i){return this.prevMatchInRange(e,0,t)||this.prevMatchInRange(e,i,e.doc.length)}getReplacement(e){return this.spec.unquote(this.spec.replace).replace(/\$([$&]|\d+)/g,(t,i)=>{if(i=="&")return e.match[0];if(i=="$")return"$";for(let n=i.length;n>0;n--){let r=+i.slice(0,n);if(r>0&&r<e.match.length)return e.match[r]+i.slice(n)}return t})}matchAll(e,t){let i=Wn(this.spec,e,0,e.doc.length),n=[];while(!i.next().done){if(n.length>=t)return null;n.push(i.value)}return n}highlight(e,t,i,n){let r=Wn(this.spec,e,Math.max(0,t-250),Math.min(i+250,e.doc.length));while(!r.next().done)n(r.value.from,r.value.to)}}var Yr=fe.define(),Ic=fe.define(),ui=ft.define({create(e){return new Eo(Mc(e).create(),null)},update(e,t){for(let i of t.effects)if(i.is(Yr))e=new Eo(i.value.create(),e.panel);else if(i.is(Ic))e=new Eo(e.query,i.value?_c:null);return e},provide:(e)=>Vr.from(e,(t)=>t.panel)});function Om(e){var t;return((t=e.field(ui,!1))===null||t===void 0?void 0:t.panel)!=null}class Eo{constructor(e,t){this.query=e,this.panel=t}}var Pk=le.mark({class:"cm-searchMatch"}),Bk=le.mark({class:"cm-searchMatch cm-searchMatch-selected"}),Hk=gt.fromClass(class{constructor(e){this.view=e,this.decorations=this.highlight(e.state.field(ui))}update(e){let t=e.state.field(ui);if(t!=e.startState.field(ui)||e.docChanged||e.selectionSet||e.viewportChanged)this.decorations=this.highlight(t)}highlight({query:e,panel:t}){if(!t||!e.spec.valid)return le.none;let{view:i}=this,n=new ut;for(let r=0,s=i.visibleRanges,o=s.length;r<o;r++){let{from:a,to:l}=s[r];while(r<o-1&&l>s[r+1].from-500)l=s[++r].to;e.highlight(i.state,a,l,(c,h)=>{let d=i.state.selection.ranges.some((u)=>u.from==c&&u.to==h);n.add(c,h,d?Bk:Pk)})}return n.finish()}},{decorations:(e)=>e.decorations});function Qr(e){return(t)=>{let i=t.state.field(ui,!1);return i&&i.query.spec.valid?e(t,i):Xr(t)}}var Fo=Qr((e,{query:t})=>{let{to:i}=e.state.selection.main,n=t.nextMatch(e.state,i,i);if(!n)return!1;let r=G.single(n.from,n.to),s=e.state.facet(Yi);return e.dispatch({selection:r,effects:[zc(e,n),s.scrollToMatch(r.main,e)],userEvent:"select.search"}),Fm(e),!0}),Io=Qr((e,{query:t})=>{let{state:i}=e,{from:n}=i.selection.main,r=t.prevMatch(i,n,n);if(!r)return!1;let s=G.single(r.from,r.to),o=e.state.facet(Yi);return e.dispatch({selection:s,effects:[zc(e,r),o.scrollToMatch(s.main,e)],userEvent:"select.search"}),Fm(e),!0}),Nk=Qr((e,{query:t})=>{let i=t.matchAll(e.state,1000);if(!i||!i.length)return!1;return e.dispatch({selection:G.create(i.map((n)=>G.range(n.from,n.to))),userEvent:"select.search.matches"}),!0}),Vk=({state:e,dispatch:t})=>{let i=e.selection;if(i.ranges.length>1||i.main.empty)return!1;let{from:n,to:r}=i.main,s=[],o=0;for(let a=new jn(e.doc,e.sliceDoc(n,r));!a.next().done;){if(s.length>1000)return!1;if(a.value.from==n)o=s.length;s.push(G.range(a.value.from,a.value.to))}return t(e.update({selection:G.create(s,o),userEvent:"select.search.matches"})),!0},Lm=Qr((e,{query:t})=>{let{state:i}=e,{from:n,to:r}=i.selection.main;if(i.readOnly)return!1;let s=t.nextMatch(i,n,n);if(!s)return!1;let o=s,a=[],l,c,h=[];if(!o.precise)o=t.nextMatch(i,o.from,o.to);else if(o.from==n&&o.to==r)c=i.toText(t.getReplacement(o)),a.push({from:o.from,to:o.to,insert:c}),o=t.nextMatch(i,o.from,o.to),h.push(J.announce.of(i.phrase("replaced match on line $",i.doc.lineAt(n).number)+"."));let d=e.state.changes(a);if(o)l=G.single(o.from,o.to).map(d),h.push(zc(e,o)),h.push(i.facet(Yi).scrollToMatch(l.main,e));return e.dispatch({changes:d,selection:l,effects:h,userEvent:"input.replace"}),!0}),qk=Qr((e,{query:t})=>{if(e.state.readOnly)return!1;let i=[];for(let r of t.matchAll(e.state,1e9)){let{from:s,to:o,precise:a}=r;if(a)i.push({from:s,to:o,insert:t.getReplacement(r)})}if(!i.length)return!1;let n=e.state.phrase("replaced $ matches",i.length)+".";return e.dispatch({changes:i,effects:J.announce.of(n),userEvent:"input.replace.all"}),!0});function _c(e){return e.state.facet(Yi).createPanel(e)}function Mc(e,t){var i,n,r,s,o;let a=e.selection.main,l=a.empty||a.to>a.from+100?"":e.sliceDoc(a.from,a.to);if(t&&!l)return t;let c=e.facet(Yi);return new Rc({search:((i=t===null||t===void 0?void 0:t.literal)!==null&&i!==void 0?i:c.literal)?l:l.replace(/\n/g,"\\n"),caseSensitive:(n=t===null||t===void 0?void 0:t.caseSensitive)!==null&&n!==void 0?n:c.caseSensitive,literal:(r=t===null||t===void 0?void 0:t.literal)!==null&&r!==void 0?r:c.literal,regexp:(s=t===null||t===void 0?void 0:t.regexp)!==null&&s!==void 0?s:c.regexp,wholeWord:(o=t===null||t===void 0?void 0:t.wholeWord)!==null&&o!==void 0?o:c.wholeWord})}function Rm(e){let t=ko(e,_c);return t&&t.dom.querySelector("[main-field]")}function Fm(e){let t=Rm(e);if(t&&t==e.root.activeElement)t.select()}var Xr=(e)=>{let t=e.state.field(ui,!1);if(t&&t.panel){let i=Rm(e);if(i&&i!=e.root.activeElement){let n=Mc(e.state,t.query.spec);if(n.valid)e.dispatch({effects:Yr.of(n)});i.focus(),i.select()}}else e.dispatch({effects:[Ic.of(!0),t?Yr.of(Mc(e.state,t.query.spec)):fe.appendConfig.of(Ac)]});return!0},_o=(e)=>{let t=e.state.field(ui,!1);if(!t||!t.panel)return!1;let i=ko(e,_c);if(i&&i.dom.contains(e.root.activeElement))e.focus();return e.dispatch({effects:Ic.of(!1)}),!0},Im=[{key:"Mod-f",run:Xr,scope:"editor search-panel"},{key:"F3",run:Fo,shift:Io,scope:"editor search-panel",preventDefault:!0},{key:"Mod-g",run:Fo,shift:Io,scope:"editor search-panel",preventDefault:!0},{key:"Escape",run:_o,scope:"editor search-panel"},{key:"Mod-Shift-l",run:Vk},{key:"Mod-Alt-g",run:Tk},{key:"Mod-d",run:Fk,preventDefault:!0}];class _m{constructor(e){this.view=e;let t=this.query=e.state.field(ui).query.spec;this.commit=this.commit.bind(this),this.searchField=Te("input",{value:t.search,placeholder:mt(e,"Find"),"aria-label":mt(e,"Find"),class:"cm-textfield",name:"search",form:"","main-field":"true",onchange:this.commit,onkeyup:this.commit}),this.replaceField=Te("input",{value:t.replace,placeholder:mt(e,"Replace"),"aria-label":mt(e,"Replace"),class:"cm-textfield",name:"replace",form:"",onchange:this.commit,onkeyup:this.commit}),this.caseField=Te("input",{type:"checkbox",name:"case",form:"",checked:t.caseSensitive,onchange:this.commit}),this.reField=Te("input",{type:"checkbox",name:"re",form:"",checked:t.regexp,onchange:this.commit}),this.wordField=Te("input",{type:"checkbox",name:"word",form:"",checked:t.wholeWord,onchange:this.commit});function i(n,r,s){return Te("button",{class:"cm-button",name:n,onclick:r,type:"button"},s)}this.dom=Te("div",{onkeydown:(n)=>this.keydown(n),class:"cm-search"},[this.searchField,i("next",()=>Fo(e),[mt(e,"next")]),i("prev",()=>Io(e),[mt(e,"previous")]),i("select",()=>Nk(e),[mt(e,"all")]),Te("label",null,[this.caseField,mt(e,"match case")]),Te("label",null,[this.reField,mt(e,"regexp")]),Te("label",null,[this.wordField,mt(e,"by word")]),...e.state.readOnly?[]:[Te("br"),this.replaceField,i("replace",()=>Lm(e),[mt(e,"replace")]),i("replaceAll",()=>qk(e),[mt(e,"replace all")])],Te("button",{name:"close",onclick:()=>_o(e),"aria-label":mt(e,"close"),type:"button"},["×"])])}commit(){let e=new Rc({search:this.searchField.value,caseSensitive:this.caseField.checked,regexp:this.reField.checked,wholeWord:this.wordField.checked,replace:this.replaceField.value});if(!e.eq(this.query))this.query=e,this.view.dispatch({effects:Yr.of(e)})}keydown(e){if(Kg(this.view,e,"search-panel"))e.preventDefault();else if(e.keyCode==13&&e.target==this.searchField)e.preventDefault(),(e.shiftKey?Io:Fo)(this.view);else if(e.keyCode==13&&e.target==this.replaceField)e.preventDefault(),Lm(this.view)}update(e){for(let t of e.transactions)for(let i of t.effects)if(i.is(Yr)&&!i.value.eq(this.query))this.setQuery(i.value)}setQuery(e){this.query=e,this.searchField.value=e.search,this.replaceField.value=e.replace,this.caseField.checked=e.caseSensitive,this.reField.checked=e.regexp,this.wordField.checked=e.wholeWord}mount(){this.searchField.select()}get pos(){return 80}get top(){return this.view.state.facet(Yi).top}}function mt(e,t){return e.state.phrase(t)}var Mo=30,Ao=/[\s\.,:;?!]/;function zc(e,{from:t,to:i}){let n=e.state.doc.lineAt(t),r=e.state.doc.lineAt(i).to,s=Math.max(n.from,t-Mo),o=Math.min(r,i+Mo),a=e.state.sliceDoc(s,o);if(s!=n.from){for(let l=0;l<Mo;l++)if(!Ao.test(a[l+1])&&Ao.test(a[l])){a=a.slice(l);break}}if(o!=r){for(let l=a.length-1;l>a.length-Mo;l--)if(!Ao.test(a[l-1])&&Ao.test(a[l])){a=a.slice(0,l);break}}return J.announce.of(`${e.state.phrase("current match")}. ${a} ${e.state.phrase("on line")} ${n.number}.`)}var Wk=J.baseTheme({".cm-panel.cm-search":{padding:"2px 6px 4px",position:"relative","& [name=close]":{position:"absolute",top:"0",right:"4px",backgroundColor:"inherit",border:"none",font:"inherit",padding:0,margin:0},"& input, & button, & label":{margin:".2em .6em .2em 0"},"& input[type=checkbox]":{marginRight:".2em"},"& label":{fontSize:"80%",whiteSpace:"pre"}},"&light .cm-searchMatch":{backgroundColor:"#ffff0054"},"&dark .cm-searchMatch":{backgroundColor:"#00ffff8a"},"&light .cm-searchMatch-selected":{backgroundColor:"#ff6a0054"},"&dark .cm-searchMatch-selected":{backgroundColor:"#ff00ff8a"}}),Ac=[ui,Ci.low(Hk),Wk];var zm=(e)=>{if(e===null)return;try{return JSON.parse(e)}catch{return}},Gk=(e)=>{let t=new Map,i=new Map,n=()=>{try{return window[e]}catch{return}},r=(s)=>{for(let o of i.get(s)??[])o()};if(e==="localStorage")window.addEventListener("storage",(s)=>{if(s.key===null){let o=[...t.keys()];t.clear();for(let a of o)r(a);return}if(!t.has(s.key))return;t.set(s.key,zm(s.newValue)),r(s.key)});return{get:(s)=>{if(!t.has(s)){let o=null;try{o=n()?.getItem(s)??null}catch{}t.set(s,zm(o))}return t.get(s)},set:(s,o)=>{t.set(s,o);try{if(o===void 0)n()?.removeItem(s);else n()?.setItem(s,JSON.stringify(o))}catch{}r(s)},subscribe:(s,o)=>{let a=i.get(s)??new Set;return a.add(o),i.set(s,a),()=>a.delete(o)}}},Dm=new Map,He=(e="localStorage")=>{let t=Dm.get(e);if(t!==void 0)return t;let i=Gk(e);return Dm.set(e,i),i};var jk="M21,5H3V7H21V5M3,19H10V17H3V19M3,13H18C19,13 20,13.43 20,15C20,16.57 19,17 18,17H16V15L12,18L16,21V19H18C20.95,19 22,17.73 22,15C22,12.28 21,11 18,11H3V13Z",$k="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",Kk=(e)=>{if(e.startsWith("+++")||e.startsWith("---"))return"file";if(e.startsWith("+"))return"add";if(e.startsWith("-"))return"remove";if(e.startsWith("@@"))return"hunk";return},Uk={file:le.line({class:"gw-diff-file"}),add:le.line({class:"gw-diff-add"}),remove:le.line({class:"gw-diff-remove"}),hunk:le.line({class:"gw-diff-hunk"})},Yk=J.decorations.compute(["doc"],(e)=>{let t=new ut;for(let i=1;i<=e.doc.lines;i++){let n=e.doc.line(i),r=Kk(n.text);if(r!==void 0)t.add(n.from,n.from,Uk[r])}return t.finish()}),Qk=xm(Vn.define([{tag:N.propertyName,color:"var(--gw-color-info)"},{tag:N.string,color:"var(--gw-color-success)"},{tag:N.number,color:"var(--gw-color-warning)"},{tag:N.bool,color:"var(--gw-color-important)"},{tag:N.null,color:"var(--gw-color-text-secondary)"},{tag:N.punctuation,color:"var(--gw-color-text-secondary)"},{tag:N.separator,color:"var(--gw-color-text-secondary)"}])),Bm={json:[Sm(),Qk,vm()]},Xk=(e)=>Object.hasOwn(Bm,e),Zk=J.theme({"&":{flex:"1 1 auto",minHeight:"0",maxHeight:"var(--gw-code-max-height, 32rem)",color:"var(--gw-color-text-primary)",backgroundColor:"var(--gw-color-surface-lower)"},"&.cm-focused":{outline:"var(--gw-focus-width) solid var(--gw-color-focus)",outlineOffset:"calc(-1 * var(--gw-focus-width))"},".cm-scroller":{overflow:"auto",overscrollBehaviorX:"contain",fontFamily:"var(--gw-font-mono)",fontSize:"var(--gw-font-size-s)",lineHeight:"1.5"},".cm-content":{padding:"var(--gw-space-3) 0",caretColor:"var(--gw-color-accent)"},".cm-line":{padding:"0 var(--gw-space-3)"},".cm-gutters":{color:"var(--gw-color-text-secondary)",backgroundColor:"var(--gw-color-surface-lower)",border:"none",borderRight:"var(--gw-border-width) solid var(--gw-color-border-quiet)"},".cm-activeLineGutter":{backgroundColor:"transparent"},".cm-foldPlaceholder":{color:"var(--gw-color-accent)",backgroundColor:"var(--gw-color-fill-accent-quiet)",border:"none",padding:"0 var(--gw-space-1)"},"& .cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":{backgroundColor:"var(--gw-code-selection, var(--gw-color-fill-accent-quiet))"},".cm-searchMatch":{backgroundColor:"alpha(from var(--gw-color-warning) / calc(alpha * 0.3))",borderRadius:"var(--gw-radius-s)"},".cm-searchMatch-selected":{backgroundColor:"alpha(from var(--gw-color-accent) / calc(alpha * 0.45))"},".gw-diff-add":{color:"var(--gw-color-success)",backgroundColor:"var(--gw-color-fill-success-quiet)"},".gw-diff-remove":{color:"var(--gw-color-danger)",backgroundColor:"var(--gw-color-fill-danger-quiet)"},".gw-diff-hunk, .gw-diff-file":{color:"var(--gw-color-text-secondary)"},".cm-panels":{color:"var(--gw-color-text-primary)",backgroundColor:"var(--gw-color-surface-default)"},".cm-panels-top":{borderBottom:"var(--gw-border-width) solid var(--gw-color-border-quiet)"},".cm-panel.cm-search":{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"var(--gw-space-2)",padding:"var(--gw-space-2) var(--gw-space-10) var(--gw-space-2) var(--gw-space-3)",fontFamily:"var(--gw-font-sans)",fontSize:"var(--gw-font-size-xs)"},".cm-search br":{display:"none"},".cm-panel.cm-search label":{display:"inline-flex",alignItems:"center",gap:"var(--gw-space-1)"},".cm-textfield, .cm-button":{height:"var(--gw-code-find-height, 1.875rem)",margin:"0",padding:"0 var(--gw-space-2)",font:"inherit",color:"var(--gw-color-text-primary)",backgroundColor:"var(--gw-color-surface-lower)",backgroundImage:"none",border:"var(--gw-border-width) solid var(--gw-color-border-normal)",borderRadius:"var(--gw-radius-m)"},".cm-textfield:focus-visible, .cm-button:focus-visible, .cm-panel.cm-search input[type=checkbox]:focus-visible, .cm-panel.cm-search [name=close]:focus-visible":{outline:"var(--gw-focus-width) solid var(--gw-color-focus)",outlineOffset:"var(--gw-focus-offset)"},".cm-textfield:focus":{borderColor:"var(--gw-color-accent)"},".cm-button":{cursor:"pointer"},".cm-button:hover":{borderColor:"var(--gw-color-accent)"},".cm-panel.cm-search [name=close]":{top:"50%",right:"var(--gw-space-3)",transform:"translateY(-50%)",fontSize:"var(--gw-font-size-l)",color:"var(--gw-color-text-secondary)",cursor:"pointer"}}),Jk={Find:"Find",next:"Next",previous:"Previous",all:"All","match case":"Match case",regexp:"Regex","by word":"Whole word",close:"Close"},Pm=["wrap","find","copy"];class Dc extends F{static properties={content:{},diff:{type:"boolean",reflect:!0},language:{},label:{},wrap:{type:"boolean",reflect:!0},lineNumbers:{type:"boolean",attribute:"line-numbers"},findShortcut:{type:"boolean",attribute:"find-shortcut"},storageKey:{attribute:"storage-key"},size:{reflect:!0},tools:{},toolbarLabel:{attribute:"toolbar-label"},wrapLabel:{attribute:"wrap-label"},findLabel:{attribute:"find-label"},copyLabel:{attribute:"copy-label"},copiedLabel:{attribute:"copied-label"},copyFailedLabel:{attribute:"copy-failed-label"},phrases:{type:"json"},extensions:{attribute:!1}};static styles=[_,Pe("code-tools"),O`
      :host {
        display: flex;
        flex-direction: column;
        min-width: 0;
        height: var(--gw-code-height, auto);
        overflow: hidden;
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-control);
      }

      /* On a touch screen the gap and padding grow, so the buttons' hit
         areas reach --gw-target-min without overlapping or being cut off */
      .tools {
        --_gw-code-tools-reach: calc(
          var(--gw-target-min, 0px) - 2.5rem * var(--gw-code-tools-scale, 0.8)
        );

        display: flex;
        flex: none;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: max(var(--gw-space-1), var(--_gw-code-tools-reach));
        padding: max(var(--gw-space-1), var(--_gw-code-tools-reach) / 2)
          var(--gw-space-2);
        background: var(--gw-color-surface-default);
        border-bottom: var(--gw-border-width) solid var(--gw-color-border-quiet);
      }

      /* The buttons take their size from the toolbar's, so an app sets it
         with size or --gw-code-tools-scale rather than reaching inside */
      .tools gw-button {
        --gw-button-scale: var(--gw-code-tools-scale, 0.8);
      }

      .tools[hidden],
      .tools gw-button[hidden] {
        display: none;
      }

      :host([size="medium"]) {
        --gw-code-tools-scale: 1;
      }

      .code {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-height: 0;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;constructor(){super();this.#e=p("gw-button",{part:"wrap",variant:"neutral",appearance:"plain",labels:"auto",icon:jk,toggle:!0});this.#t=p("gw-button",{part:"find",variant:"neutral",appearance:"plain",labels:"auto",icon:$k});this.#i=p("gw-button",{part:"copy",variant:"neutral",appearance:"plain",labels:"auto",icon:mn});this.#n=p("slot",{name:"actions"});this.#s=p("div",{class:"tools",part:"tools",role:"toolbar"},this.#n,this.#e,this.#t,this.#i);this.#o=p("div",{class:"code",part:"code"});this.#r=new jt;this.#l=new jt;this.#a=new jt;this.#c=new jt;this.#h=new jt;this.#u=new fr(()=>this.#m());this.#p=(e)=>{if(!((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="f")||!this.findShortcut||this.#d===void 0||!this.checkVisibility())return;e.preventDefault(),e.stopPropagation(),Xr(this.#d)};this.#f=()=>{if(this.wrap=!this.wrap,this.storageKey!=="")He().set(this.storageKey,this.wrap);this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))};this.#g=()=>{this.#u.copy(this.content)};this.#b=()=>{let e=new Set(this.tools.split(/\s+/));this.#e.hidden=!e.has("wrap"),this.#t.hidden=!e.has("find"),this.#i.hidden=!e.has("copy"),this.#s.hidden=!Pm.some((t)=>e.has(t))&&this.#n.assignedElements().length===0};this.content="",this.diff=!1,this.language="",this.label="",this.wrap=!1,this.lineNumbers=!1,this.findShortcut=!1,this.storageKey="",this.size="small",this.tools=Pm.join(" "),this.toolbarLabel="Code",this.wrapLabel="Wrap",this.findLabel="Find",this.copyLabel="Copy",this.copiedLabel="Copied",this.copyFailedLabel="Couldn't copy",this.phrases={},this.extensions=[]}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.#p,!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.#p,!0)}toggleFind(){if(this.#d===void 0)return;if(Om(this.#d.state))_o(this.#d);else Xr(this.#d)}#p;#f;#g;#m(){let{state:e}=this.#u;E(this.#i,"icon",e==="copied"?wn:mn),this.#i.textContent=e==="copied"?this.copiedLabel:e==="failed"?this.copyFailedLabel:this.copyLabel}#b;#w(){return[this.diff?Yk:[],Xk(this.language)?Bm[this.language]:[],this.extensions]}#y(){return ae.phrases.of({...Jk,...this.phrases})}create(e){this.#e.addEventListener("click",this.#f),this.#t.addEventListener("click",()=>this.toggleFind()),this.#i.addEventListener("click",this.#g),this.#n.addEventListener("slotchange",this.#b),e.append(this.#s,this.#o),this.#d=new J({state:ae.create({doc:this.content,extensions:[ae.readOnly.of(!0),Am({top:!0,scrollToMatch:(t,i)=>J.scrollIntoView(t,{y:"start",yMargin:i.scrollDOM.clientHeight/3})}),dc.of(Im),this.#h.of(this.#y()),Zk,this.#r.of(this.wrap?J.lineWrapping:[]),this.#l.of(this.lineNumbers?fc():[]),this.#a.of(this.#w()),this.#c.of(J.contentAttributes.of({}))]}),parent:this.#o,root:e})}update(e){if(e.has("storageKey")&&this.storageKey!==""){let r=He().get(this.storageKey);if(r===!0||r===!1)this.wrap=r}E(this.#e,"pressed",this.wrap),E(this.#s,"aria-label",this.toolbarLabel),this.#e.textContent=this.wrapLabel,this.#t.textContent=this.findLabel,E(this.#t,"title",`${this.findLabel} (Ctrl+F)`),this.#m(),this.#b();let t=this.#d;if(t===void 0)return;let i=[];if(e.has("wrap"))i.push(this.#r.reconfigure(this.wrap?J.lineWrapping:[]));if(e.has("lineNumbers"))i.push(this.#l.reconfigure(this.lineNumbers?fc():[]));if(e.has("diff")||e.has("language")||e.has("extensions"))i.push(this.#a.reconfigure(this.#w()));if(e.has("phrases"))i.push(this.#h.reconfigure(this.#y()));if(e.has("label"))i.push(this.#c.reconfigure(J.contentAttributes.of(this.label===""?{}:{"aria-label":this.label})));let n=t.state.doc.toString();t.dispatch({changes:e.has("content")&&this.content!==n?{from:0,to:n.length,insert:this.content}:[],effects:i})}}Dc.define("gw-code");var eS={label:1,description:0.7,keywords:0.5,group:0.4,value:0.3},tS=/[\p{L}\p{N}]/u,Hm=(e,t)=>{if(t===0)return!0;let i=e.charAt(t-1),n=e.charAt(t);return!tS.test(i)||i===i.toLowerCase()&&n!==n.toLowerCase()},Pc=(e,t)=>Array.from({length:t},(i,n)=>e+n);var iS=(e,t,i,n)=>{let r=new Map,s=(o,a)=>{if(o===i.length)return{score:1,positions:[]};let l=o*(t.length+1)+a;if(r.has(l))return r.get(l);let c;for(let h=t.indexOf(i.charAt(o),a);h!==-1;h=t.indexOf(i.charAt(o),h+1)){let d=s(o+1,h+1);if(d===void 0)break;let f=(h===a&&o>0?1:Hm(e,n(h))?0.9:0.17)*0.999**(h-a)*d.score;if(c===void 0||f>c.score)c={score:f,positions:[h,...d.positions]}}return r.set(l,c),c};return s(0,0)},nS=(e,t)=>{if(t.length===e.length)return;let i=[],n=0;for(let r of e){for(let s=0;s<r.toLowerCase().length;s++)i.push(n);n+=r.length}return i.length===t.length?i:void 0},rS=(e,t,i=!0)=>{if(t==="")return;let n=e.toLowerCase(),r=nS(e,n),s=(c)=>r?.[c]??c,o=(c)=>r===void 0?c:[...new Set(c.map(s))],a=-1;for(let c=n.indexOf(t);c!==-1;c=n.indexOf(t,c+1)){if(c===0)return{score:t.length===n.length?1:0.95,positions:o(Pc(0,t.length))};if(Hm(e,s(c)))return{score:0.9,positions:o(Pc(c,t.length))};if(a===-1)a=c}if(!i)return;if(a!==-1)return{score:0.75,positions:o(Pc(a,t.length))};let l=iS(e,n,t,s);return l===void 0?void 0:{score:0.6*l.score,positions:o(l.positions)}},sS=(e,t,i)=>{let n=[["label",e.label,!0],["value",e.value,!0],["description",e.description,!1],["group",e.group,!1],...(e.keywords??[]).map((s)=>["keywords",s,!1])],r;for(let[s,o,a]of n){if(o===void 0)continue;let l=rS(o,t,a);if(l===void 0)continue;let c=l.score*i[s];if(r===void 0||c>r.score)r={field:s,score:c,positions:l.positions}}return r},Zr=(e,t,{fields:i=eS,boost:n}={})=>{let r=t.trim().toLowerCase().split(/\s+/u).filter(Boolean);if(r.length===0)return e.map((l)=>({option:l,score:1,marks:{}}));let s=[],o=[];for(let[l,c]of e.entries()){if(c.pinned===!0){s.push({option:c,score:Number.POSITIVE_INFINITY,marks:{}});continue}let h=0,d=[],u=[],f=!1;for(let m of r){let b=sS(c,m,i);if(b===void 0){f=!0;break}if(h+=b.score,b.field==="label")d.push(...b.positions);if(b.field==="description")u.push(...b.positions)}if(f)continue;o.push({option:c,index:l,score:h/r.length*(c.weight??1)*(n?.(c)??1),marks:{label:d,description:u}})}o.sort((l,c)=>c.score-l.score||l.index-c.index);let a=new Map;for(let{option:l,score:c,marks:h}of o){let d=a.get(l.group)??[];d.push({option:l,score:c,marks:h}),a.set(l.group,d)}return[...s,...[...a.values()].flat()]};var Nm=(e,t=Date.now())=>{let i=e.reduce((n,r)=>n+2**(-(t-r)/1209600000),0);return 1+0.5*Math.min(1,i/3)};var oS=(e)=>Object(e)instanceof Number&&Number.isFinite(e),Bc=(e)=>{if(!(e instanceof Object)||Array.isArray(e))return{};return Object.fromEntries(Object.entries(e).flatMap(([t,i])=>Array.isArray(i)?[[t,i.filter(oS)]]:[]))},Vm=(e,t,i=Date.now())=>{let n={...e,[t]:[...e[t]??[],i].slice(-10)},r=(s)=>s.at(-1)??0;return Object.fromEntries(Object.entries(n).sort(([,s],[,o])=>r(o)-r(s)).slice(0,200))};var qm=(e)=>e.groups??[e.label],Wm=(e)=>[...new Set(e.flatMap((t)=>t.pinned===!0||t.group===void 0?[]:[t.group]))].map((t)=>({value:t,label:t}));class Jr extends F{static properties={options:{type:"json"},value:{},label:{},placeholder:{},noMatchLabel:{attribute:"no-match-label"},shortcut:{},moveHint:{attribute:"move-hint"},pickHint:{attribute:"pick-hint"},closeHint:{attribute:"close-hint"},pickKey:{attribute:"pick-key"},closeKey:{attribute:"close-key"},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},open:{type:"boolean",reflect:!0},match:{},focusSearch:{attribute:"focus-search"},historyKey:{attribute:"history-key"},groupChips:{type:"boolean",attribute:"group-chips"},chips:{type:"json"},filter:{},chipsLabel:{attribute:"chips-label"},scrollLeftLabel:{attribute:"scroll-left-label"},scrollRightLabel:{attribute:"scroll-right-label"}};static styles=[_,O`
      dialog {
        top: var(--gw-command-menu-top, 12vh);
        width: min(
          var(--gw-command-menu-width, 36rem),
          calc(100vw - 2 * var(--gw-space-3))
        );
        max-height: var(--gw-command-menu-height, 70vh);
        padding: 0;
        margin-block: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-command-menu-background,
          var(--gw-color-surface-overlay)
        );
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-command-menu-border-color, var(--gw-color-border-loud));
        border-radius: var(--gw-command-menu-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-command-menu-shadow, var(--gw-shadow-l));
        --gw-option-list-height: var(
          --gw-command-menu-list-height,
          min(24rem, 56vh)
        );
      }

      dialog::backdrop {
        background: var(--gw-command-menu-backdrop, rgb(0 0 0 / 60%));
      }

      dialog,
      dialog::backdrop {
        opacity: 0;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      dialog {
        scale: 0.96;
      }

      dialog[open],
      dialog[open]::backdrop {
        opacity: 1;
      }

      dialog[open] {
        scale: 1;
      }

      @starting-style {
        dialog[open],
        dialog[open]::backdrop {
          opacity: 0;
        }

        dialog[open] {
          scale: 0.96;
        }
      }

      dialog[data-placement="sheet"] {
        ${St}
        padding-block-end: env(safe-area-inset-bottom);
        --gw-option-list-height: var(--gw-command-menu-sheet-list-height, 60vh);
      }

      /* The list shrinks to the sheet's height and scrolls */
      dialog[data-placement="sheet"][open] {
        display: flex;
        flex-direction: column;
        opacity: 1;
        translate: 0 0;
      }

      @starting-style {
        dialog[data-placement="sheet"][open] {
          translate: 0 100%;
        }
      }

      footer {
        display: flex;
        gap: var(--gw-space-3);
        padding: var(--gw-space-2) var(--gw-space-3);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      kbd {
        padding: var(--gw-space-0-5) calc(var(--gw-space-1) * 1.5);
        font: inherit;
        line-height: 1;
        background: color-mix(
          in oklab,
          var(--gw-color-surface-overlay),
          var(--gw-color-text-primary) 8%
        );
        border: 1px solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-control);
      }

      dialog[data-placement="sheet"] footer {
        display: none;
      }

      .chips {
        flex: none;
        padding: var(--gw-space-2) var(--gw-space-3);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      .chips[hidden] {
        display: none;
      }

      /* One row that scrolls sideways, by dragging or its buttons, when the
         chips don't fit; the buttons match the chips' size */
      gw-row {
        --gw-gap: var(--gw-command-menu-chips-gap, var(--gw-space-2));
        --gw-row-scroll-button-scale: var(--gw-command-menu-chip-scale, 0.8);
      }

      gw-row gw-button {
        flex: none;
        --gw-button-scale: var(--gw-command-menu-chip-scale, 0.8);
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;constructor(){super();this.#e=p("gw-row",{scroll:"",nowrap:!0,part:"chips-row"});this.#t=p("div",{class:"chips",part:"chips",role:"group",slot:"filters",hidden:!0},this.#e);this.#i=p("gw-option-list",{search:!0,part:"list"},this.#t);this.#n="";this.#s="";this.#o=p("span");this.#r=p("span");this.#l=p("span");this.#a=p("kbd",{part:"key"});this.#c=p("kbd",{part:"key"});this.#h=p("dialog",{part:"dialog"},this.#i,p("footer",{part:"footer","aria-hidden":"true"},p("span",{part:"hint"},p("kbd",{part:"key"},"↑")," ",p("kbd",{part:"key"},"↓")," ",this.#o),p("span",{part:"hint"},this.#a," ",this.#r),p("span",{part:"hint"},this.#c," ",this.#l)));this.#p=(e)=>{let t=e.composedPath().find((n)=>n instanceof HTMLElement&&n.dataset.value!==void 0);if(t===void 0)return;let i=t.dataset.value??"";this.#n=this.#n===i?"":i,this.requestUpdate("filter"),this.dispatchEvent(new CustomEvent("filter",{detail:{value:this.#n},bubbles:!0,composed:!0}))};this.#w=(e)=>{let t=/^mod\+(.+)$/i.exec(this.shortcut.trim())?.[1]?.toLowerCase();if(t===void 0||e.defaultPrevented||e.key.toLowerCase()!==t||!(e.metaKey||e.ctrlKey)||e.altKey||e.shiftKey)return;if(e.preventDefault(),this.open){this.close();return}if(document.querySelector("dialog[open], gw-dialog[open], gw-command-menu[open]"))return;this.show()};this.options=[],this.value="",this.label="Commands",this.placeholder="Search commands",this.noMatchLabel="No matches",this.shortcut="mod+k",this.moveHint="to move",this.pickHint="to pick",this.closeHint="to close",this.pickKey="Enter",this.closeKey="Esc",this.sheetBelow=ze,this.sheetBelowHeight=De,this.open=!1,this.match="ranked",this.focusSearch="auto",this.historyKey="",this.groupChips=!1,this.chips=[],this.filter="",this.chipsLabel="Show only",this.scrollLeftLabel=void 0,this.scrollRightLabel=void 0}#d(e){let t=Array.isArray(this.chips)?this.chips:[],i=new Set(Wm(e).map(({value:r})=>r)),n=(t.length>0?t:this.groupChips?Wm(e):[]).filter((r)=>qm(r).some((s)=>i.has(s)));return n.length<2?[]:n}#u(e){let t=JSON.stringify(e);if(t!==this.#s)this.#s=t,this.#e.replaceChildren(...e.map((i)=>p("gw-button",{part:"chip",variant:"neutral",appearance:"outlined",toggle:!0,icon:i.icon,"data-value":i.value},i.label)));this.#t.hidden=e.length===0,E(this.#t,"aria-label",this.chipsLabel),E(this.#e,"scroll-left-label",this.scrollLeftLabel),E(this.#e,"scroll-right-label",this.scrollRightLabel);for(let i of this.#e.children)E(i,"pressed",i.getAttribute("data-value")===this.#n)}#p;get#f(){return this.historyKey===""?void 0:`gw-command-history:${this.historyKey}`}#g;#m(){let e=this.#f;if(e===void 0){this.#g=void 0;return}let t=Bc(He().get(e)),i=Date.now();this.#g=(n)=>Nm(t[n.value]??[],i)}#b(e){let t=this.#f;if(t===void 0||e==="")return;let i=He();i.set(t,Vm(Bc(i.get(t)),e))}show(){this.open=!0}close(){this.open=!1}#w;connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this.#w)}disconnectedCallback(){document.removeEventListener("keydown",this.#w),super.disconnectedCallback()}create(e){this.#h.addEventListener("close",()=>{this.open=!1}),this.#h.addEventListener("click",(t)=>{if(t.target===this.#h)this.close()}),this.#i.addEventListener("pick",(t)=>{t.stopPropagation();let i=t instanceof CustomEvent&&t.detail!==null&&"value"in t.detail?String(t.detail.value):"";this.#b(i),this.close(),this.dispatchEvent(new CustomEvent("pick",{detail:{value:i},bubbles:!0,composed:!0}))}),this.#t.addEventListener("click",this.#p),this.#t.addEventListener("mousedown",(t)=>{t.preventDefault()}),e.append(this.#h)}update(){let e=this.#i,t=this.#h,i=Array.isArray(this.options)?this.options:[],n=this.open&&!t.open;if(n)this.#n=this.filter;let r=this.#d(i),s=r.find(({value:a})=>a===this.#n);if(s===void 0)this.#n="";this.#u(r),e.options=i;let o=s===void 0?[]:qm(s);if(o.join(`
`)!==e.groups.join(`
`))e.groups=o;if(e.value=this.value,e.label=this.label,e.placeholder=this.placeholder,e.noMatchLabel=this.noMatchLabel,e.match=this.match,e.focusSearch=this.focusSearch,this.#o.textContent=this.moveHint,this.#r.textContent=this.pickHint,this.#l.textContent=this.closeHint,this.#a.textContent=this.pickKey,this.#c.textContent=this.closeKey,t.setAttribute("aria-label",this.label),n)t.dataset.placement=it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight})?"sheet":"center",this.#m(),e.boost=this.#g,t.showModal(),e.reset(),document.dispatchEvent(new Event("gw-dialog-open"));if(!this.open&&t.open)t.close()}}var aS="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",lS=()=>/Mac|iPhone|iPad|iPod/u.test(typeof navigator>"u"?"":navigator.userAgent);class Hc extends F{static properties={menu:{},label:{},icon:{},keyLabel:{attribute:"key-label"},appearance:{},size:{},noChevron:{type:"boolean",attribute:"no-chevron"},target:{attribute:!1}};static styles=[_,O`
      :host {
        display: inline-flex;
        min-width: 0;
      }

      /* It shrinks with its host, the label giving way first, so it fits a
         phone's app bar */
      gw-button {
        min-width: 0;
        max-width: 100%;
        --gw-button-scale: var(--gw-command-button-scale, 1);
      }

      gw-button::part(button) {
        box-sizing: border-box;
        max-width: 100%;
      }

      gw-button::part(text) {
        min-width: 0;
      }

      /* The gap keeps chips, the shortcut and the chevron apart from the
         label, whatever margins a chip brings */
      .content {
        display: inline-flex;
        gap: var(--gw-command-button-gap, var(--gw-space-2));
        align-items: center;
        min-width: 0;
        max-width: 100%;
        vertical-align: middle;
      }

      .label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      kbd {
        padding: var(--gw-space-0-5) calc(var(--gw-space-1) * 1.5);
        font: inherit;
        font-size: var(--gw-font-size-xs);
        line-height: 1;
        color: var(--gw-color-text-secondary);
        border: 1px solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-control);
      }

      ::slotted(*) {
        flex: none;
      }

      .chevron {
        flex: none;
        width: 1.1em;
        height: 1.1em;
        color: var(--gw-color-text-secondary);
      }

      kbd[hidden],
      .chevron[hidden] {
        display: none;
      }

      /* A phone has no shortcut to show */
      @media ${gn} {
        kbd {
          display: none;
        }
      }
    `];#e;#t;#i;#n;constructor(){super();this.#e=p("span",{class:"label",part:"label"});this.#t=p("kbd",{part:"key","aria-hidden":"true"});this.#i=Q(aS,{part:"chevron"});this.#n=p("gw-button",{part:"button",variant:"neutral"},p("span",{class:"content",part:"content"},this.#e,p("slot"),this.#t,this.#i));this.menu="",this.label="Go to…",this.icon="",this.keyLabel="",this.appearance="outlined",this.size="medium",this.noChevron=!1,this.target=void 0}#s(){if(this.target!==void 0)return this.target;let e=this.getRootNode(),t=this.menu!==""&&(e instanceof Document||e instanceof ShadowRoot)?e.getElementById(this.menu):null;return t instanceof Jr?t:void 0}#o(){if(this.keyLabel!=="")return this.keyLabel;let e=/^mod\+(.+)$/iu.exec(this.#s()?.shortcut.trim()??"mod+k")?.[1]?.toUpperCase();if(e===void 0)return"";return`${lS()?"⌘":"Ctrl"} ${e}`}create(e){this.#i.classList.add("chevron"),this.#n.addEventListener("click",()=>this.#s()?.show()),e.append(this.#n)}update(){this.#e.textContent=this.label;let e=this.#o();this.#t.textContent=e,this.#t.hidden=e==="",this.#i.toggleAttribute("hidden",this.noChevron),E(this.#n,"icon",this.icon||null),E(this.#n,"appearance",this.appearance),E(this.#n,"size",this.size)}}Hc.define("gw-command-button");var Nc="input:not([type=radio], [type=checkbox], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file]), textarea, select, [contenteditable]:not([contenteditable=false]), gw-input, gw-select, gw-date-picker";var $n=(e,t,i,n=8)=>{let r=i-1;if(r<0)return;switch(e){case"ArrowDown":return t>=r?0:t+1;case"ArrowUp":return t<=0?r:t-1;case"PageDown":return Math.min(r,Math.max(0,t+n));case"PageUp":return Math.min(r,Math.max(0,t-n));case"Home":return 0;case"End":return r;default:return}};var cS=O`
  .gw-scrim {
    inset: 0;
    width: auto;
    max-width: none;
    height: auto;
    max-height: none;
    padding: 0;
    margin: 0;
    background: transparent;
    border: 0;
    pointer-events: auto;
  }
`,hS=(e,t)=>{for(let i=t;i!==void 0;){if(e.contains(i))return!0;let n=i.getRootNode();i=n instanceof ShadowRoot?n.host:void 0}return!1},Gm=new WeakSet,dS=(e)=>{let t=document.fullscreenElement;if(t===null||hS(t,e))return;let i=e.getRootNode(),n=i instanceof ShadowRoot?i.host:e;if(Gm.has(n))return;Gm.add(n),console.warn(`<${n.localName}> opened outside the full-screen element, so Chromium makes it inert: it shows, but nothing in it can be pressed or scrolled. Put it inside the element that goes full screen.`,n)};class _t{#e;#t;constructor(e){this.element=p("div",{class:"gw-scrim",part:"scrim",popover:"manual","aria-hidden":"true"});this.#e=e,this.element.addEventListener("pointerdown",(t)=>{t.preventDefault()}),this.element.addEventListener("click",e)}show(){if(this.element.matches(":popover-open"))return;Ni(this.element,cS),dS(this.element),this.element.showPopover(),this.#i()}hide(){if(this.#t?.destroy(),this.#t=void 0,this.element.matches(":popover-open"))this.element.hidePopover()}#i(){let e=window.CloseWatcher;if(e===void 0)return;this.#t?.destroy();let t=new e;t.addEventListener("close",()=>{if(this.#t!==t)return;if(this.#t=void 0,this.#e(),this.element.matches(":popover-open"))this.#i()}),this.#t=t}}var uS="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",fS="M10,17L5,12L6.41,10.58L10,14.17L17.59,6.58L19,8M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z",pS="M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M19,5V19H5V5H19Z",zo=(e)=>O`
  [part="menu"] {
    position-anchor: --gw-menu;
    position-try-fallbacks: flip-inline;
    /* The area is the room on that side, so 100% is all of it */
    position-area: block-end span-inline-end;
    inset: auto;
    box-sizing: border-box;
    min-width: var(--gw-${e}-menu-width, 15rem);
    max-width: calc(100vw - 2 * var(--gw-space-2));
    max-height: min(
      var(--gw-${e}-menu-height, 24rem),
      calc(100% - 2 * var(--gw-space-2))
    );
    padding: 0;
    margin: var(--gw-space-1) 0;
    overflow: hidden;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-l);
    box-shadow: var(--gw-shadow-m);
    opacity: 0;
    translate: 0 -0.25rem;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  [part="menu"]:popover-open {
    display: flex;
    flex-direction: column;
    opacity: 1;
    translate: 0 0;
  }

  @starting-style {
    [part="menu"]:popover-open {
      opacity: 0;
      translate: 0 -0.25rem;
    }
  }

  /* At a point, such as where a right-click landed: the element sets left
     and top, and the room it has caps the height */
  [part="menu"][data-placement="point"] {
    position-area: none;
    position-try-fallbacks: none;
    max-height: min(
      var(--gw-${e}-menu-height, 24rem),
      calc(100dvh - 2 * var(--gw-space-2))
    );
    margin: 0;
  }

  /* A bottom sheet on narrow or short screens, sliding up from the edge
     rather than hanging off what opened it */
  [part="menu"][data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${St}
    padding-block-end: env(safe-area-inset-bottom);
    border-radius: var(--gw-radius-panel);
    border-end-start-radius: 0;
    border-end-end-radius: 0;
    box-shadow: var(--gw-shadow-l);
  }

  [part="menu"][data-placement="sheet"]:popover-open {
    translate: 0 0;
  }

  @starting-style {
    [part="menu"][data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  [part="menu"][data-placement="sheet"]::backdrop {
    background: var(--gw-${e}-backdrop, rgb(0 0 0 / 40%));
  }

  /* The items scroll; the actions stay put below them, so "Add" is always in
     reach rather than at the end of a long list */
  .items,
  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
    padding: var(--gw-space-1);
  }

  .items {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .actions {
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .empty {
    padding: var(--gw-space-3);
    margin: 0;
    font-size: var(--gw-font-size-s);
    color: var(--gw-color-text-secondary);
  }

  .item {
    display: flex;
    gap: var(--gw-space-3);
    align-items: center;
    box-sizing: border-box;
    min-height: var(--gw-${e}-item-height, 2.5rem);
    padding: var(--gw-space-2) var(--gw-space-3);
    font: inherit;
    font-size: var(--gw-font-size-s);
    color: var(--gw-color-text-primary);
    text-align: start;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: var(--gw-radius-m);
    transition: background-color var(--gw-motion-fast) var(--gw-motion-easing);
    --gw-icon-size: 1.125rem;
  }

  .item:hover,
  .item:focus-visible {
    background: var(--gw-color-fill-neutral-hovered);
    outline: none;
  }

  .item:active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  .item:focus-visible {
    box-shadow: inset 0 0 0 var(--gw-focus-width) var(--gw-color-focus);
  }

  /* Forced colors drop box shadows, so the focused item takes an outline
     instead */
  @media (forced-colors: active) {
    .item:focus-visible {
      outline: var(--gw-focus-width) solid Highlight;
      outline-offset: calc(var(--gw-focus-width) * -1);
    }
  }

  .item:disabled {
    color: var(--gw-color-text-disabled);
    cursor: not-allowed;
    background: transparent;
  }

  .action {
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-accent);
  }

  .item.danger:not(:disabled) {
    color: var(--gw-color-danger);
  }

  /* Holds the tick's place on every choice, so the labels line up */
  .tick {
    flex: none;
    width: var(--gw-icon-size);
    height: var(--gw-icon-size);
    color: var(--gw-color-accent);
  }

  .item[aria-checked="false"] .tick {
    visibility: hidden;
  }

  .item[role="menuitemcheckbox"] .box {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  .item[role="menuitemcheckbox"][aria-checked="true"] .box {
    color: var(--gw-color-accent);
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
  }

  .group:not(:first-child) {
    padding-block-start: var(--gw-space-1);
    margin-block-start: var(--gw-space-0-5);
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .group-heading {
    padding: var(--gw-space-1) var(--gw-space-3) 0;
    margin: 0;
    font-size: var(--gw-font-size-xs);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-secondary);
  }

  .separator {
    flex: none;
    height: 0;
    margin: var(--gw-space-0-5) calc(-1 * var(--gw-space-1));
    border: 0;
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
  }

  .description {
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }
`;class es{#e;#t;#i;constructor(e,t="menu"){this.#t=p("div",{class:"items",part:"items",role:"none"});this.#i=p("div",{class:"actions",part:"actions",role:"none"});this.placement="beside";this.#o=(e)=>{if(e.newState!=="open")return;this.popover.dataset.placement=it(this.#e.sheet())?"sheet":this.placement};this.#r=(e)=>{if(e.newState!=="open"){this.scrim.hide(),this.#e.toggled?.(!1);return}if(this.popover.dataset.placement!=="sheet")this.#e.place?.(this.popover);this.#n[0]?.focus({preventScroll:!0}),this.#e.toggled?.(!0)};this.#l=(e)=>{if(e.key==="Escape"){e.preventDefault(),e.stopPropagation(),this.#s();return}if(e.key==="Tab"){this.#s();return}let t=this.#n,i=this.popover.getRootNode(),n=i instanceof ShadowRoot||i instanceof Document?i.activeElement:null,r=t.findIndex((o)=>o===n),s=$n(e.key,r,t.length);if(s===void 0)return;e.preventDefault(),t[s]?.focus()};this.#e=e,this.popover=p("div",{id:t,part:"menu",popover:"manual",role:"menu"},this.#t,this.#i),this.#i.hidden=!0,this.scrim=new _t(()=>this.#s()),this.popover.addEventListener("beforetoggle",this.#o),this.popover.addEventListener("toggle",this.#r),this.popover.addEventListener("keydown",this.#l)}get open(){return this.popover.matches(":popover-open")}get#n(){return[...this.popover.querySelectorAll("button")].filter((e)=>!e.disabled)}show(){if(this.open)return;this.scrim.show(),this.popover.showPopover()}close(){if(this.open)this.popover.hidePopover()}#s(){this.close(),this.#e.dismissed()}#o;#r;#l;get overflow(){return this.#t.scrollHeight-this.#t.clientHeight}setItems(e,t){let i=this.popover.getRootNode(),n=i instanceof ShadowRoot||i instanceof Document?i.activeElement:null,r=n instanceof HTMLButtonElement&&this.#t.contains(n)?n.value:void 0;if(this.#t.replaceChildren(...e.length===0?[p("p",{class:"empty",part:"empty",role:"none"},t)]:this.#c(e)),r!==void 0)this.#n.find((s)=>s.value===r)?.focus()}setActions(e){this.#i.replaceChildren(...e.flatMap((t)=>this.#a(t,"action"))),this.#i.hidden=e.length===0}#a(e,t){let i=e.checkbox===!0,n=!i&&e.checked!==void 0,r=p("button",{class:["item",t==="action"&&"action",e.danger===!0&&"danger"].filter(Boolean).join(" "),part:"item",role:i?"menuitemcheckbox":n?"menuitemradio":"menuitem","aria-checked":i||n?String(e.checked===!0):null,value:e.value,disabled:e.disabled===!0},i?this.#d(e.checked===!0):null,n?this.#h():null,e.icon?Q(e.icon,{part:"item-icon"}):null,p("span",{class:"text"},p("span",{part:"item-label"},e.label),e.description?p("span",{class:"description",part:"item-description"},e.description):null));return r.addEventListener("click",()=>{if(i)this.#e.check(e.value,e.checked!==!0);else this.#e.select(e.value),this.#s()}),e.separator===!0?[p("hr",{class:"separator",part:"separator",role:"separator"}),r]:[r]}#c(e){if(!e.some((i)=>i.group!==void 0))return e.flatMap((i)=>this.#a(i,"item"));let t=[];for(let i of e){let n=t.at(-1);if(n!==void 0&&n.group===i.group)n.items.push(i);else t.push({group:i.group,items:[i]})}return t.map(({group:i,items:n},r)=>{let s=`${this.popover.id}-group-${r}`;return p("div",{class:"group",role:"group","aria-labelledby":i===void 0?null:s},i===void 0?null:p("p",{class:"group-heading",part:"group-heading",id:s,role:"none"},i),...n.flatMap((o)=>this.#a(o,"item")))})}#h(){let e=Q(uS,{part:"tick"});return e.classList.add("tick"),e}#d(e){let t=Q(e?fS:pS,{part:"checkbox"});return t.classList.add("box"),t}}var gS=10,Kn=8,ts=(e)=>e instanceof Element,mS=()=>{let e=document.activeElement;while(e?.shadowRoot?.activeElement)e=e.shadowRoot.activeElement;return e instanceof HTMLElement?e:void 0};class Vc extends F{static properties={items:{type:"json"},actions:{type:"json"},label:{},empty:{},targets:{},longPress:{type:"number",attribute:"long-press"},disabled:{type:"boolean",reflect:!0},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"}};static styles=[_,zo("context-menu"),O`
      :host {
        display: contents;
      }

      /* A long press opens the menu, so on a touch screen it doesn't start a
         selection or show the browser's callout as well */
      @media (any-pointer: coarse) {
        :host(:not([disabled])),
        :host(:not([disabled])) ::slotted(*) {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
        }
      }
    `];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#o=Number.NEGATIVE_INFINITY;this.#r=new es({sheet:()=>({below:this.sheetBelow,belowHeight:this.sheetBelowHeight}),place:(e)=>{this.#y(e)},select:(e)=>{this.dispatchEvent(new CustomEvent("select",{detail:{value:e,target:this.#e},bubbles:!0,composed:!0}))},check:(e,t)=>{this.dispatchEvent(new CustomEvent("check",{detail:{value:e,checked:t,target:this.#e},bubbles:!0,composed:!0}))},dismissed:()=>{this.#i?.focus({preventScroll:!0})},toggled:(e)=>{if(e){window.addEventListener("scroll",this.#m,!0);return}window.removeEventListener("scroll",this.#m,!0);let t=this.#e;if(t===void 0)return;t.removeAttribute("data-menu-open"),this.dispatchEvent(new CustomEvent("close",{detail:{target:t},bubbles:!0,composed:!0})),this.#e=void 0}},"context-menu");this.#d=(e)=>{let t=e.composedPath();if(t.includes(this.#r.popover)||t.includes(this.#r.scrim.element)){if(e.preventDefault(),t.includes(this.#r.scrim.element)&&this.#s===void 0&&performance.now()-this.#o>1000)this.#r.close(),this.#i?.focus({preventScroll:!0});return}if(this.disabled||e.defaultPrevented)return;if(performance.now()-this.#o<1000&&this.#r.open){e.preventDefault();return}let i=this.#c(t);if(i===void 0||this.#h(e,t))return;let n=this.#n!==void 0;if(this.#w(),this.#r.open||!this.#l(i)){if(this.#r.open)e.preventDefault();return}if(e.preventDefault(),n)this.#s=-1;let r=i.getBoundingClientRect(),s=(e.clientX!==0||e.clientY!==0)&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom,o=t.find(ts);this.#a(i,s||o===void 0?{x:e.clientX,y:e.clientY}:o)};this.#u=(e)=>{if(this.disabled||e.defaultPrevented||this.#r.open||!(e.key==="ContextMenu"||e.key==="F10"&&e.shiftKey))return;let t=e.composedPath(),i=t.slice(0,t.indexOf(this)).filter(ts);if(i.some((r)=>r.matches(Nc)))return;let n=this.#c(t);if(n===void 0||!this.#l(n))return;e.preventDefault(),this.#o=performance.now(),this.#a(n,i[0]??n)};this.#p=(e)=>{if(e.pointerType==="mouse"||!e.isPrimary||this.disabled||this.longPress<=0||this.#r.open)return;let t=e.composedPath(),i=this.#c(t);if(i===void 0||this.#h(e,t))return;this.#w();let{pointerId:n,clientX:r,clientY:s}=e,o=window.setTimeout(()=>{if(this.#n=void 0,!this.#l(i))return;this.#s=n,this.#a(i,{x:r,y:s})},this.longPress);this.#n={id:n,x:r,y:s,timer:o}};this.#f=(e)=>{let t=this.#n;if(t===void 0||e.pointerId!==t.id)return;if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>gS)this.#w()};this.#g=(e)=>{if(this.#n?.id===e.pointerId)this.#w();if(this.#s===void 0||this.#s!==e.pointerId&&this.#s!==-1)return;if(this.#s=void 0,e.type!=="pointerup")return;let t=(i)=>{i.preventDefault(),i.stopPropagation()};window.addEventListener("click",t,{capture:!0,once:!0}),window.setTimeout(()=>{window.removeEventListener("click",t,{capture:!0})},400)};this.#m=(e)=>{if(this.#n!==void 0)this.#w();if(!this.#r.open||this.#r.popover.dataset.placement==="sheet"||e.composedPath().includes(this.#r.popover))return;this.#r.close()};this.#b=(e)=>{if(this.disabled)return;let t=e.composedPath(),i=t.filter(ts).find((r)=>r.hasAttribute("data-menu-trigger"));if(i===void 0)return;let n=this.#c(t);if(n===void 0)return;if(e.preventDefault(),e.stopPropagation(),this.#r.open||!this.#l(n))return;this.#a(n,i)};this.items=[],this.actions=[],this.label="",this.empty="Nothing here yet",this.targets="",this.longPress=500,this.disabled=!1,this.sheetBelow=ze,this.sheetBelowHeight=De}get target(){return this.#e}get open(){return this.#r.open}async show(e=this,t=e){if(this.disabled||this.#r.open||!this.#l(e))return!1;return await this.#a(e,t),!0}close(){this.#r.close()}#l(e){let t=new CustomEvent("open",{detail:{target:e},bubbles:!0,composed:!0,cancelable:!0});this.dispatchEvent(t);let i=Array.isArray(this.items)?this.items:[],n=Array.isArray(this.actions)?this.actions:[];return!t.defaultPrevented&&i.length+n.length>0}async#a(e,t){if(this.#i=mS(),this.#e=e,this.#t=t,e.setAttribute("data-menu-open",""),await this.updateComplete,this.#e!==e)return;this.#r.placement="point",this.#r.show()}#c(e){if(this.targets==="")return e.includes(this)?this:void 0;for(let t of e){if(t===this)return;if(ts(t)&&t.matches(this.targets))return t}return}#h(e,t){let i=t.slice(0,t.indexOf(this)).filter(ts);if(i.some((r)=>r.matches(Nc)))return!0;if(i.some((r)=>r!==this.#r.popover&&r.hasAttribute("popover")&&r.matches(":popover-open")))return!0;let n=document.getSelection();if(n===null||n.isCollapsed||n.rangeCount===0)return!1;return[...n.getRangeAt(0).getClientRects()].some((r)=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)}#d;#u;#p;#f;#g;#m;#b;#w(){if(this.#n===void 0)return;window.clearTimeout(this.#n.timer),this.#n=void 0}#y(e){let t=this.#t;if(t===void 0)return;let i=t instanceof Element?t.getBoundingClientRect():{left:t.x,top:t.y,right:t.x,bottom:t.y};e.style.maxHeight="";let n=e.offsetWidth,r=e.offsetHeight+this.#r.overflow,s=window.innerHeight-i.bottom-Kn,o=i.top-Kn,a=r<=s||s>=o,l=a?s:o;if(r>l)e.style.maxHeight=`${Math.max(0,l)}px`;let c=Math.min(r,Math.max(0,l)),h=getComputedStyle(this.#r.popover).direction==="rtl",d=h?i.right-n:i.left;if(!h&&d+n>window.innerWidth-Kn)d=i.right-n;else if(h&&d<Kn)d=i.left;d=Math.max(Kn,Math.min(d,window.innerWidth-n-Kn)),e.style.left=`${d}px`,e.style.top=`${a?i.bottom:i.top-c}px`}create(e){this.addEventListener("contextmenu",this.#d),this.addEventListener("keydown",this.#u),this.addEventListener("pointerdown",this.#p),this.addEventListener("pointermove",this.#f),this.addEventListener("pointerup",this.#g),this.addEventListener("pointercancel",this.#g),this.addEventListener("click",this.#b,{capture:!0}),e.append(p("slot"),this.#r.scrim.element,this.#r.popover)}disconnectedCallback(){this.#w(),this.#r.close(),super.disconnectedCallback()}update(e){if(E(this.#r.popover,"aria-label",this.label||null),e.has("items")||e.has("empty"))this.#r.setItems(Array.isArray(this.items)?this.items:[],this.empty);if(e.has("actions"))this.#r.setActions(Array.isArray(this.actions)?this.actions:[]);if(e.has("disabled")&&this.disabled)this.close()}}Vc.define("gw-context-menu");class qc extends F{static properties={label:{}};static styles=[_,O`
      :host {
        display: inline-flex;
        width: var(--gw-spinner-size, 1.25rem);
        height: var(--gw-spinner-size, 1.25rem);
        color: var(--gw-color-accent);
        animation: gw-appear var(--gw-motion-slow, 350ms)
          cubic-bezier(0.4, 0, 0.2, 1) var(--gw-motion-delay, 500ms) backwards;
      }

      .ring {
        width: 100%;
        height: 100%;
        border: 2px solid var(--gw-color-border-quiet);
        border-top-color: currentColor;
        border-radius: 50%;
        animation: spin 0.9s linear infinite;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
    `];#e;constructor(){super();this.#e=p("span",{class:"label"});this.label="Loading"}create(e){e.append(p("span",{class:"ring",part:"ring",role:"status"},this.#e))}update(){this.#e.textContent=this.label}}qc.define("gw-spinner");var jm=(e)=>e.some((t)=>t.children!==void 0&&t.children.length>0),Ri=(e,t)=>{let i=[];for(let n of e){let r=n.group??t,s=n.group===void 0&&r!==void 0?{...n,group:r}:n;if(i.push(s),n.children!==void 0&&n.children.length>0)i.push(...Ri(n.children,r))}return i},Wc=(e,t)=>{for(let i of e){if(i.value===t)return i;if(i.children!==void 0&&i.children.length>0){let n=Wc(i.children,t);if(n!==void 0)return n}}return},$m=(e,t)=>{let i=[];for(let n of e){let r=n.children!==void 0&&n.children.length>0?$m(n.children,t):[];if(t(n)||r.length>0)i.push({option:n,children:r})}return i},Km=(e)=>e.map((t)=>({option:t,children:t.children!==void 0&&t.children.length>0?Km(t.children):[]})),Um=(e,t,i)=>{let n=t===void 0?Km(e):$m(e,t),r=[],s=(o,a,l,c)=>{let h=o.some((d)=>d.children.length>0);for(let[d,u]of o.entries()){let f=d===o.length-1,m=u.option.group??c,b=u.children.length>0,v=b&&i?.(u.option)===!0;if(r.push({option:u.option,depth:a,guides:l,end:f,group:m,branch:b,branchSiblings:h,folded:v}),!v&&u.children.length>0){let y=a===0?l:[...l,!f];s(u.children,a+1,y,m)}}};return s(n,0,[],void 0),r};var wS="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",bS="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",vS="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",yS="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",xS=(e)=>e.key==="ContextMenu"||e.key==="F10"&&e.shiftKey,Ym=40,Qm=52,Xm=32,Qi=6,Zm=6,kS=8,Jm="http://www.w3.org/2000/svg",Gc=(e)=>{let t=p("span",{class:"tree-slot"});if(e==="empty")return t;let i=document.createElementNS(Jm,"svg");i.setAttribute("viewBox","0 0 24 48"),i.setAttribute("preserveAspectRatio","none"),i.setAttribute("aria-hidden","true");let n=(r,s,o,a)=>{let l=document.createElementNS(Jm,"line");return l.setAttribute("x1",String(r)),l.setAttribute("y1",String(s)),l.setAttribute("x2",String(o)),l.setAttribute("y2",String(a)),l.setAttribute("vector-effect","non-scaling-stroke"),l};if(e==="guide")i.append(n(12,0,12,48));else if(e==="arm")i.append(n(0,24,22,24));else i.append(n(12,0,12,e==="end"?24:48),n(12,24,22,24));return t.append(i),t},ew=(e,t)=>e.pinned===!0||[e.label,e.description,e.group,e.value,...e.keywords??[]].some((i)=>i?.toLowerCase().includes(t)??!1),tw=(e,t)=>{if(t===void 0||t.length===0)return[e];let i=new Set(t),n=[],r=0;while(r<e.length){let s=i.has(r),o=r+1;while(o<e.length&&i.has(o)===s)o+=1;let a=e.slice(r,o);n.push(s?p("mark",{part:"match"},a):a),r=o}return n},SS=0;class jc extends F{static properties={options:{type:"json"},value:{},multiple:{type:"boolean"},values:{type:"json"},label:{},search:{type:"boolean",reflect:!0},placeholder:{},noMatchLabel:{attribute:"no-match-label"},match:{},groups:{type:"json"},focusSearch:{attribute:"focus-search"},foldable:{type:"boolean",reflect:!0},folded:{type:"json"},menuTrigger:{attribute:"menu-trigger",reflect:!0},menuLabel:{attribute:"menu-label"},boost:{attribute:!1}};static styles=[_,Qe(".fold"),Qe(".more"),O`
      :host {
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      /* The letters a search matched: stronger text, no fill, so the row's
         own active background still reads */
      mark {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: none;
      }

      @media (forced-colors: active) {
        mark {
          color: Highlight;
        }
      }

      .search {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-1) var(--gw-space-3);
        color: var(--gw-color-text-secondary);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      :host(:not([search])) .search {
        display: none;
      }

      input {
        flex: 1;
        min-width: 0;
        height: var(--gw-option-list-search-height, 2.5rem);
        padding: 0;
        font: inherit;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: none;
        border: 0;
        outline: none;
      }

      /* The search field is where typing goes while the list is open, so the
         row's divider marks it rather than a ring */
      input:focus-visible {
        outline: none;
      }

      input::placeholder {
        color: var(--gw-color-text-secondary);
      }

      .list {
        position: relative;
        max-height: var(--gw-option-list-height, 20rem);
        overflow-y: auto;
        overscroll-behavior: contain;
        outline: none;
      }

      .spacer {
        position: relative;
      }

      .row {
        position: absolute;
        inset-inline: ${Qi}px;
        box-sizing: border-box;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        padding: 0 var(--gw-space-2);
      }

      .group {
        align-items: flex-end;
        padding-block-end: var(--gw-space-1);
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
      }

      .option {
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        cursor: pointer;
        border-radius: var(--gw-radius-control);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      /* The text color, faded, so the active row stands out on any surface
         the list sits on, overlays included */
      .option[data-active] {
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      .option[aria-selected="true"] {
        color: var(--gw-color-text-strong);
      }

      /* A disabled option can still be reached, so its reason is read, but
         reads as unavailable and can't be picked */
      .option[aria-disabled="true"] {
        color: var(--gw-color-text-disabled);
        cursor: not-allowed;
      }

      /* Forced colors drop the active row's background, so it takes an
         outline in the system's selection color instead */
      @media (forced-colors: active) {
        .option[data-active] {
          outline: var(--gw-focus-width) solid Highlight;
          outline-offset: calc(var(--gw-focus-width) * -1);
        }

        .option[aria-disabled="true"] {
          color: GrayText;
        }

        .tree line,
        .fold-space line {
          stroke: GrayText;
        }
      }

      .tree {
        display: flex;
        flex: none;
        align-self: stretch;
        margin-inline-end: calc(-1 * var(--gw-space-2));
      }

      .tree-slot {
        width: var(--gw-option-list-tree-width, 1.25rem);
        height: 100%;
      }

      .tree svg,
      .fold-space svg {
        display: block;
        width: 100%;
        height: 100%;
      }

      :host(:dir(rtl)) .tree svg,
      :host(:dir(rtl)) .fold-space svg {
        transform: scaleX(-1);
      }

      .tree line,
      .fold-space line {
        stroke: var(--gw-option-list-tree-color, var(--gw-color-border-quiet));
        stroke-width: var(--gw-option-list-tree-stroke, 1.5px);
        stroke-dasharray: var(--gw-option-list-tree-dash, none);
        stroke-linecap: square;
      }

      /* The chevron's column is a tree level wide and sits where its
         children's branch line comes down, so the line reads as coming out
         of it */
      .fold,
      .fold-space {
        flex: none;
        align-self: stretch;
        width: var(--gw-option-list-tree-width, 1.25rem);
      }

      .tree + .fold,
      .tree + .fold-space {
        margin-inline-start: calc(var(--gw-space-2) - var(--gw-space-3));
      }

      .fold {
        position: relative;
        display: grid;
        place-items: center;
        padding: 0;
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1rem;
      }

      .fold:hover {
        color: var(--gw-color-text-primary);
      }

      .fold:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .fold[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      :host(:dir(rtl)) .fold[aria-expanded="false"] .icon {
        rotate: 180deg;
      }

      .option > gw-chip {
        flex: none;
        --gw-chip-scale: var(--gw-option-list-chip-scale, 0.6);
      }

      .option > gw-chip > gw-spinner {
        --gw-spinner-size: var(--gw-icon-size);
        --gw-motion-delay: 0ms;
      }

      .option > .icon {
        flex: none;
        color: var(--gw-color-text-primary);
      }

      .option > .check {
        color: var(--gw-color-accent);
      }

      /* The ⋮ for an option's menu holds its place on every such row, so
         nothing moves as it shows: on the active and chosen rows and while
         its menu is open, and always on a touch screen, which can't hover */
      .more {
        position: relative;
        display: grid;
        flex: none;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        margin-inline-end: calc(-1 * var(--gw-space-1));
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        opacity: 0;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
        --gw-icon-size: 1.125rem;
      }

      .more:hover {
        color: var(--gw-color-text-primary);
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      .more:active {
        transition-duration: var(--gw-motion-instant);
      }

      :host([menu-trigger="always"]) .more,
      .option:is([data-active], [aria-selected="true"], [data-menu-open])
        .more {
        opacity: 1;
      }

      @media (any-pointer: coarse) {
        .more {
          opacity: 1;
        }
      }

      .option[data-menu-open] {
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }

      .text span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .swatches {
        display: flex;
        flex: none;
      }

      .swatches span,
      .swatch {
        width: 0.875rem;
        height: 0.875rem;
        margin-inline-start: -0.25rem;
        border: 1px solid
          alpha(from var(--gw-color-text-primary) / calc(alpha * 0.2));
        border-radius: 50%;
      }

      .swatch {
        flex: none;
        width: 0.625rem;
        height: 0.625rem;
        margin-inline: 0.125rem;
      }

      .none {
        padding: var(--gw-space-4);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .none[hidden] {
        display: none;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;#g;#m;#b;#w;#y;#x;#v;constructor(){super();this.#e=`gw-options-${SS+=1}`;this.#t=p("input",{type:"search",part:"search-input",role:"combobox","aria-autocomplete":"list","aria-expanded":"true",autocomplete:"off",spellcheck:"false"});this.#i=p("div",{class:"spacer"});this.#n=p("div",{class:"list",role:"listbox",part:"listbox",tabindex:"-1"},this.#i);this.#s=p("div",{class:"none",part:"none",hidden:!0});this.#o=p("gw-context-menu",{part:"context-menu",targets:"[data-menu]",exportparts:"menu, scrim: menu-scrim, item: menu-item, item-icon: menu-item-icon, item-label: menu-item-label, item-description: menu-item-description, separator: menu-separator, group-heading: menu-group-heading, tick: menu-tick, checkbox: menu-checkbox"},this.#n);this.#l=!1;this.#a="";this.#c=0;this.#h=[];this.#d=[];this.#u=[];this.#p=[];this.#f="";this.#g=!1;this.#m=!1;this.#b="";this.#w=new Set;this.#y=new Map;this.#x=0;this.#v={option:Ym,described:Qm,group:Xm};this.#V=(e)=>{if(xS(e)){let i=this.#q();if(i?.hasAttribute("data-menu"))e.preventDefault(),this.#o.show(i,i);return}if(this.#L(e)){e.preventDefault();return}if(e.key==="Enter"){this.#P(this.#u[this.#c]),e.preventDefault();return}if((e.key==="Home"||e.key==="End")&&this.search&&e.target===this.#t)return;let t=$n(e.key,this.#c,this.#u.length,kS);if(t===void 0)return;e.preventDefault(),this.#c=t,this.#O()};this.options=[],this.value="",this.multiple=!1,this.values=[],this.label="",this.search=!1,this.placeholder="Search",this.noMatchLabel="No matches",this.match="ranked",this.groups=[],this.focusSearch="auto",this.boost=void 0,this.foldable=!1,this.folded=[],this.menuTrigger="auto",this.menuLabel="More actions"}#k(e){return this.multiple?Array.isArray(this.values)&&this.values.includes(e.value):e.value===this.value}get filtered(){return this.#u}get query(){return this.#a}reset(){if(this.#a="",this.#t.value="",this.#w.clear(),this.#f=this.#H(),this.#M(),this.#c=Math.max(0,this.#u.findIndex((e)=>this.#k(e))),!this.multiple&&this.#u[this.#c]?.value!==this.value)this.#c=Math.max(0,this.#C(this.value));(this.#R()?this.#t:this.#n).focus({preventScroll:!0}),this.#O(!0)}#C(e){let t=e;while(t!==void 0){let i=t,n=this.#u.findIndex((r)=>r.value===i);if(n>=0)return n;t=this.#y.get(i)}return-1}#S(e,t){let i=this.#a.trim()!=="",n=this.#u[this.#c]?.value,r=Lt(this.#i,{key:(s)=>s.getAttribute("data-key")});if(i)if(t)this.#w.add(e);else this.#w.delete(e);else{let s=(Array.isArray(this.folded)?this.folded:[]).filter((o)=>o!==e);this.folded=t?[...s,e]:s}if(this.#M(),this.#c=Math.max(0,this.#C(n??e)),this.#O(),r(),this.#T(e,t),!i)this.dispatchEvent(new CustomEvent("fold",{detail:{value:e,folded:t},bubbles:!0,composed:!0}))}#T(e,t){if(ht())return;let i=[...this.#i.querySelectorAll(".fold")].find((o)=>o.getAttribute("data-value")===e)?.querySelector(".icon");if(!(i instanceof Element))return;let r=getComputedStyle(this).direction==="rtl"?"180deg":"0deg",s="90deg";i.animate([{rotate:t?s:r},{rotate:t?r:s}],{duration:wt(this,"--gw-motion-normal",250),easing:getComputedStyle(this).getPropertyValue("--gw-motion-easing").trim()||"cubic-bezier(0.2, 0, 0, 1)"})}#L(e){if(!this.#m||e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return!1;if(e.target===this.#t&&this.#t.value!=="")return!1;let t=this.#h.findIndex((s)=>s.kind==="option"&&s.index===this.#c),i=this.#h[t];if(i?.kind!=="option")return!1;let n=getComputedStyle(this).direction==="rtl";if(e.key==="ArrowRight"!==n)if(i.branch&&i.folded)this.#S(i.option.value,!1);else if(i.branch)this.move(1);else return!1;else if(i.branch&&!i.folded)this.#S(i.option.value,!0);else{let s=this.#C(this.#y.get(i.option.value));if(s<0)return!1;this.#c=s,this.#O()}return!0}#R(){if(!this.search||this.focusSearch==="never")return!1;return this.focusSearch==="always"||!window.matchMedia(gn).matches}move(e){let t=this.#u.length-1;if(t<0)return;let i=this.#c+e;if(Math.abs(e)===1)this.#c=i>t?0:i<0?t:i;else this.#c=Math.min(t,Math.max(0,i));this.#O()}#P(e){if(e===void 0||e.disabled===!0)return;this.dispatchEvent(new CustomEvent("pick",{detail:{value:e.value},bubbles:!0,composed:!0}))}#V;#z(e){let t=e.composedPath().find((i)=>i instanceof HTMLElement&&i.dataset.index!==void 0);return t instanceof HTMLElement?Number(t.dataset.index):void 0}#B(e){return e.composedPath().find((t)=>t instanceof HTMLElement&&t.classList.contains("fold"))}#F(e){return e.composedPath().some((t)=>t instanceof HTMLElement&&t.classList.contains("more"))}#q(){let e=this.shadowRoot?.getElementById(`${this.#e}-${this.#c}`);return e instanceof HTMLElement?e:void 0}#I(e){let t=Number(e.getAttribute("data-index"));return Number.isInteger(t)?this.#u[t]:void 0}#A(){let e=this.#o;e.addEventListener("open",(t)=>{t.stopPropagation();let i=t instanceof CustomEvent&&t.detail.target instanceof Element?this.#I(t.detail.target):void 0;if(i?.menu===void 0||i.menu.length===0){t.preventDefault();return}this.#r=i.value,e.items=i.menu,e.label=i.label}),e.addEventListener("select",(t)=>{if(t.stopPropagation(),!(t instanceof CustomEvent)||this.#r===void 0)return;this.dispatchEvent(new CustomEvent("menu-select",{detail:{value:this.#r,item:String(t.detail.value)},bubbles:!0,composed:!0}))}),e.addEventListener("check",(t)=>{if(t.stopPropagation(),!(t instanceof CustomEvent)||this.#r===void 0)return;this.dispatchEvent(new CustomEvent("menu-check",{detail:{value:this.#r,item:String(t.detail.value),checked:t.detail.checked===!0},bubbles:!0,composed:!0}))}),e.addEventListener("close",(t)=>{t.stopPropagation(),this.#r=void 0,this.#_()})}create(e){this.#t.addEventListener("input",()=>{this.#a=this.#t.value,this.#w.clear(),this.#M(),this.#c=0,this.#O(!0),this.dispatchEvent(new CustomEvent("search",{detail:{query:this.#a},bubbles:!0,composed:!0}))}),this.#t.addEventListener("keydown",this.#V),this.#n.addEventListener("keydown",this.#V),this.#n.addEventListener("scroll",()=>{this.#W()}),this.#n.addEventListener("pointermove",(i)=>{let n=this.#z(i);if(n!==void 0&&n!==this.#c)this.#c=n,this.#_()}),this.#n.addEventListener("click",(i)=>{let n=this.#B(i);if(n!==void 0){this.#S(n.getAttribute("data-value")??"",n.getAttribute("aria-expanded")==="true");return}if(this.#F(i))return;let r=this.#z(i);if(r!==void 0)this.#P(this.#u[r])}),this.#n.addEventListener("pointerdown",(i)=>{if(this.search)i.preventDefault();else if(this.#B(i)!==void 0||this.#F(i))i.preventDefault(),this.#n.focus({preventScroll:!0})}),this.#A();let t=p("div",{class:"search",part:"search"},Q(wS,{part:"search-icon"}),this.#t);t.addEventListener("pointerdown",(i)=>{if(i.target===this.#t)return;i.preventDefault(),this.#t.focus()}),e.append(t,p("slot",{name:"filters"}),this.#o,this.#s)}update(e){let t=`${this.#e}-list`;if(this.#n.id=t,E(this.#t,"aria-controls",t),E(this.#t,"placeholder",this.placeholder),this.#s.textContent=this.noMatchLabel,E(this.#t,"aria-label",this.label||this.placeholder),E(this.#n,"aria-label",this.label||null),E(this.#n,"aria-multiselectable",this.multiple?"true":null),e.has("options")||e.has("value")||e.has("values")||e.has("multiple")||e.has("match")||e.has("boost")||e.has("foldable")||e.has("menuTrigger")||e.has("menuLabel"))this.#M(),this.#_();if(e.has("options")&&this.#r!==void 0){let n=this.#r,r=Ri(Array.isArray(this.options)?this.options:[]).find((s)=>s.value===n);if(r?.menu===void 0||r.menu.length===0)this.#o.close();else this.#o.items=r.menu}let i=this.#l?"Shift+F10 ContextMenu":null;if(E(this.#t,"aria-keyshortcuts",i),E(this.#n,"aria-keyshortcuts",i),e.has("folded")&&this.#N()!==this.#b){let n=this.#u[this.#c]?.value;this.#M(),this.#c=Math.max(0,this.#C(n)),this.#_()}if(e.has("groups")&&this.#H()!==this.#f)this.#f=this.#H(),this.#M(),this.#c=0,this.#O(!0)}#H(){return Array.isArray(this.groups)?this.groups.join(`
`):""}#N(){return Array.isArray(this.folded)?this.folded.join(`
`):""}#M(){let e=this.#a.trim().toLowerCase(),t=Array.isArray(this.options)?this.options:[],i=Array.isArray(this.groups)?this.groups:[],n=i.length===0?t:t.filter((h)=>h.pinned===!0||h.group!==void 0&&i.includes(h.group)),r=getComputedStyle(this),s=(h,d)=>{let u=Number.parseFloat(r.getPropertyValue(`--gw-option-list-${h}-height`));return Number.isFinite(u)&&u>0?u:d};this.#v={option:s("option",Ym),described:s("described",Qm),group:s("group",Xm)},this.#g=jm(n),this.#l=(this.#g?Ri(n):n).some((h)=>(h.menu?.length??0)>0),this.#m=this.foldable&&this.#g,this.#b=this.#N(),E(this.#n,"role",this.#m?"tree":"listbox");let o=[],a=[],l=Qi,c;if(this.#g){let h,d,u=new Map,f=(v,y)=>{for(let x of v){if(y!==void 0)u.set(x.value,y);if(x.children!==void 0)f(x.children,x.value)}};if(f(n),this.#y=u,e!=="")if(this.match==="contains")d=(v)=>ew(v,e);else{let v=Zr(Ri(n),e,{...this.boost!==void 0&&{boost:this.boost}});h=new Map(v.map(({option:y,marks:x})=>[y.value,x])),d=(y)=>h?.has(y.value)===!0}let m=new Set(e===""?Array.isArray(this.folded)?this.folded:[]:this.#w),b=Um(n,d,this.#m?(v)=>m.has(v.value):void 0);this.#u=b.map(({option:v})=>v),this.#p=b.map(({option:v})=>h?.get(v.value)??{});for(let[v,y]of b.entries()){if(y.group!==void 0&&y.group!==c)o.push({kind:"group",label:y.group}),a.push(l),l+=this.#v.group;c=y.group,o.push({kind:"option",option:y.option,index:v,depth:y.depth,guides:y.guides,end:y.end,branch:y.branch,branchSiblings:y.branchSiblings,folded:y.folded}),a.push(l),l+=y.option.description===void 0?this.#v.option:this.#v.described}}else{if(this.#y=new Map,this.match==="contains")this.#u=e===""?n:n.filter((h)=>ew(h,e)),this.#p=[];else{let h=Zr(n,e,{...this.boost!==void 0&&{boost:this.boost}});this.#u=h.map(({option:d})=>d),this.#p=h.map(({marks:d})=>d)}for(let[h,d]of this.#u.entries()){if(d.group!==void 0&&d.group!==c)o.push({kind:"group",label:d.group}),a.push(l),l+=this.#v.group;c=d.group,o.push({kind:"option",option:d,index:h,depth:0,guides:[],end:!1,branch:!1,branchSiblings:!1,folded:!1}),a.push(l),l+=d.description===void 0?this.#v.option:this.#v.described}}this.#h=o,this.#d=a,this.#c=Math.min(this.#c,Math.max(0,this.#u.length-1)),this.#i.style.height=`${o.length===0?0:l+Qi}px`,this.#s.hidden=o.length>0}#E(e){if(e.kind==="group")return this.#v.group;return e.option.description===void 0?this.#v.option:this.#v.described}#O(e=!1){let t=this.#h.findIndex((i)=>i.kind==="option"&&i.index===this.#c);if(t>=0){let i=this.#n,n=this.#h[t],r=this.#d[t]??0,s=r+(n===void 0?0:this.#E(n)),a=this.#h[t-1]?.kind==="group"?this.#d[t-1]??r:r;if(e)i.scrollTop=Math.max(0,r-i.clientHeight/3);else if(a-Qi<i.scrollTop)i.scrollTop=Math.max(0,a-Qi);else if(s+Qi>i.scrollTop+i.clientHeight)i.scrollTop=s+Qi-i.clientHeight}this.#_()}#W(){if(this.#x!==0)return;this.#x=requestAnimationFrame(()=>{this.#x=0,this.#_()})}#_(){let e=this.#n,t=e.scrollTop,i=t+(e.clientHeight||320),n=[],r=this.#h.findIndex((o,a)=>(this.#d[a]??0)+this.#E(o)>=t);if(r<0)r=0;r=Math.max(0,r-Zm);for(let o=r;o<this.#h.length;o+=1){let a=this.#d[o]??0;if(a>i&&o>r+Zm*2)break;let l=this.#h[o];if(l!==void 0)n.push(this.#Y(l,a))}this.#i.replaceChildren(...n);let s=this.#u.length>0?`${this.#e}-${this.#c}`:null;E(this.#t,"aria-activedescendant",s),E(this.#n,"aria-activedescendant",s)}#Y(e,t){if(e.kind==="group"){let v=p("div",{class:"row group",part:"group",role:"presentation","data-key":`group:${e.label}`},e.label);return v.style.top=`${t}px`,v.style.height=`${this.#v.group}px`,v}let{option:i,index:n,depth:r,guides:s,end:o}=e,a=this.#k(i),l=`${this.#e}-${n}`,c=r===0?null:p("span",{class:"tree",part:"tree","aria-hidden":"true"},...s.map((v)=>Gc(v?"guide":"empty")),Gc(o?"end":"branch")),h=!this.#m||r===0&&!e.branchSiblings?null:e.branch?p("button",{type:"button",class:"fold",part:"fold",tabindex:"-1","aria-hidden":"true","data-value":i.value,"aria-expanded":String(!e.folded)},Q(vS,{part:"fold-icon"})):r===0?p("span",{class:"fold-space","aria-hidden":"true"}):p("span",{class:"fold-space","aria-hidden":"true"},Gc("arm")),d=i.chipIcons??[],u=i.chip===void 0&&!d.length&&!i.chipBusy?null:p("gw-chip",{part:"chip",tone:i.chipTone??"neutral",title:i.chipLabel,role:i.chipLabel===void 0?void 0:"img","aria-label":i.chipLabel},i.chipBusy?p("gw-spinner",{slot:"icon",part:"chip-spinner",label:i.chipLabel??"Working"}):null,...d.map((v)=>{let y=Q(v,{part:"chip-icon"});return y.setAttribute("slot","icon"),y}),i.chip),f=(i.menu?.length??0)>0,m=!f||this.menuTrigger==="none"?null:p("span",{class:"more",part:"more","aria-hidden":"true",title:this.menuLabel,"data-menu-trigger":!0},Q(yS,{part:"more-icon"})),b=p("div",{class:"row option",part:"option",role:this.#m?"treeitem":"option",id:l,"data-index":n,"data-key":`option:${i.value}`,"data-menu":f,"data-menu-open":f&&i.value===this.#r,"aria-selected":a?"true":"false","aria-disabled":i.disabled===!0?"true":null,"aria-expanded":this.#m&&e.branch?String(!e.folded):null,"aria-level":this.#m?r+1:null,"aria-setsize":this.#u.length,"aria-posinset":n+1,"data-active":n===this.#c},c,h,i.icon===void 0?null:Q(i.icon,{part:"option-icon"}),i.swatch===void 0?null:this.#G(i.swatch),p("span",{class:"text"},p("span",{part:"label"},...tw(i.label,this.#p[n]?.label)),i.description===void 0?null:p("span",{class:"description",part:"description"},...tw(i.description,this.#p[n]?.description))),u,i.swatches===void 0?null:p("span",{class:"swatches",part:"swatches","aria-hidden":"true"},...i.swatches.map((v)=>{let y=p("span");return y.style.background=v,y})),a?Q(bS,{part:"check"}):null,m);if(a)b.querySelector("[part=check]")?.classList.add("check");return b.style.top=`${t}px`,b.style.height=`${this.#E(e)}px`,b}#G(e){let t=p("span",{class:"swatch",part:"swatch","aria-hidden":"true"});return t.style.background=e,t}}jc.define("gw-option-list");var Do=(e,t,{canStart:i,onDragging:n}={})=>{let r,s=!1,o=!1,a=!1,l=(u)=>{if(a=!0,o=!1,u.pointerType!=="mouse"||u.button!==0||i?.(u)===!1)return;r={id:u.pointerId,x:u.clientX,left:t.scrollLeft}},c=(u)=>{if(r===void 0||u.pointerId!==r.id)return;let f=u.clientX-r.x;if(!s){if(Math.abs(f)<4)return;s=!0,e.setPointerCapture(r.id),n?.(!0)}t.scrollLeft=r.left-f},h=(u)=>{if(setTimeout(()=>{a=!1}),r?.id!==u.pointerId)return;if(r=void 0,!s)return;s=!1,o=!0,n?.(!1),setTimeout(()=>{o=!1})},d=(u)=>{if(!o)return;o=!1,u.preventDefault(),u.stopPropagation()};return e.addEventListener("pointerdown",l),e.addEventListener("pointermove",c),e.addEventListener("pointerup",h),e.addEventListener("pointercancel",h),e.addEventListener("lostpointercapture",h),e.addEventListener("click",d,{capture:!0}),{pressing:()=>a,stop:()=>{if(e.removeEventListener("pointerdown",l),e.removeEventListener("pointermove",c),e.removeEventListener("pointerup",h),e.removeEventListener("pointercancel",h),e.removeEventListener("lostpointercapture",h),e.removeEventListener("click",d,{capture:!0}),s)n?.(!1);r=void 0,s=!1,o=!1}}};var CS=({scrollWidth:e,clientWidth:t,scrollLeft:i})=>{let n=e-t,r=n>1,s=Math.abs(i);return{overflowing:r,moreStart:r&&s>1,moreEnd:r&&s<n-1}},LS=(e)=>e.clientWidth*0.85,iw=(e,t,i=LS)=>{let n=getComputedStyle(e).direction==="rtl",r=(t==="end"?1:-1)*(n?-1:1),s=matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";e.scrollBy({left:r*i(e),behavior:s})},nw={left:"M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z",right:"M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z"},Po=(e,t,i,{left:n="Scroll left",right:r="Scroll right"}={})=>{let s=getComputedStyle(e).direction==="rtl",o={text:n,icon:nw.left},a={text:r,icon:nw.right};for(let[l,{text:c,icon:h}]of[[t,s?a:o],[i,s?o:a]]){if(l.textContent!==c)l.textContent=c;if(l.getAttribute("icon")!==h)l.setAttribute("icon",h)}},Bo=(e,{start:t,end:i,items:n,step:r,onChange:s}={})=>{let o=n??(()=>e.children),a=(b,v,y)=>{if(b===void 0||b.hidden===!v)return;let x=!v&&b.matches(":focus-within");if(b.hidden=!v,x&&y!==void 0&&!y.hidden)y.focus()},l=()=>{let b=CS(e);a(t,b.moreStart,i),a(i,b.moreEnd,t),s?.(b)},c=new ResizeObserver(l),h=()=>{c.disconnect(),c.observe(e);for(let b of o())c.observe(b)},d=()=>{h(),l()},u=new MutationObserver(d),f=()=>iw(e,"start",r),m=()=>iw(e,"end",r);return e.addEventListener("scroll",l,{passive:!0}),u.observe(e,{childList:!0}),t?.addEventListener("click",f),i?.addEventListener("click",m),d(),{update:d,stop:()=>{e.removeEventListener("scroll",l),u.disconnect(),c.disconnect(),t?.removeEventListener("click",f),i?.removeEventListener("click",m)}}};class $c extends F{static properties={size:{reflect:!0},narrow:{type:"boolean",reflect:!0}};static styles=[_,Ms,O`
      :host {
        display: block;
      }

      .page {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-6);
        /* The same box as gw-app-bar's content, so the two line up */
        width: min(100% - 2 * var(--gw-space-3), var(--gw-content-width));
        margin-inline: auto;
      }

      :host([narrow]) {
        --gw-content-width: var(--gw-content-width-narrow);
      }
    `];constructor(){super();this.size="default",this.narrow=!1}create(e){e.append(p("div",{class:"page",part:"page"},p("slot")))}}var Kc=O`
  :host([gap="s"]) {
    --gw-gap: var(--gw-space-1);
  }

  :host([gap="l"]) {
    --gw-gap: var(--gw-space-6);
  }
`,sw=O`
  :host([justify="start"]) {
    justify-content: flex-start;
  }

  :host([justify="center"]) {
    justify-content: safe center;
  }

  :host([justify="end"]) {
    justify-content: safe flex-end;
  }

  :host([justify="between"]) {
    justify-content: space-between;
  }

  :host([align="start"]) {
    align-items: flex-start;
  }

  :host([align="center"]) {
    align-items: safe center;
  }

  :host([align="end"]) {
    align-items: safe flex-end;
  }

  :host([align="stretch"]) {
    align-items: stretch;
  }
`;class Uc extends F{create(e){e.append(p("slot"))}}class Yc extends Uc{static styles=[_,Kc,sw,O`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-gap, var(--gw-space-3));
      }
    `]}var rw=(e)=>`
  ${e} {
    position: relative;
    flex-wrap: nowrap;
  }

  ${e} .track {
    display: flex;
    flex: 1 1 auto;
    min-width: 0;
    gap: inherit;
    justify-content: inherit;
    align-items: inherit;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    /* The scroll buttons and the fade stand in for a scrollbar */
    scrollbar-width: none;
    padding: var(--_gw-row-ring);
    margin: calc(-1 * var(--_gw-row-ring));
    /* Room above and below for a small control's hit area too, which the
       track would otherwise clip on a touch screen */
    padding-block: max(
      var(--_gw-row-ring),
      (var(--gw-target-min, 0px) - 2rem) / 2
    );
    margin-block: calc(
      -1 * max(var(--_gw-row-ring), (var(--gw-target-min, 0px) - 2rem) / 2)
    );
    scroll-padding-inline: calc(var(--_gw-row-cover) + var(--_gw-row-fade));
  }

  ${e} ::slotted(*) {
    flex-shrink: 0;
  }
`;class Qc extends F{static properties={scrollMode:{attribute:"scroll"},noScrollButtons:{type:"boolean",reflect:!0,attribute:"no-scroll-buttons"},scrollLeftLabel:{attribute:"scroll-left-label"},scrollRightLabel:{attribute:"scroll-right-label"}};static styles=[_,Kc,O`
      :host {
        --_gw-row-fade: var(--gw-row-fade, 1.5rem);
        --_gw-row-ring: calc(var(--gw-focus-width) + var(--gw-focus-offset));
        --_gw-row-button-scale: var(--gw-row-scroll-button-scale, 1.1);
        --_gw-row-button: calc(
          2.5rem * var(--_gw-row-button-scale) * var(--gw-control-scale, 1)
        );
        /* How much of each end the scroll button covers, with nothing
           showing under it */
        --_gw-row-cover: var(--_gw-row-button);
        display: flex;
        flex-wrap: wrap;
        /* Never so tight that small controls' hit areas overlap, which only
           happens on a touch screen */
        gap: max(
          var(--gw-gap, var(--gw-space-2)),
          var(--gw-row-target-gap, calc(var(--gw-target-min, 0px) - 2rem))
        );
        align-items: center;
      }

      :host([nowrap]) {
        flex-wrap: nowrap;
      }

      .track {
        display: contents;
      }

      ${rw(':host([scroll]:not([scroll="narrow"]))')}

      @media (width < 600px), (height < 500px) {
        ${rw(':host([scroll="narrow"])')}
      }

      /* Each button fades in as there's more to scroll its way, and out at
         the end, over the children fading out beside it */
      .scroll-button {
        --gw-button-scale: var(--_gw-row-button-scale);
        position: absolute;
        z-index: 1;
        inset-block-start: 50%;
        translate: 0 -50%;
        opacity: 1;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete;
      }

      .scroll-button[hidden] {
        display: none;
        opacity: 0;
      }

      @starting-style {
        .scroll-button {
          opacity: 0;
        }
      }

      .start {
        inset-inline-start: 0;
      }

      .end {
        inset-inline-end: 0;
      }

      :host([no-scroll-buttons]) {
        --_gw-row-cover: 0px;
      }

      :host([no-scroll-buttons]) .scroll-button {
        display: none;
      }

      :host(:state(more-start)) {
        --_gw-row-cover-start: var(--_gw-row-cover);
        --_gw-row-fade-start: var(--_gw-row-fade);
      }

      :host(:state(more-end)) {
        --_gw-row-cover-end: var(--_gw-row-cover);
        --_gw-row-fade-end: var(--_gw-row-fade);
      }

      /* Clear under a scroll button, then fading in beside it */
      :host(:state(overflowing)) .track {
        --_gw-row-mask:
          transparent var(--_gw-row-cover-start, 0px),
          #000
            calc(
              var(--_gw-row-cover-start, 0px) + var(--_gw-row-fade-start, 0px)
            ),
          #000
            calc(
              100% - var(--_gw-row-cover-end, 0px) - var(
                  --_gw-row-fade-end,
                  0px
                )
            ),
          transparent calc(100% - var(--_gw-row-cover-end, 0px));
        cursor: grab;
        user-select: none;
        mask-image: linear-gradient(to right, var(--_gw-row-mask));
      }

      :host(:state(overflowing):dir(rtl)) .track {
        mask-image: linear-gradient(to left, var(--_gw-row-mask));
      }

      /* Nothing under the pointer takes the drag's release as a click */
      :host(:state(dragging)) .track {
        cursor: grabbing;
      }

      :host(:state(dragging)) ::slotted(*) {
        pointer-events: none;
      }
    `,sw];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#e=this.attachInternals();this.#t=p("slot");this.#i=p("div",{class:"track",part:"track"},this.#t);this.#n=this.#l("start");this.#s=this.#l("end");this.#r=Do(this,this.#i,{canStart:(e)=>this.#e.states.has("overflowing")&&!e.composedPath().some((t)=>t===this.#n||t===this.#s),onDragging:(e)=>this.#d("dragging",e)});this.#u=(e)=>{if(this.#e.states.has("overflowing"))e.preventDefault()};this.#p=(e)=>{if(this.#r.pressing()||!this.#e.states.has("overflowing"))return;let t=e.target;if(!(t instanceof Node))return;[...this.children].find((n)=>n.contains(t))?.scrollIntoView({block:"nearest",inline:"nearest"})};this.scrollMode=void 0,this.noScrollButtons=!1,this.scrollLeftLabel=void 0,this.scrollRightLabel=void 0,this.addEventListener("dragstart",this.#u),this.addEventListener("focusin",this.#p)}#l(e){return p("gw-button",{class:`scroll-button ${e}`,part:`scroll-button scroll-${e}`,variant:"neutral",appearance:"filled",labels:"hide",hidden:!0})}create(e){this.#t.addEventListener("slotchange",()=>this.#o?.update()),e.append(this.#n,this.#i,this.#s)}update(e){if(e.has("scrollMode"))this.#a();if(e.has("scrollLeftLabel")||e.has("scrollRightLabel"))this.#h()}connectedCallback(){super.connectedCallback(),this.#a()}disconnectedCallback(){super.disconnectedCallback(),this.#c()}#a(){if(this.#c(),this.scrollMode===void 0||!this.isConnected)return;this.#h(),this.#o=Bo(this.#i,{start:this.#n,end:this.#s,items:()=>this.#t.assignedElements(),onChange:(e)=>{this.#d("overflowing",e.overflowing),this.#d("more-start",e.moreStart),this.#d("more-end",e.moreEnd)}})}#c(){this.#o?.stop(),this.#o=void 0,this.#n.hidden=!0,this.#s.hidden=!0;for(let e of["overflowing","more-start","more-end","dragging"])this.#d(e,!1)}#h(){Po(this,this.#n,this.#s,{left:this.scrollLeftLabel,right:this.scrollRightLabel})}#d(e,t){if(t)this.#e.states.add(e);else this.#e.states.delete(e)}#u;#p}class Xc extends Uc{static styles=[_,Kc,O`
      :host {
        /* A column's width at the cap. Invalid while --gw-grid-max is unset,
           so the var() below falls back to 0px and the cap does nothing */
        --_gw-grid-cap: calc(
          (100% - (var(--gw-grid-max) - 1) * var(--gw-gap, var(--gw-space-3))) /
            var(--gw-grid-max)
        );
        display: grid;
        grid-template-columns: repeat(
          auto-fill,
          minmax(
            min(100%, max(var(--gw-grid-min, 18rem), var(--_gw-grid-cap, 0px))),
            1fr
          )
        );
        gap: var(--gw-gap, var(--gw-space-3));
      }

      :host([max="2"]) {
        --gw-grid-max: 2;
      }

      :host([max="3"]) {
        --gw-grid-max: 3;
      }

      :host([max="4"]) {
        --gw-grid-max: 4;
      }

      :host([max="5"]) {
        --gw-grid-max: 5;
      }

      :host([max="6"]) {
        --gw-grid-max: 6;
      }
    `]}$c.define("gw-page");Yc.define("gw-stack");Qc.define("gw-row");Xc.define("gw-grid");Jr.define("gw-command-menu");class Zc extends F{static properties={label:{},heading:{},icon:{},empty:{},items:{type:"json"},actions:{type:"json"},size:{reflect:!0},appearance:{reflect:!0},active:{type:"boolean",reflect:!0},labels:{reflect:!0},labelsBelow:{attribute:"labels-below"},loading:{type:"boolean",reflect:!0},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"}};static styles=[_,Pe("menu-button"),Qe(".trigger"),zo("menu-button"),O`
      :host {
        position: relative;
        display: inline-block;
        anchor-scope: --gw-menu;
      }

      .trigger {
        --gw-size: var(--gw-menu-button-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1.25rem * var(--gw-scale));

        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        box-sizing: border-box;
        height: calc(2.5rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-4) * var(--gw-size));
        font: inherit;
        font-size: calc(var(--gw-font-size-s) * var(--gw-size));
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        cursor: pointer;
        background: var(--gw-color-fill-neutral-resting);
        border: var(--gw-border-width) solid var(--gw-border-color);
        border-radius: var(--gw-radius-control);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing);
        anchor-name: --gw-menu;
      }

      .trigger:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      /* The same slight press as a button's, shown within
         --gw-motion-instant so it's seen before the menu opens */
      .trigger:active {
        scale: 0.97;
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      /* While a chosen action runs, a ring takes the icon's place: they share
         one cell and crossfade after --gw-motion-delay, so a quick action
         never flashes it and nothing moves. Without an icon, the ring sits
         over the hidden text. */
      .lead {
        display: grid;
        flex: none;
        place-items: center;
      }

      .trigger:not(.has-icon) > .lead {
        display: contents;
      }

      .lead > * {
        grid-area: 1 / 1;
      }

      .lead > *,
      .label {
        transition: opacity var(--gw-motion-normal) cubic-bezier(0.4, 0, 0.2, 1);
      }

      .ring {
        width: calc(var(--gw-icon-size) * 0.8);
        height: calc(var(--gw-icon-size) * 0.8);
        border: calc(2px * var(--gw-scale)) solid
          alpha(from currentColor / calc(alpha * 0.25));
        border-top-color: currentColor;
        border-radius: 50%;
        opacity: 0;
        animation: spin 0.9s linear infinite;
      }

      .trigger:not(.has-icon) .ring {
        position: absolute;
        inset: 0;
        margin: auto;
      }

      .trigger {
        position: relative;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      :host([loading]) .trigger {
        cursor: progress;
      }

      :host([loading]) .ring {
        opacity: 1;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      :host([loading]) .lead > .icon,
      :host([loading]) .trigger:not(.has-icon) > .label {
        opacity: 0;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      /* The other appearances draw the trigger as gw-button draws a neutral
         one, a pill, so it sits in a row of buttons without a seam */
      :host([appearance="accent"]) .trigger,
      :host([appearance="outlined"]) .trigger,
      :host([appearance="plain"]) .trigger {
        background: transparent;
        border: max(var(--gw-border-width), 1px) solid transparent;
        border-radius: var(--gw-radius-pill);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      :host([appearance="outlined"]) .trigger {
        border-color: var(--gw-color-text-secondary);
      }

      :host([appearance="outlined"]) .trigger:hover,
      :host([appearance="plain"]) .trigger:hover {
        background: alpha(
          from var(--gw-color-text-secondary) / calc(alpha * 0.16)
        );
      }

      /* A solid fill, with text that flips between black and white by the
         fill's lightness, as gw-button's accent does */
      :host([appearance="accent"]) .trigger {
        color: oklch(
          from var(--gw-color-accent) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );
        background: var(--gw-color-accent);
      }

      :host([appearance="accent"]) .trigger:hover {
        background: oklch(
          from var(--gw-color-accent) calc(l + (0.6 - l) * 0.2) c h
        );
      }

      :host([active]:not([appearance="accent"])) .trigger {
        color: var(--gw-color-accent);
        border-color: var(--gw-color-accent);
      }

      /* Icon only, square like an icon-only gw-button, such as a ⋮ for more
         actions, with the text kept for assistive technology */
      :host([labels="hide"]) .trigger.has-icon {
        justify-content: center;
        min-width: calc(2.5rem * var(--gw-scale));
        padding: 0;
      }

      :host([labels="hide"]) .has-icon .chevron {
        display: none;
      }

      .compact.has-icon .label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* auto keeps the chevron below labels-below, so it still reads as a
         menu */
      :host([labels="auto"]) .trigger.compact.has-icon {
        padding: 0 calc(var(--gw-space-2) * var(--gw-size));
      }

      .chevron {
        width: 0.4rem;
        height: 0.4rem;
        margin-inline-start: var(--gw-space-1);
        border-inline-end: 1.5px solid currentColor;
        border-block-end: 1.5px solid currentColor;
        rotate: 45deg;
        translate: 0 -0.125rem;
        transition:
          rotate var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .trigger[aria-expanded="true"] .chevron {
        rotate: 225deg;
        translate: 0 0.125rem;
      }
    `];#e;#t;#i;#n;#s;constructor(){super();this.#e=p("button",{class:"trigger",part:"trigger",popovertarget:"menu","aria-haspopup":"menu","aria-expanded":"false"});this.#t=p("span",{class:"label",part:"trigger-label",id:"label"});this.#i=p("span",{id:"heading",hidden:!0});this.#n=Q("",{part:"trigger-icon"});this.#s=new es({sheet:()=>({below:this.sheetBelow,belowHeight:this.sheetBelowHeight}),place:(e)=>{let t=this.#e.getBoundingClientRect(),i=window.innerHeight-t.bottom,n=e.offsetHeight+this.#s.overflow,r=i>=n+16||i>=t.top;e.style.positionArea=r?"":"block-start span-inline-end"},select:(e)=>{this.dispatchEvent(new CustomEvent("select",{detail:{value:e},bubbles:!0,composed:!0}))},check:(e,t)=>{this.dispatchEvent(new CustomEvent("check",{detail:{value:e,checked:t},bubbles:!0,composed:!0}))},dismissed:()=>{this.#e.focus()},toggled:(e)=>{this.#e.setAttribute("aria-expanded",String(e))}});this.#o=new ti(()=>this.requestUpdate("labels"));this.label="",this.heading="",this.icon="",this.empty="Nothing here yet",this.items=[],this.actions=[],this.size="medium",this.appearance="filled",this.active=!1,this.labels="show",this.labelsBelow=pn,this.loading=!1,this.sheetBelow=ze,this.sheetBelowHeight=De}#o;connectedCallback(){super.connectedCallback(),this.requestUpdate("labels")}disconnectedCallback(){this.#o.stop(),super.disconnectedCallback()}close(){this.#s.close()}create(e){this.#e.append(p("span",{class:"lead"},this.#n,p("span",{class:"ring",part:"ring","aria-hidden":"true"})),this.#t,p("span",{class:"chevron",part:"chevron","aria-hidden":"true"})),this.#e.addEventListener("click",()=>{if(this.#s.open)return;this.#s.popover.style.positionArea="",this.#s.scrim.show()}),e.append(this.#i,this.#e,this.#s.scrim.element,this.#s.popover)}update(e){if(this.#t.textContent=this.label,ue(this.#n,this.icon),this.#n.toggleAttribute("hidden",!this.icon),this.#e.classList.toggle("has-icon",this.icon!==""),this.#o.follow(this.labels==="auto"?this.labelsBelow:""),this.#e.classList.toggle("compact",this.labels==="hide"||this.labels==="auto"&&this.#o.matches),this.#i.textContent=this.heading,E(this.#e,"aria-labelledby",this.heading?"heading label":null),E(this.#e,"title",this.heading||(this.icon!==""&&this.labels!=="show"?this.label||null:null)),this.#s.popover.setAttribute("aria-label",this.heading||this.label),this.#e.disabled=this.loading,E(this.#e,"aria-busy",this.loading?"true":null),e.has("items")||e.has("empty"))this.#s.setItems(Array.isArray(this.items)?this.items:[],this.empty);if(e.has("actions"))this.#s.setActions(Array.isArray(this.actions)?this.actions:[])}}Zc.define("gw-menu-button");var MS="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",ow={up:"M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z",down:"M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z"},AS=["tight","split","compact"],ES=8,Fi=(e)=>{let t=getComputedStyle(e);return e.getBoundingClientRect().width+Number.parseFloat(t.marginInlineStart)+Number.parseFloat(t.marginInlineEnd)},lw=(e)=>[e,...e.children].find((t)=>("inlineWidth"in t)&&Number.isFinite(t.inlineWidth)),TS=(e)=>("minInlineWidth"in e)&&Number.isFinite(e.minInlineWidth)?Number(e.minInlineWidth):Number.parseFloat(getComputedStyle(e).minInlineSize)||0,OS=(e)=>{let t=lw(e);return t===void 0?Fi(e):Fi(e)-Fi(t)+t.inlineWidth},RS=(e)=>{let t=lw(e);return t===void 0?Fi(e):Fi(e)-Fi(t)+(TS(t)||Fi(t))},aw=(e,t,i)=>e.reduce((n,r)=>n+t(r),0)+i*Math.max(e.length-1,0);class Jc extends F{static properties={label:{},moreLabel:{attribute:"more-label"},moreIcon:{attribute:"more-icon"},expandable:{type:"boolean",reflect:!0},expanded:{type:"boolean",reflect:!0},expandLabel:{attribute:"expand-label"},collapseLabel:{attribute:"collapse-label"}};static styles=[_,O`
      :host {
        position: relative;
        display: block;
        /* It fits itself to the room it's given, so as a flex or grid item
           it mustn't grow to its own content first */
        min-inline-size: 0;
      }

      /* The sides share what the middle leaves, so it sits in the middle
         while they're even and beside the wider one when they aren't */
      .bar {
        display: grid;
        grid-template-columns:
          minmax(max-content, 1fr) auto
          minmax(max-content, 1fr);
        gap: var(--gw-control-bar-row-gap, var(--gw-space-2))
          var(--gw-control-bar-gap, var(--gw-space-6));
        align-items: center;
      }

      .group {
        display: flex;
        flex-wrap: nowrap;
        gap: var(--gw-control-bar-group-gap, var(--gw-space-2));
        align-items: center;
        grid-row: 1;
      }

      .start {
        grid-column: 1;
      }

      .middle {
        grid-column: 2;
        justify-content: center;
      }

      .end {
        grid-column: 3;
        justify-content: flex-end;
      }

      .more,
      .expand {
        display: none;
      }

      /* Tight: the seldom used fold into More, and the start group takes
         what room is left, so a volume gives up its slider for its button */
      :host(:is(:state(tight), :state(compact))) ::slotted([data-overflow]) {
        display: none;
      }

      :host(:is(:state(tight), :state(compact))) .more {
        display: inline-block;
      }

      :host(:state(tight)) .bar {
        grid-template-columns: minmax(0, 1fr) auto minmax(max-content, 1fr);
      }

      :host(:state(tight)) .group {
        min-inline-size: 0;
      }

      /* Two rows: the middle across the top, the sides under it */
      :host(:state(split)) .bar {
        grid-template-columns: auto auto;
        justify-content: space-between;
      }

      :host(:state(split):state(tight)) .bar {
        grid-template-columns: minmax(0, 1fr) max-content;
      }

      :host(:state(split)) .middle {
        grid-column: 1 / -1;
      }

      :host(:state(split)) :is(.start, .end) {
        grid-row: 2;
      }

      :host(:state(split)) .start {
        grid-column: 1;
      }

      :host(:state(split)) .end {
        grid-column: 2;
      }

      /* Compact: a group on each row, the middle first */
      :host(:state(compact)) .bar {
        grid-template-columns: minmax(0, 1fr);
      }

      :host(:state(compact)) .group {
        grid-column: 1;
        flex-wrap: wrap;
        justify-content: center;
      }

      :host(:state(compact)) .start {
        grid-row: 2;
      }

      :host(:state(compact)) .end {
        grid-row: 3;
      }

      /* Expandable: the first row only, until the tab opens the rest */
      :host([expandable]:is(:state(split), :state(compact))) .expand {
        position: absolute;
        inset-block-end: 100%;
        inset-inline-end: 0;
        display: inline-block;
      }

      :host([expandable]:not([expanded]):is(:state(split), :state(compact)))
        :is(.start, .end) {
        display: none;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;constructor(){super();this.#e=this.attachInternals();this.#t={start:p("slot",{name:"start"}),middle:p("slot"),end:p("slot",{name:"end"})};this.#i=p("gw-menu-button",{class:"more",part:"more",exportparts:"menu: more-menu",appearance:"plain",labels:"hide"});this.#n={start:p("div",{class:"group start",part:"start"},this.#t.start),middle:p("div",{class:"group middle",part:"middle"},this.#t.middle),end:p("div",{class:"group end",part:"end"},this.#t.end,this.#i)};this.#s=p("div",{class:"bar",part:"bar"},this.#n.start,this.#n.middle,this.#n.end);this.#o=p("gw-button",{class:"expand",part:"expand",exportparts:"button: expand-button",variant:"neutral",appearance:"plain",size:"small",labels:"hide"});this.#r=new ResizeObserver(()=>{this.#u()});this.#l=new MutationObserver(()=>{this.#p()});this.#a=[];this.#c=0;this.#d=()=>{if(!this.isConnected)return;this.#r.disconnect(),this.#r.observe(this,{box:"border-box"});let e=[...this.#h("start"),...this.#h("middle"),...this.#h("end")];for(let t of e)this.#r.observe(t);this.#a=e.filter((t)=>t.hasAttribute("data-overflow")),this.#l.disconnect();for(let t of this.#a)this.#l.observe(t,{attributes:!0,attributeFilter:["label","icon","disabled","toggle","pressed","hidden","href"],childList:!0,characterData:!0,subtree:!0});this.#p(),this.#u()};this.#u=()=>{if(this.#c!==0||!this.isConnected)return;this.#c=requestAnimationFrame(()=>{this.#c=0,this.#m()})};this.#f=(e)=>{if(!(e instanceof CustomEvent))return;let t=e.detail!==null&&"value"in e.detail?Number(e.detail.value):Number.NaN,i=this.#a[t];if(i===void 0||i.hasAttribute("disabled"))return;let n=i.getAttribute("href");if(n===null){if(i instanceof HTMLElement)i.click();return}p("a",{href:n,target:i.getAttribute("target"),rel:i.getAttribute("rel"),download:i.getAttribute("download")}).click()};this.label="",this.moreLabel="More",this.moreIcon=MS,this.expandable=!1,this.expanded=!1,this.expandLabel="More controls",this.collapseLabel="Fewer controls",this.#e.role="group"}create(e){for(let t of Object.values(this.#t))t.addEventListener("slotchange",this.#d);this.#i.addEventListener("select",this.#f),this.#i.addEventListener("check",this.#f),this.#o.addEventListener("click",()=>{let t=this.#s.offsetHeight;this.expanded=!this.expanded,this.dispatchEvent(new Event("toggle")),this.updateComplete.then(()=>mi(this.#s,t))}),e.append(this.#s,this.#o)}update(e){if(e.has("label"))this.#e.ariaLabel=this.label||null;this.#i.setAttribute("label",this.moreLabel),this.#i.setAttribute("icon",this.moreIcon);let t=this.expanded;if(this.#o.textContent=t?this.collapseLabel:this.expandLabel,this.#o.setAttribute("icon",t?ow.down:ow.up),this.#o.setAttribute("aria-expanded",String(t)),e.has("expandable")||e.has("expanded"))this.#u()}connectedCallback(){super.connectedCallback(),this.#d(),document.fonts.ready.then(this.#u)}disconnectedCallback(){super.disconnectedCallback(),this.#r.disconnect(),this.#l.disconnect(),cancelAnimationFrame(this.#c),this.#c=0}#h(e){return this.#t[e].assignedElements({flatten:!0})}#d;#u;#p(){this.#i.items=this.#a.flatMap((e,t)=>{if(e.hasAttribute("hidden"))return[];let i=e.getAttribute("icon"),n={value:String(t),label:e.getAttribute("label")??e.textContent?.trim()??"",disabled:e.hasAttribute("disabled")},r=i===null?n:{...n,icon:i};return e.hasAttribute("toggle")?[{...r,checkbox:!0,checked:e.hasAttribute("pressed")}]:[r]})}#f;#g(e){let t=this.#h(e).filter((s)=>s.getBoundingClientRect().width>0&&!["absolute","fixed"].includes(getComputedStyle(s).position)),i=Number.parseFloat(getComputedStyle(this.#n[e]).columnGap)||0,n=t.filter((s)=>!s.hasAttribute("data-overflow")),r=t.filter((s)=>s.hasAttribute("data-overflow"));return{full:aw(t,OS,i),tight:aw(n,RS,i),folded:r.length===0?0:Math.max(...r.map(Fi))}}#m(){for(let v of AS)this.#e.states.delete(v);if(this.#s.clientWidth===0)return;let e=getComputedStyle(this.#s),t=Number.parseFloat(e.columnGap)||0,i=Number.parseFloat(getComputedStyle(this.#n.end).columnGap)||0,n=this.#s.clientWidth-Number.parseFloat(e.paddingInlineStart)-Number.parseFloat(e.paddingInlineEnd)-ES,r=this.#g("start"),s=this.#g("middle"),o=this.#g("end"),a=Math.max(r.folded,s.folded,o.folded),l=a===0?o.tight:o.tight+(o.tight>0?i:0)+a,c=(...v)=>v.reduce((y,x)=>y+x,0)+t*Math.max(v.length-1,0),h=(v,y,x)=>({oneRow:c(v,y,x)<=n,twoRows:c(v,x)<=n&&y<=n}),d=h(r.full,s.full,o.full),u=h(r.tight,s.tight,l),[f,m,b]=d.oneRow?[!1,!1,!1]:u.oneRow?[!1,!1,!0]:d.twoRows?[!0,!1,!1]:u.twoRows?[!0,!1,!0]:[!1,!0,!1];if(b)this.#e.states.add("tight");if(f)this.#e.states.add("split");if(m)this.#e.states.add("compact")}}Jc.define("gw-control-bar");var FS=O`
  :where(gw-control-group) {
    display: inline-flex;
    flex-wrap: nowrap;
    align-items: stretch;
    box-sizing: border-box;
    max-width: 100%;
    vertical-align: middle;
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
    background: var(
      --gw-control-group-background,
      var(--gw-color-surface-lower)
    );
    border: max(var(--gw-border-width), 1px) solid
      var(--gw-control-group-border-color, var(--gw-color-border-normal));
    border-radius: var(--gw-control-group-radius, var(--gw-radius-pill));
  }

  :where(gw-control-group)[hidden] {
    display: none;
  }

  /* Square between sections; the first and last shown round on the
     pill's outer side */
  gw-control-group > * {
    --_gw-group-start: 0px;
    --_gw-group-end: 0px;

    flex: none;
  }

  gw-control-group > :not([hidden]):not(:not([hidden]) ~ *) {
    --_gw-group-start: var(--gw-control-group-radius, var(--gw-radius-pill));
  }

  gw-control-group > :not([hidden]):not(:has(~ :not([hidden]))) {
    --_gw-group-end: var(--gw-control-group-radius, var(--gw-radius-pill));
  }

  /* A line before every section but the first. Set the property on one
     control to change or drop the line before it */
  gw-control-group > :not([hidden]) ~ :not([hidden]) {
    border-inline-start: 1px solid
      var(--gw-control-group-separator, var(--gw-color-border-quiet));
  }

  /* Each control fills its section's height. Never on a hidden one, which
     would show it again */
  gw-control-group
    > :is(
      gw-button,
      gw-menu-button,
      gw-segmented,
      gw-select,
      gw-date-picker
    ):not([hidden]) {
    display: flex;
  }

  /* Buttons draw as plain ones in their own color, with no fill or outline
     until they're hovered or pressed. Sections meet edge to edge, so each is
     at least --gw-target-min wide rather than reaching into the next */
  gw-control-group > gw-button::part(button),
  gw-control-group > gw-menu-button::part(trigger) {
    min-inline-size: var(--gw-target-min, 0px);
    height: auto;
    background: transparent;
    border-color: transparent;
    border-start-start-radius: var(--_gw-group-start);
    border-end-start-radius: var(--_gw-group-start);
    border-start-end-radius: var(--_gw-group-end);
    border-end-end-radius: var(--_gw-group-end);
    scale: none;
  }

  gw-control-group > gw-button::part(button) {
    color: var(--gw-button-ink, var(--gw-button-tone));
  }

  gw-control-group > gw-menu-button::part(trigger) {
    color: var(--gw-color-text-strong);
  }

  gw-control-group > gw-menu-button[active]::part(trigger) {
    color: var(--gw-color-accent);
  }

  gw-control-group > gw-button:not([disabled])::part(button):hover,
  gw-control-group > gw-menu-button::part(trigger):hover {
    background: var(
      --gw-control-group-hovered,
      var(--gw-color-fill-neutral-hovered)
    );
  }

  gw-control-group > gw-button:not([disabled])::part(button):active,
  gw-control-group > gw-menu-button::part(trigger):active {
    background: var(
      --gw-control-group-pressed,
      var(--gw-color-fill-neutral-pressed)
    );
  }

  /* A toggle that's on keeps its tint, as it has out of a group */
  gw-control-group > gw-button[toggle][pressed]::part(button) {
    background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
  }

  gw-control-group > gw-button[disabled]::part(button) {
    color: var(--gw-color-text-disabled);
    background: transparent;
  }

  /* Inset, so the ring stays inside its section rather than over the line
     or the track's edge */
  gw-control-group > gw-button::part(button):focus-visible,
  gw-control-group > gw-menu-button::part(trigger):focus-visible {
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  /* A segmented control's own track gives way to the group's; its options
     and picked pill stay as they are */
  gw-control-group > gw-segmented::part(track) {
    align-items: center;
    background: transparent;
    border-color: transparent;
  }

  /* Icon-only options are square, so the picked pill is a circle */
  gw-control-group > gw-segmented[labels="hide"]::part(option) {
    aspect-ratio: 1;
    justify-content: center;
    padding: 0;
  }

  /* A select's or date picker's trigger draws as the buttons do. Give it
     label-hidden or inline-label, since a label above would sit inside the
     pill */
  gw-control-group
    > :is(gw-select, gw-date-picker)
    > :is(.gw-select-trigger, .gw-date-picker-trigger) {
    flex: 1;
    background: transparent;
    border-color: transparent;
    border-start-start-radius: var(--_gw-group-start);
    border-end-start-radius: var(--_gw-group-start);
    border-start-end-radius: var(--_gw-group-end);
    border-end-end-radius: var(--_gw-group-end);
  }

  gw-control-group
    > :is(gw-select, gw-date-picker)
    > :is(.gw-select-trigger, .gw-date-picker-trigger):hover:not(:disabled) {
    background: var(
      --gw-control-group-hovered,
      var(--gw-color-fill-neutral-hovered)
    );
  }

  gw-control-group
    > :is(gw-select, gw-date-picker)
    > :is(.gw-select-trigger, .gw-date-picker-trigger):active:not(:disabled) {
    background: var(
      --gw-control-group-pressed,
      var(--gw-color-fill-neutral-pressed)
    );
  }

  gw-control-group
    > :is(gw-select, gw-date-picker)
    > :is(.gw-select-trigger, .gw-date-picker-trigger):focus-visible {
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  gw-control-group
    > :is(gw-select, gw-date-picker)
    > :is(.gw-select-trigger, .gw-date-picker-trigger)[aria-invalid="true"] {
    border-color: var(--gw-color-border-danger);
  }

  /* Forced colors drop the tint that marks a toggle that's on, so it takes
     the system's selection colors, as it does out of a group */
  @media (forced-colors: active) {
    gw-control-group > gw-button[toggle][pressed]::part(button) {
      color: HighlightText;
      background: Highlight;
      forced-color-adjust: none;
    }
  }
`;class eh extends F{static shadow=!1;static properties={label:{}};#e;constructor(){super();this.#e=this.attachInternals();this.label="",this.#e.role="group"}connectedCallback(){super.connectedCallback(),Ni(this,FS)}update(){this.#e.ariaLabel=this.label||null}}eh.define("gw-control-group");var IS="M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z",cw="gw-compare-pane-";class th extends F{static properties={mode:{reflect:!0},picked:{},pickedLabel:{attribute:"picked-label"},beforeLabel:{attribute:"before-label"},afterLabel:{attribute:"after-label"},level:{type:"number"}};static styles=[_,O`
      :host {
        display: block;
      }

      .panes {
        display: grid;
        grid-template-columns: repeat(
          auto-fit,
          minmax(min(100%, var(--gw-compare-pane-min, 16rem)), 1fr)
        );
        gap: var(--gw-compare-gap, var(--gw-space-4));
        align-items: stretch;
      }

      .pane {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        min-width: 0;
        padding: var(--gw-space-3);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      .pane[data-picked] {
        border-color: var(--gw-color-border-success);
        box-shadow: inset 0 0 0 var(--gw-border-width)
          var(--gw-color-border-success);
      }

      .heading {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
        justify-content: space-between;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .content {
        min-width: 0;
        font-size: var(--gw-font-size-s);
      }

      @media (forced-colors: active) {
        .pane[data-picked] {
          border-color: Highlight;
          border-width: 3px;
          box-shadow: none;
        }
      }
    `];#e;#t;constructor(){super();this.#e=p("div",{class:"panes"});this.#t=new MutationObserver(()=>{this.requestUpdate("mode")});this.mode="options",this.picked="",this.pickedLabel="Picked",this.beforeLabel="Before",this.afterLabel="After",this.level=3}connectedCallback(){super.connectedCallback(),this.#t.observe(this,{childList:!0,attributes:!0,subtree:!0,attributeFilter:["data-heading"]})}disconnectedCallback(){super.disconnectedCallback(),this.#t.disconnect()}create(e){e.append(this.#e)}update(){let e=[...this.children].filter((i)=>!i.hasAttribute("slot")||i.getAttribute("slot")?.startsWith(cw)),t=this.mode==="before-after";this.#e.replaceChildren(...e.map((i,n)=>{let r=`${cw}${n}`;i.setAttribute("slot",r);let s=t?[this.beforeLabel,this.afterLabel][n]:i.getAttribute("data-heading"),o=Boolean(this.picked)&&s===this.picked,a=`heading-${n}`;return p("section",{class:"pane",part:"pane","aria-labelledby":s?a:null,"data-picked":o},s?p("div",{class:"heading",part:"heading",role:"heading","aria-level":String(this.level||3)},p("span",{id:a},s),o?p("gw-badge",{part:"badge",tone:"success",size:"small",icon:IS},this.pickedLabel):null):null,p("div",{class:"content",part:"content"},p("slot",{name:r})))}))}}th.define("gw-compare");class ih extends F{static properties={value:{},display:{},label:{},size:{reflect:!0},labels:{},copyLabel:{attribute:"copy-label"},copiedLabel:{attribute:"copied-label"},copyFailedLabel:{attribute:"copy-failed-label"}};static styles=[_,Pe("copy"),O`
      :host {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        min-width: 0;
        padding: var(--gw-space-1) var(--gw-space-1) var(--gw-space-1)
          var(--gw-space-3);
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-control);
      }

      :host([size="medium"]) {
        --gw-copy-scale: 1;
      }

      .value {
        flex: 1 1 auto;
        min-width: 0;
        font-family: var(--gw-copy-font-family, var(--gw-font-mono));
        font-size: var(--gw-copy-font-size, var(--gw-font-size-m));
        font-variant-numeric: var(--gw-font-figures);
        color: var(--gw-color-text-strong);
        overflow-wrap: anywhere;
        user-select: all;
      }

      gw-button {
        flex: none;
        --gw-button-scale: var(--gw-copy-scale, 0.8);
      }

      .status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `];#e;#t;#i;#n;constructor(){super();this.#e=p("span",{class:"value",part:"value"});this.#t=p("gw-button",{part:"copy",variant:"neutral",appearance:"plain",icon:mn});this.#i=p("span",{class:"status",role:"status"});this.#n=new fr(()=>this.#s());this.value="",this.display="",this.label="",this.size="small",this.labels="show",this.copyLabel="Copy",this.copiedLabel="Copied",this.copyFailedLabel="Couldn't copy"}async copy(){let e=await this.#n.copy(this.value);if(!e)getSelection()?.selectAllChildren(this.#e);return e}#s(){let{state:e}=this.#n;E(this.#t,"icon",e==="copied"?wn:mn),this.#t.textContent=e==="copied"?this.copiedLabel:e==="failed"?this.copyFailedLabel:this.copyLabel,this.#i.textContent=e==="copied"?this.copiedLabel:e==="failed"?this.copyFailedLabel:""}create(e){this.#t.addEventListener("click",()=>void this.copy()),e.append(this.#e,this.#t,this.#i)}update(){this.#e.textContent=this.display===""?this.value:this.display,E(this.#e,"role",this.label===""?void 0:"group"),E(this.#e,"aria-label",this.label===""?void 0:this.label),E(this.#t,"labels",this.labels),E(this.#t,"disabled",this.value===""),this.#s()}}ih.define("gw-copy");var Ho=O`
  .discard {
    display: none;
  }

  [data-view="discard"] > :not(.discard) {
    display: none;
  }

  [data-view="discard"] > .discard {
    display: block;
  }

  .discard p {
    margin: 0;
    font-size: var(--gw-font-size-m);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  .discard footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gw-space-2);
    justify-content: flex-end;
    margin-block-start: var(--gw-space-4);
    padding: 0;
  }

  .discard gw-button {
    --gw-button-scale: var(--gw-discard-scale, 0.8);
  }
`;class is{#e;#t;#i;#n;#s;#o;#r;#l;constructor(e,t,i,n=()=>{return}){this.dirty=!1;this.live=!1;this.#s=p("gw-button",{part:"discard-keep",variant:"neutral",appearance:"plain"},"Keep editing");this.#o=p("gw-button",{part:"discard-confirm",variant:"danger"},"Discard");this.#r=p("p",{part:"discard-question"},"Discard your changes?");this.#l=p("div",{class:"discard",part:"discard",role:"alert"},this.#r,p("footer",{part:"discard-actions"},this.#s,this.#o));this.#e=e,this.#t=t,this.#i=i,this.#n=n,t.append(this.#l);for(let r of["input","change"])e.addEventListener(r,()=>{if(!this.live)this.mark(!0)});this.#s.addEventListener("click",()=>{this.keep()}),this.#o.addEventListener("click",()=>{this.#i()})}text(e,t,i){this.#r.textContent=e,this.#s.textContent=t,this.#o.textContent=i}get asking(){return this.#t.dataset.view==="discard"}mark(e){this.dirty=e;for(let t of this.#e.querySelectorAll("[data-needs-changes]"))t.toggleAttribute("disabled",!e)}reset(){this.mark(!1),delete this.#t.dataset.view}request(){if(this.asking)this.keep();else if(this.dirty)this.#a(()=>{this.#t.dataset.view="discard"}),this.#s.focus();else this.#i()}keep(){this.#a(()=>{delete this.#t.dataset.view});let e=this.#e.querySelector("[slot='actions']");if(e instanceof HTMLElement)e.focus()}#a(e){e(),this.#n()}}var _S=(e)=>{if(!(e instanceof HTMLInputElement)||e.type!=="radio"||e.checked||e.name==="")return!1;let t=e.getRootNode();if(!(t instanceof Document||t instanceof ShadowRoot))return!1;return[...t.querySelectorAll("input[type=radio]:checked")].some((i)=>i instanceof HTMLInputElement&&i.name===e.name&&i.form===e.form)},zS=(e)=>e instanceof HTMLElement&&e.tabIndex>=0&&e.shadowRoot?.delegatesFocus!==!0&&!e.matches(":disabled")&&e.checkVisibility({visibilityProperty:!0})&&!_S(e),DS=(e)=>{let t=[],i=(n)=>{if(n instanceof HTMLElement&&n.inert)return;if(n instanceof HTMLSlotElement){for(let r of n.assignedElements({flatten:!0}))i(r);return}if(zS(n))t.push(n);for(let r of(n.shadowRoot??n).children)i(r)};return i(e),t},hw=(e,t)=>e===t||e instanceof HTMLInputElement&&t instanceof HTMLInputElement&&e.type==="radio"&&t.type==="radio"&&e.name!==""&&e.name===t.name&&e.form===t.form&&e.getRootNode()===t.getRootNode(),PS=()=>{let e=document.activeElement;while(e?.shadowRoot?.activeElement)e=e.shadowRoot.activeElement;return e},Un=(e,t)=>{if(e.key!=="Tab"||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return!1;let i=DS(t),n=PS(),r=i[0],s=i.at(-1),o;if(r===void 0||s===void 0)o=t;else if(e.shiftKey&&(hw(n,r)||n===t))o=s;else if(!e.shiftKey&&hw(n,s))o=r;if(o===void 0)return!1;return e.preventDefault(),o.focus(),!0};var ns=8,BS="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";class nh extends F{static properties={heading:{},confirm:{type:"boolean"},fit:{type:"boolean",reflect:!0},live:{type:"boolean",reflect:!0},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},closeLabel:{attribute:"close-label"},discardQuestion:{attribute:"discard-question"},keepLabel:{attribute:"keep-label"},discardLabel:{attribute:"discard-label"}};static styles=[_,Ho,O`
      ${Ts}

      [part="surface"] {
        position: fixed;
        inset: unset;
        box-sizing: border-box;
        width: min(var(--gw-popover-width, 20rem), calc(100vw - 2 * ${ns}px));
        /* Never past the window, scrolling within it; placed popovers get
           the room on their side of the button */
        max-height: calc(100dvh - 2 * ${ns}px);
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: var(--gw-popover-padding, var(--gw-space-4));
        margin: 0;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-popover-background,
          var(--gw-color-surface-overlay)
        );
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-popover-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-popover-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-popover-shadow, var(--gw-shadow-l));
        opacity: 0;
        scale: 0.96;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      /* As wide as its content needs, from its usual width up to the
         window's, so a wide control never scrolls sideways in it */
      :host([fit]) [part="surface"]:not([data-placement="sheet"]) {
        width: max-content;
        min-width: min(
          var(--gw-popover-width, 20rem),
          calc(100vw - 2 * ${ns}px)
        );
        max-width: calc(100vw - 2 * ${ns}px);
      }

      [part="surface"]:popover-open {
        opacity: 1;
        scale: 1;
      }

      @starting-style {
        [part="surface"]:popover-open {
          opacity: 0;
          scale: 0.96;
        }
      }

      /* Beside the button, from whichever edge has more room, growing from
         its top edge */
      [data-placement="below"] {
        ${pr("popover",ns)}
        position-try-order: most-inline-size;
        transform-origin: top;
      }

      [data-placement="center"] {
        inset: 0;
        margin: auto;
        height: fit-content;
      }

      [data-placement="center"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 40%));
      }

      /* A bottom sheet on narrow or short screens, sliding up from the
         edge */
      [data-placement="sheet"] {
        ${St}
        padding-block-end: calc(
          var(--gw-popover-padding, var(--gw-space-4)) +
            env(safe-area-inset-bottom)
        );
      }

      [data-placement="sheet"]:popover-open {
        translate: 0 0;
      }

      @starting-style {
        [data-placement="sheet"]:popover-open {
          translate: 0 100%;
        }
      }

      [data-placement="sheet"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 40%));
      }

      /* Over live content, the change being made shows through */
      :host([live]) [data-placement="center"]::backdrop,
      :host([live]) [data-placement="sheet"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 15%));
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: flex-start;
        margin: calc(var(--gw-space-2) * -1) calc(var(--gw-space-2) * -1)
          var(--gw-space-2) 0;
      }

      header .content {
        flex: 1;
        min-width: 0;
        padding-block-start: var(--gw-space-2);
      }

      h2 {
        margin: 0 0 var(--gw-space-2);
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .close {
        --gw-button-scale: var(--gw-popover-close-scale, 0.8);
      }

      .body {
        font-size: var(--gw-font-size-s);
      }

      ::slotted(p) {
        margin: 0;
      }

      footer {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        justify-content: flex-end;
        margin-block-start: var(--gw-space-4);
      }
    `];#e;#t;#i;#n;#s;#o;constructor(){super();this.returnValue="";this.#e=p("h2",{id:"heading",part:"heading"});this.#t=p("gw-button",{class:"close",part:"close",variant:"neutral",appearance:"plain",labels:"hide",icon:BS},"Close");this.#i=p("div",{popover:"manual","aria-modal":"true",tabindex:"-1","data-placement":"center",part:"surface"},p("header",{part:"header"},p("div",{class:"content"},this.#e,p("div",{class:"body",id:"body",part:"body"},p("slot"))),this.#t),p("footer",{part:"footer"},p("slot",{name:"actions"})));this.#n=new is(this,this.#i,()=>this.close(),()=>this.#a());this.#s=new _t(()=>{if(!this.#n.dirty)this.close()});this.#r=(e)=>{if(e.key!=="Escape"){Un(e,this.#i);return}e.preventDefault(),e.stopPropagation(),this.#n.request()};this.#a=()=>{this.#i.dataset.placement=this.#l(this.#o)};this.#c=(e)=>{if(e.newState==="open"){this.#a(),window.addEventListener("resize",this.#a);let t=this.querySelector("[autofocus]");(t instanceof HTMLElement?t:this.#t).focus();return}if(window.removeEventListener("resize",this.#a),this.#s.hide(),this.#o instanceof HTMLElement)this.#o.focus();this.dispatchEvent(new Event("close",{bubbles:!0,composed:!0}))};this.#h=(e)=>{let t=e.target;if(t instanceof HTMLElement&&t.hasAttribute("value"))this.close(t.getAttribute("value")??"")};this.heading="",this.confirm=!1,this.fit=!1,this.live=!1,this.sheetBelow=ze,this.sheetBelowHeight=De,this.closeLabel="Close",this.discardQuestion="Discard your changes?",this.keepLabel="Keep editing",this.discardLabel="Discard"}get dirty(){return this.#n.dirty}set dirty(e){this.#n.mark(e)}get open(){return this.#i.matches(":popover-open")}show(e){this.#o=e,this.returnValue="",this.#n.reset(),this.#i.dataset.placement=this.#l(e),this.#s.show(),this.#i.showPopover(e instanceof HTMLElement?{source:e}:{})}close(e=""){if(this.returnValue=e,this.#i.matches(":popover-open"))this.#i.hidePopover()}toggle(e){if(this.open)this.#n.request();else this.show(e)}#r;#l(e){if(it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight}))return"sheet";return e instanceof HTMLElement?"below":"center"}#a;#c;#h;disconnectedCallback(){window.removeEventListener("resize",this.#a),super.disconnectedCallback()}create(e){this.#i.addEventListener("toggle",this.#c),this.#i.addEventListener("keydown",this.#r),this.#t.addEventListener("click",()=>{this.#n.request()}),this.#i.querySelector("footer")?.addEventListener("click",this.#h),e.append(this.#s.element,this.#i)}update(){let e=this.#i;E(e,"role",this.confirm?"alertdialog":"dialog"),E(e,"aria-labelledby",this.heading?"heading":"body"),E(e,"aria-describedby",this.heading?"body":null),this.#e.textContent=this.heading,this.#e.hidden=!this.heading,this.#n.live=this.live,this.#t.textContent=this.closeLabel,this.#n.text(this.discardQuestion,this.keepLabel,this.discardLabel)}}nh.define("gw-popover");var HS="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z";class Xi{#e;#t;#i;constructor(e){this.#e=p("button",{type:"button",class:"gw-info",hidden:!0},Q(HS));this.#t=p("p");this.#i=p("gw-popover",{},this.#t);this.heading=p("div",{class:"gw-field-heading"},e,this.#e,this.#i),this.#e.addEventListener("click",()=>{this.#i.show(this.#e)})}update(e,t,i=""){this.#e.hidden=!t,E(this.#e,"aria-label",i||(e?`About ${e}`:"About")),this.#i.heading=e,this.#t.textContent=t}}var dw=[{label:"Yesterday",days:-1},{label:"Today",days:0},{label:"Tomorrow",days:1}],NS=(e,t=new Date)=>{if(e.value!==void 0)return e.value;let i=e.months??0,n=new Date(t.getFullYear(),t.getMonth()+i+1,0).getDate();return ri(new Date(t.getFullYear(),t.getMonth()+i,Math.min(t.getDate(),n)+(e.days??0)+7*(e.weeks??0)))},VS="M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 19H5V9H19V19M19 7H5V5H19V7Z",qS="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",uw={weekday:"short",day:"numeric",month:"short",year:"numeric"};class rh extends Mt{static properties={label:{},name:{},value:{},min:{},max:{},marked:{type:"json"},unmarked:{},month:{},hint:{},info:{},infoLabel:{attribute:"info-label"},placeholder:{},format:{type:"json"},locale:{},firstDay:{type:"number",attribute:"first-day"},previousLabel:{attribute:"previous-label"},nextLabel:{attribute:"next-label"},markedLabel:{attribute:"marked-label"},disabled:{type:"boolean"},open:{type:"boolean",reflect:!0},labelHidden:{type:"boolean",attribute:"label-hidden"},inlineLabel:{type:"boolean",attribute:"inline-label",reflect:!0},iconHidden:{type:"boolean",attribute:"icon-hidden"},presets:{type:"boolean"},presetOptions:{type:"json",attribute:"preset-options"},presetsLabel:{attribute:"presets-label"},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},size:{reflect:!0}};#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;constructor(){super();this.#e=Nt();this.#t=p("label",{id:`${this.#e}-label`});this.#i=new Xi(this.#t);this.#n=Q(VS);this.#s=p("span",{class:"gw-date-picker-inline-label","aria-hidden":"true"});this.#o=p("span",{class:"gw-date-picker-value"});this.#r=p("button",{type:"button",class:"gw-date-picker-trigger",id:this.#e,"aria-haspopup":"dialog","aria-labelledby":`${this.#e}-label ${this.#e}`},this.#n,this.#s," ",this.#o,Q(qS));this.#l=p("input",{type:"hidden"});this.#a=p("p",{class:"gw-hint",id:`${this.#e}-hint`});this.#c=p("gw-calendar",{class:"gw-date-picker-calendar"});this.#h=p("div",{class:"gw-date-picker-presets",role:"group"});this.#d=p("div",{class:"gw-date-picker-popup",popover:"manual",role:"dialog","aria-modal":"true","aria-labelledby":`${this.#e}-label`},this.#c,this.#h);this.#u=new _t(()=>{this.close(),this.#r.focus()});this.#f=()=>{this.#d.dataset.placement=this.#p()?"sheet":"below"};this.#g=(e)=>{if(this.open=e.newState==="open",this.open){this.#f(),window.addEventListener("resize",this.#f),this.#c.updateComplete.then(()=>{this.#c.focus()});return}this.#u.hide(),this.#m()};this.label="",this.name="",this.value="",this.min="",this.max="",this.marked=[],this.unmarked="normal",this.month="",this.hint="",this.info="",this.infoLabel="",this.placeholder="Choose a day",this.format=uw,this.locale="",this.firstDay=void 0,this.previousLabel="Previous month",this.nextLabel="Next month",this.markedLabel="marked",this.disabled=!1,this.open=!1,this.labelHidden=!1,this.inlineLabel=!1,this.iconHidden=!1,this.presets=!1,this.presetOptions=dw,this.presetsLabel="Shortcuts",this.sheetBelow=ze,this.sheetBelowHeight=De,this.size="medium"}show(){if(this.disabled||this.#d.matches(":popover-open"))return;if(nt(this.value)!==void 0)this.month=this.value.slice(0,7);this.#d.dataset.placement=this.#p()?"sheet":"below",this.#u.show(),this.#d.showPopover({source:this.#r})}close(){if(this.#d.matches(":popover-open"))this.#d.hidePopover()}#p(){return it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight})}#f;#g;#m(){window.removeEventListener("resize",this.#f)}disconnectedCallback(){this.#m(),super.disconnectedCallback()}create(e){this.#t.addEventListener("click",()=>{this.#r.focus()}),this.#r.addEventListener("click",()=>{if(this.open)this.close();else this.show()}),this.#r.addEventListener("keydown",(t)=>{if(t.key==="ArrowDown"||t.key==="ArrowUp")t.preventDefault(),this.show()}),this.#d.addEventListener("toggle",this.#g),this.#d.addEventListener("keydown",(t)=>{if(t.key==="Escape")t.preventDefault(),t.stopPropagation(),this.close(),this.#r.focus();else Un(t,this.#d)}),this.#d.addEventListener("focusout",(t)=>{if(t.relatedTarget instanceof Node&&!this.#d.contains(t.relatedTarget))this.close()}),this.#c.addEventListener("change",(t)=>{t.stopPropagation(),this.#y(this.#c.value)}),this.#h.addEventListener("click",(t)=>{let i=t.target instanceof Element?t.target.closest("gw-button"):null;if(i instanceof HTMLElement&&i.dataset.day!==void 0){if(!i.hasAttribute("disabled"))this.#y(i.dataset.day)}}),this.#c.addEventListener("month",(t)=>{t.stopPropagation(),this.month=this.#c.month,this.dispatchEvent(new CustomEvent("month",{detail:{month:this.month},bubbles:!0}))}),e.append(this.#i.heading,this.#r,this.#l,this.#a,this.#u.element,this.#d)}get#b(){return this.locale||this.closest("[lang]")?.getAttribute("lang")||navigator.language}#w(e){try{return new Intl.DateTimeFormat(this.#b,this.format).format(e)}catch{return new Intl.DateTimeFormat(this.#b,uw).format(e)}}#y(e){this.value=e,this.close(),this.#r.focus(),this.dispatchEvent(new Event("change",{bubbles:!0}))}#x(e){if(nt(e)===void 0)return!1;if(this.min&&e<this.min)return!1;if(this.max&&e>this.max)return!1;return!(this.unmarked==="disabled"&&this.marked.length>0&&!this.marked.includes(e))}#v(){if(this.#h.hidden=!this.presets,E(this.#h,"aria-label",this.presetsLabel),!this.presets){this.#h.replaceChildren();return}let e=Array.isArray(this.presetOptions)?this.presetOptions:dw;this.#h.replaceChildren(...e.map((t)=>{let i=NS(t);return p("gw-button",{variant:"neutral",appearance:"plain",size:"small","data-day":i,disabled:!this.#x(i)},t.label)}))}update(e){if(this.open!==this.#d.matches(":popover-open")){if(this.open)this.show();else this.close();if(this.open&&!this.#d.matches(":popover-open"))this.open=!1}if(e.has("value")&&!e.has("month")||this.month===""){if(nt(this.value)!==void 0)this.month=this.value.slice(0,7)}let t=nt(this.value);this.#t.textContent=this.label,this.#i.update(this.label,this.info,this.infoLabel),this.#i.heading.classList.toggle("gw-visually-hidden",this.labelHidden||this.inlineLabel),this.#s.textContent=this.label,this.#s.hidden=!this.inlineLabel,this.#n.toggleAttribute("hidden",this.iconHidden),this.#o.textContent=t===void 0?this.placeholder:this.#w(t),this.#o.toggleAttribute("data-placeholder",t===void 0);let i=this.#r;i.disabled=this.disabled,E(i,"aria-expanded",this.open?"true":"false"),E(i,"aria-describedby",this.hint?this.#a.id:null),E(this.#l,"name",this.name||null),this.#l.value=t===void 0?"":this.value;let n=this.#c;if(n.value=this.value,n.month=this.month,n.min=this.min,n.max=this.max,n.marked=this.marked,n.unmarked=this.unmarked,n.label=this.label||"Calendar",n.locale=this.locale,n.firstDay=this.firstDay,n.previousLabel=this.previousLabel,n.nextLabel=this.nextLabel,n.markedLabel=this.markedLabel,this.#v(),this.#a.textContent=this.hint,this.#a.hidden=!this.hint,this.open)this.#f()}}rh.define("gw-date-picker");var WS="M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z";class sh extends F{static properties={heading:{},chosen:{},why:{},cost:{},turnedDown:{attribute:"turned-down",type:"json"},chosenLabel:{attribute:"chosen-label"},turnedDownLabel:{attribute:"turned-down-label"},whyLabel:{attribute:"why-label"},costLabel:{attribute:"cost-label"},level:{type:"number"}};static styles=[_,O`
      :host {
        display: block;
      }

      .chosen {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      p,
      ul {
        margin: 0;
        font-size: var(--gw-font-size-s);
      }

      .term {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .turned-down {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      ul {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        padding-inline-start: var(--gw-space-5);
        color: var(--gw-color-text-secondary);
      }

      li strong {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-primary);
      }
    `];#e;constructor(){super();this.#e=p("gw-card",{exportparts:"card, heading"});this.heading="",this.chosen="",this.why="",this.cost="",this.turnedDown=[],this.chosenLabel="Chosen",this.turnedDownLabel="Turned down",this.whyLabel="Why",this.costLabel="Cost",this.level=3}create(e){e.append(this.#e)}update(){let e=Array.isArray(this.turnedDown)?this.turnedDown:[];this.#e.setAttribute("heading",this.heading),this.#e.setAttribute("level",String(this.level||3)),this.#e.replaceChildren(),Ia(this.#e,[this.chosen?p("div",{class:"chosen",part:"chosen"},p("gw-badge",{part:"badge",tone:"success",size:"small",icon:WS},this.chosenLabel),p("span",{},this.chosen)):null,this.why?p("p",{part:"why"},p("span",{class:"term"},`${this.whyLabel}: `),this.why):null,this.cost?p("p",{part:"cost"},p("span",{class:"term"},`${this.costLabel}: `),this.cost):null,e.length>0?p("div",{class:"turned-down",part:"turned-down"},p("span",{class:"term"},this.turnedDownLabel),p("ul",{},...e.map((t)=>p("li",{},p("strong",{},t.label),t.tradeoff?` - ${t.tradeoff}`:null)))):null,p("slot")])}}sh.define("gw-decision");var GS="http://www.w3.org/2000/svg",jS=["accent","info","success","warning","danger","important"],$S,fw=new Set;var KS=()=>{if(globalThis.mermaid)return Promise.resolve(globalThis.mermaid);return $S?.().then((e)=>e.default)},pw=Promise.resolve(),US=0,zt=(e,t={},...i)=>{let n=document.createElementNS(GS,e);for(let[r,s]of Object.entries(t))if(s!==void 0)n.setAttribute(r,String(s));return n.append(...i),n},YS=(e,t)=>{let i=[],n="";for(let r of e.split(/\s+/))if(n!==""&&n.length+r.length+1>t)i.push(n),n=r;else n=n===""?r:`${n} ${r}`;return i.push(n),i};class oh extends F{static properties={source:{},nodes:{type:"json"},edges:{type:"json"},direction:{reflect:!0},label:{},toLabel:{attribute:"to-label"},unavailableLabel:{attribute:"unavailable-label"},errorLabel:{attribute:"error-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      .diagram {
        overflow-x: auto;
      }

      .diagram svg {
        display: block;
        max-width: 100%;
        height: auto;
        margin-inline: auto;
      }

      .node rect {
        fill: var(--gw-color-surface-raised);
        stroke: var(--gw-color-border-loud);
        stroke-width: 1.5;
      }

      .node text,
      .edge-label {
        font-family: var(--gw-font-sans);
        font-size: var(--gw-font-size-s);
      }

      .node text {
        fill: var(--gw-color-text-strong);
        text-anchor: middle;
      }

      .edge {
        fill: none;
        stroke: var(--gw-color-text-secondary);
        stroke-width: 1.5;
      }

      .arrow {
        fill: var(--gw-color-text-secondary);
      }

      /* A halo in the page's surface keeps a label readable over its line */
      .edge-label {
        font-size: var(--gw-font-size-xs);
        fill: var(--gw-color-text-secondary);
        text-anchor: middle;
        paint-order: stroke;
        stroke: var(--gw-color-surface-default);
        stroke-width: 4px;
        stroke-linejoin: round;
      }

      .note {
        margin: 0 0 var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      ${jS.map((e)=>`.node[data-tone="${e}"] rect {
        fill: var(--gw-color-fill-${e}-quiet);
        stroke: var(--gw-color-border-${e});
      }`).join(`
`)}

      @media (forced-colors: active) {
        .node rect,
        .node[data-tone] rect {
          fill: Canvas;
          stroke: CanvasText;
        }

        .node text,
        .edge-label {
          fill: CanvasText;
          stroke: none;
        }

        .edge {
          stroke: CanvasText;
        }

        .arrow {
          fill: CanvasText;
        }
      }
    `];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#e=p("div",{class:"diagram",part:"diagram"});this.#t=p("span",{hidden:!0});this.#i=0;this.#n=new MutationObserver(()=>{this.requestUpdate("source")});this.#s=new MutationObserver(()=>{this.requestUpdate("theme")});this.#o=window.matchMedia("(prefers-color-scheme: dark)");this.#r=()=>{this.requestUpdate("theme")};this.source="",this.nodes=[],this.edges=[],this.direction="right",this.label="",this.toLabel="to",this.unavailableLabel="Mermaid isn't available, so this is its source.",this.errorLabel="Mermaid couldn't draw this, so this is its source."}connectedCallback(){super.connectedCallback(),this.#n.observe(this,{characterData:!0,childList:!0,subtree:!0}),this.#s.observe(document.documentElement,{attributeFilter:["data-gw-theme","data-gw-mode"]}),this.#o.addEventListener("change",this.#r)}disconnectedCallback(){super.disconnectedCallback(),this.#n.disconnect(),this.#s.disconnect(),this.#o.removeEventListener("change",this.#r),this.#i++,fw.delete(this)}create(e){e.append(this.#t,this.#e)}update(e){let t=(this.source||this.textContent||"").trim();if(t!==""){this.#c(t);return}if(e.size===1&&e.has("theme"))return;this.#i++,this.#d()}#l(e){this.#t.style.color=`var(${e})`;let t=getComputedStyle(this.#t).color,i=document.createElement("canvas").getContext("2d",{willReadFrequently:!0});if(i===null)return{css:t,dark:!1};i.fillStyle="#000",i.fillStyle=t,i.fillRect(0,0,1,1);let n=i.getImageData(0,0,1,1).data,[r=0,s=0,o=0,a=255]=n,l=(c)=>c.toString(16).padStart(2,"0");return{css:a===255?`#${l(r)}${l(s)}${l(o)}`:`rgba(${r}, ${s}, ${o}, ${(a/255).toFixed(3)})`,dark:(0.2126*r+0.7152*s+0.0722*o)/255<0.5}}#a(){let e=(t)=>this.#l(t).css;return this.#t.style.fontFamily="var(--gw-font-sans)",{darkMode:this.#l("--gw-color-surface-default").dark,fontFamily:getComputedStyle(this.#t).fontFamily,background:e("--gw-color-surface-default"),mainBkg:e("--gw-color-surface-raised"),textColor:e("--gw-color-text-primary"),titleColor:e("--gw-color-text-strong"),lineColor:e("--gw-color-text-secondary"),arrowheadColor:e("--gw-color-text-secondary"),primaryColor:e("--gw-color-surface-raised"),primaryTextColor:e("--gw-color-text-strong"),primaryBorderColor:e("--gw-color-accent"),secondaryColor:e("--gw-color-surface-lower"),secondaryTextColor:e("--gw-color-text-strong"),secondaryBorderColor:e("--gw-color-border-loud"),tertiaryColor:e("--gw-color-surface-low"),tertiaryTextColor:e("--gw-color-text-strong"),tertiaryBorderColor:e("--gw-color-border-normal"),nodeBorder:e("--gw-color-accent"),clusterBkg:e("--gw-color-surface-lower"),clusterBorder:e("--gw-color-border-normal"),edgeLabelBackground:e("--gw-color-surface-default")}}async#c(e){let t=++this.#i;this.#e.setAttribute("aria-busy","true");let i=(o)=>{if(t!==this.#i)return;this.#e.replaceChildren(p("p",{class:"note",part:"note",role:"status"},o),p("gw-code",{content:e,label:this.label||null,wrap:!0})),this.#e.removeAttribute("aria-busy"),this.#e.removeAttribute("role"),this.#e.removeAttribute("aria-label")},n=KS();if(n===void 0){i(this.unavailableLabel),fw.add(this);return}let r;try{r=await n}catch{i(this.unavailableLabel);return}let s=pw.then(async()=>{if(t!==this.#i)return;r.initialize({startOnLoad:!1,securityLevel:"strict",theme:"base",themeVariables:this.#a()});let o=`gw-diagram-${++US}`;try{return await r.render(o,e)}finally{document.getElementById(`d${o}`)?.remove()}});pw=s.catch(()=>{return});try{let o=await s;if(t!==this.#i||o===void 0)return;let a=document.createElement("template");if(a.innerHTML=o.svg,this.#e.replaceChildren(a.content),this.label)this.#e.setAttribute("role","img"),this.#e.setAttribute("aria-label",this.label);else this.#e.removeAttribute("role"),this.#e.removeAttribute("aria-label");this.#e.removeAttribute("aria-busy")}catch{i(this.errorLabel)}}#h(e,t){if(this.label)return this.label;let i=new Map(e.map((r)=>[r.id,r.label])),n=(r)=>i.get(r)??r;if(t.length===0)return e.map((r)=>r.label).join(", ");return t.map((r)=>{let s=`${n(r.from)} ${this.toLabel} ${n(r.to)}`;return r.label?`${s} (${r.label})`:s}).join(", ")}#d(){this.#e.removeAttribute("aria-busy"),this.#e.removeAttribute("role"),this.#e.removeAttribute("aria-label");let e=Array.isArray(this.nodes)?this.nodes:[],t=new Set(e.map((z)=>z.id)),i=(Array.isArray(this.edges)?this.edges:[]).filter((z)=>t.has(z.from)&&t.has(z.to));if(e.length===0){this.#e.replaceChildren();return}let n=this.direction!=="down",r=getComputedStyle(this.#t);this.#t.style.width="var(--gw-diagram-node-width, 9rem)",this.#t.style.display="block",this.#t.style.padding="0";let s=this.#t.getBoundingClientRect().width||144;this.#t.style.width="var(--gw-diagram-gap, 2.5rem)";let o=this.#t.getBoundingClientRect().width||40;this.#t.style.width="",this.#t.style.display="",this.#t.style.fontSize="var(--gw-font-size-s)";let a=Number.parseFloat(r.fontSize)||14;this.#t.style.fontSize="";let l=a*1.3,c=a*0.75,h=Math.max(4,Math.floor((s-2*c)/(a*0.58))),d=new Map(e.map((z)=>[z.id,YS(z.label,h)])),u=Math.max(1,...[...d.values()].map((z)=>z.length)),f=Math.max(a*2.8,u*l+2*c),m=new Map(e.map((z)=>[z.id,0]));for(let z=0;z<e.length;z++)for(let X of i){let ie=Math.min((m.get(X.from)??0)+1,e.length-1);if(ie>(m.get(X.to)??0))m.set(X.to,ie)}let b=new Map;for(let z of e){let X=m.get(z.id)??0;b.set(X,[...b.get(X)??[],z])}let v=n?s:f,y=n?f:s,x=new Map;for(let[z,X]of b)X.forEach((ie,ye)=>{x.set(ie.id,{main:z*(v+o),cross:ye*(y+o)})});let S=(z,X)=>n?{x:z,y:X}:{x:X,y:z},I=i.some((z)=>(m.get(z.to)??0)<(m.get(z.from)??0)),R=Math.max(...b.keys())+1,L=Math.max(...[...b.values()].map((z)=>z.length)),A=4,V=R*v+(R-1)*o,j=L*y+(L-1)*o+(I?o:0),T=S(V,j),U=T.x+2*A,B=T.y+2*A,D=zt("svg",{viewBox:`0 0 ${U} ${B}`,width:U,role:"img","aria-label":this.#h(e,i)});D.append(zt("defs",{},zt("marker",{id:"arrow",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:8,markerHeight:8,orient:"auto-start-reverse"},zt("path",{class:"arrow",d:"M0,0 L10,5 L0,10 z"}))));let H=zt("g",{transform:`translate(${A} ${A})`});for(let z of i){let X=x.get(z.from),ie=x.get(z.to);if(X===void 0||ie===void 0)continue;let ye=m.get(z.from)??0,be=m.get(z.to)??0,C=S(0,0),pe=S(0,0),de=S(0,0),k=S(0,0);if(be>ye){let ce=(ie.main-(X.main+v))/2;C=S(X.main+v,X.cross+y/2),pe=S(ie.main,ie.cross+y/2),de=S(X.main+v+ce,X.cross+y/2),k=S(ie.main-ce,ie.cross+y/2)}else if(be===ye){let ce=ie.cross>=X.cross,xe=ce?X.cross+y:X.cross,tt=ce?ie.cross:ie.cross+y,ct=(tt-xe)/2;C=S(X.main+v/2,xe),pe=S(ie.main+v/2,tt),de=S(X.main+v/2,xe+ct),k=S(ie.main+v/2,tt-ct)}else{let ce=X.cross+y,xe=ie.cross+y;C=S(X.main+v/2,ce),pe=S(ie.main+v/2,xe),de=S(X.main+v/2,ce+o),k=S(ie.main+v/2,xe+o)}if(H.append(zt("path",{class:"edge",part:"edge",d:`M${C.x},${C.y} C${de.x},${de.y} ${k.x},${k.y} ${pe.x},${pe.y}`,"marker-end":"url(#arrow)"})),z.label)H.append(zt("text",{class:"edge-label",part:"edge-label",x:(C.x+3*de.x+3*k.x+pe.x)/8,y:(C.y+3*de.y+3*k.y+pe.y)/8,"dominant-baseline":"central"},z.label))}for(let z of e){let X=x.get(z.id);if(X===void 0)continue;let ie=S(X.main,X.cross),ye=d.get(z.id)??[z.label],be=ie.y+f/2-(ye.length-1)*l/2;H.append(zt("g",{class:"node",part:"node","data-tone":z.tone},zt("rect",{x:ie.x,y:ie.y,width:s,height:f,rx:a*0.5}),zt("text",{},...ye.map((C,pe)=>zt("tspan",{x:ie.x+s/2,y:be+pe*l,"dominant-baseline":"central"},C)))))}D.append(H),this.#e.replaceChildren(D)}}oh.define("gw-diagram");var QS="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";class ah extends F{static properties={heading:{},open:{type:"boolean",reflect:!0},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},closeLabel:{attribute:"close-label"},discardQuestion:{attribute:"discard-question"},keepLabel:{attribute:"keep-label"},discardLabel:{attribute:"discard-label"}};static styles=[_,Ho,O`
      dialog {
        width: min(
          var(--gw-dialog-width, 32rem),
          calc(100vw - 2 * var(--gw-space-3))
        );
        max-height: calc(100dvh - 2 * var(--gw-space-3));
        padding: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-dialog-background,
          var(--gw-color-surface-overlay)
        );
        border: var(--gw-border-width) solid
          var(--gw-dialog-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-dialog-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-dialog-shadow, var(--gw-shadow-l));
      }

      dialog::backdrop {
        background: var(--gw-dialog-backdrop, rgb(0 0 0 / 50%));
      }

      /* Fades and lifts in and out, the backdrop with it */
      dialog,
      dialog::backdrop {
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      dialog,
      dialog::backdrop {
        opacity: 0;
      }

      dialog {
        scale: 0.96;
      }

      dialog[open],
      dialog[open]::backdrop {
        opacity: 1;
      }

      dialog[open] {
        /* The heading and actions stay put while a long body scrolls */
        display: flex;
        flex-direction: column;
        scale: 1;
      }

      @starting-style {
        dialog[open],
        dialog[open]::backdrop {
          opacity: 0;
        }

        dialog[open] {
          scale: 0.96;
        }
      }

      /* A bottom sheet on narrow or short screens, sliding up from the
         edge */
      dialog[data-placement="sheet"] {
        ${St}
        padding-block-end: env(safe-area-inset-bottom);
      }

      dialog[data-placement="sheet"][open] {
        translate: 0 0;
      }

      @starting-style {
        dialog[data-placement="sheet"][open] {
          translate: 0 100%;
        }
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-3) var(--gw-space-3) 0 var(--gw-space-4);
      }

      h2 {
        flex: 1;
        margin: 0;
        font-size: var(--gw-font-size-l);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .close {
        --gw-button-scale: var(--gw-dialog-close-scale, 0.8);
      }

      .body {
        flex: 1 1 auto;
        min-height: 0;
        padding: var(--gw-space-3) var(--gw-space-4);
        overflow-y: auto;
        overscroll-behavior: contain;
        font-size: var(--gw-font-size-s);
      }

      footer {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1);
        justify-content: flex-end;
        padding: 0 var(--gw-space-4) var(--gw-space-4);
      }

      dialog > .discard {
        padding: var(--gw-space-4);
      }
    `];constructor(){super();this.returnValue="";this.#e=p("h2",{id:"heading",part:"heading"});this.#t=p("footer",{part:"footer"},p("slot",{name:"actions"}));this.#i=p("gw-button",{class:"close",part:"close",variant:"neutral",appearance:"plain",labels:"hide",icon:QS},"Close");this.#n=p("dialog",{"aria-labelledby":"heading",part:"dialog"},p("header",{part:"header"},this.#e,this.#i),p("div",{class:"body",part:"body"},p("slot")),this.#t);this.#s=new is(this,this.#n,()=>this.close());this.#o=(e)=>{let t=e.target;if(t instanceof HTMLElement&&t.hasAttribute("value"))this.close(t.getAttribute("value")??"")};this.#r=()=>{this.open=!1,this.dispatchEvent(new Event("close",{bubbles:!0,composed:!0}))};this.#l=(e)=>{e.preventDefault(),this.#s.request()};this.#a=(e)=>{if(e.target===this.#n&&!this.#s.dirty)this.close()};this.heading="",this.open=!1,this.sheetBelow=ze,this.sheetBelowHeight=De,this.closeLabel="Close",this.discardQuestion="Discard your changes?",this.keepLabel="Keep editing",this.discardLabel="Discard"}#e;#t;#i;#n;#s;get dirty(){return this.#s.dirty}set dirty(e){this.#s.mark(e)}show(){this.#s.reset(),this.open=!0}close(e=""){this.returnValue=e,this.open=!1}#o;#r;#l;#a;create(e){this.#n.addEventListener("close",this.#r),this.#n.addEventListener("cancel",this.#l),this.#n.addEventListener("click",this.#a),this.#i.addEventListener("click",()=>{this.#s.request()}),this.#t.addEventListener("click",this.#o),e.append(this.#n)}update(){let e=this.#n;if(this.#e.textContent=this.heading,this.#i.textContent=this.closeLabel,this.#s.text(this.discardQuestion,this.keepLabel,this.discardLabel),this.open&&!e.open)this.#s.reset(),e.dataset.placement=it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight})?"sheet":"center",e.showModal(),document.dispatchEvent(new Event("gw-dialog-open"));if(!this.open&&e.open)e.close(this.returnValue)}}ah.define("gw-dialog");class lh extends F{static properties={orientation:{reflect:!0}};static styles=[_,O`
      /* The line is drawn inside, as a page's resets, such as
         \`* { border: 0; margin: 0 }\`, beat the host's own styles. A border
         rather than a fill, so it stays in forced colors */
      :host {
        display: block;
        flex: none;
        align-self: stretch;
      }

      .line {
        display: block;
        border: 0 solid var(--gw-divider-color, var(--gw-color-border-quiet));
        border-block-start-width: 1px;
      }

      :host([orientation="vertical"]) {
        display: inline-block;
        align-self: center;
        block-size: var(--gw-divider-length, 1.25rem);
        max-block-size: 100%;
        vertical-align: middle;
      }

      :host([orientation="vertical"]) .line {
        block-size: 100%;
        margin-inline: var(--gw-space-1);
        border-block-start-width: 0;
        border-inline-start-width: 1px;
      }
    `];#e;constructor(){super();this.#e=this.attachInternals();this.orientation="horizontal",this.#e.role="separator"}create(e){e.append(p("span",{class:"line",part:"line"}))}update(){this.#e.ariaOrientation=this.orientation==="vertical"?"vertical":"horizontal"}}lh.define("gw-divider");class ch extends F{static properties={tone:{reflect:!0},label:{},pulse:{type:"boolean",reflect:!0}};static styles=[_,O`
      :host {
        display: inline-block;
        flex: none;
        width: var(--gw-dot-size, 0.5rem);
        height: var(--gw-dot-size, 0.5rem);
        background: var(--gw-tone, var(--gw-color-text-secondary));
        border-radius: 50%;
      }

      /* Forced colors drop backgrounds, so the dot draws in the text color */
      @media (forced-colors: active) {
        :host {
          background: CanvasText;
        }
      }

      :host([pulse]) {
        animation: pulse 1.6s ease-in-out infinite;
      }

      @keyframes pulse {
        50% {
          opacity: 0.4;
        }
      }

      span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
    `];#e;constructor(){super();this.#e=p("span");this.tone="neutral",this.label="",this.pulse=!1}create(e){e.append(this.#e)}update(){this.#e.textContent=this.label,this.#e.hidden=!this.label}}ch.define("gw-dot");class hh extends F{static properties={icon:{},heading:{}};static styles=[_,O`
      :host {
        display: block;
      }

      .empty {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: center;
        padding: var(
          --gw-empty-state-padding,
          var(--gw-space-12) var(--gw-space-3)
        );
        color: var(--gw-color-text-secondary);
        text-align: center;
        text-wrap: balance;
        --gw-icon-size: var(--gw-empty-state-icon-size, 2.5rem);
      }

      h2 {
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      ::slotted(p) {
        margin: 0;
      }

      ::slotted([slot="actions"]) {
        margin-block-start: var(--gw-space-2);
      }
    `];#e;#t;constructor(){super();this.#e=Q("",{part:"icon"});this.#t=p("h2",{part:"heading"});this.icon="",this.heading=""}create(e){e.append(p("div",{class:"empty",part:"empty"},p("slot",{name:"icon"},this.#e),this.#t,p("slot"),p("slot",{name:"actions"})))}update(){ue(this.#e,this.icon),this.#e.toggleAttribute("hidden",!this.icon),this.#t.textContent=this.heading,this.#t.hidden=!this.heading}}hh.define("gw-empty-state");class dh extends F{static properties={heading:{},description:{},open:{type:"boolean",reflect:!0},storageKey:{attribute:"storage-key"},draw:{attribute:!1}};static styles=[_,O`
      :host {
        position: relative;
        display: block;
        interpolate-size: allow-keywords;
      }

      details {
        background: var(
          --gw-expansion-background,
          var(--gw-color-surface-raised)
        );
        border: var(--gw-border-width) solid
          var(--gw-expansion-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-expansion-radius, var(--gw-radius-panel));
      }

      details::details-content {
        block-size: 0;
        overflow: clip;
        transition:
          block-size var(--gw-motion-normal) var(--gw-motion-easing),
          content-visibility var(--gw-motion-normal) allow-discrete;
      }

      details[open]::details-content {
        block-size: auto;
      }

      summary {
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        min-height: var(--gw-expansion-summary-height, 3rem);
        padding: var(--gw-space-2) var(--gw-space-4);
        cursor: pointer;
        list-style: none;
        border-radius: calc(
          var(--gw-expansion-radius, var(--gw-radius-panel)) - var(
              --gw-border-width
            )
        );
        user-select: none;
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          border-radius var(--gw-motion-normal) var(--gw-motion-easing);
      }

      summary::-webkit-details-marker {
        display: none;
      }

      details[open] summary {
        border-end-start-radius: 0;
        border-end-end-radius: 0;
      }

      summary:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      summary:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      summary:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--gw-space-0-5);
      }

      .heading {
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      /* The chevron sits in a round neutral button, so the heading reads as
         something to press */
      .toggle {
        display: grid;
        flex: none;
        place-items: center;
        width: var(--gw-expansion-toggle-size, 2rem);
        height: var(--gw-expansion-toggle-size, 2rem);
        background: var(--gw-color-fill-neutral-resting);
        border-radius: 50%;
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      summary:hover .toggle {
        background: var(--gw-color-fill-neutral-pressed);
      }

      summary:active .toggle {
        background: var(--gw-color-fill-neutral-selected);
        transition-duration: var(--gw-motion-instant);
      }

      /* The actions sit over a gap the summary keeps for them, so they show
         in its row without being controls inside its button */
      .actions {
        position: absolute;
        inset-block-start: var(--gw-border-width);
        inset-inline-end: calc(
          var(--gw-border-width) + var(--gw-space-4) +
            var(--gw-expansion-toggle-size, 2rem) + var(--gw-space-3)
        );
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .actions-space {
        flex: none;
      }

      .actions[hidden],
      .actions-space[hidden] {
        display: none;
      }

      .chevron {
        width: 0.45rem;
        height: 0.45rem;
        border-inline-end: 1.5px solid var(--gw-color-text-primary);
        border-block-end: 1.5px solid var(--gw-color-text-primary);
        rotate: 45deg;
        translate: 0 -0.125rem;
        transition:
          rotate var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      details[open] .chevron {
        rotate: 225deg;
        translate: 0 0.125rem;
      }

      .content {
        padding: var(--gw-space-3) var(--gw-space-4) var(--gw-space-4);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
        font-size: var(--gw-font-size-s);
      }

      gw-skeleton-lines[hidden] {
        display: none;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;constructor(){super();this.#e=p("gw-skeleton-lines",{lines:3,hidden:!0});this.#t=p("span",{class:"heading",part:"heading"});this.#i=p("span",{class:"description",part:"description"});this.#n=p("slot",{name:"actions"});this.#s=p("span",{class:"actions",part:"actions",hidden:""},this.#n);this.#o=p("span",{class:"actions-space","aria-hidden":"true",hidden:""});this.#r=p("summary",{part:"summary"},p("slot",{name:"icon"}),p("span",{class:"text"},this.#t,this.#i),this.#o,p("span",{class:"toggle",part:"toggle","aria-hidden":"true"},p("span",{class:"chevron",part:"chevron"})));this.#l=new ResizeObserver(()=>{this.#o.style.inlineSize=`${this.#s.offsetWidth}px`,this.#s.style.blockSize=`${this.#r.offsetHeight}px`});this.#a=p("details",{part:"details"},this.#r,p("div",{class:"content",part:"content"},p("slot"),this.#e));this.#h=!1;this.#d=!1;this.#u=()=>{let e=this.#a.open!==this.open;if(this.open=this.#a.open,e&&this.storageKey!=="")He().set(this.storageKey,this.open);this.dispatchEvent(new Event("toggle",{bubbles:!0,composed:!0}))};this.heading="",this.description="",this.open=!1,this.storageKey="",this.draw=void 0}#u;#p(){let e=this.draw;if(!this.open||e===void 0||!this.isConnected)return;if(this.#c===void 0)this.#c=p("div",{"data-gw-drawn":""}),this.append(this.#c);this.#h=!1,this.#e.hidden=!0,e(this.#c)}#f(e){if(!this.open||this.draw===void 0||!this.#h)return;if(this.#c!==void 0&&!e){this.#p();return}if(this.#e.hidden=this.#c!==void 0,this.#d)return;this.#d=!0,requestAnimationFrame(()=>setTimeout(()=>{this.#d=!1,this.#p()}))}create(e){this.#n.addEventListener("slotchange",()=>{let t=this.#n.assignedNodes({flatten:!0}).length===0;this.#s.hidden=t,this.#o.hidden=t}),this.#a.addEventListener("toggle",this.#u),this.#l.observe(this.#s),this.#l.observe(this.#r),e.append(this.#s,this.#a)}update(e){if(e.has("storageKey")&&this.storageKey!==""){let t=He().get(this.storageKey);if(t===!0||t===!1)this.open=t}if(e.has("draw"))this.#h=this.draw!==void 0;if(this.draw===void 0)this.#e.hidden=!0;this.#a.open=this.open,this.#t.textContent=this.heading,this.#i.textContent=this.description,this.#i.hidden=!this.description,this.#f(e.has("open"))}}dh.define("gw-expansion");var gw=["60%","40%","75%","50%","65%"];class uh extends F{static properties={items:{type:"json"},loading:{type:"boolean",reflect:!0},rows:{type:"number"}};static styles=[_,O`
      :host {
        display: block;
      }

      /* The labels grow to fit, up to the cap, so a long label wraps rather
         than squeezing its value down to a letter per line */
      dl {
        display: grid;
        grid-template-columns:
          fit-content(var(--gw-facts-label-max-width, 50%))
          1fr;
        gap: var(--gw-space-1) var(--gw-space-3);
        margin: 0;
        font-size: var(--gw-font-size-s);
      }

      dt,
      ::slotted(dt) {
        min-width: var(--gw-facts-label-width, 7rem);
        color: var(--gw-color-text-secondary);
        overflow-wrap: anywhere;
      }

      dd,
      ::slotted(dd) {
        min-width: 0;
        margin: 0;
        font-variant-numeric: var(--gw-font-figures);
        color: var(--gw-color-text-strong);
        overflow-wrap: anywhere;
      }
    `];#e;#t;constructor(){super();this.#e=p("dl",{part:"list"});this.#t=!1;this.items=[],this.loading=!1,this.rows=4}create(e){e.append(this.#e)}update(e){let t=Array.isArray(this.items)?this.items:[],i=this.#t?this.offsetHeight:0,n=this.#t&&e.has("loading")&&!this.loading;if(this.loading){let r=Math.max(this.rows,t.length);this.#e.setAttribute("aria-busy","true"),this.#e.replaceChildren(...Array.from({length:r},(s,o)=>[p("dt",{part:"label"},t[o]?.label??p("gw-skeleton-text",{style:"--gw-skeleton-width: 5rem"})),p("dd",{part:"value"},p("gw-skeleton-text",{style:`--gw-skeleton-width: ${gw[o%gw.length]}`}))]).flat())}else this.#e.removeAttribute("aria-busy"),this.#e.replaceChildren(p("slot"),...t.flatMap((r)=>[p("dt",{part:"label"},r.label),p("dd",{part:"value"},n?p("span",{},r.value):r.value)]));if(i>0)mi(this,i);if(n){for(let r of this.#e.querySelectorAll("dd > span"))if(r instanceof HTMLElement)Re(r)}this.#t=!0}}uh.define("gw-facts");class fh extends F{static properties={delay:{type:"number"},duration:{type:"number"}};static styles=[O`
      :host {
        display: block;
      }
    `];#e;constructor(){super();this.delay=0,this.duration=void 0}create(e){e.append(p("slot",{part:"content"}))}connectedCallback(){super.connectedCallback(),this.#t()}disconnectedCallback(){this.#e?.cancel(),this.#e=void 0}async replay(){let e=Number(getComputedStyle(this).opacity);if(e>0&&!ht()){this.#e?.cancel();let t=this.animate([{opacity:e},{opacity:0}],{duration:wt(this,"--gw-motion-fast",150),easing:Ct,fill:"forwards"});this.#e=t;try{await t.finished}catch{return}if(this.#e!==t)return}this.#t()}#t(){this.#e?.cancel(),this.#e=Re(this,this.duration&&this.duration>0?{delay:this.delay||0,duration:this.duration}:{delay:this.delay||0})}}fh.define("gw-fade-in");var mw="M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z",XS="M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C12.69,17.5 13.37,17.43 14,17.29L11.72,15C10.29,14.85 9.15,13.71 9,12.28L5.6,8.87C4.61,9.72 3.78,10.78 3.18,12Z";class ph extends Mt{static properties={label:{},name:{},type:{},value:{},placeholder:{},autocomplete:{},inputmode:{},min:{},max:{},step:{},maxlength:{type:"number"},hint:{},info:{},infoLabel:{attribute:"info-label"},error:{},required:{type:"boolean"},optional:{type:"boolean"},optionalLabel:{attribute:"optional-label"},disabled:{type:"boolean"},multiline:{type:"boolean",reflect:!0},rows:{type:"number"},monospace:{type:"boolean",reflect:!0},reveal:{type:"boolean"},revealLabel:{attribute:"reveal-label"},size:{reflect:!0},icon:{},suffix:{},labelHidden:{type:"boolean",attribute:"label-hidden",reflect:!0}};#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;get#f(){return this.multiline?this.#o:this.#s}constructor(){super();this.#e=Nt();this.#t=Q("");this.#i=p("label",{for:this.#e});this.#n=new Xi(this.#i);this.#s=p("input",{id:this.#e});this.#o=p("textarea",{id:this.#e});this.#r=p("span",{class:"gw-optional",hidden:!0});this.#l=Q(mw);this.#a=p("span",{class:"gw-input-suffix",id:`${this.#e}-suffix`,hidden:!0});this.#c=new ResizeObserver(()=>{this.#a.parentElement?.style.setProperty("--gw-input-suffix-width",`${this.#a.offsetWidth}px`)});this.#h=p("button",{type:"button",class:"gw-reveal",hidden:!0,"aria-pressed":"false"},this.#l);this.#d=!1;this.#u=p("p",{class:"gw-hint",id:`${this.#e}-hint`});this.#p=p("p",{class:"gw-error",id:`${this.#e}-error`,role:"alert"});this.label="",this.name="",this.type="text",this.value="",this.placeholder="",this.autocomplete="",this.inputmode="",this.min="",this.max="",this.step="",this.maxlength=0,this.hint="",this.info="",this.infoLabel="",this.error="",this.required=!1,this.optional=!1,this.optionalLabel="(optional)",this.disabled=!1,this.multiline=!1,this.rows=3,this.monospace=!1,this.reveal=!1,this.revealLabel="",this.size="medium",this.icon="",this.suffix="",this.labelHidden=!1}focus(e){this.#f.focus(e)}create(e){for(let i of[this.#s,this.#o])i.addEventListener("input",()=>{this.value=i.value});this.#s.addEventListener("keydown",(i)=>{let n=this.#s.form;if(i.key!=="Enter"||i.isComposing||i.defaultPrevented||n===null||n.querySelector('button:not([type]), button[type="submit"], input[type="submit"]')!==null||n.querySelector('gw-button[type="submit"]:not([disabled], [loading])')===null)return;i.preventDefault(),n.requestSubmit()}),this.#h.addEventListener("click",()=>{this.#d=!this.#d,this.requestUpdate("reveal")});let t=p("span",{class:"gw-input-control"},this.#t,this.#f,this.#a,this.#h);t.addEventListener("click",(i)=>{if(i.target===t)this.#f.focus()}),e.append(this.#n.heading,t,this.#u,this.#p),this.#c.observe(this.#a)}update(){let e=this.#f,t=this.multiline?this.#s:this.#o;if(!e.isConnected&&t.isConnected)t.replaceWith(e);let i=this.multiline?"":this.suffix,n=[i?this.#a.id:"",this.hint?this.#u.id:"",this.error?this.#p.id:""].join(" ").trim(),s=this.type==="password"&&!this.multiline&&this.reveal;if(!s)this.#d=!1;if(this.#i.replaceChildren(this.label,this.#r),this.#r.textContent=` ${this.optionalLabel}`,this.#r.hidden=!this.optional,this.#n.update(this.label,this.info,this.infoLabel),this.#n.heading.classList.toggle("gw-visually-hidden",this.labelHidden),ue(this.#t,this.icon),this.#t.toggleAttribute("hidden",!this.icon),this.#a.textContent=i,this.#a.hidden=!i,this.#s.type=s&&this.#d?"text":this.type,this.#o.rows=this.rows,E(e,"name",this.name||null),E(e,"placeholder",this.placeholder||null),E(e,"autocomplete",this.autocomplete||null),E(e,"inputmode",this.inputmode||null),E(this.#s,"min",this.min||null),E(this.#s,"max",this.max||null),E(this.#s,"step",this.step||null),E(e,"maxlength",this.maxlength>0?String(this.maxlength):null),E(e,"spellcheck",this.monospace?"false":null),E(e,"aria-invalid",this.error?"true":null),E(e,"aria-describedby",n||null),e.required=this.required,e.disabled=this.disabled,e.value!==this.value)e.value=this.value;this.#h.hidden=!s,this.#h.disabled=this.disabled,E(this.#h,"aria-label",this.revealLabel||(this.#d?`Hide ${this.label}`:`Show ${this.label}`)),E(this.#h,"aria-pressed",String(this.#d)),ue(this.#l,this.#d?XS:mw),this.#u.textContent=this.hint,this.#u.hidden=!this.hint,this.#p.textContent=this.error,this.#p.hidden=!this.error}}ph.define("gw-input");var ZS="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",JS="M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z",eC="M21 8H3V6H21V8M13.81 16H10V18H13.09C13.21 17.28 13.46 16.61 13.81 16M18 11H6V13H18V11M21.12 15.46L19 17.59L16.88 15.46L15.46 16.88L17.59 19L15.46 21.12L16.88 22.54L19 20.41L21.12 22.54L22.54 21.12L20.41 19L22.54 16.88L21.12 15.46Z",tC=8;class gh extends F{static properties={label:{},icon:{},options:{type:"json"},value:{type:"json"},defaultValue:{type:"json",attribute:"default-value"},expanded:{type:"boolean",reflect:!0},search:{},searchFrom:{type:"number",attribute:"search-from"},clearLabel:{attribute:"clear-label"},searchLabel:{attribute:"search-label"},noMatchLabel:{attribute:"no-match-label"},match:{}};static styles=[_,Qe(".clear"),O`
      :host {
        display: flex;
        flex-direction: column;
      }

      /* The header and body reach past the host rather than the host past
         its parent, since a page's reset, such as Tailwind's
         * { margin: 0 }, beats any margin on :host */
      .header,
      .body {
        margin-inline: calc(-1 * var(--gw-filter-inset, 0rem));
      }

      /* The heading row sits on the page's own surface, darker than the
         sheet, so each filter reads as a section */
      .header {
        display: flex;
        align-items: center;
        min-height: var(--gw-filter-header-height, 2.75rem);
        padding-inline: var(--gw-filter-inset, 0rem);
        font-size: var(--gw-font-size-m);
        background: var(--gw-color-surface-default);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-normal);
      }

      :host([expanded]) .header {
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-normal);
      }

      .toggle {
        display: flex;
        flex: 1;
        gap: var(--gw-space-2);
        align-items: center;
        min-height: var(--gw-filter-header-height, 2.75rem);
        padding: 0;
        font: inherit;
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
      }

      .toggle:focus-visible,
      .clear:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      .chevron {
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      :host([expanded]) .chevron {
        rotate: 90deg;
      }

      .kind {
        color: var(--gw-color-accent);
      }

      .kind[hidden] {
        display: none;
      }

      .shown {
        --gw-chip-scale: var(--gw-filter-count-scale, 0.8);
        font-weight: var(--gw-font-weight-regular);
        font-variant-numeric: tabular-nums;
      }

      .shown[hidden] {
        display: none;
      }

      .clear {
        position: relative;
        display: grid;
        place-items: center;
        width: var(--gw-filter-clear-size, 2.25rem);
        height: var(--gw-filter-clear-size, 2.25rem);
        padding: 0;
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-pill);
      }

      .clear:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .clear:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .clear[hidden] {
        display: none;
      }

      .body {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        padding: var(--gw-space-2) var(--gw-filter-inset, 0rem);
      }

      .body[hidden] {
        display: none;
      }

      /* The search is a gw-input, a little smaller than a form's fields */
      .search {
        --gw-field-scale: var(--gw-filter-search-scale, 0.9);
      }

      .search[hidden] {
        display: none;
      }

      ul {
        max-height: var(--gw-filter-options-height, 18rem);
        margin: 0;
        padding: 0;
        overflow-y: auto;
        list-style: none;
      }

      label {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto auto;
        gap: var(--gw-space-1) var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-1-5, 0.375rem) var(--gw-space-1);
        cursor: pointer;
        border-radius: var(--gw-radius-control);
      }

      label:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      label:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      label:has(input:disabled) {
        cursor: default;
      }

      .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .description {
        grid-column: 1 / -1;
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .description:empty {
        display: none;
      }

      .count {
        font-size: var(--gw-font-size-xs);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-text-secondary);
      }

      input[type="checkbox"] {
        width: var(--gw-filter-checkbox-size, 1.1rem);
        height: var(--gw-filter-checkbox-size, 1.1rem);
        margin: 0;
        accent-color: var(--gw-color-accent);
      }

      .none {
        padding: var(--gw-space-2) var(--gw-space-1);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;constructor(){super();this.#e="";this.#t=Q(ZS,{part:"chevron"});this.#i=Q("",{part:"icon"});this.#n=p("span",{part:"label"});this.#s=p("gw-chip",{class:"shown",part:"count",icon:JS});this.#o=p("button",{type:"button",class:"toggle",part:"toggle","aria-controls":"body"},this.#t,this.#i,this.#n,this.#s);this.#r=p("button",{type:"button",class:"clear",part:"clear"},Q(eC));this.#l=p("gw-input",{type:"search",class:"search",part:"search","label-hidden":!0});this.#a=p("ul",{part:"options"});this.#c=p("div",{class:"body",id:"body",part:"body"},this.#l,this.#a);this.label="",this.icon="",this.options=[],this.value=[],this.defaultValue=[],this.expanded=!0,this.search="auto",this.searchFrom=tC,this.clearLabel="Clear",this.searchLabel="Search",this.noMatchLabel="No matches",this.match="ranked"}#h(e){return this.value.length===0||this.value.includes(e)}#d(){if(this.defaultValue.length===0)return this.value.length>0;let e=this.options.filter(({value:t})=>this.#h(t));return e.length!==this.defaultValue.length||e.some(({value:t})=>!this.defaultValue.includes(t))}#u(e){this.value=e,this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#p(e,t){let i=this.options.map(({value:n})=>n).filter((n)=>n===e?t:this.#h(n));this.#u(i.length===this.options.length?[]:i)}create(e){this.#t.classList.add("chevron"),this.#o.addEventListener("click",()=>{this.expanded=!this.expanded,this.dispatchEvent(new Event("toggle",{bubbles:!0,composed:!0}))}),this.#r.addEventListener("click",()=>{this.#u(this.defaultValue)}),this.#l.addEventListener("input",()=>{this.#e=this.#l.value,this.requestUpdate("options")}),e.append(p("div",{class:"header",part:"header"},this.#o,this.#r),this.#c)}#f(){let e=this.#e.trim().toLowerCase(),t=this.match==="contains"?this.options.filter((n)=>e===""||n.label.toLowerCase().includes(e)||n.value.toLowerCase().includes(e)):Zr(this.options,e).map(({option:n})=>n),i=this.value.length||this.options.length;if(t.length===0){this.#a.replaceChildren(p("li",{class:"none",part:"none"},this.noMatchLabel));return}this.#a.replaceChildren(...t.map((n)=>{let r=this.#h(n.value),s=p("input",{type:"checkbox",part:"checkbox",disabled:r&&i===1});return s.checked=r,s.addEventListener("change",()=>{this.#p(n.value,s.checked)}),p("li",{"data-value":n.value},p("label",{title:n.label,part:"option"},p("span",{class:"name",part:"option-label"},n.label),n.count===void 0?p("span"):p("span",{class:"count",part:"option-count"},String(n.count)),s,p("span",{class:"description",part:"option-description"},n.description??"")))}))}update(e){let t=this.#d(),i=this.value.length||this.options.length;ue(this.#i,this.icon),this.#i.classList.add("kind"),this.#i.toggleAttribute("hidden",!this.icon),this.#n.textContent=this.label,this.#s.textContent=`${i}/${this.options.length}`,E(this.#s,"tone",t?"accent":"neutral"),this.#s.hidden=this.options.length===0,E(this.#o,"aria-expanded",String(this.expanded)),this.#r.hidden=!t,E(this.#r,"aria-label",`${this.clearLabel} ${this.label}`),E(this.#r,"title",this.clearLabel),this.#c.hidden=!this.expanded,this.#l.hidden=this.search==="never"||this.search!=="always"&&this.options.length<this.searchFrom,this.#l.label=this.searchLabel,this.#l.placeholder=this.searchLabel;let n=e.has("options")?Lt(this.#a,{key:(r)=>r.getAttribute("data-value")}):void 0;this.#f(),n?.()}}gh.define("gw-filter");class mh extends F{static properties={device:{reflect:!0},heading:{}};static styles=[_,O`
      :host {
        display: block;
        max-width: 100%;
      }

      .frame {
        --gw-frame-edge: var(--gw-color-border-loud);

        display: flex;
        flex-direction: column;
        width: var(--gw-frame-width, 100%);
        max-width: 100%;
        margin-inline: auto;
        overflow: hidden;
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-frame-edge);
        border-radius: var(--gw-frame-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-shadow-s);
      }

      .bar {
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        min-height: 2rem;
        padding: var(--gw-space-1) var(--gw-space-3);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        background: var(--gw-color-surface-low);
        border-bottom: var(--gw-border-width) solid var(--gw-color-border-quiet);
      }

      .lights {
        display: flex;
        gap: var(--gw-space-1);
        flex: none;
      }

      .lights i {
        width: 0.625rem;
        height: 0.625rem;
        background: var(--gw-color-border-loud);
        border-radius: 50%;
      }

      .title {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .screen {
        flex: 1;
        min-width: 0;
        overflow: auto;
        background: var(--gw-color-surface-default);
      }

      :host([device="window"]) .screen {
        padding: var(--gw-space-3);
      }

      /* Phone and tablet: a bezel, with a camera where the bar is */
      :host([device="phone"]) .frame,
      :host([device="tablet"]) .frame {
        padding: var(--gw-frame-bezel, 0.5rem);
        background: var(--gw-frame-edge);
        border-radius: var(--gw-frame-radius, 1.75rem);
      }

      :host([device="phone"]) .frame {
        width: var(--gw-frame-width, 18rem);
      }

      :host([device="tablet"]) .frame {
        width: var(--gw-frame-width, 34rem);
        border-radius: var(--gw-frame-radius, 1.25rem);
      }

      :host([device="phone"]) .bar,
      :host([device="tablet"]) .bar {
        justify-content: center;
        min-height: 1.25rem;
        padding: 0;
        background: transparent;
        border: 0;
      }

      :host([device="phone"]) .bar::before,
      :host([device="tablet"]) .bar::before {
        width: 3rem;
        height: 0.375rem;
        content: "";
        background: var(--gw-color-surface-default);
        border-radius: var(--gw-radius-pill);
        opacity: 0.5;
      }

      :host([device="phone"]) .lights,
      :host([device="phone"]) .title,
      :host([device="tablet"]) .lights,
      :host([device="tablet"]) .title {
        display: none;
      }

      :host([device="phone"]) .screen,
      :host([device="tablet"]) .screen {
        border-radius: calc(var(--gw-frame-radius, 1.75rem) - 0.5rem);
      }

      :host([device="phone"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 9 / 17);
      }

      :host([device="tablet"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 4 / 3);
      }

      /* Desktop: a monitor on a stand */
      :host([device="desktop"]) .wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: var(--gw-frame-width, 46rem);
        max-width: 100%;
        margin-inline: auto;
      }

      :host([device="desktop"]) .frame {
        width: 100%;
        padding: var(--gw-frame-bezel, 0.5rem);
        background: var(--gw-frame-edge);
      }

      :host([device="desktop"]) .bar {
        min-height: 1.5rem;
        background: var(--gw-color-surface-low);
      }

      :host([device="desktop"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 16 / 10);
      }

      .stand {
        display: none;
        width: 28%;
        height: 0.75rem;
        background: var(--gw-frame-edge, var(--gw-color-border-loud));
      }

      .foot {
        display: none;
        width: 40%;
        height: 0.375rem;
        background: var(--gw-color-border-loud);
        border-radius: var(--gw-radius-pill);
      }

      :host([device="desktop"]) .stand,
      :host([device="desktop"]) .foot {
        display: block;
      }

      /* Forced colors drop fills, so the chrome keeps an outline */
      @media (forced-colors: active) {
        .frame {
          border-color: CanvasText;
          forced-color-adjust: none;
          background: Canvas;
        }

        .screen,
        .bar {
          color: CanvasText;
          background: Canvas;
        }

        .lights i,
        .stand,
        .foot {
          background: CanvasText;
        }
      }
    `];#e;#t;#i;constructor(){super();this.#e=p("span",{class:"title"});this.#t=p("div",{class:"frame",part:"frame",role:"group"},p("div",{class:"bar",part:"bar","aria-hidden":"true"},p("span",{class:"lights"},p("i"),p("i"),p("i")),this.#e),p("div",{class:"screen",part:"screen"},p("slot")));this.#i=p("div",{class:"wrap"},this.#t,p("div",{class:"stand","aria-hidden":"true"}),p("div",{class:"foot","aria-hidden":"true"}));this.device="window",this.heading=""}create(e){e.append(this.#i)}update(){if(this.#e.textContent=this.heading,this.#t.setAttribute("aria-label",this.heading),!this.heading)this.#t.removeAttribute("aria-label");this.#t.setAttribute("role",this.heading?"group":"presentation")}}mh.define("gw-frame");var bw=270,vw=40,yw=2*Math.PI*vw,xw=yw*bw/360,iC=(e,t,i,n=!1)=>{if(e===void 0)return"var(--gw-color-text-disabled)";let r=(s)=>n?e<=s:e>=s;if(r(i))return"var(--gw-color-danger)";if(r(t))return"var(--gw-color-warning)";return"var(--gw-gauge-color, var(--gw-color-fill-accent-resting))"},ww=(e)=>{let t=document.createElementNS("http://www.w3.org/2000/svg","circle");return t.setAttribute("class",e),t.setAttribute("cx","50"),t.setAttribute("cy","50"),t.setAttribute("r",String(vw)),t.setAttribute("stroke-dasharray",`${xw} ${yw}`),t};class wh extends F{static properties={value:{type:"number"},min:{type:"number"},max:{type:"number"},display:{},unit:{},label:{},caption:{},warning:{type:"number"},danger:{type:"number"},inverted:{type:"boolean"},loading:{type:"boolean",reflect:!0},loadingLabel:{attribute:"loading-label"},unknownLabel:{attribute:"unknown-label"}};static styles=[_,O`
      :host {
        display: inline-flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        /* Dials line up in a row even when only some have captions */
        align-self: flex-start;
        align-items: center;
        width: var(--gw-gauge-size, 8.5rem);
      }

      .dial {
        position: relative;
        width: 100%;
        aspect-ratio: 1;
      }

      svg {
        width: 100%;
        height: 100%;
        /* Start the arc at the bottom left, leaving the gap at the bottom */
        rotate: ${90+(360-bw)/2}deg;
      }

      circle {
        fill: none;
        stroke-width: 9;
        stroke-linecap: round;
      }

      .track {
        stroke: var(--gw-color-surface-lower);
      }

      :host([loading]) .track {
        stroke: var(--gw-color-fill-neutral-resting);
        animation: pulse 2s ease-in-out infinite;
      }

      @keyframes pulse {
        50% {
          opacity: 0.45;
        }
      }

      .reading gw-skeleton-text {
        font-size: calc(var(--gw-gauge-size, 8.5rem) * 0.2);
      }

      .fill {
        transition:
          stroke-dashoffset var(--gw-motion-slow) var(--gw-motion-easing),
          stroke var(--gw-motion-normal) var(--gw-motion-easing);
      }

      /* Forced colors would draw the track and the arc alike, so the arc
         takes the system's selection color and the track gray */
      @media (forced-colors: active) {
        circle {
          forced-color-adjust: none;
        }

        .track {
          stroke: GrayText;
        }

        .fill {
          stroke: Highlight;
        }
      }

      .reading {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding-block-start: 6%;
      }

      .shown:not([hidden]) {
        display: contents;
      }

      .value {
        font-size: calc(var(--gw-gauge-size, 8.5rem) * 0.2);
        font-weight: var(--gw-font-weight-strong);
        font-variant-numeric: var(--gw-font-figures);
        line-height: 1;
        color: var(--gw-color-text-strong);
      }

      .unit,
      .caption {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .label {
        margin-block-start: calc(var(--gw-gauge-size, 8.5rem) * -0.12);
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        text-align: center;
      }

      .caption {
        text-align: center;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;constructor(){super();this.#e=ww("fill");this.#t=p("div",{class:"dial",part:"dial",role:"meter"});this.#i=p("span",{class:"value",part:"value"});this.#n=p("span",{class:"unit",part:"unit"});this.#s=p("span",{class:"shown"},this.#i,this.#n);this.#o=p("gw-skeleton-text",{style:"--gw-skeleton-width: 2em"});this.#r=p("span",{class:"label",part:"label"});this.#l=p("span",{class:"caption",part:"caption"});this.#a=p("gw-skeleton-text",{style:"--gw-skeleton-width: 5rem"});this.#c=!1;this.value=void 0,this.min=0,this.max=100,this.display="",this.unit="%",this.label="",this.caption="",this.warning=75,this.danger=90,this.inverted=!1,this.loading=!1,this.loadingLabel="Loading",this.unknownLabel="Unknown"}create(e){let t=document.createElementNS("http://www.w3.org/2000/svg","svg");t.setAttribute("viewBox","0 0 100 100"),t.setAttribute("aria-hidden","true"),t.append(ww("track"),this.#e),this.#t.append(t,p("div",{class:"reading"},this.#o,this.#s)),e.append(this.#t,this.#r,this.#a,this.#l)}update(e){let t=this.value!==void 0&&Number.isFinite(this.value)&&!this.loading?this.value:void 0,i=this.max-this.min||1,n=t===void 0?0:Math.min(1,Math.max(0,(t-this.min)/i)),r=this.display||(t===void 0?"-":String(Math.round(t))),s=this.loading?this.loadingLabel:t===void 0?this.unknownLabel:[`${r}${this.unit}`,this.caption].filter((o)=>o!=="").join(", ");if(E(this.#t,"aria-busy",this.loading?"true":null),E(this.#t,"aria-label",this.label||null),E(this.#t,"aria-valuemin",this.min),E(this.#t,"aria-valuemax",this.max),E(this.#t,"aria-valuenow",t??this.min),E(this.#t,"aria-valuetext",s),this.#e.setAttribute("stroke",iC(t,this.warning,this.danger,this.inverted)),this.#e.setAttribute("stroke-dashoffset",String(xw*(1-n))),this.#e.setAttribute("opacity",n===0?"0":"1"),this.#o.hidden=!this.loading,this.#s.hidden=this.loading,this.#i.textContent=r,this.#n.textContent=this.unit,this.#n.hidden=this.unit==="",this.#r.textContent=this.label,this.#r.hidden=this.label==="",this.#a.hidden=!this.loading||this.caption==="",this.#l.textContent=this.caption,this.#l.hidden=this.loading||this.caption==="",this.#c&&e.has("loading")&&!this.loading)Re(this.#i),Re(this.#n),Re(this.#l);this.#c=!0}}wh.define("gw-gauge");var nC="M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z";class bh extends F{static properties={storageKey:{attribute:"storage-key"},held:{type:"boolean",reflect:!0},tone:{},message:{},installLabel:{attribute:"install-label"},dismissLabel:{attribute:"dismiss-label"},pwa:{attribute:!1}};static styles=[_,O`
      :host {
        display: block;
      }
    `];#e;#t;#i;#n;#s;constructor(){super();this.#e=p("span");this.#t=p("gw-button",{part:"install",slot:"actions",size:"small",icon:nC});this.#i=p("gw-button",{part:"dismiss",slot:"actions",size:"small",variant:"neutral",appearance:"plain"});this.#n=p("gw-banner",{part:"banner"},p("slot",{name:"icon",slot:"icon"}),p("slot",{},this.#e),this.#t,this.#i);this.#s=()=>this.requestUpdate("pwa");this.storageKey="gw:install-dismissed",this.held=!1,this.tone="info",this.message="Install this app to open it from your home screen.",this.installLabel="Install",this.dismissLabel="Not now",this.pwa=void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("gw-install-change",this.#s),window.addEventListener("appinstalled",this.#s)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("gw-install-change",this.#s),window.removeEventListener("appinstalled",this.#s)}get dismissed(){return localStorage.getItem(this.storageKey)!==null}async install(){let e=await this.pwa?.install()??"unavailable";if(this.dispatchEvent(new CustomEvent("install",{detail:{outcome:e},bubbles:!0,composed:!0})),e==="dismissed")this.dismiss();else this.requestUpdate("pwa");return e}dismiss(){localStorage.setItem(this.storageKey,new Date().toISOString()),this.dispatchEvent(new Event("dismiss",{bubbles:!0,composed:!0})),this.requestUpdate("pwa")}create(e){this.#t.addEventListener("click",()=>void this.install()),this.#i.addEventListener("click",()=>this.dismiss()),e.append(this.#n)}update(){this.#e.textContent=this.message,this.#t.textContent=this.installLabel,this.#i.textContent=this.dismissLabel,E(this.#n,"tone",this.tone),this.#n.open=this.pwa?.canInstall()===!0&&!this.held&&!this.dismissed}}bh.define("gw-install-banner");var rC=O`
  /* One grid for every group, so what the keys do lines up across them */
  gw-key-list {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: var(--gw-space-4);
  }

  gw-key-list > * {
    grid-column: 1 / -1;
  }

  @media not ${Tu} {
    gw-key-list[input="touch"] {
      display: none;
    }
  }

  @media ${gn} {
    gw-key-list[input="keys"] {
      display: none;
    }
  }

  gw-key-list :is(h2, h3, h4, h5, h6) {
    margin: var(--gw-space-4) 0 var(--gw-space-2);
    color: var(--gw-color-text-secondary);
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
  }

  gw-key-list > :is(h2, h3, h4, h5, h6):first-child {
    margin-block-start: 0;
  }

  gw-key-list dl {
    display: grid;
    grid-template-columns: subgrid;
    row-gap: var(--gw-space-2);
    align-items: center;
    margin: 0;
  }

  gw-key-list dl > div {
    display: contents;
  }

  gw-key-list dt {
    white-space: nowrap;
  }

  gw-key-list dd {
    margin: 0;
    color: var(--gw-color-text-secondary);
  }

  gw-key-list kbd {
    display: inline-block;
    min-inline-size: 1.5em;
    padding: 0.1em 0.4em;
    color: var(--gw-color-text-strong);
    font-family: var(--gw-font-mono);
    font-size: 0.8125em;
    text-align: center;
    background: var(--gw-color-surface-raised);
    border: 1px solid var(--gw-color-border-normal);
    border-block-end-width: 2px;
    border-radius: var(--gw-radius-s);
  }
`;class vh extends F{static shadow=!1;static properties={input:{reflect:!0}};connectedCallback(){super.connectedCallback(),Ni(this,rC)}}vh.define("gw-key-list");function kw(e){return typeof e==="object"?e.key:e}function Sw(e,t){let i=e.length;return new Proxy(e,{get(n,r,s){if(typeof r==="string"){let o=r.charCodeAt(0);if(o>=48&&o<=57){let a=+r;if(Number.isInteger(a)&&a>=0&&a<i){let l=n[a];if(typeof l!=="object"){let c=t[a*2];l=n[a]={index:a,key:l,start:c,size:t[a*2+1],end:c+t[a*2+1],lane:0}}return l}}if(r==="length")return i}return Reflect.get(n,r,s)}})}function Zi(e,t,i){let n=i.initialDeps??[],r,s=!0;function o(){var a;let l=!!i.key&&!!((a=i.debug)==null?void 0:a.call(i)),c=0;if(l)c=Date.now();let h=e();if(!(h.length!==n.length||h.some((f,m)=>n[m]!==f)))return r;n=h;let u=0;if(l)u=Date.now();if(r=t(...h),l){let f=Math.round((Date.now()-c)*100)/100,m=Math.round((Date.now()-u)*100)/100,b=m/16,v=(y,x)=>{y=String(y);while(y.length<x)y=" "+y;return y};console.info(`%c⏱ ${v(m,5)} /${v(f,5)} ms`,`
            font-size: .6rem;
            font-weight: bold;
            color: hsl(${Math.max(0,Math.min(120-120*b,120))}deg 100% 31%);`,i==null?void 0:i.key)}if((i==null?void 0:i.onChange)&&!(s&&i.skipInitialOnChange))i.onChange(r);return s=!1,r}return o.updateDeps=(a)=>{n=a},o}function yh(e,t){if(e===void 0)throw Error(`Unexpected undefined${t?`: ${t}`:""}`);else return e}var Ut=(e,t)=>Math.abs(e-t)<1.01,Cw=(e,t,i)=>{let n;return Object.assign(function(...r){e.clearTimeout(n),n=e.setTimeout(()=>t.apply(this,r),i)},{cancel:()=>{e.clearTimeout(n)}})};function Lw({offset:e,isScrolling:t,elementMax:i,holdOffset:n,scrollOffset:r,pendingWrite:s,clampedMaxAtWrite:o,ownWriteAt:a}){var l;if(t&&s===null&&e===r)return"spurious";if(s!==null&&Math.abs(e-s.target)<1.5)return"readBack";if(s!==null&&!s.smooth&&i!==null&&s.target>i+n+0.5&&Math.abs(e-(i+n))<1.5)return"clampedReadBack";if(s!==null&&!s.smooth&&((l=s.lowMaxes)==null?void 0:l.some((c)=>Math.abs(e-c)<1.5)))return"clampedReadBack";if(o!==null&&Math.abs(e-o)<1.5)return"clampedEcho";if(!t&&a!==null&&Math.abs(e-a)<1.5)return"restEcho";return"external"}var sC=(e)=>e==="smooth"||e==="smoothFinishing";function Mw({kind:e,offset:t,command:i,target:n}){let r,s=()=>r??(r=n());return e!=="spurious"&&e!=="readBack"&&e!=="clampedReadBack"&&(i==null?void 0:i.index)!=null&&i.phase!=="queued"&&!sC(i.phase)&&!Ut(t,i.lastTargetOffset)&&!Ut(t,s())&&(e!=="restEcho"||s()===i.lastTargetOffset)&&e!=="clampedEcho"}var xh=40;function Aw(e){let t=e[e.length-1];if(t===void 0)return!1;let i=e.length-2;while(i>=0&&t.t-e[i].t<xh)i--;if(i<0)return!1;let n=e[i],r=i-1;while(r>=0&&n.t-e[r].t<xh)r--;if(r<0)return!1;let s=e[r],o=(t.offset-n.offset)/(t.t-n.t),a=(n.offset-s.offset)/(n.t-s.t);return o*a>=0&&Math.abs(o)>=2*Math.abs(a)&&Math.abs(o)-Math.abs(a)>=0.8}function Ew(e){let t=e[e.length-1];if(t===void 0)return!1;let i=e.length-2;while(i>=0&&t.t-e[i].t<xh)i--;if(i<0)return!1;let n=e[i];return Math.abs(t.offset-n.offset)/(t.t-n.t)>=0.05}var rs,ss=()=>{if(rs!==void 0)return rs;if(typeof navigator>"u")return rs=!1;if(/iP(hone|od|ad)/.test(navigator.userAgent))return rs=!0;let e=navigator.maxTouchPoints;return rs=navigator.platform==="MacIntel"&&e!==void 0&&e>0},kh,oC=()=>{if(kh!==void 0)return kh;return kh=ss()&&typeof CSS<"u"&&typeof CSS.supports==="function"&&CSS.supports("overflow-anchor: auto")},Tw=()=>!ss()||oC(),No,Ow=()=>{if(No!==void 0)return No;if(typeof navigator>"u")return No=!1;let e=navigator.userAgent;return No=/AppleWebKit/.test(e)&&!/Chrome|Chromium|Android|jsdom|HappyDOM/.test(e)};var Yn={capture:!0,passive:!0};class Sh{constructor(e){this.host=e,this._touch=null,this.inMotion=()=>this._touch!==null&&this._touch.phase!=="lateFling",this.dragging=()=>{var t;return((t=this._touch)==null?void 0:t.phase)==="down"&&this._touch.moved},this.tail=()=>{var t;return((t=this._touch)==null?void 0:t.phase)==="tail"?this._touch.moved?"fling":"tap":null},this.onScroll=({isScrolling:t,ownReadBack:i,moved:n,external:r})=>{var s,o,a;if(t&&((s=this._touch)==null?void 0:s.phase)==="tail")this._openTail(this._touch.moved||!i,!1);else if(((o=this._touch)==null?void 0:o.phase)==="lateFling"){if(this.host.now()>this._touch.until)this._touch=null;else if(r&&t&&n)this._openTail(!0,!1)}if(!i&&t&&n&&((a=this._touch)==null?void 0:a.phase)==="down")return this._touch.moved=!0,!0;return!1},this.touchStart=()=>{this.end(),this._touch={phase:"down",moved:!1}},this.touchEnd=()=>{var t;let i=((t=this._touch)==null?void 0:t.phase)==="down"&&this._touch.moved;this.end(),this._openTail(i,i)},this.end=()=>{var t;let i=this.host.getWindow();if(((t=this._touch)==null?void 0:t.phase)==="tail"&&i!=null)i.clearTimeout(this._touch.timerId);this._touch=null},this.listen=(t)=>{let i=()=>this.touchStart(),n=()=>this.touchEnd();return t.addEventListener("touchstart",i,Yn),t.addEventListener("touchend",n,Yn),t.addEventListener("touchcancel",n,Yn),()=>{t.removeEventListener("touchstart",i,Yn),t.removeEventListener("touchend",n,Yn),t.removeEventListener("touchcancel",n,Yn),this.end()}},this._openTail=(t,i)=>{let n=this.host.getWindow();if(n==null)return;this.end();let r={phase:"tail",moved:t,awaitingFling:i,timerId:n.setTimeout(()=>{if(this.host.tailStillMoving()){this._openTail(r.moved,r.awaitingFling);return}this._touch=r.awaitingFling?{phase:"lateFling",until:this.host.now()+1000}:null,this.host.onTailClosed()},150)};this._touch=r}}get touch(){return this._touch}}var Rw=(e)=>{let{clientWidth:t,clientHeight:i}=e;return{width:t,height:i}},Iw=(e)=>{let t=new Set;return{schedule:(i)=>{let n=e.requestAnimationFrame(()=>{t.delete(n),i()});t.add(n)},cancel:()=>{t.forEach((i)=>e.cancelAnimationFrame(i)),t.clear()}}},aC=(e)=>e,Ch=(e)=>{let t=e.overscan*Math.max(e.lanes??1,1),i=Math.max(e.startIndex-t,0),r=Math.min(e.endIndex+t,e.count-1)-i+1,s=Array(r);for(let o=0;o<r;o++)s[o]=i+o;return s},qo=(e,t)=>{let i=e.scrollElement;if(!i)return;let n=e.targetWindow;if(!n)return;let r=(a)=>{let{width:l,height:c}=a;t({width:Math.round(l),height:Math.round(c)})};if(r(Rw(i)),!n.ResizeObserver)return()=>{};let s=Iw(n),o=new n.ResizeObserver(()=>{let a=()=>{r(Rw(i))};e.options.useAnimationFrameWithResizeObserver?s.schedule(a):a()});return o.observe(i,{box:"content-box"}),()=>{o.unobserve(i),s.cancel()}},Vo={passive:!0},Wo=(e,t)=>{let i=e.scrollElement;if(!i)return;let n=()=>{t({width:i.innerWidth,height:i.innerHeight})};return n(),i.addEventListener("resize",n,Vo),()=>{i.removeEventListener("resize",n)}},lC=typeof window>"u"?!0:("onscrollend"in window),_w=(e,t,i)=>{let n=e.scrollElement;if(!n)return;let r=e.targetWindow;if(!r)return;let s=e.options.useScrollendEvent&&lC,o=0,a=s?null:Cw(r,()=>t(i(n),!1),e.options.isScrollingResetDelay),l=(d)=>()=>{o=i(n),a==null||a(),t(o,d)},c=l(!0),h=l(!1);if(n.addEventListener("scroll",c,Vo),s)n.addEventListener("scrollend",h,Vo);return()=>{if(n.removeEventListener("scroll",c),s)n.removeEventListener("scrollend",h);a==null||a.cancel()}},Go=(e,t)=>_w(e,t,(i)=>{let{horizontal:n,isRtl:r}=e.options;return n?i.scrollLeft*(r&&-1||1):i.scrollTop}),jo=(e,t)=>_w(e,t,(i)=>{let{horizontal:n,isRtl:r}=e.options;return n?i.scrollX*(r&&-1||1):i.scrollY}),cC=(e,t,i)=>{if(i.options.useCachedMeasurements){let n=i.indexFromElement(e),r=i.options.getItemKey(n);return i.itemSizeCache.get(r)??i.options.estimateSize(n)}if(t==null?void 0:t.borderBoxSize){let n=t.borderBoxSize[0];if(n)return Math.round(n[i.options.horizontal?"inlineSize":"blockSize"])}if(!t){let n=i.indexFromElement(e),r=i.options.getItemKey(n),s=i.itemSizeCache.get(r);if(s!==void 0)return s}return e[i.options.horizontal?"offsetWidth":"offsetHeight"]},zw=(e,{adjustments:t=0,behavior:i},n)=>{var r;let{scrollElement:s,options:o}=n,a=e+t,l=o.horizontal&&o.isRtl;(r=s==null?void 0:s.scrollTo)==null||r.call(s,{[o.horizontal?"left":"top"]:l?-a:a,behavior:i})},$o=zw,Ko=zw,Fw=(e,t)=>e==="smooth"?t?"smoothLanded":"smooth":"instant",os=(e)=>(e==null?void 0:e.phase)==="smooth"||(e==null?void 0:e.phase)==="smoothLanded";function hC(e,t,i,n){if(t===0)return!1;let r=n(0),s=new Set,o=0;while(o<e){let l=i(o);if(l===r)break;s.add(l),o++}let a=e-o;if(a===0||a>=t)return!1;for(let l=0;l<a;l++)if(n(l)!==i(o+l))return!1;for(let l=a;l<t;l++)if(s.has(n(l)))return!1;return!0}class Ji{constructor(e){this.unsubs=[],this.scrollElement=null,this.targetWindow=null,this.isScrolling=!1,this._scrollState=null,this.measurementsCache=[],this._singleLaneMeasurements=null,this.itemSizeCache=new Map,this.elementKeys=new WeakMap,this.itemSizeCacheVersion=0,this.builtMeasurementOptions=null,this.builtItemSizeCacheVersion=-1,this.pendingResizes=[],this.laneAssignments=new Map,this.pendingMin=null,this.prevLanes=void 0,this.lanesChangedFlag=!1,this.lanesSettling=!1,this.initialMeasurementsCacheApplied=!1,this.pendingScrollAnchor=null,this.scrollRect=null,this.scrollOffset=null,this.scrollDirection=null,this._holdOffset=0,this._wheelTimer=null,this._edgeFlushFrame=null,this._reportedOverscroll=!1,this._trailing=0,this._drawnListEnd=1/0,this._iosGesture=new Sh({getWindow:()=>this.targetWindow,now:()=>this.now(),tailStillMoving:()=>{let t=this.scrollState;if((t==null?void 0:t.phase)!=="queued"||this.pendingWrite!==null)return!1;let i=this._readElementOffset();if(i===null||this._lastElementOffset===null||Math.abs(i-this._lastElementOffset)<1)return!1;return this._lastElementOffset=i,t.samples=[...t.samples??[],{t:this.now(),offset:i}],!0},onTailClosed:()=>{let t=this.scrollState;if((t==null?void 0:t.phase)==="queued"&&Ew(t.samples??[]))this.scrollState=null;this._flushHoldIfReady(!0),this._writeAwaitingCommand(),this._retryClampedAdjustment()}}),this._lastElementOffset=null,this.pendingWrite=null,this._ownWriteAt=null,this._clampedAdjustment=null,this.elementsCache=new Map,this._resizeBatch=null,this._dropQueued=!1,this._remountedNodes=new WeakSet,this._measuringRemount=!1,this.now=()=>{var t,i,n;return((n=(i=(t=this.targetWindow)==null?void 0:t.performance)==null?void 0:i.now)==null?void 0:n.call(i))??Date.now()},this.observer=(()=>{let t=null,i=null,n=!1,r=!1,s=new Set,o=()=>{if(t)return t;let l=this.targetWindow;if(!l||!l.ResizeObserver)return null;let c=i=Iw(l);return t=new l.ResizeObserver((h)=>{let d=()=>{let u={sync:!1};this._resizeBatch=u;try{h.forEach(a)}finally{if(this._resizeBatch=null,u.notify)this.notify(u.sync),this._noteClampMax(),this._flushHoldIfReady(!0),this._retryClampedAdjustment(),this.measureElement(null)}};if(this.options.useAnimationFrameWithResizeObserver)c.schedule(d);else{n=!0;try{d()}finally{n=!1}}})},a=(l)=>{let c=l.target,h=this.indexFromElement(c);if(!c.isConnected){this.observer.unobserve(c);for(let[u,f]of this.elementsCache)if(f===c){this.elementsCache.delete(u);break}return}if(!this.isIndexInRange(h))return;let d=this._remountedNodes.delete(c);if(this.shouldMeasureDuringScroll(h)){this._measuringRemount=d;try{this.resizeItem(h,this.options.measureElement(c,l,this))}finally{this._measuringRemount=!1}}};return{disconnect:()=>{var l;(l=o())==null||l.disconnect(),i==null||i.cancel(),s.clear(),r=!1,t=null,i=null},observe:(l)=>{let c=o();if(!c)return;if(!n){c.observe(l,{box:"border-box"});return}if(s.add(l),!r)r=!0,i==null||i.schedule(()=>{r=!1,s.forEach((h)=>{if(h.isConnected)t==null||t.observe(h,{box:"border-box"})}),s.clear()})},unobserve:(l)=>{var c;s.delete(l),(c=o())==null||c.unobserve(l)},isDelivering:()=>n,asDelivery:(l)=>{let c=n;n=!0;try{l()}finally{n=c}}}})(),this.range=null,this.setOptions=(t)=>{var i;let n={debug:!1,initialOffset:0,overscan:1,paddingStart:0,paddingEnd:0,scrollPaddingStart:0,scrollPaddingEnd:0,horizontal:!1,getItemKey:aC,rangeExtractor:Ch,onChange:()=>{},measureElement:cC,initialRect:{width:0,height:0},scrollMargin:0,gap:0,indexAttribute:"data-index",initialMeasurementsCache:[],lanes:1,anchorTo:"start",followOnAppend:!1,scrollEndThreshold:1,isScrollingResetDelay:150,enabled:!0,isRtl:!1,useScrollendEvent:!1,useAnimationFrameWithResizeObserver:!1,laneAssignmentMode:"estimate",useCachedMeasurements:!1};for(let c in t){let h=t[c];if(h!==void 0)n[c]=h}let r=this.options,s=null,o=null,a=!1;if(r!==void 0&&r.enabled&&n.enabled&&n.anchorTo==="end"&&this.scrollElement!==null){let c=r.count,h=n.count,d=this.getMeasurements(),u=((i=this._singleLaneMeasurements)==null?void 0:i.items)??d,f=(S)=>kw(u[S]),m=c>0?f(0):null,b=c>0?f(c-1):null,y=h!==c||c>0&&h>0&&(n.getItemKey(0)!==m||n.getItemKey(h-1)!==b),x=n.paddingStart!==r.paddingStart;if(y||x){a=y;let S=c>0?this.getVirtualItemForOffset(this.getScrollOffset())??d[0]:null;if(S)s=[S.key,this.getScrollOffset()-S.start];let I=n.followOnAppend===!0?"auto":n.followOnAppend||null;if(I&&h>0&&this.isAtEnd(r.scrollEndThreshold)&&(c===0||n.getItemKey(h-1)!==b)){if(h>c||hC(c,h,f,n.getItemKey))o=I}}}if(this.options=n,a)this.pendingMin=0,this.itemSizeCacheVersion++;let l=null;if(s&&this.scrollOffset!==null&&!this._awaitingCommandReadBack()){let[c,h]=s,d=this.getMeasurements(),{count:u,getItemKey:f}=this.options,m=0;while(m<u&&f(m)!==c)m++;if(m<u){let b=d[m];if(b){let v=Math.max(0,b.start+h);if(!o&&v!==this.scrollOffset)l=v-this.scrollOffset,this.scrollOffset=v}}}if(o)this.pendingScrollAnchor={kind:"follow",behavior:o};else if(l!==null)if(this._canWriteScroll())this.pendingScrollAnchor={kind:"anchor",delta:l};else this._holdOffset+=l,this._followAnchor(l)},this.notify=(t)=>{var i,n;(n=(i=this.options).onChange)==null||n.call(i,this,t)},this.maybeNotify=Zi(()=>(this.calculateRange(),[this.isScrolling,this.range?this.range.startIndex:null,this.range?this.range.endIndex:null]),(t)=>{this.notify(t)},{key:"maybeNotify",debug:()=>this.options.debug,initialDeps:[this.isScrolling,this.range?this.range.startIndex:null,this.range?this.range.endIndex:null]}),this.cleanup=()=>{var t;if(this.unsubs.filter(Boolean).forEach((i)=>i()),this.unsubs=[],this.observer.disconnect(),this.rafId!=null&&this.targetWindow)this.targetWindow.cancelAnimationFrame(this.rafId),this.rafId=null;if(this.scrollState=null,(t=this._momentumStop)==null||t.restore(),this._momentumStop=null,this.isScrolling=!1,this.scrollDirection=null,this._holdOffset=0,this.targetWindow){if(this._wheelTimer!==null)this.targetWindow.clearTimeout(this._wheelTimer);if(this._edgeFlushFrame!==null)this.targetWindow.cancelAnimationFrame(this._edgeFlushFrame)}this._wheelTimer=null,this._edgeFlushFrame=null,this._reportedOverscroll=!1,this._trailing=0,this._clampedAdjustment=null,this.pendingWrite=null,this._ownWriteAt=null,this.scrollElement=null,this.targetWindow=null},this._didMount=()=>()=>{this.cleanup()},this._willUpdate=()=>{var t;let i=this.options.enabled?this.options.getScrollElement():null;if(this.scrollElement!==i){if(this.cleanup(),!i){this.maybeNotify();return}if(this.scrollElement=i,this.scrollElement&&"ownerDocument"in this.scrollElement)this.targetWindow=this.scrollElement.ownerDocument.defaultView;else this.targetWindow=((t=this.scrollElement)==null?void 0:t.window)??null;this.elementsCache.forEach((s)=>{this.observer.observe(s)});let r=!1;if(this.unsubs.push(this.options.observeElementRect(this,(s)=>{if(this.scrollRect=s,this.maybeNotify(),r)this.measureElement(null)})),r=!0,this.unsubs.push(this.options.observeElementOffset(this,(s,o)=>{var a,l,c,h;let d=o?this._elementMaxScrollOffset():null;this._readTrailing(d);let u=this._reportedOverscroll;this._reportedOverscroll=s<0||d!==null&&s>d+1;let f=s;this._lastElementOffset=f,s=this._toLayoutOffset(s);let m=this._classifyScrollEvent(s,o,d);if(m==="spurious")return;if(m==="readBack")s=this.pendingWrite.target;else if(m==="clampedReadBack"&&((a=this.scrollState)==null?void 0:a.index)!=null&&s<this.getMaxScrollOffset()-1.5)this.scrollState.lastTargetOffset=s;else if(Mw({kind:m,offset:s,command:this.scrollState,target:()=>this.getScrollStateTarget(this.scrollState)}))this.scrollState=null;if(this.pendingWrite=null,m==="readBack"||m==="clampedReadBack"||m==="clampedEcho")this._ownWriteAt=s;else if(m!=="restEcho")this._ownWriteAt=null;if(this._clampedAdjustment!==null&&Math.abs(s-this._clampedAdjustment.maxAtWrite)>=1.5)this._clampedAdjustment=null;let b=this.getScrollOffset(),v=this.scrollDirection;this.scrollDirection=o?b===s?this.scrollDirection:b<s?"forward":"backward":null,this.scrollOffset=s,this.isScrolling=o;let y=this.scrollState;if((y==null?void 0:y.phase)==="queued"&&m==="external"&&o)if(u||this._reportedOverscroll)y.samples=[];else{let x=this.now();if(y.samples=[...(y.samples??[]).filter((S)=>x-S.t<=200),{t:x,offset:f}],v!==null&&this.scrollDirection!==v||Aw(y.samples))this.scrollState=null}if(this._iosGesture.onScroll({isScrolling:o,ownReadBack:m==="readBack",moved:s!==b,external:m==="external"&&((l=this.scrollState)==null?void 0:l.phase)!=="smooth"&&((c=this.scrollState)==null?void 0:c.phase)!=="smoothFinishing"})&&((h=this.scrollState)==null?void 0:h.phase)==="queued")this.scrollState=null;if(this._flushHoldIfReady(!0),this._flushHoldAtTop(),this.scrollState)this.scheduleScrollReconcile();this.maybeNotify()})),"addEventListener"in this.scrollElement){let s=this.scrollElement;if(this.unsubs.push(this._iosGesture.listen(s)),Ow()){let o=()=>{let a=this.targetWindow;if(a===null)return;if(this._wheelTimer!==null)a.clearTimeout(this._wheelTimer);this._wheelTimer=a.setTimeout(()=>{this._wheelTimer=null,this._flushHoldIfReady(!0),this._retryClampedAdjustment()},150),this._flushHoldAtTop()};s.addEventListener("wheel",o,Vo),this.unsubs.push(()=>s.removeEventListener("wheel",o))}}this._scrollToOffset(this.getScrollOffset()),this._readTrailing(this._elementMaxScrollOffset()),this.maybeNotify()}this._noteClampMax();let n=this.pendingScrollAnchor;if(this.pendingScrollAnchor=null,n&&this.scrollElement&&this.options.enabled)if(n.kind==="anchor")if(this._clampedAdjustment=this._clampedBy(this.getScrollOffset()),!this._canWriteScroll())this._holdOffset+=n.delta,this._followAnchor(n.delta),this.notify(!1);else if(os(this.scrollState)&&!this._landedBeforeAnchor(this.scrollState,n.delta))this._clampedAdjustment=null;else this._followAnchor(n.delta),this._scrollToOffset(this.getScrollOffset());else{let r=this.scrollState,s=(r==null?void 0:r.toEnd)?r.onSettled:void 0;if(r&&s)r.onSettled=void 0;this.scrollToEnd({behavior:n.behavior,onSettled:s})}this._flushHoldIfReady(!1),this._retryClampedAdjustment(!0)},this._classifyScrollEvent=(t,i,n)=>{var r;return Lw({offset:t,isScrolling:i,elementMax:n,holdOffset:this._holdOffset,scrollOffset:this.scrollOffset,pendingWrite:this.pendingWrite,clampedMaxAtWrite:((r=this._clampedAdjustment)==null?void 0:r.maxAtWrite)??null,ownWriteAt:this._ownWriteAt})},this._retryClampedAdjustment=(t=!1)=>{if(this._clampedAdjustment===null||!this.scrollElement||!this.options.enabled||!this._canWriteScroll())return;let{target:i,maxAtWrite:n}=this._clampedAdjustment,r=this.getMaxScrollOffset();if(r>n+0.5)this._clampedAdjustment=i>r+0.5?{target:i,maxAtWrite:r}:null,this._scrollToOffset(i);else if(t&&this._isUnscrollable()){this._clampedAdjustment=null;let s=this.scrollOffset!==null&&this.scrollOffset>0;if(s)this.scrollOffset=0;if(this.pendingWrite!==null&&Ut(this.pendingWrite.target,i))this.pendingWrite.target=0;if(this.scrollState!==null&&this.scrollState.index==null)this.scrollState.lastTargetOffset=0;if(s)this.notify(!1)}},this._writeAwaitingCommand=()=>{let t=this.scrollState;if(t===null||t.phase!=="queued")return;let{behavior:i}=t;if(this.getMeasurements(),t.index!=null&&t.align==="auto"){let r=this.getOffsetForIndex(t.index,"auto");if(r)t.align=r[1]}let n=this.getScrollStateTarget(t);t.lastTargetOffset=n,this._clampedAdjustment=null,t.phase=Fw(i,t.index!=null&&Ut(n,this.getScrollOffset())),this._scrollToOffset(n,{behavior:i}),this.scheduleScrollReconcile()},this._readElementOffset=()=>{let t=this.scrollElement;if(t==null)return null;let{horizontal:i,isRtl:n}=this.options;if(typeof t.scrollTop==="number")return i?t.scrollLeft*(n&&-1||1):t.scrollTop;if(typeof t.scrollY==="number")return i?t.scrollX*(n&&-1||1):t.scrollY;return null},this._canWriteScroll=()=>!(ss()&&this._iosGesture.inMotion())&&!this._reportedOverscroll&&this._wheelTimer===null,this._holdAtTop=()=>{if(this._holdOffset===0)return!1;let t=this._readElementOffset();return t!==null&&Math.min(t,t+this._holdOffset)<this.options.scrollMargin+1},this._flushHoldAtTop=()=>{let t=this.targetWindow;if(t===null||this._wheelTimer===null||this._edgeFlushFrame!==null||!this._holdAtTop())return;this._edgeFlushFrame=t.requestAnimationFrame(()=>{this._edgeFlushFrame=t.requestAnimationFrame(()=>{if(this._edgeFlushFrame=null,this._wheelTimer===null||!this._holdAtTop())return;t.clearTimeout(this._wheelTimer),this._wheelTimer=null,this._flushHoldIfReady(!0),this._retryClampedAdjustment()})})},this._flushHoldIfReady=(t)=>{var i;if(this._holdOffset===0)return;if(!this.scrollElement||!this.options.enabled)return;if(!this._canWriteScroll())return;if(((i=this.scrollState)==null?void 0:i.phase)==="smooth")return;if(this._holdOffset=0,this.scrollOffset!==null&&this.scrollOffset<0)this.scrollOffset=0;this.notify(t);let n=this.getCommandWrittenOffset()??this.getScrollOffset();this._clampedAdjustment=this._clampedBy(n),this._scrollToOffset(n)},this.rafId=null,this.getSize=()=>{if(!this.options.enabled)return this.scrollRect=null,0;return this.scrollRect=this.scrollRect??this.options.initialRect,this.scrollRect[this.options.horizontal?"width":"height"]},this.getScrollOffset=()=>{if(!this.options.enabled)return this.scrollOffset=null,0;return this.scrollOffset=this.scrollOffset??(typeof this.options.initialOffset==="function"?this.options.initialOffset(this):this.options.initialOffset),this.scrollOffset},this.getMeasurementOptions=Zi(()=>[this.options.count,this.options.paddingStart,this.options.scrollMargin,this.options.getItemKey,this.options.enabled,this.options.lanes,this.options.laneAssignmentMode,this.options.gap],(t,i,n,r,s,o,a,l)=>{if(this.prevLanes!==void 0&&this.prevLanes!==o)this.lanesChangedFlag=!0;return this.prevLanes=o,this.pendingMin=null,{count:t,paddingStart:i,scrollMargin:n,getItemKey:r,enabled:s,lanes:o,laneAssignmentMode:a,gap:l}},{key:!1}),this.isIndexInRange=(t)=>t>=0&&t<this.options.count,this.getMeasurements=Zi(()=>[this.getMeasurementOptions(),this.itemSizeCacheVersion],(t,i)=>{var n;let{count:r,paddingStart:s,scrollMargin:o,getItemKey:a,enabled:l,lanes:c,laneAssignmentMode:h,gap:d}=t;this.builtMeasurementOptions=t,this.builtItemSizeCacheVersion=i,this.pendingResizes=[];let u=this.itemSizeCache;if(!l)return this.measurementsCache=[],this._singleLaneMeasurements=null,this.itemSizeCache.clear(),this.laneAssignments.clear(),this.initialMeasurementsCacheApplied=!1,[];if(this.laneAssignments.size>r){for(let x of this.laneAssignments.keys())if(x>=r)this.laneAssignments.delete(x)}if(this.lanesChangedFlag)this.lanesChangedFlag=!1,this.lanesSettling=!0,this.measurementsCache=[],this._singleLaneMeasurements=null,this.itemSizeCache.clear(),this.laneAssignments.clear(),this.pendingMin=null;if(!this.initialMeasurementsCacheApplied&&this.measurementsCache.length===0&&!this.lanesSettling)this.initialMeasurementsCacheApplied=!0,this.measurementsCache=this.options.initialMeasurementsCache,this.measurementsCache.forEach((x)=>{if(this.itemSizeCache.set(x.key,x.size),c>1&&x.index>=c&&x.index<r&&Number.isInteger(x.lane)&&x.lane>=0&&x.lane<c&&a(x.index)===x.key)this.laneAssignments.set(x.index,x.lane)});let f=this.lanesSettling?0:this.pendingMin??0;if(this.pendingMin=null,this.lanesSettling&&this.measurementsCache.length===r)this.lanesSettling=!1;if(c===1){let x=r*2,S=(n=this._singleLaneMeasurements)==null?void 0:n.flat;if(!S||S.length<x){let A=new Float64Array(x);if(S&&f>0)A.set(S.subarray(0,f*2));S=A}let I=f===0?Array(r):this._singleLaneMeasurements.items.slice(),R;if(f===0)R=s+o;else{let A=f-1;R=S[A*2]+S[A*2+1]+d}for(let A=f;A<r;A++){let V=a(A);I[A]=V;let j=u.get(V),T=typeof j==="number"?j:this.options.estimateSize(A);S[A*2]=R,S[A*2+1]=T,R+=T+d}this._singleLaneMeasurements={flat:S,items:I};let L=Sw(I,S);return this.measurementsCache=L,L}let m=this.measurementsCache.slice(0,f),b=Array(c).fill(void 0),v=new Float64Array(c),y=0;for(let x=0;x<f;x++){let S=m[x];if(S){if(b[S.lane]===void 0)y++;b[S.lane]=x,v[S.lane]=S.end}}for(let x=f;x<r;x++){let S=a(x),I=this.laneAssignments.get(x),R,L,A=h==="estimate"||u.has(S);if(I!==void 0&&this.options.lanes>1){R=I;let U=b[R],B=U!==void 0?m[U]:void 0;L=B?B.end+d:s+o}else if(y===c){let U=0,B=v[0],D=b[0];for(let H=1;H<c;H++){let z=v[H];if(z<B||z===B&&b[H]<D)U=H,B=z,D=b[H]}if(R=U,L=B+d,A)this.laneAssignments.set(x,R)}else if(R=x%this.options.lanes,L=s+o,A)this.laneAssignments.set(x,R);let V=u.get(S),j=typeof V==="number"?V:this.options.estimateSize(x),T=L+j;if(m[x]={index:x,start:L,size:j,end:T,key:S,lane:R},b[R]===void 0)y++;b[R]=x,v[R]=T}return this.measurementsCache=m,m},{key:"getMeasurements",debug:()=>this.options.debug}),this.calculateRange=Zi(()=>[this.getMeasurements(),this.getSize(),this.getScrollOffset(),this.options.lanes,this._getLayoutTotalSize()+this.options.scrollMargin,this._trailing],(t,i,n,r,s,o)=>{if(t.length===0||i===0)return this.range=null,null;let a=Math.max(s+o-i,0);return this.range=uC(t,i,Math.min(n,a),r,r===1&&this._singleLaneMeasurements!==null?this._singleLaneMeasurements.flat:null),this.range},{key:"calculateRange",debug:()=>this.options.debug}),this.getVirtualIndexes=Zi(()=>{let t=null,i=null,n=this.calculateRange();if(n)t=n.startIndex,i=n.endIndex;return this.maybeNotify.updateDeps([this.isScrolling,t,i]),[this.options.rangeExtractor,this.options.overscan,this.options.count,t,i,this.options.lanes]},(t,i,n,r,s,o)=>r===null||s===null?[]:t({startIndex:r,endIndex:s,overscan:i,count:n,lanes:o}),{key:"getVirtualIndexes",debug:()=>this.options.debug}),this.indexFromElement=(t)=>{let i=this.options.indexAttribute,n=t.getAttribute(i);if(!n)return console.warn(`Missing attribute name '${i}={index}' on measured element.`),-1;return parseInt(n,10)},this.shouldMeasureDuringScroll=(t)=>{var i;if(!os(this.scrollState))return!0;let n=this.scrollState.index??((i=this.getVirtualItemForOffset(this.scrollState.lastTargetOffset))==null?void 0:i.index);if(n!==void 0&&this.range){let r=Math.max(this.options.overscan,Math.ceil((this.range.endIndex-this.range.startIndex)/2)),s=Math.max(0,n-r),o=Math.min(this.options.count-1,n+r);return t>=s&&t<=o}return!0},this.dropDisconnected=()=>{this.elementsCache.forEach((t,i)=>{if(!t.isConnected)this.observer.unobserve(t),this.elementsCache.delete(i)})},this.measureElement=(t)=>{if(!t){if(this.dropDisconnected(),!this._dropQueued)this._dropQueued=!0,queueMicrotask(()=>{this._dropQueued=!1,this.dropDisconnected()});return}if(!t.isConnected&&!t.getAttribute(this.options.indexAttribute)){let s=this.observer.isDelivering();queueMicrotask(()=>{if(!t.getAttribute(this.options.indexAttribute))this.indexFromElement(t);else if(s)this.observer.asDelivery(()=>this.measureElement(t));else this.measureElement(t)});return}let i=this.indexFromElement(t);if(!this.isIndexInRange(i))return;let n=this.options.getItemKey(i),r=this.elementsCache.get(n);if(r!==t){if(r)this.observer.unobserve(r);let s=this.elementKeys.get(t);if(s!==void 0&&this.elementsCache.get(s)===t)this.elementsCache.delete(s),this.observer.unobserve(t);if(this.observer.observe(t),this.elementsCache.set(n,t),this.elementKeys.set(t,n),s!==void 0)this._remountedNodes.delete(t);else if(r===void 0&&this.itemSizeCache.has(n))this._remountedNodes.add(t)}if(t.isConnected&&(!this.isScrolling||this.scrollState)&&this.shouldMeasureDuringScroll(i))this.resizeItem(i,this.options.measureElement(t,void 0,this))},this.onlyPendingResizesSinceBuild=()=>this.itemSizeCacheVersion===this.builtItemSizeCacheVersion+this.pendingResizes.length,this.canShiftFromPendingResizes=()=>this.options.lanes===1&&this._singleLaneMeasurements!==null&&this.shouldAdjustScrollPositionOnItemSizeChange===void 0&&!this.lanesChangedFlag&&!this.lanesSettling&&this.getMeasurementOptions()===this.builtMeasurementOptions&&this.onlyPendingResizesSinceBuild(),this.resizeItem=(t,i)=>{var n,r,s;if(!this.isIndexInRange(t))return;if(this.getMeasurementOptions()!==this.builtMeasurementOptions||!this.onlyPendingResizesSinceBuild())this.getMeasurements();let o=0;if((n=this._resizeBatch)==null?void 0:n.sync)if(this.canShiftFromPendingResizes()){for(let f of this.pendingResizes)if(f.index<t)o+=f.delta}else this.getMeasurements();let a,l,c,h=(r=this._singleLaneMeasurements)==null?void 0:r.flat;if(this.options.lanes===1&&h!=null)c=this.options.getItemKey(t),l=h[t*2]+o,a=h[t*2+1];else{let f=this.measurementsCache[t];if(!f)return;c=f.key,l=f.start,a=f.size}let d=this.itemSizeCache.get(c)??a,u=i-d;if(u!==0){let f=this.options.anchorTo==="end"&&!os(this.scrollState)&&this.getVirtualDistanceFromEnd()<=this.options.scrollEndThreshold,m=f?this._getLayoutTotalSize():0,b=this.getScrollOffset(),y=this._measuringRemount||!this.itemSizeCache.has(c)?l<b:l+d<=b&&this.scrollDirection!=="backward",x=!os(this.scrollState)&&(this.shouldAdjustScrollPositionOnItemSizeChange!==void 0?this.shouldAdjustScrollPositionOnItemSizeChange(this.measurementsCache[t]??{index:t,key:c,start:l,size:a,end:l+a,lane:0},u,this):y);if(this.pendingMin===null||t<this.pendingMin)this.pendingMin=t;this.itemSizeCache.set(c,i),this.itemSizeCacheVersion++,this.pendingResizes.push({index:t,delta:u});let S=!1;if(!this._awaitingCommandReadBack()){if(f)S=this.applyScrollAdjustment(this._getLayoutTotalSize()-m);else if(x)S=this.applyScrollAdjustment(u)}if(this._resizeBatch){this._resizeBatch.notify=!0,(s=this._resizeBatch).sync||(s.sync=S);return}this.notify(S),this._noteClampMax(),this._flushHoldIfReady(!0),this._retryClampedAdjustment()}else if(!this.options.useCachedMeasurements){if(!this.itemSizeCache.has(c))this.itemSizeCache.set(c,i);if(this.options.lanes>1&&!this.laneAssignments.has(t)){let f=this.getMeasurements()[t];if(f)this.laneAssignments.set(t,f.lane)}}},this.getVirtualItems=Zi(()=>[this.getVirtualIndexes(),this.getMeasurements(),this._holdOffset],(t,i,n)=>{let r=[];for(let s=0,o=t.length;s<o;s++){let a=t[s],l=i[a];r.push(n===0?l:{...l,start:l.start-n,end:l.end-n})}return r},{key:"getVirtualItems",debug:()=>this.options.debug}),this.getVirtualItemForOffset=(t)=>{var i;let n=this.getMeasurements();if(n.length===0)return;let r=(i=this._singleLaneMeasurements)==null?void 0:i.flat,s=this.options.lanes===1&&r!=null,o=Dw(0,n.length-1,s?(a)=>r[a*2]:(a)=>yh(n[a]).start,t);return yh(n[o])},this._noteClampMax=()=>{if(!this._awaitingCommandReadBack())return;let t=this._elementMaxScrollOffset();if(t===null)return;let i=this.pendingWrite,n=Math.max(t,0)+this._holdOffset;if(n>=i.target)return;let r=i.lowMaxes??(i.lowMaxes=[]);if(r[r.length-1]!==n)r.push(n)},this.getMaxScrollOffset=()=>(this._elementMaxScrollOffset()??0)+this._holdOffset,this._toLayoutOffset=(t)=>{var i;let n=t+this._holdOffset;if(((i=this.pendingScrollAnchor)==null?void 0:i.kind)==="anchor")n+=this.pendingScrollAnchor.delta;return n},this._readTrailing=(t)=>{if(t===null)return;let i=t+this.getSize()-this._drawnListEnd;this._trailing=i>0?i:0},this._elementMaxScrollOffset=()=>{let t=this.scrollElement;if(t===null)return null;if("scrollHeight"in t)return this.options.horizontal?t.scrollWidth-t.clientWidth:t.scrollHeight-t.clientHeight;if("document"in t){let i=t.document.documentElement;return this.options.horizontal?i.scrollWidth-t.innerWidth:i.scrollHeight-t.innerHeight}return null},this._momentumStop=null,this._stopMomentum=(t)=>{let i=this.scrollElement,n=this.targetWindow;if(i===null||n===null)return;let r="document"in i?i.document.scrollingElement:i;if(!(r==null?void 0:r.style))return;if(this._momentumStop){this._momentumStop.done=t;return}let{style:s}=r,o=this.options.horizontal?"overflow-x":"overflow-y",a=s.getPropertyValue(o),l=s.getPropertyPriority(o),c=()=>this.options.horizontal?r.clientHeight:r.clientWidth,h=c();if(s.setProperty(o,"hidden","important"),c()!==h){s.setProperty(o,a,l);return}let d={restore:()=>{if(s.getPropertyValue(o)!=="hidden"||s.getPropertyPriority(o)!=="important")return!1;return s.setProperty(o,a,l),!0},done:t};this._momentumStop=d,n.requestAnimationFrame(()=>n.requestAnimationFrame(()=>{if(this._momentumStop!==d)return;if(this._momentumStop=null,d.restore())d.done()}))},this._isUnscrollable=()=>{if(this._getLayoutTotalSize()+this.options.scrollMargin-this.getSize()>0)return!1;if(this._drawnListEnd!==Math.max(this._getLayoutTotalSize()-this._holdOffset,0)+this.options.scrollMargin)return!1;let i=this._elementMaxScrollOffset();return i!==null&&i<=0.5},this._clampedBy=(t)=>{let i=this._elementMaxScrollOffset();if(i===null)return null;let n=i+this._holdOffset;return t>n+0.5?{target:t,maxAtWrite:n}:null},this.getVirtualDistanceFromEnd=()=>Math.max(this._getLayoutTotalSize()+this.options.scrollMargin-this.getSize()-this.getScrollOffset(),0),this.getDistanceFromEnd=()=>Math.max(this.getMaxScrollOffset()-this.getScrollOffset(),0),this.isAtEnd=(t=this.options.scrollEndThreshold)=>this.getDistanceFromEnd()<=t,this.getOffsetForAlignment=(t,i,n=0)=>{if(!this.scrollElement)return 0;let r=this.getSize(),s=this.getScrollOffset();if(i==="auto")i=t>=s+r?"end":"start";if(i==="center")t+=(n-r)/2;else if(i==="end")t-=r;let o=this.getMaxScrollOffset();return Math.max(Math.min(o,t),0)},this.getOffsetForIndex=(t,i="auto")=>{t=Math.max(0,Math.min(t,this.options.count-1));let n=this.getSize(),r=this.getScrollOffset(),s=this.getMeasurements()[t];if(!s)return;if(i==="auto"){let a=r+this.options.scrollPaddingStart,l=r+n-this.options.scrollPaddingEnd,c=n>0&&s.size>l-a;if(c&&s.start<=a&&s.end>=l)return[r,i];else if(s.end>=l)i=c?"start":"end";else if(s.start<=a)i="start";else return[r,i]}if(i==="end"&&t===this.options.count-1){let a=this.getMaxScrollOffset(),{lanes:l,paddingEnd:c,scrollMargin:h,scrollPaddingStart:d,scrollPaddingEnd:u}=this.options,f=a-c+u;if(l>1&&Math.min(f,a)+d>s.start){let m=this._getLayoutTotalSize()+h-c;f=Math.max(f-(m-s.end),s.end+u-this.getSize())}return[Math.max(Math.min(f,a),0),i]}let o=i==="end"?s.end+this.options.scrollPaddingEnd:s.start-this.options.scrollPaddingStart;return[this.getOffsetForAlignment(o,i,s.size),i]},this.scrollToOffset=(t,{align:i="start",behavior:n="auto",onSettled:r}={})=>{this._startScroll({index:null,align:i},this.getOffsetForAlignment(t,i),n,"absolute",r)},this.scrollToIndex=(t,{align:i="auto",behavior:n="auto",onSettled:r}={})=>{t=Math.max(0,Math.min(t,this.options.count-1));let s=this.getOffsetForIndex(t,i);if(!s){if(r)queueMicrotask(()=>r(!1));return}let[o,a]=s;this._startScroll({index:t,align:a},o,n,"absolute",r)},this.scrollBy=(t,{behavior:i="auto",onSettled:n}={})=>{let r=this.getOffsetForAlignment((this.getCommandWrittenOffset()??this.getScrollOffset())+t,"start");this._startScroll({index:null,align:"start"},r,i,"relative",n)},this.scrollToEnd=({behavior:t="auto",onSettled:i}={})=>{if(this.options.count>0){this._startScroll({index:this.options.count-1,align:"end",toEnd:!0},Math.max(this.getMaxScrollOffset(),0),t,"absolute",i);return}this._startScroll({index:null,align:"start",toEnd:!0},this.getOffsetForAlignment(Math.max(this.getTotalSize()-this.getSize(),0),"start"),t,"absolute",i)},this.cancelScroll=()=>{if(this.rafId!=null&&this.targetWindow)this.targetWindow.cancelAnimationFrame(this.rafId),this.rafId=null;this.scrollState=null},this.getTotalSize=()=>{let t=Math.max(this._getLayoutTotalSize()-this._holdOffset,0);return this._drawnListEnd=t+this.options.scrollMargin,t},this._getLayoutTotalSize=()=>{var t,i;let n=this.getMeasurements(),r;if(n.length===0)r=this.options.scrollMargin+this.options.paddingStart;else if(this.options.lanes===1){let s=n.length-1,o=(t=this._singleLaneMeasurements)==null?void 0:t.flat;if(o!=null)r=o[s*2]+o[s*2+1];else r=((i=n[s])==null?void 0:i.end)??0}else{let s=Array(this.options.lanes).fill(null),o=n.length-1;while(o>=0&&s.some((a)=>a===null)){let a=n[o];if(s[a.lane]===null)s[a.lane]=a.end;o--}r=Math.max(...s.filter((a)=>a!==null))}return Math.max(r-this.options.scrollMargin+this.options.paddingEnd,0)},this.takeSnapshot=()=>{let t=[];if(this.itemSizeCache.size===0)return t;let i=this.getMeasurements();for(let n of i)if(n&&this.itemSizeCache.has(n.key))t.push({index:n.index,key:n.key,start:n.start,size:n.size,end:n.end,lane:n.lane});return t},this._scrollToOffset=(t,{adjustments:i,behavior:n}={})=>{let r={target:t+(i??0),smooth:n==="smooth"};return this.pendingWrite=r,this.options.scrollToFn(t-this._holdOffset,{behavior:n,adjustments:i},this),r},this.getCommandWrittenOffset=()=>this.scrollState!==null&&this.pendingWrite!==null&&!this.pendingWrite.smooth?this.pendingWrite.target:null,this._awaitingCommandReadBack=()=>{let t=this.getCommandWrittenOffset();return!(ss()&&this._iosGesture.dragging())&&t!==null&&!Ut(t,this.getScrollOffset())},this._followOffsetTarget=(t)=>{if(this.scrollState!==null&&this.scrollState.index==null)this.scrollState.lastTargetOffset+=t},this._landedBeforeAnchor=(t,i)=>t.phase!=="queued"&&(t.stableFrames>0||Ut(this.getScrollOffset()-i,t.lastTargetOffset)),this._followAnchor=(t)=>{this._followOffsetTarget(t);let i=this.scrollState;if((i==null?void 0:i.index)!=null&&!i.toEnd&&this._landedBeforeAnchor(i,t))i.reached=!0,this.scrollState=null},this.measure=()=>{this.pendingMin=null,this.itemSizeCache.clear(),this.laneAssignments.clear(),this.itemSizeCacheVersion++,this.notify(!1)},this.setOptions(e)}get scrollState(){return this._scrollState}set scrollState(e){let t=this._scrollState;if(this._scrollState=e,t!==null&&t!==e&&t.onSettled){let{onSettled:i,reached:n=!1}=t;queueMicrotask(()=>i(n))}}get scrollAdjustments(){return 0}applyScrollAdjustment(e,t){if(e===0)return!1;if(this.options.debug)console.info("correction",e);if(this._followOffsetTarget(e),!this._canWriteScroll()){if(this._holdOffset+=e,this.scrollOffset!==null)this.scrollOffset+=e;return!0}else{let i=this.getScrollOffset();this._clampedAdjustment=this._clampedBy(i+e);let n=this._scrollToOffset(i,{adjustments:e,behavior:t});if(n.target<0)n.target=0;let r=this.scrollState;if(r!==null&&r.index==null&&r.lastTargetOffset<0)r.lastTargetOffset=0;if(this.scrollOffset!==null){if(this.pendingWrite===n)this.scrollOffset+=e;if(this.scrollOffset<0)this.scrollOffset=0}return!0}}scheduleScrollReconcile(){if(!this.targetWindow){this.scrollState=null;return}if(this.rafId!=null)return;this.rafId=this.targetWindow.requestAnimationFrame(()=>{this.rafId=null,this.reconcileScroll()})}getScrollStateTarget(e){let t=e.index==null?void 0:e.toEnd?[Math.max(this.getMaxScrollOffset(),0)]:this.getOffsetForIndex(e.index,e.align);return t?t[0]:e.lastTargetOffset}reconcileScroll(){if(!this.scrollState)return;if(!this.scrollElement)return;let t=5000;if(this.now()-this.scrollState.startedAt>t){this.scrollState=null;return}if(this.scrollState.phase==="queued"){this.scheduleScrollReconcile();return}if(this.scrollState.toEnd&&this.scrollState.index==null&&this.options.count>0)this.scrollState.index=this.options.count-1,this.scrollState.align="end";this.getMeasurements();let i=this.getScrollStateTarget(this.scrollState),n=this.scrollState.index==null?1:this.options.useAnimationFrameWithResizeObserver?3:2,r=i!==this.scrollState.lastTargetOffset;if(!r&&Ut(i,this.getScrollOffset())){if(this.scrollState.phase==="smooth")this.scrollState.phase="smoothLanded";else if(this.scrollState.phase==="smoothFinishing")this.scrollState.phase="instant";if(this.scrollState.stableFrames++,this.scrollState.stableFrames>=n){let s=this.scrollState;if(s.reached=!0,this.getScrollOffset()!==i)this._scrollToOffset(i,{behavior:"auto"});if(this.scrollState===s)this.scrollState=null;return}}else if(this.scrollState.stableFrames=0,r){let s=this.getSize()||600,o=Math.abs(i-this.getScrollOffset()),a=os(this.scrollState)&&o>s;if(this.scrollState.lastTargetOffset=i,a)this.scrollState.phase="smooth";else if(this.scrollState.phase==="smooth")this.scrollState.phase="smoothFinishing";else if(this.scrollState.phase==="smoothLanded")this.scrollState.phase="instant";this._scrollToOffset(i,{behavior:a?"smooth":"auto"})}this.scheduleScrollReconcile()}_startScroll(e,t,i,n,r){if(this._wheelTimer!==null&&this.targetWindow)this.targetWindow.clearTimeout(this._wheelTimer),this._wheelTimer=null,this.scrollState=null,this._flushHoldIfReady(!0);this.pendingScrollAnchor=null,this._clampedAdjustment=null;let s=this._iosGesture.tail();if(n==="absolute"&&s!==null){if(s==="fling"&&Tw()){this._stopMomentum(()=>{let o=this.scrollState;if((o==null?void 0:o.phase)!=="queued"||this._iosGesture.tail()!=="fling"||this._reportedOverscroll)return;this._iosGesture.end(),this._flushHoldIfReady(!0),this._writeAwaitingCommand()}),this.scrollState={...e,startedAt:this.now(),lastTargetOffset:t,stableFrames:0,phase:"queued",behavior:i,samples:[],onSettled:r},this.scheduleScrollReconcile();return}this._iosGesture.end()}if(t<this._holdOffset&&this._canWriteScroll())this.scrollState=null,this._flushHoldIfReady(!0),this._clampedAdjustment=null,t=Math.min(t,Math.max(this.getMaxScrollOffset(),0));this.scrollState={...e,startedAt:this.now(),lastTargetOffset:t,stableFrames:0,behavior:i,phase:Fw(i,e.index!=null&&Ut(t,this.getScrollOffset())),onSettled:r},this._scrollToOffset(t,{behavior:i}),this.scheduleScrollReconcile()}}var Dw=(e,t,i,n)=>{while(e<=t){let r=(e+t)/2|0,s=i(r);if(s<n)e=r+1;else if(s>n)t=r-1;else return r}if(e>0)return e-1;else return 0};function dC(e,t,i){let n=0;while(n<=t){let r=(n+t)/2|0,s=e[r*2];if(s<i)n=r+1;else if(s>i)t=r-1;else return r}return n>0?n-1:0}function uC(e,t,i,n,r){let s=e.length-1;if(e.length<=n)return{startIndex:0,endIndex:s};if(n===1&&r!==null){let c=dC(r,s,i),h=c,d=i+t;while(h<s&&r[h*2]+r[h*2+1]<d)h++;return{startIndex:c,endIndex:h}}let a=Dw(0,s,(c)=>e[c].start,i),l=a;if(n===1)while(l<s&&e[l].end<i+t)l++;else if(n>1){let c=Array(n).fill(0);while(l<s&&c.some((d)=>d<i+t)){let d=e[l];c[d.lane]=d.end,l++}let h=Array(n).fill(i+t);while(a>=0&&h.some((d)=>d>=i)){let d=e[a];h[d.lane]=d.start,a--}a=Math.max(0,a-a%n),l=Math.min(s,l+(n-1-l%n))}return{startIndex:a,endIndex:l}}var Pw=(e)=>e instanceof Object&&!Array.isArray(e),Qn=(e)=>Object(e)instanceof String,Uo=(e)=>Array.isArray(e)?e.filter(Qn):void 0,fC=(e)=>Object(e)instanceof Number&&Number.isFinite(e),Bw=(e)=>Pw(e)?Object.fromEntries(Object.entries(e).flatMap(([t,i])=>fC(i)&&i>0?[[t,i]]:[])):void 0,as=(e)=>{let t=He().get(e);return Pw(t)?t:void 0},Yo=(e,t)=>{He().set(e,{...as(e),...t})};var pC="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";class Lh extends F{static properties={label:{},groupsCollapsed:{type:"boolean",attribute:"groups-collapsed"},toggledGroups:{type:"json",attribute:"toggled-groups"},contained:{type:"boolean",reflect:!0},storageKey:{attribute:"storage-key"},estimate:{type:"number"},emptyLabel:{attribute:"empty-label"},items:{attribute:!1},draw:{attribute:!1},keyOf:{attribute:!1},groupOf:{attribute:!1},groupLabel:{attribute:!1}};static styles=[_,O`
      :host {
        display: block;
        min-width: 0;
      }

      :host([contained]) .scroller {
        max-height: var(--gw-list-max-height, 70vh);
        overflow-y: auto;
      }

      .scroller:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
        border-radius: var(--gw-radius-control);
      }

      .item {
        padding-block-end: var(--gw-list-gap, var(--gw-space-2));
      }

      /* A group's heading sits flat on the page's own surface, under the
         items raised on it */
      .group {
        padding-block: var(--gw-space-3) var(--gw-space-2);
      }

      .group-toggle {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        width: 100%;
        padding: var(--gw-space-1) var(--gw-space-2);
        font: inherit;
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1.35em;
      }

      .group-toggle gw-chip {
        --gw-chip-scale: var(--gw-list-count-scale, 0.8);
      }

      .group-toggle:hover {
        color: var(--gw-color-text-primary);
        background: var(--gw-color-fill-neutral-hovered);
      }

      .group-toggle:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .group-toggle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .group-toggle .icon {
        color: var(--gw-color-accent);
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .group-toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      .none {
        padding: var(--gw-space-8) var(--gw-space-4);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;constructor(){super();this.#e=p("div",{role:"list",part:"list"});this.#t=p("div",{class:"none",part:"none",hidden:!0});this.#i=p("div",{class:"scroller"},this.#e,this.#t);this.#n=p("div",{"aria-hidden":"true"});this.#s=p("div",{"aria-hidden":"true"});this.#o=[];this.#r=new Map;this.#l=new Map;this.#a=0;this.#c=0;this.#h=()=>{if(this.#c!==0)return;this.#c=requestAnimationFrame(()=>{this.#c=0,this.requestUpdate("window")})};this.#d=new Ji({count:0,getScrollElement:()=>window,estimateSize:()=>this.estimate,overscan:6,observeElementRect:Wo,observeElementOffset:jo,scrollToFn:$o,initialOffset:()=>window.scrollY,onChange:()=>this.#h()});this.#u=new Ji({count:0,getScrollElement:()=>this.#i,estimateSize:()=>this.estimate,overscan:6,observeElementRect:qo,observeElementOffset:Go,scrollToFn:Ko,initialOffset:()=>this.#i.scrollTop,onChange:()=>this.#h()});this.#p=()=>{};this.label="",this.groupsCollapsed=!1,this.toggledGroups=[],this.contained=!1,this.storageKey="",this.estimate=56,this.emptyLabel="Nothing to show",this.items=[],this.draw=void 0,this.keyOf=void 0,this.groupOf=void 0,this.groupLabel=void 0}connectedCallback(){super.connectedCallback(),this.#g()}disconnectedCallback(){cancelAnimationFrame(this.#c),this.#c=0,this.#m(),super.disconnectedCallback()}#g(){if(this.#f===this.contained)return;if(this.#m(),this.contained)this.#p=this.#u._didMount(),this.#u._willUpdate();else this.#p=this.#d._didMount(),this.#d._willUpdate();this.#f=this.contained}#m(){this.#p(),this.#p=()=>{},this.#f=void 0}#b(e,t){return this.keyOf===void 0?String(t):this.keyOf(e)}#w(){let{groupOf:e}=this,t=this.items.map((n,r)=>({kind:"item",key:this.#b(n,r),item:n}));if(e===void 0){this.#o=t;return}let i=new Map;for(let n of t){if(n.kind!=="item")continue;let r=e(n.item),s=i.get(r)??[];s.push(n),i.set(r,s)}this.#o=[...i].flatMap(([n,r])=>{let s=this.toggledGroups.includes(n)===this.groupsCollapsed,o={kind:"group",key:`group:${n}`,value:n,label:this.groupLabel?.(n)??n,count:r.length,expanded:s};return s?[o,...r]:[o]})}#y(e){if(this.toggledGroups=this.toggledGroups.includes(e)?this.toggledGroups.filter((t)=>t!==e):[...this.toggledGroups,e],this.storageKey!=="")Yo(this.storageKey,{toggledGroups:this.toggledGroups});this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#x(e){let t=this.#r.get(e.key),i=t??p("div",{class:"group",part:"group",role:"listitem"},p("button",{type:"button",class:"group-toggle"},Q(pC),p("span"),p("gw-chip",{part:"group-count"})));if(t===void 0)i.querySelector("button")?.addEventListener("click",()=>this.#y(e.value)),this.#r.set(e.key,i);let n=i.querySelector("button");E(n??i,"aria-expanded",String(e.expanded));let r=i.querySelector("span");if(r!==null&&r.textContent!==e.label)r.textContent=e.label;let s=i.querySelector("gw-chip"),o=String(e.count);if(s!==null&&s.textContent!==o)s.textContent=o;return i}#v(e){let t=`item-${e.key}`,i=this.#r.get(e.key)??p("div",{class:"item",part:"item",role:"listitem"},p("slot",{name:t}));this.#r.set(e.key,i);let n=this.#l.get(e.key)??{target:p("div",{slot:t}),item:void 0,draw:void 0};if(this.#l.set(e.key,n),n.target.parentNode!==this)this.append(n.target);if(this.draw!==void 0&&(n.item!==e.item||n.draw!==this.draw))n.item=e.item,n.draw=this.draw,this.draw(e.item,n.target);return i}#k(){let e=new Set(this.#o.map((i)=>i.key)),t=new Set(this.items.map((i,n)=>this.#b(i,n)));for(let i of this.#r.keys())if(!e.has(i))this.#r.delete(i);for(let[i,n]of this.#l)if(!t.has(i))n.target.remove(),this.#l.delete(i)}#C(){let e=this.#e.getBoundingClientRect().top;return this.contained?e-this.#i.getBoundingClientRect().top+this.#i.scrollTop:e+window.scrollY}#S(){if(this.contained)this.#T(this.#u);else this.#T(this.#d)}#T(e){e.setOptions({...e.options,count:this.#o.length,getItemKey:(d)=>this.#o[d]?.key??d,scrollMargin:this.#C()});let t=e.getVirtualItems(),i=e.options.scrollMargin,n=t[0]?.start??i,r=t.at(-1)?.end??n,s=new Set,o=t.flatMap((d)=>{let u=this.#o[d.index];if(u===void 0)return[];s.add(u.key);let f=u.kind==="group"?this.#x(u):this.#v(u);return f.dataset.index=String(d.index),[f]});for(let[d,u]of this.#l)if(!s.has(d)&&u.target.parentNode===this)u.target.remove();this.#n.style.height=`${Math.max(0,n-i)}px`,this.#s.style.height=`${Math.max(0,e.getTotalSize()-(r-i))}px`;let a=[this.#n,...o,this.#s],l=new Set(a),c=[...this.#e.children].filter((d)=>!l.has(d));for(let d of c)d.remove();let h=this.#e.firstElementChild;for(let d of a)if(h===d)h=d.nextElementSibling;else this.#e.insertBefore(d,h);cancelAnimationFrame(this.#a),this.#a=requestAnimationFrame(()=>{for(let d of o)if(d.isConnected)e.measureElement(d)}),e._willUpdate()}update(e){let t=e.has("items")||e.has("toggledGroups")?Lt(this.#e,{key:(n)=>n.hasAttribute("data-index")?n:void 0}):void 0,i=["items","keyOf","groupOf","groupLabel","groupsCollapsed","toggledGroups"];if(e.has("groupsCollapsed")&&!e.has("toggledGroups"))this.toggledGroups=[];if(e.has("storageKey")&&this.storageKey!=="")this.toggledGroups=Uo(as(this.storageKey)?.toggledGroups)??this.toggledGroups;if(e.has("contained")&&this.isConnected)this.#g();if(i.some((n)=>e.has(n)))this.#w(),this.#k();E(this.#e,"aria-label",this.label||null),E(this.#i,"tabindex",this.contained?0:null),this.#t.hidden=this.items.length>0,this.#t.textContent=this.emptyLabel,this.#S(),t?.()}create(e){e.append(this.#i)}}Lh.define("gw-list");var Hw=document.createElement("i");function Qo(e){let t="&"+e+";";Hw.innerHTML=t;let i=Hw.textContent;if(i.charCodeAt(i.length-1)===59&&e!=="semi")return!1;return i===t?!1:i}class Nw extends Error{name="Assertion";code="ERR_ASSERTION";constructor(e,t,i,n,r){super(e);if(Error.captureStackTrace)Error.captureStackTrace(this,this.constructor);this.actual=t,this.expected=i,this.generated=r,this.operator=n}}function M(e,t){gC(Boolean(e),!1,!0,"ok","Expected value to be truthy",t)}function gC(e,t,i,n,r,s){if(!e)throw s instanceof Error?s:new Nw(s||r,t,i,n,!s)}var g={carriageReturn:-5,lineFeed:-4,carriageReturnLineFeed:-3,horizontalTab:-2,virtualSpace:-1,eof:null,nul:0,soh:1,stx:2,etx:3,eot:4,enq:5,ack:6,bel:7,bs:8,ht:9,lf:10,vt:11,ff:12,cr:13,so:14,si:15,dle:16,dc1:17,dc2:18,dc3:19,dc4:20,nak:21,syn:22,etb:23,can:24,em:25,sub:26,esc:27,fs:28,gs:29,rs:30,us:31,space:32,exclamationMark:33,quotationMark:34,numberSign:35,dollarSign:36,percentSign:37,ampersand:38,apostrophe:39,leftParenthesis:40,rightParenthesis:41,asterisk:42,plusSign:43,comma:44,dash:45,dot:46,slash:47,digit0:48,digit1:49,digit2:50,digit3:51,digit4:52,digit5:53,digit6:54,digit7:55,digit8:56,digit9:57,colon:58,semicolon:59,lessThan:60,equalsTo:61,greaterThan:62,questionMark:63,atSign:64,uppercaseA:65,uppercaseB:66,uppercaseC:67,uppercaseD:68,uppercaseE:69,uppercaseF:70,uppercaseG:71,uppercaseH:72,uppercaseI:73,uppercaseJ:74,uppercaseK:75,uppercaseL:76,uppercaseM:77,uppercaseN:78,uppercaseO:79,uppercaseP:80,uppercaseQ:81,uppercaseR:82,uppercaseS:83,uppercaseT:84,uppercaseU:85,uppercaseV:86,uppercaseW:87,uppercaseX:88,uppercaseY:89,uppercaseZ:90,leftSquareBracket:91,backslash:92,rightSquareBracket:93,caret:94,underscore:95,graveAccent:96,lowercaseA:97,lowercaseB:98,lowercaseC:99,lowercaseD:100,lowercaseE:101,lowercaseF:102,lowercaseG:103,lowercaseH:104,lowercaseI:105,lowercaseJ:106,lowercaseK:107,lowercaseL:108,lowercaseM:109,lowercaseN:110,lowercaseO:111,lowercaseP:112,lowercaseQ:113,lowercaseR:114,lowercaseS:115,lowercaseT:116,lowercaseU:117,lowercaseV:118,lowercaseW:119,lowercaseX:120,lowercaseY:121,lowercaseZ:122,leftCurlyBrace:123,verticalBar:124,rightCurlyBrace:125,tilde:126,del:127,byteOrderMarker:65279,replacementCharacter:65533};var P={attentionSideAfter:2,attentionSideBefore:1,atxHeadingOpeningFenceSizeMax:6,autolinkDomainSizeMax:63,autolinkSchemeSizeMax:32,cdataOpeningString:"CDATA[",characterGroupPunctuation:2,characterGroupWhitespace:1,characterReferenceDecimalSizeMax:7,characterReferenceHexadecimalSizeMax:6,characterReferenceNamedSizeMax:31,codeFencedSequenceSizeMin:3,contentTypeContent:"content",contentTypeDocument:"document",contentTypeFlow:"flow",contentTypeString:"string",contentTypeText:"text",hardBreakPrefixSizeMin:2,htmlBasic:6,htmlCdata:5,htmlComment:2,htmlComplete:7,htmlDeclaration:4,htmlInstruction:3,htmlRawSizeMax:8,htmlRaw:1,linkResourceDestinationBalanceMax:32,linkReferenceSizeMax:999,listItemValueSizeMax:10,numericBaseDecimal:10,numericBaseHexadecimal:16,tabSize:4,thematicBreakMarkerCountMin:3,v8MaxSafeChunkSize:1e4};var w={data:"data",whitespace:"whitespace",lineEnding:"lineEnding",lineEndingBlank:"lineEndingBlank",linePrefix:"linePrefix",lineSuffix:"lineSuffix",atxHeading:"atxHeading",atxHeadingSequence:"atxHeadingSequence",atxHeadingText:"atxHeadingText",autolink:"autolink",autolinkEmail:"autolinkEmail",autolinkMarker:"autolinkMarker",autolinkProtocol:"autolinkProtocol",characterEscape:"characterEscape",characterEscapeValue:"characterEscapeValue",characterReference:"characterReference",characterReferenceMarker:"characterReferenceMarker",characterReferenceMarkerNumeric:"characterReferenceMarkerNumeric",characterReferenceMarkerHexadecimal:"characterReferenceMarkerHexadecimal",characterReferenceValue:"characterReferenceValue",codeFenced:"codeFenced",codeFencedFence:"codeFencedFence",codeFencedFenceSequence:"codeFencedFenceSequence",codeFencedFenceInfo:"codeFencedFenceInfo",codeFencedFenceMeta:"codeFencedFenceMeta",codeFlowValue:"codeFlowValue",codeIndented:"codeIndented",codeText:"codeText",codeTextData:"codeTextData",codeTextPadding:"codeTextPadding",codeTextSequence:"codeTextSequence",content:"content",definition:"definition",definitionDestination:"definitionDestination",definitionDestinationLiteral:"definitionDestinationLiteral",definitionDestinationLiteralMarker:"definitionDestinationLiteralMarker",definitionDestinationRaw:"definitionDestinationRaw",definitionDestinationString:"definitionDestinationString",definitionLabel:"definitionLabel",definitionLabelMarker:"definitionLabelMarker",definitionLabelString:"definitionLabelString",definitionMarker:"definitionMarker",definitionTitle:"definitionTitle",definitionTitleMarker:"definitionTitleMarker",definitionTitleString:"definitionTitleString",emphasis:"emphasis",emphasisSequence:"emphasisSequence",emphasisText:"emphasisText",escapeMarker:"escapeMarker",hardBreakEscape:"hardBreakEscape",hardBreakTrailing:"hardBreakTrailing",htmlFlow:"htmlFlow",htmlFlowData:"htmlFlowData",htmlText:"htmlText",htmlTextData:"htmlTextData",image:"image",label:"label",labelText:"labelText",labelLink:"labelLink",labelImage:"labelImage",labelMarker:"labelMarker",labelImageMarker:"labelImageMarker",labelEnd:"labelEnd",link:"link",paragraph:"paragraph",reference:"reference",referenceMarker:"referenceMarker",referenceString:"referenceString",resource:"resource",resourceDestination:"resourceDestination",resourceDestinationLiteral:"resourceDestinationLiteral",resourceDestinationLiteralMarker:"resourceDestinationLiteralMarker",resourceDestinationRaw:"resourceDestinationRaw",resourceDestinationString:"resourceDestinationString",resourceMarker:"resourceMarker",resourceTitle:"resourceTitle",resourceTitleMarker:"resourceTitleMarker",resourceTitleString:"resourceTitleString",setextHeading:"setextHeading",setextHeadingText:"setextHeadingText",setextHeadingLine:"setextHeadingLine",setextHeadingLineSequence:"setextHeadingLineSequence",strong:"strong",strongSequence:"strongSequence",strongText:"strongText",thematicBreak:"thematicBreak",thematicBreakSequence:"thematicBreakSequence",blockQuote:"blockQuote",blockQuotePrefix:"blockQuotePrefix",blockQuoteMarker:"blockQuoteMarker",blockQuotePrefixWhitespace:"blockQuotePrefixWhitespace",listOrdered:"listOrdered",listUnordered:"listUnordered",listItemIndent:"listItemIndent",listItemMarker:"listItemMarker",listItemPrefix:"listItemPrefix",listItemPrefixWhitespace:"listItemPrefixWhitespace",listItemValue:"listItemValue",chunkDocument:"chunkDocument",chunkContent:"chunkContent",chunkFlow:"chunkFlow",chunkText:"chunkText",chunkString:"chunkString"};var Je={ht:"\t",lf:`
`,cr:"\r",space:" ",exclamationMark:"!",quotationMark:'"',numberSign:"#",dollarSign:"$",percentSign:"%",ampersand:"&",apostrophe:"'",leftParenthesis:"(",rightParenthesis:")",asterisk:"*",plusSign:"+",comma:",",dash:"-",dot:".",slash:"/",digit0:"0",digit1:"1",digit2:"2",digit3:"3",digit4:"4",digit5:"5",digit6:"6",digit7:"7",digit8:"8",digit9:"9",colon:":",semicolon:";",lessThan:"<",equalsTo:"=",greaterThan:">",questionMark:"?",atSign:"@",uppercaseA:"A",uppercaseB:"B",uppercaseC:"C",uppercaseD:"D",uppercaseE:"E",uppercaseF:"F",uppercaseG:"G",uppercaseH:"H",uppercaseI:"I",uppercaseJ:"J",uppercaseK:"K",uppercaseL:"L",uppercaseM:"M",uppercaseN:"N",uppercaseO:"O",uppercaseP:"P",uppercaseQ:"Q",uppercaseR:"R",uppercaseS:"S",uppercaseT:"T",uppercaseU:"U",uppercaseV:"V",uppercaseW:"W",uppercaseX:"X",uppercaseY:"Y",uppercaseZ:"Z",leftSquareBracket:"[",backslash:"\\",rightSquareBracket:"]",caret:"^",underscore:"_",graveAccent:"`",lowercaseA:"a",lowercaseB:"b",lowercaseC:"c",lowercaseD:"d",lowercaseE:"e",lowercaseF:"f",lowercaseG:"g",lowercaseH:"h",lowercaseI:"i",lowercaseJ:"j",lowercaseK:"k",lowercaseL:"l",lowercaseM:"m",lowercaseN:"n",lowercaseO:"o",lowercaseP:"p",lowercaseQ:"q",lowercaseR:"r",lowercaseS:"s",lowercaseT:"t",lowercaseU:"u",lowercaseV:"v",lowercaseW:"w",lowercaseX:"x",lowercaseY:"y",lowercaseZ:"z",leftCurlyBrace:"{",verticalBar:"|",rightCurlyBrace:"}",tilde:"~",replacementCharacter:"�"};function Ne(e,t,i,n){let r=e.length,s=0,o;if(t<0)t=-t>r?0:r+t;else t=t>r?r:t;if(i=i>0?i:0,n.length<P.v8MaxSafeChunkSize)o=Array.from(n),o.unshift(t,i),e.splice(...o);else{if(i)e.splice(t,i);while(s<n.length)o=n.slice(s,s+P.v8MaxSafeChunkSize),o.unshift(t,0),e.splice(...o),s+=P.v8MaxSafeChunkSize,t+=P.v8MaxSafeChunkSize}}function Oe(e,t){if(e.length>0)return Ne(e,e.length,0,t),e;return t}var Mh={}.hasOwnProperty;function Xo(e){let t={},i=-1;while(++i<e.length)mC(t,e[i]);return t}function mC(e,t){let i;for(i in t){let r=(Mh.call(e,i)?e[i]:void 0)||(e[i]={}),s=t[i],o;if(s)for(o in s){if(!Mh.call(r,o))r[o]=[];let a=s[o];wC(r[o],Array.isArray(a)?a:a?[a]:[])}}}function wC(e,t){let i=-1,n=[];while(++i<t.length)(t[i].add==="after"?e:n).push(t[i]);Ne(e,0,0,n)}function Zo(e){let t={},i=-1;while(++i<e.length)bC(t,e[i]);return t}function bC(e,t){let i;for(i in t){let r=(Mh.call(e,i)?e[i]:void 0)||(e[i]={}),s=t[i],o;if(s)for(o in s)r[o]=s[o]}}function Vw(e,t){let i=Number.parseInt(e,t);if(i<g.ht||i===g.vt||i>g.cr&&i<g.space||i>g.tilde&&i<160||i>55295&&i<57344||i>64975&&i<65008||(i&65535)===65535||(i&65535)===65534||i>1114111)return Je.replacementCharacter;return String.fromCodePoint(i)}var vC={'"':"quot","&":"amp","<":"lt",">":"gt"};function Jo(e){return e.replace(/["&<>]/g,t);function t(i){return"&"+vC[i]+";"}}function et(e){return e.replace(/[\t\n\r ]+/g,Je.space).replace(/^ | $/g,"").toLowerCase().toUpperCase()}var _e=_i(/[A-Za-z]/),Ae=_i(/[\dA-Za-z]/),qw=_i(/[#-'*+\--9=?A-Z^-~]/);function en(e){return e!==null&&(e<g.space||e===g.del)}var ls=_i(/\d/),Ww=_i(/[\dA-Fa-f]/),Gw=_i(/[!-/:-@[-`{-~]/);function q(e){return e!==null&&e<g.horizontalTab}function re(e){return e!==null&&(e<g.nul||e===g.space)}function ee(e){return e===g.horizontalTab||e===g.virtualSpace||e===g.space}var cs=_i(/\p{P}|\p{S}/u),Ii=_i(/\s/);function _i(e){return t;function t(i){return i!==null&&i>-1&&e.test(String.fromCharCode(i))}}function Yt(e,t){let i=Jo(yC(e||""));if(!t)return i;let n=i.indexOf(":"),r=i.indexOf("?"),s=i.indexOf("#"),o=i.indexOf("/");if(n<0||o>-1&&n>o||r>-1&&n>r||s>-1&&n>s||t.test(i.slice(0,n)))return i;return""}function yC(e){let t=[],i=-1,n=0,r=0;while(++i<e.length){let s=e.charCodeAt(i),o="";if(s===g.percentSign&&Ae(e.charCodeAt(i+1))&&Ae(e.charCodeAt(i+2)))r=2;else if(s<128){if(!/[!#$&-;=?-Z_a-z~]/.test(String.fromCharCode(s)))o=String.fromCharCode(s)}else if(s>55295&&s<57344){let a=e.charCodeAt(i+1);if(s<56320&&a>56319&&a<57344)o=String.fromCharCode(s,a),r=1;else o=Je.replacementCharacter}else o=String.fromCharCode(s);if(o)t.push(e.slice(n,i),encodeURIComponent(o)),n=i+r+1,o="";if(r)i+=r,r=0}return t.join("")+e.slice(n)}var jw={}.hasOwnProperty,$w=/^(https?|ircs?|mailto|xmpp)$/i,xC=/^https?$/i;function Kw(e){let t=e||{},i=!0,n={},r=[[]],s=[],o=[],l=Zo([{enter:{blockQuote:z,codeFenced:be,codeFencedFenceInfo:v,codeFencedFenceMeta:v,codeIndented:de,codeText:Oy,content:by,definition:uy,definitionDestinationString:py,definitionLabelString:v,definitionTitleString:v,emphasis:Ey,htmlFlow:Ay,htmlText:Su,image:ce,label:v,link:xe,listItemMarker:U,listItemValue:T,listOrdered:V,listUnordered:j,paragraph:ie,reference:v,resource:ar,resourceDestinationString:Jt,resourceTitleString:v,setextHeading:yy,strong:Ty},exit:{atxHeading:ky,atxHeadingSequence:vy,autolinkEmail:Py,autolinkProtocol:Dy,blockQuote:X,characterEscapeValue:lr,characterReferenceMarkerHexadecimal:Cu,characterReferenceMarkerNumeric:Cu,characterReferenceValue:zy,codeFenced:k,codeFencedFence:pe,codeFencedFenceInfo:C,codeFencedFenceMeta:A,codeFlowValue:My,codeIndented:k,codeText:Ry,codeTextData:lr,data:lr,definition:wy,definitionDestinationString:gy,definitionLabelString:fy,definitionTitleString:my,emphasis:Fy,hardBreakEscape:xu,hardBreakTrailing:xu,htmlFlow:ku,htmlFlowData:lr,htmlText:ku,htmlTextData:lr,image:ks,label:ct,labelText:tt,lineEnding:Ly,link:ks,listOrdered:B,listUnordered:D,paragraph:ye,reference:A,referenceString:Ce,resource:A,resourceDestinationString:un,resourceTitleString:fn,setextHeading:Cy,setextHeadingLineSequence:Sy,setextHeadingText:xy,strong:Iy,thematicBreak:_y}},...t.htmlExtensions||[]]),c={definitions:n,tightStack:o},h={buffer:v,encode:L,getData:b,lineEndingIfNeeded:R,options:t,raw:S,resume:y,setData:m,tag:x},d=t.defaultLineEnding;return u;function u(W){let te=-1,We=0,kt=[],Bt=[],ei=[];while(++te<W.length){if(!d&&(W[te][1].type===w.lineEnding||W[te][1].type===w.lineEndingBlank))d=W[te][2].sliceSerialize(W[te][1]);if(W[te][1].type===w.listOrdered||W[te][1].type===w.listUnordered)if(W[te][0]==="enter")kt.push(te);else f(W.slice(kt.pop(),te));if(W[te][1].type===w.definition)if(W[te][0]==="enter")ei=Oe(ei,W.slice(We,te)),We=te;else Bt=Oe(Bt,W.slice(We,te+1)),We=te+1}Bt=Oe(Bt,ei),Bt=Oe(Bt,W.slice(We)),te=-1;let Ht=Bt;if(l.enter.null)l.enter.null.call(h);while(++te<W.length){let Lu=l[Ht[te][0]],Mu=Ht[te][1].type,Au=Lu[Mu];if(jw.call(Lu,Mu)&&Au)Au.call({sliceSerialize:Ht[te][2].sliceSerialize,...h},Ht[te][1])}if(l.exit.null)l.exit.null.call(h);return r[0].join("")}function f(W){let te=W.length,We=0,kt=0,Bt=!1,ei;while(++We<te){let Ht=W[We];if(Ht[1]._container)if(ei=void 0,Ht[0]==="enter")kt++;else kt--;else switch(Ht[1].type){case w.listItemPrefix:{if(Ht[0]==="exit")ei=!0;break}case w.linePrefix:break;case w.lineEndingBlank:{if(Ht[0]==="enter"&&!kt)if(ei)ei=void 0;else Bt=!0;break}default:ei=void 0}}W[0][1]._loose=Bt}function m(W,te){c[W]=te}function b(W){return c[W]}function v(){r.push([])}function y(){let W=r.pop();return M(W!==void 0,"Cannot resume w/o buffer"),W.join("")}function x(W){if(!i)return;m("lastWasTag",!0),r[r.length-1].push(W)}function S(W){m("lastWasTag"),r[r.length-1].push(W)}function I(){S(d||`
`)}function R(){let W=r[r.length-1],te=W[W.length-1],We=te?te.charCodeAt(te.length-1):g.eof;if(We===g.lf||We===g.cr||We===g.eof)return;I()}function L(W){return b("ignoreEncode")?W:Jo(W)}function A(){y()}function V(W){o.push(!W._loose),R(),x("<ol"),m("expectFirstItem",!0)}function j(W){o.push(!W._loose),R(),x("<ul"),m("expectFirstItem",!0)}function T(W){if(b("expectFirstItem")){let te=Number.parseInt(this.sliceSerialize(W),P.numericBaseDecimal);if(te!==1)x(' start="'+L(String(te))+'"')}}function U(){if(b("expectFirstItem"))x(">");else H();R(),x("<li>"),m("expectFirstItem"),m("lastWasTag")}function B(){H(),o.pop(),I(),x("</ol>")}function D(){H(),o.pop(),I(),x("</ul>")}function H(){if(b("lastWasTag")&&!b("slurpAllLineEndings"))R();x("</li>"),m("slurpAllLineEndings")}function z(){o.push(!1),R(),x("<blockquote>")}function X(){o.pop(),R(),x("</blockquote>"),m("slurpAllLineEndings")}function ie(){if(!o[o.length-1])R(),x("<p>");m("slurpAllLineEndings")}function ye(){if(o[o.length-1])m("slurpAllLineEndings",!0);else x("</p>")}function be(){R(),x("<pre><code"),m("fencesCount",0)}function C(){let W=y();x(' class="language-'+W+'"')}function pe(){let W=b("fencesCount")||0;if(!W)x(">"),m("slurpOneLineEnding",!0);m("fencesCount",W+1)}function de(){R(),x("<pre><code>")}function k(){let W=b("fencesCount");if(W!==void 0&&W<2&&c.tightStack.length>0&&!b("lastWasTag"))I();if(b("flowCodeSeenData"))R();if(x("</code></pre>"),W!==void 0&&W<2)R();m("flowCodeSeenData"),m("fencesCount"),m("slurpOneLineEnding")}function ce(){s.push({image:!0}),i=void 0}function xe(){s.push({})}function tt(W){s[s.length-1].labelId=this.sliceSerialize(W)}function ct(){s[s.length-1].label=y()}function Ce(W){s[s.length-1].referenceId=this.sliceSerialize(W)}function ar(){v(),s[s.length-1].destination=""}function Jt(){v(),m("ignoreEncode",!0)}function un(){s[s.length-1].destination=y(),m("ignoreEncode")}function fn(){s[s.length-1].title=y()}function ks(){let W=s.length-1,te=s[W],We=te.referenceId||te.labelId;M(We!==void 0,"media should have `referenceId` or `labelId`"),M(te.label!==void 0,"media should have `label`");let kt=te.destination===void 0?n[et(We)]:te;i=!0;while(W--)if(s[W].image){i=void 0;break}if(te.image)x('<img src="'+Yt(kt.destination,t.allowDangerousProtocol?void 0:xC)+'" alt="'),S(te.label),x('"');else x('<a href="'+Yt(kt.destination,t.allowDangerousProtocol?void 0:$w)+'"');if(x(kt.title?' title="'+kt.title+'"':""),te.image)x(" />");else x(">"),S(te.label),x("</a>");s.pop()}function uy(){v(),s.push({})}function fy(W){y(),s[s.length-1].labelId=this.sliceSerialize(W)}function py(){v(),m("ignoreEncode",!0)}function gy(){s[s.length-1].destination=y(),m("ignoreEncode")}function my(){s[s.length-1].title=y()}function wy(){let W=s[s.length-1];M(W.labelId!==void 0,"media should have `labelId`");let te=et(W.labelId);if(y(),!jw.call(n,te))n[te]=s[s.length-1];s.pop()}function by(){m("slurpAllLineEndings",!0)}function vy(W){if(b("headingRank"))return;m("headingRank",this.sliceSerialize(W).length),R(),x("<h"+b("headingRank")+">")}function yy(){v(),m("slurpAllLineEndings")}function xy(){m("slurpAllLineEndings",!0)}function ky(){x("</h"+b("headingRank")+">"),m("headingRank")}function Sy(W){m("headingRank",this.sliceSerialize(W).charCodeAt(0)===g.equalsTo?1:2)}function Cy(){let W=y();R(),x("<h"+b("headingRank")+">"),S(W),x("</h"+b("headingRank")+">"),m("slurpAllLineEndings"),m("headingRank")}function lr(W){S(L(this.sliceSerialize(W)))}function Ly(W){if(b("slurpAllLineEndings"))return;if(b("slurpOneLineEnding")){m("slurpOneLineEnding");return}if(b("inCodeText")){S(" ");return}S(L(this.sliceSerialize(W)))}function My(W){S(L(this.sliceSerialize(W))),m("flowCodeSeenData",!0)}function xu(){x("<br />")}function Ay(){R(),Su()}function ku(){m("ignoreEncode")}function Su(){if(t.allowDangerousHtml)m("ignoreEncode",!0)}function Ey(){x("<em>")}function Ty(){x("<strong>")}function Oy(){m("inCodeText",!0),x("<code>")}function Ry(){m("inCodeText"),x("</code>")}function Fy(){x("</em>")}function Iy(){x("</strong>")}function _y(){R(),x("<hr />")}function Cu(W){m("characterReferenceType",W.type)}function zy(W){let te=this.sliceSerialize(W),We=b("characterReferenceType")?Vw(te,b("characterReferenceType")===w.characterReferenceMarkerNumeric?P.numericBaseDecimal:P.numericBaseHexadecimal):Qo(te);S(L(We)),m("characterReferenceType")}function Dy(W){let te=this.sliceSerialize(W);x('<a href="'+Yt(te,t.allowDangerousProtocol?void 0:$w)+'">'),S(L(te)),x("</a>")}function Py(W){let te=this.sliceSerialize(W);x('<a href="'+Yt("mailto:"+te)+'">'),S(L(te)),x("</a>")}}function ne(e,t,i,n){let r=n?n-1:1/0,s=0;return o;function o(l){if(ee(l))return e.enter(i),a(l);return t(l)}function a(l){if(ee(l)&&s++<r)return e.consume(l),a;return e.exit(i),t(l)}}function Ah(e,t,i,n,r,s){let o=0;return a;function a(h){if(s>0&&ee(h))return e.enter(n),l(h);return c(h)}function l(h){if(ee(h)&&o<s)return e.consume(h),o++,l;return e.exit(n),c(h)}function c(h){return o>=r?t(h):i(h)}}var Uw={tokenize:kC};function kC(e){let t=e.attempt(this.parser.constructs.contentInitial,n,r),i;return t;function n(a){if(M(a===g.eof||q(a),"expected eol or eof"),a===g.eof){e.consume(a);return}return e.enter(w.lineEnding),e.consume(a),e.exit(w.lineEnding),ne(e,t,w.linePrefix)}function r(a){return M(a!==g.eof&&!q(a),"expected anything other than a line ending or EOF"),e.enter(w.paragraph),s(a)}function s(a){let l=e.enter(w.chunkText,{contentType:P.contentTypeText,previous:i});if(i)i.next=l;return i=l,o(a)}function o(a){if(a===g.eof){e.exit(w.chunkText),e.exit(w.paragraph),e.consume(a);return}if(q(a))return e.consume(a),e.exit(w.chunkText),s;return e.consume(a),o}}class zi{constructor(){this.index=new Map,this.map=[]}add(e,t,i){Yw(this,e,t,i,!1)}addBefore(e,t,i){Yw(this,e,t,i,!0)}consume(e){if(this.map.sort(function(r,s){return r[0]-s[0]}),this.map.length===0)return;let t=this.map.length,i=[];while(t>0)t-=1,i.push(e.slice(this.map[t][0]+this.map[t][1]),this.map[t][2]),e.length=this.map[t][0];i.push(e.slice()),e.length=0;let n=i.pop();while(n){for(let r of n)e.push(r);n=i.pop()}this.map.length=0,this.index.clear()}}function Yw(e,t,i,n,r){if(i===0&&n.length===0)return;let s=e.index.get(t);if(s){if(s[1]+=i,r)n.push(...s[2]),s[2]=n;else s[2].push(...n);return}let o=[t,i,n];e.map.push(o),e.index.set(t,o)}var Xw={tokenize:SC},Qw={tokenize:CC};function SC(e){let t=this,i=[],n=0,r,s,o;return a;function a(S){if(n<i.length){let I=i[n];return t.containerState=I[1],M(I[0].continuation,"expected `continuation` to be defined on container construct"),e.attempt(I[0].continuation,l,c)(S)}return c(S)}function l(S){if(M(t.containerState,"expected `containerState` to be defined after continuation"),n++,t.containerState._closeFlow){if(t.containerState._closeFlow=void 0,r)x();let I=t.events.length,R=I,L;while(R--)if(t.events[R][0]==="exit"&&t.events[R][1].type===w.chunkFlow){L=t.events[R][1].end;break}M(L,"could not find previous flow chunk"),y(n);let A=I;while(A<t.events.length)t.events[A][1].end={...L},A++;let V=new zi;return V.add(R+1,0,t.events.slice(I)),V.add(I,A-I,[]),V.consume(t.events),c(S)}return a(S)}function c(S){if(n===i.length){if(!r)return u(S);if(r.currentConstruct&&r.currentConstruct.concrete)return m(S);t.interrupt=Boolean(r.currentConstruct&&!r._gfmTableDynamicInterruptHack)}return t.containerState={},e.check(Qw,h,d)(S)}function h(S){if(r)x();return y(n),u(S)}function d(S){return t.parser.lazy[t.now().line]=n!==i.length,o=t.now().offset,m(S)}function u(S){return t.containerState={},e.attempt(Qw,f,m)(S)}function f(S){return M(t.currentConstruct,"expected `currentConstruct` to be defined on tokenizer"),M(t.containerState,"expected `containerState` to be defined on tokenizer"),n++,i.push([t.currentConstruct,t.containerState]),u(S)}function m(S){if(S===g.eof){if(r)x();y(0),e.consume(S);return}return r=r||t.parser.flow(t.now()),e.enter(w.chunkFlow,{_tokenizer:r,contentType:P.contentTypeFlow,previous:s}),b(S)}function b(S){if(S===g.eof){v(e.exit(w.chunkFlow),!0),y(0),e.consume(S);return}if(q(S))return e.consume(S),v(e.exit(w.chunkFlow)),n=0,t.interrupt=void 0,a;return e.consume(S),b}function v(S,I){M(r,"expected `childFlow` to be defined when continuing");let R=t.sliceStream(S);if(I)R.push(null);if(S.previous=s,s)s.next=S;if(s=S,r.defineSkip(S.start),r.write(R),t.parser.lazy[S.start.line]){let L=r.events.length;while(L--)if(r.events[L][1].start.offset<o&&(!r.events[L][1].end||r.events[L][1].end.offset>o))return;let A=t.events.length,V=A,j,T;while(V--)if(t.events[V][0]==="exit"&&t.events[V][1].type===w.chunkFlow){if(j){T=t.events[V][1].end;break}j=!0}M(T,"could not find previous flow chunk"),y(n),L=A;while(L<t.events.length)t.events[L][1].end={...T},L++;let U=new zi;U.add(V+1,0,t.events.slice(A)),U.add(A,L-A,[]),U.consume(t.events)}}function y(S){let I=i.length;while(I-- >S){let R=i[I];t.containerState=R[1],M(R[0].exit,"expected `exit` to be defined on container construct"),R[0].exit.call(t,e)}i.length=S}function x(){M(t.containerState,"expected `containerState` to be defined when closing flow"),M(r,"expected `childFlow` to be defined when closing it"),r.write([g.eof]),s=void 0,r=void 0,t.containerState._closeFlow=void 0}}function CC(e,t,i){return M(this.parser.constructs.disable.null,"expected `disable.null` to be populated"),ne(e,e.attempt(this.parser.constructs.document,t,i),w.linePrefix,this.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)}function Xn(e){if(e===g.eof||re(e)||Ii(e))return P.characterGroupWhitespace;if(cs(e))return P.characterGroupPunctuation}function Di(e,t,i){let n=[],r=-1;while(++r<e.length){let s=e[r].resolveAll;if(s&&!n.includes(s))t=s(t,i),n.push(s)}return t}var hs={name:"attention",resolveAll:LC,tokenize:MC};function LC(e,t){let i=-1,n;while(++i<e.length)if(e[i][0]==="enter"&&e[i][1].type==="attentionSequence"&&e[i][1]._close){let r=i;while(r--)if(e[r][0]==="exit"&&e[r][1].type==="attentionSequence"&&e[r][1]._open&&t.sliceSerialize(e[r][1]).charCodeAt(0)===t.sliceSerialize(e[i][1]).charCodeAt(0)){if((e[r][1]._close||e[i][1]._open)&&(e[i][1].end.offset-e[i][1].start.offset)%3&&!((e[r][1].end.offset-e[r][1].start.offset+e[i][1].end.offset-e[i][1].start.offset)%3))continue;let s=e[r][1].end.offset-e[r][1].start.offset>1&&e[i][1].end.offset-e[i][1].start.offset>1?2:1,o={...e[r][1].end},a={...e[i][1].start};Zw(o,-s),Zw(a,s);let l={type:s>1?w.strongSequence:w.emphasisSequence,start:o,end:{...e[r][1].end}},c={type:s>1?w.strongSequence:w.emphasisSequence,start:{...e[i][1].start},end:a},h={type:s>1?w.strongText:w.emphasisText,start:{...e[r][1].end},end:{...e[i][1].start}},d={type:s>1?w.strong:w.emphasis,start:{...l.start},end:{...c.end}};if(e[r][1].end={...l.start},e[i][1].start={...c.end},n=[],e[r][1].end.offset-e[r][1].start.offset)n=Oe(n,[["enter",e[r][1],t],["exit",e[r][1],t]]);n=Oe(n,[["enter",d,t],["enter",l,t],["exit",l,t],["enter",h,t]]),M(t.parser.constructs.insideSpan.null,"expected `insideSpan` to be populated"),n=Oe(n,Di(t.parser.constructs.insideSpan.null,e.slice(r+1,i),t)),n=Oe(n,[["exit",h,t],["enter",c,t],["exit",c,t],["exit",d,t]]);let u=0;if(e[i][1].end.offset-e[i][1].start.offset)u=2,n=Oe(n,[["enter",e[i][1],t],["exit",e[i][1],t]]);Ne(e,r-1,i-r+3,n),i=r+n.length-u-2;break}}i=-1;while(++i<e.length)if(e[i][1].type==="attentionSequence")e[i][1].type="data";return e}function MC(e,t){let i=this.parser.constructs.attentionMarkers.null,n=this.previous,r=Xn(n),s;return o;function o(l){return M(l===g.asterisk||l===g.underscore,"expected asterisk or underscore"),s=l,e.enter("attentionSequence"),a(l)}function a(l){if(l===s)return e.consume(l),a;let c=e.exit("attentionSequence"),h=Xn(l);M(i,"expected `attentionMarkers` to be populated");let d=!h||h===P.characterGroupPunctuation&&r||i.includes(l)&&l!==g.asterisk&&l!==g.underscore,u=!r||r===P.characterGroupPunctuation&&h||i.includes(n)&&n!==g.asterisk&&n!==g.underscore;return c._open=Boolean(s===g.asterisk?d:d&&(r||!u)),c._close=Boolean(s===g.asterisk?u:u&&(h||!d)),t(l)}}function Zw(e,t){e.column+=t,e.offset+=t,e._bufferIndex+=t}var Eh={name:"autolink",tokenize:AC};function AC(e,t,i){let n=0;return r;function r(f){return M(f===g.lessThan,"expected `<`"),e.enter(w.autolink),e.enter(w.autolinkMarker),e.consume(f),e.exit(w.autolinkMarker),e.enter(w.autolinkProtocol),s}function s(f){if(_e(f))return e.consume(f),o;if(f===g.atSign)return i(f);return c(f)}function o(f){if(f===g.plusSign||f===g.dash||f===g.dot||Ae(f))return n=1,a(f);return c(f)}function a(f){if(f===g.colon)return e.consume(f),n=0,l;if((f===g.plusSign||f===g.dash||f===g.dot||Ae(f))&&n++<P.autolinkSchemeSizeMax)return e.consume(f),a;return n=0,c(f)}function l(f){if(f===g.greaterThan)return e.exit(w.autolinkProtocol),e.enter(w.autolinkMarker),e.consume(f),e.exit(w.autolinkMarker),e.exit(w.autolink),t;if(f===g.eof||f===g.space||f===g.lessThan||en(f))return i(f);return e.consume(f),l}function c(f){if(f===g.atSign)return e.consume(f),h;if(qw(f))return e.consume(f),c;return i(f)}function h(f){return Ae(f)?d(f):i(f)}function d(f){if(f===g.dot)return e.consume(f),n=0,h;if(f===g.greaterThan)return e.exit(w.autolinkProtocol).type=w.autolinkEmail,e.enter(w.autolinkMarker),e.consume(f),e.exit(w.autolinkMarker),e.exit(w.autolink),t;return u(f)}function u(f){if((f===g.dash||Ae(f))&&n++<P.autolinkDomainSizeMax){let m=f===g.dash?u:d;return e.consume(f),m}return i(f)}}var Qt={partial:!0,tokenize:EC};function EC(e,t,i){return n;function n(s){return ee(s)?ne(e,r,w.linePrefix)(s):r(s)}function r(s){return s===g.eof||q(s)?t(s):i(s)}}var ea={continuation:{tokenize:OC},exit:RC,name:"blockQuote",tokenize:TC};function TC(e,t,i){let n=this;return r;function r(o){if(o===g.greaterThan){let a=n.containerState;if(M(a,"expected `containerState` to be defined in container"),!a.open)e.enter(w.blockQuote,{_container:!0}),a.open=!0;return e.enter(w.blockQuotePrefix),e.enter(w.blockQuoteMarker),e.consume(o),e.exit(w.blockQuoteMarker),s}return i(o)}function s(o){if(ee(o))return e.enter(w.blockQuotePrefixWhitespace),e.consume(o),e.exit(w.blockQuotePrefixWhitespace),e.exit(w.blockQuotePrefix),t;return e.exit(w.blockQuotePrefix),t(o)}}function OC(e,t,i){let n=this;return r;function r(o){if(ee(o))return M(n.parser.constructs.disable.null,"expected `disable.null` to be populated"),ne(e,s,w.linePrefix,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)(o);return s(o)}function s(o){return e.attempt(ea,t,i)(o)}}function RC(e){e.exit(w.blockQuote)}var ta={name:"characterEscape",tokenize:FC};function FC(e,t,i){return n;function n(s){return M(s===g.backslash,"expected `\\`"),e.enter(w.characterEscape),e.enter(w.escapeMarker),e.consume(s),e.exit(w.escapeMarker),r}function r(s){if(Gw(s))return e.enter(w.characterEscapeValue),e.consume(s),e.exit(w.characterEscapeValue),e.exit(w.characterEscape),t;return i(s)}}var ia={name:"characterReference",tokenize:IC};function IC(e,t,i){let n=this,r=0,s,o;return a;function a(d){return M(d===g.ampersand,"expected `&`"),e.enter(w.characterReference),e.enter(w.characterReferenceMarker),e.consume(d),e.exit(w.characterReferenceMarker),l}function l(d){if(d===g.numberSign)return e.enter(w.characterReferenceMarkerNumeric),e.consume(d),e.exit(w.characterReferenceMarkerNumeric),c;return e.enter(w.characterReferenceValue),s=P.characterReferenceNamedSizeMax,o=Ae,h(d)}function c(d){if(d===g.uppercaseX||d===g.lowercaseX)return e.enter(w.characterReferenceMarkerHexadecimal),e.consume(d),e.exit(w.characterReferenceMarkerHexadecimal),e.enter(w.characterReferenceValue),s=P.characterReferenceHexadecimalSizeMax,o=Ww,h;return e.enter(w.characterReferenceValue),s=P.characterReferenceDecimalSizeMax,o=ls,h(d)}function h(d){if(d===g.semicolon&&r){let u=e.exit(w.characterReferenceValue);if(o===Ae&&!Qo(n.sliceSerialize(u)))return i(d);return e.enter(w.characterReferenceMarker),e.consume(d),e.exit(w.characterReferenceMarker),e.exit(w.characterReference),t}if(o(d)&&r++<s)return e.consume(d),h;return i(d)}}var ds={partial:!0,tokenize:_C};function _C(e,t,i){let n=this;return r;function r(o){if(o===g.eof)return i(o);return M(q(o),"expected eol"),e.enter(w.lineEnding),e.consume(o),e.exit(w.lineEnding),s}function s(o){return n.parser.lazy[n.now().line]?i(o):t(o)}}var na={concrete:!0,name:"codeFenced",tokenize:zC};function zC(e,t,i){let n=this,r={partial:!0,tokenize:R},s=0,o=0,a;return l;function l(L){return c(L)}function c(L){M(L===g.graveAccent||L===g.tilde,"expected `` ` `` or `~`");let A=n.events[n.events.length-1];return s=A&&A[1].type===w.linePrefix?A[2].sliceSerialize(A[1],!0).length:0,a=L,e.enter(w.codeFenced),e.enter(w.codeFencedFence),e.enter(w.codeFencedFenceSequence),h(L)}function h(L){if(L===a)return o++,e.consume(L),h;if(o<P.codeFencedSequenceSizeMin)return i(L);return e.exit(w.codeFencedFenceSequence),ee(L)?ne(e,d,w.whitespace)(L):d(L)}function d(L){if(L===g.eof||q(L))return e.exit(w.codeFencedFence),n.interrupt?t(L):e.check(ds,b,I)(L);return e.enter(w.codeFencedFenceInfo),e.enter(w.chunkString,{contentType:P.contentTypeString}),u(L)}function u(L){if(L===g.eof||q(L))return e.exit(w.chunkString),e.exit(w.codeFencedFenceInfo),d(L);if(ee(L))return e.exit(w.chunkString),e.exit(w.codeFencedFenceInfo),ne(e,f,w.whitespace)(L);if(L===g.graveAccent&&L===a)return i(L);return e.consume(L),u}function f(L){if(L===g.eof||q(L))return d(L);return e.enter(w.codeFencedFenceMeta),e.enter(w.chunkString,{contentType:P.contentTypeString}),m(L)}function m(L){if(L===g.eof||q(L))return e.exit(w.chunkString),e.exit(w.codeFencedFenceMeta),d(L);if(L===g.graveAccent&&L===a)return i(L);return e.consume(L),m}function b(L){return M(q(L),"expected eol"),e.attempt(r,I,v)(L)}function v(L){return M(q(L),"expected eol"),e.enter(w.lineEnding),e.consume(L),e.exit(w.lineEnding),y}function y(L){return s>0&&ee(L)?ne(e,x,w.linePrefix,s+1)(L):x(L)}function x(L){if(L===g.eof||q(L))return e.check(ds,b,I)(L);return e.enter(w.codeFlowValue),S(L)}function S(L){if(L===g.eof||q(L))return e.exit(w.codeFlowValue),x(L);return e.consume(L),S}function I(L){return e.exit(w.codeFenced),t(L)}function R(L,A,V){let j=0;return T;function T(z){return M(q(z),"expected eol"),L.enter(w.lineEnding),L.consume(z),L.exit(w.lineEnding),U}function U(z){return M(n.parser.constructs.disable.null,"expected `disable.null` to be populated"),L.enter(w.codeFencedFence),ee(z)?ne(L,B,w.linePrefix,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)(z):B(z)}function B(z){if(z===a)return L.enter(w.codeFencedFenceSequence),D(z);return V(z)}function D(z){if(z===a)return j++,L.consume(z),D;if(j>=o)return L.exit(w.codeFencedFenceSequence),ee(z)?ne(L,H,w.whitespace)(z):H(z);return V(z)}function H(z){if(z===g.eof||q(z))return L.exit(w.codeFencedFence),A(z);return V(z)}}}var us={name:"codeIndented",tokenize:PC},DC={partial:!0,tokenize:BC};function PC(e,t,i){return n;function n(a){return M(ee(a)),e.enter(w.codeIndented),Ah(e,r,i,w.linePrefix,P.tabSize,P.tabSize)(a)}function r(a){if(a===g.eof)return o(a);if(q(a))return e.attempt(DC,r,o)(a);return e.enter(w.codeFlowValue),s(a)}function s(a){if(a===g.eof||q(a))return e.exit(w.codeFlowValue),r(a);return e.consume(a),s}function o(a){return e.exit(w.codeIndented),t(a)}}function BC(e,t,i){let n=this;return r;function r(o){if(n.parser.lazy[n.now().line])return i(o);if(q(o))return e.enter(w.lineEnding),e.consume(o),e.exit(w.lineEnding),r;return Ah(e,t,s,w.linePrefix,P.tabSize,P.tabSize)(o)}function s(o){return q(o)?r(o):i(o)}}var Th={name:"codeText",previous:Jw,resolve:HC,tokenize:NC};function HC(e){let t=e.length-4,i=3,n,r;if((e[i][1].type===w.lineEnding||e[i][1].type==="space")&&(e[t][1].type===w.lineEnding||e[t][1].type==="space")){n=i;while(++n<t)if(e[n][1].type===w.codeTextData){e[i][1].type=w.codeTextPadding,e[t][1].type=w.codeTextPadding,i+=2,t-=2;break}}n=i-1,t++;while(++n<=t)if(r===void 0){if(n!==t&&e[n][1].type!==w.lineEnding)r=n}else if(n===t||e[n][1].type===w.lineEnding){if(e[r][1].type=w.codeTextData,n!==r+2)e[r][1].end=e[n-1][1].end,e.splice(r+2,n-r-2),t-=n-r-2,n=r+2;r=void 0}return e}function Jw(e){return e!==g.graveAccent||this.events[this.events.length-1][1].type===w.characterEscape}function NC(e,t,i){let n=this,r=0,s,o;return a;function a(u){return M(u===g.graveAccent,"expected `` ` ``"),M(Jw.call(n,n.previous),"expected correct previous"),e.enter(w.codeText),e.enter(w.codeTextSequence),l(u)}function l(u){if(u===g.graveAccent)return e.consume(u),r++,l;return e.exit(w.codeTextSequence),c(u)}function c(u){if(u===g.eof)return i(u);if(u===g.space)return e.enter("space"),e.consume(u),e.exit("space"),c;if(u===g.graveAccent)return o=e.enter(w.codeTextSequence),s=0,d(u);if(q(u))return e.enter(w.lineEnding),e.consume(u),e.exit(w.lineEnding),c;return e.enter(w.codeTextData),h(u)}function h(u){if(u===g.eof||u===g.space||u===g.graveAccent||q(u))return e.exit(w.codeTextData),c(u);return e.consume(u),h}function d(u){if(u===g.graveAccent)return e.consume(u),s++,d;if(s===r)return e.exit(w.codeTextSequence),e.exit(w.codeText),t(u);return o.type=w.codeTextData,h(u)}}class Oh{constructor(e){this.left=e?[...e]:[],this.right=[]}get(e){if(e<0||e>=this.left.length+this.right.length)throw RangeError("Cannot access index `"+e+"` in a splice buffer of size `"+(this.left.length+this.right.length)+"`");if(e<this.left.length)return this.left[e];return this.right[this.right.length-e+this.left.length-1]}get length(){return this.left.length+this.right.length}shift(){return this.setCursor(0),this.right.pop()}slice(e,t){let i=t===null||t===void 0?Number.POSITIVE_INFINITY:t;if(i<this.left.length)return this.left.slice(e,i);if(e>this.left.length)return this.right.slice(this.right.length-i+this.left.length,this.right.length-e+this.left.length).reverse();return this.left.slice(e).concat(this.right.slice(this.right.length-i+this.left.length).reverse())}splice(e,t,i){let n=t||0;this.setCursor(Math.trunc(e));let r=this.right.splice(this.right.length-n,Number.POSITIVE_INFINITY);if(i)fs(this.left,i);return r.reverse()}pop(){return this.setCursor(Number.POSITIVE_INFINITY),this.left.pop()}push(e){this.setCursor(Number.POSITIVE_INFINITY),this.left.push(e)}pushMany(e){this.setCursor(Number.POSITIVE_INFINITY),fs(this.left,e)}unshift(e){this.setCursor(0),this.right.push(e)}unshiftMany(e){this.setCursor(0),fs(this.right,e.reverse())}setCursor(e){if(e===this.left.length||e>this.left.length&&this.right.length===0||e<0&&this.left.length===0)return;if(e<this.left.length){let t=this.left.splice(e,Number.POSITIVE_INFINITY);fs(this.right,t.reverse())}else{let t=this.right.splice(this.left.length+this.right.length-e,Number.POSITIVE_INFINITY);fs(this.left,t.reverse())}}}function fs(e,t){let i=0;if(t.length<P.v8MaxSafeChunkSize)e.push(...t);else while(i<t.length)e.push(...t.slice(i,i+P.v8MaxSafeChunkSize)),i+=P.v8MaxSafeChunkSize}function ra(e){let t={},i=-1,n,r,s,o,a,l,c,h=new Oh(e);while(++i<h.length){while(i in t)i=t[i];if(n=h.get(i),i&&n[1].type===w.chunkFlow&&h.get(i-1)[1].type===w.listItemPrefix){if(M(n[1]._tokenizer,"expected `_tokenizer` on subtokens"),l=n[1]._tokenizer.events,s=0,s<l.length&&l[s][1].type===w.lineEndingBlank)s+=2;if(s<l.length&&l[s][1].type===w.content)while(++s<l.length){if(l[s][1].type===w.content)break;if(l[s][1].type===w.chunkText)l[s][1]._isInFirstContentOfListItem=!0,s++}}if(n[0]==="enter"){if(n[1].contentType)Object.assign(t,VC(h,i)),i=t[i],c=!0}else if(n[1]._container){s=i,r=void 0;while(s--)if(o=h.get(s),o[1].type===w.lineEnding||o[1].type===w.lineEndingBlank){if(o[0]==="enter"){if(r)h.get(r)[1].type=w.lineEndingBlank;o[1].type=w.lineEnding,r=s}}else if(o[1].type===w.linePrefix||o[1].type===w.listItemIndent);else break;if(r)n[1].end={...h.get(r)[1].start},a=h.slice(r,i),a.unshift(n),h.splice(r,i-r+1,a)}}return Ne(e,0,Number.POSITIVE_INFINITY,h.slice(0)),!c}function VC(e,t){let i=e.get(t)[1],n=e.get(t)[2],r=t-1,s=[];M(i.contentType,"expected `contentType` on subtokens");let o=i._tokenizer;if(!o){if(o=n.parser[i.contentType](i.start),i._contentTypeTextTrailing)o._contentTypeTextTrailing=!0}let a=o.events,l=[],c={},h,d,u=-1,f=i,m=0,b=0,v=[b];while(f){while(e.get(++r)[1]!==f);if(M(!d||f.previous===d,"expected previous to match"),M(!d||d.next===f,"expected next to match"),s.push(r),!f._tokenizer){if(h=n.sliceStream(f),!f.next)h.push(g.eof);if(d)o.defineSkip(f.start);if(f._isInFirstContentOfListItem)o._gfmTasklistFirstContentOfListItem=!0;if(o.write(h),f._isInFirstContentOfListItem)o._gfmTasklistFirstContentOfListItem=void 0}d=f,f=f.next}f=i;while(++u<a.length)if(a[u][0]==="exit"&&a[u-1][0]==="enter"&&a[u][1].type===a[u-1][1].type&&a[u][1].start.line!==a[u][1].end.line)M(f,"expected a current token"),b=u+1,v.push(b),f._tokenizer=void 0,f.previous=void 0,f=f.next;if(o.events=[],f)f._tokenizer=void 0,f.previous=void 0,M(!f.next,"expected no next token");else v.pop();u=v.length;while(u--){let y=a.slice(v[u],v[u+1]),x=s.pop();M(x!==void 0,"expected a start position when splicing"),l.push([x,x+y.length-1]),e.splice(x,2,y)}l.reverse(),u=-1;while(++u<l.length)c[m+l[u][0]]=m+l[u][1],m+=l[u][1]-l[u][0]-1;return c}var Rh={resolve:WC,tokenize:GC},qC={partial:!0,tokenize:jC};function WC(e){return ra(e),e}function GC(e,t){let i;return n;function n(a){return M(a!==g.eof&&!q(a),"expected no eof or eol"),e.enter(w.content),i=e.enter(w.chunkContent,{contentType:P.contentTypeContent}),r(a)}function r(a){if(a===g.eof)return s(a);if(q(a))return e.check(qC,o,s)(a);return e.consume(a),r}function s(a){return e.exit(w.chunkContent),e.exit(w.content),t(a)}function o(a){return M(q(a),"expected eol"),e.consume(a),e.exit(w.chunkContent),M(i,"expected previous token"),i.next=e.enter(w.chunkContent,{contentType:P.contentTypeContent,previous:i}),i=i.next,r}}function jC(e,t,i){let n=this;return r;function r(o){return M(q(o),"expected a line ending"),e.exit(w.chunkContent),e.enter(w.lineEnding),e.consume(o),e.exit(w.lineEnding),ne(e,s,w.linePrefix)}function s(o){if(o===g.eof||q(o))return i(o);M(n.parser.constructs.disable.null,"expected `disable.null` to be populated");let a=n.events[n.events.length-1];if(!n.parser.constructs.disable.null.includes("codeIndented")&&a&&a[1].type===w.linePrefix&&a[2].sliceSerialize(a[1],!0).length>=P.tabSize)return t(o);return e.interrupt(n.parser.constructs.flow,i,t)(o)}}function sa(e,t,i,n,r,s,o,a,l){let c=l||Number.POSITIVE_INFINITY,h=0;return d;function d(y){if(y===g.lessThan)return e.enter(n),e.enter(r),e.enter(s),e.consume(y),e.exit(s),u;if(y===g.eof||y===g.space||y===g.rightParenthesis||en(y))return i(y);return e.enter(n),e.enter(o),e.enter(a),e.enter(w.chunkString,{contentType:P.contentTypeString}),b(y)}function u(y){if(y===g.greaterThan)return e.enter(s),e.consume(y),e.exit(s),e.exit(r),e.exit(n),t;return e.enter(a),e.enter(w.chunkString,{contentType:P.contentTypeString}),f(y)}function f(y){if(y===g.greaterThan)return e.exit(w.chunkString),e.exit(a),u(y);if(y===g.eof||y===g.lessThan||q(y))return i(y);return e.consume(y),y===g.backslash?m:f}function m(y){if(y===g.lessThan||y===g.greaterThan||y===g.backslash)return e.consume(y),f;return f(y)}function b(y){if(!h&&(y===g.eof||y===g.rightParenthesis||re(y)))return e.exit(w.chunkString),e.exit(a),e.exit(o),e.exit(n),t(y);if(h<c&&y===g.leftParenthesis)return e.consume(y),h++,b;if(y===g.rightParenthesis)return e.consume(y),h--,b;if(y===g.eof||y===g.space||y===g.leftParenthesis||en(y))return i(y);return e.consume(y),y===g.backslash?v:b}function v(y){if(y===g.leftParenthesis||y===g.rightParenthesis||y===g.backslash)return e.consume(y),b;return b(y)}}function oa(e,t,i,n,r,s){let o=this,a=0,l;return c;function c(f){return M(f===g.leftSquareBracket,"expected `[`"),e.enter(n),e.enter(r),e.consume(f),e.exit(r),e.enter(s),h}function h(f){if(a>P.linkReferenceSizeMax||f===g.eof||f===g.leftSquareBracket||f===g.rightSquareBracket&&!l||f===g.caret&&!a&&"_hiddenFootnoteSupport"in o.parser.constructs)return i(f);if(f===g.rightSquareBracket)return e.exit(s),e.enter(r),e.consume(f),e.exit(r),e.exit(n),t;if(q(f))return e.enter(w.lineEnding),e.consume(f),e.exit(w.lineEnding),h;return e.enter(w.chunkString,{contentType:P.contentTypeString}),d(f)}function d(f){if(f===g.eof||f===g.leftSquareBracket||f===g.rightSquareBracket||q(f)||a++>P.linkReferenceSizeMax)return e.exit(w.chunkString),h(f);if(e.consume(f),!l)l=!ee(f);return f===g.backslash?u:d}function u(f){if(f===g.leftSquareBracket||f===g.backslash||f===g.rightSquareBracket)return e.consume(f),a++,d;return d(f)}}function aa(e,t,i,n,r,s){let o;return a;function a(u){if(u===g.quotationMark||u===g.apostrophe||u===g.leftParenthesis)return e.enter(n),e.enter(r),e.consume(u),e.exit(r),o=u===g.leftParenthesis?g.rightParenthesis:u,l;return i(u)}function l(u){if(u===o)return e.enter(r),e.consume(u),e.exit(r),e.exit(n),t;return e.enter(s),c(u)}function c(u){if(u===o)return e.exit(s),l(o);if(u===g.eof)return i(u);if(q(u))return e.enter(w.lineEnding),e.consume(u),e.exit(w.lineEnding),ne(e,c,w.linePrefix);return e.enter(w.chunkString,{contentType:P.contentTypeString}),h(u)}function h(u){if(u===o||u===g.eof||q(u))return e.exit(w.chunkString),c(u);return e.consume(u),u===g.backslash?d:h}function d(u){if(u===o||u===g.backslash)return e.consume(u),h;return h(u)}}function tn(e,t){let i;return n;function n(r){if(q(r))return e.enter(w.lineEnding),e.consume(r),e.exit(w.lineEnding),i=!0,n;if(ee(r))return ne(e,n,i?w.linePrefix:w.lineSuffix)(r);return t(r)}}var Fh={name:"definition",tokenize:KC},$C={partial:!0,tokenize:UC};function KC(e,t,i){let n=this,r;return s;function s(f){return e.enter(w.definition),o(f)}function o(f){return M(f===g.leftSquareBracket,"expected `[`"),oa.call(n,e,a,i,w.definitionLabel,w.definitionLabelMarker,w.definitionLabelString)(f)}function a(f){if(r=et(n.sliceSerialize(n.events[n.events.length-1][1]).slice(1,-1)),f===g.colon)return e.enter(w.definitionMarker),e.consume(f),e.exit(w.definitionMarker),l;return i(f)}function l(f){return re(f)?tn(e,c)(f):c(f)}function c(f){return sa(e,h,i,w.definitionDestination,w.definitionDestinationLiteral,w.definitionDestinationLiteralMarker,w.definitionDestinationRaw,w.definitionDestinationString)(f)}function h(f){return e.attempt($C,d,d)(f)}function d(f){return ee(f)?ne(e,u,w.whitespace)(f):u(f)}function u(f){if(f===g.eof||q(f))return e.exit(w.definition),n.parser.defined.push(r),t(f);return i(f)}}function UC(e,t,i){return n;function n(a){return re(a)?tn(e,r)(a):i(a)}function r(a){return aa(e,s,i,w.definitionTitle,w.definitionTitleMarker,w.definitionTitleString)(a)}function s(a){return ee(a)?ne(e,o,w.whitespace)(a):o(a)}function o(a){return a===g.eof||q(a)?t(a):i(a)}}var Ih={name:"hardBreakEscape",tokenize:YC};function YC(e,t,i){return n;function n(s){return M(s===g.backslash,"expected `\\`"),e.enter(w.hardBreakEscape),e.consume(s),r}function r(s){if(q(s))return e.exit(w.hardBreakEscape),t(s);return i(s)}}var _h={name:"headingAtx",resolve:QC,tokenize:XC};function QC(e,t){let i=e.length-2,n=3;if(e[n][1].type===w.whitespace)n+=2;if(i-2>n&&e[i][1].type===w.whitespace)i-=2;if(e[i][1].type===w.atxHeadingSequence&&(n===i-1||i-4>n&&e[i-2][1].type===w.whitespace))i-=n+1===i?2:4;if(i>n){let r={type:w.atxHeadingText,start:e[n][1].start,end:e[i][1].end},s={type:w.chunkText,start:e[n][1].start,end:e[i][1].end,contentType:P.contentTypeText};Ne(e,n,i-n+1,[["enter",r,t],["enter",s,t],["exit",s,t],["exit",r,t]])}return e}function XC(e,t,i){let n=0;return r;function r(h){return e.enter(w.atxHeading),s(h)}function s(h){return M(h===g.numberSign,"expected `#`"),e.enter(w.atxHeadingSequence),o(h)}function o(h){if(h===g.numberSign&&n++<P.atxHeadingOpeningFenceSizeMax)return e.consume(h),o;if(h===g.eof||re(h))return e.exit(w.atxHeadingSequence),a(h);return i(h)}function a(h){if(h===g.numberSign)return e.enter(w.atxHeadingSequence),l(h);if(h===g.eof||q(h))return e.exit(w.atxHeading),t(h);if(ee(h))return ne(e,a,w.whitespace)(h);return e.enter(w.atxHeadingText),c(h)}function l(h){if(h===g.numberSign)return e.consume(h),l;return e.exit(w.atxHeadingSequence),a(h)}function c(h){if(h===g.eof||h===g.numberSign||re(h))return e.exit(w.atxHeadingText),a(h);return e.consume(h),c}}var eb=["address","article","aside","base","basefont","blockquote","body","caption","center","col","colgroup","dd","details","dialog","dir","div","dl","dt","fieldset","figcaption","figure","footer","form","frame","frameset","h1","h2","h3","h4","h5","h6","head","header","hr","html","iframe","legend","li","link","main","menu","menuitem","nav","noframes","ol","optgroup","option","p","param","search","section","summary","table","tbody","td","tfoot","th","thead","title","tr","track","ul"],zh=["pre","script","style","textarea"];var Dh={concrete:!0,name:"htmlFlow",resolveTo:JC,tokenize:e2},ZC={partial:!0,tokenize:t2};function JC(e){let t=e.length;while(t--)if(e[t][0]==="enter"&&e[t][1].type===w.htmlFlow)break;if(t>1&&e[t-2][1].type===w.linePrefix)e[t][1].start=e[t-2][1].start,e[t+1][1].start=e[t-2][1].start,e.splice(t-2,2);return e}function e2(e,t,i){let n=this,r,s,o,a,l;return c;function c(k){return h(k)}function h(k){return M(k===g.lessThan,"expected `<`"),e.enter(w.htmlFlow),e.enter(w.htmlFlowData),e.consume(k),d}function d(k){if(k===g.exclamationMark)return e.consume(k),u;if(k===g.slash)return e.consume(k),s=!0,b;if(k===g.questionMark)return e.consume(k),r=P.htmlInstruction,n.interrupt?t:C;if(_e(k))return M(k!==null),e.consume(k),o=String.fromCharCode(k),v;return i(k)}function u(k){if(k===g.dash)return e.consume(k),r=P.htmlComment,f;if(k===g.leftSquareBracket)return e.consume(k),r=P.htmlCdata,a=0,m;if(_e(k))return e.consume(k),r=P.htmlDeclaration,n.interrupt?t:C;return i(k)}function f(k){if(k===g.dash)return e.consume(k),n.interrupt?t:C;return i(k)}function m(k){let ce=P.cdataOpeningString;if(k===ce.charCodeAt(a++)){if(e.consume(k),a===ce.length)return n.interrupt?t:B;return m}return i(k)}function b(k){if(_e(k))return M(k!==null),e.consume(k),o=String.fromCharCode(k),v;return i(k)}function v(k){if(k===g.eof||k===g.slash||k===g.greaterThan||re(k)){let ce=k===g.slash,xe=o.toLowerCase();if(!ce&&!s&&zh.includes(xe))return r=P.htmlRaw,n.interrupt?t(k):B(k);if(eb.includes(o.toLowerCase())){if(r=P.htmlBasic,ce)return e.consume(k),y;return n.interrupt?t(k):B(k)}return r=P.htmlComplete,n.interrupt&&!n.parser.lazy[n.now().line]?i(k):s?x(k):S(k)}if(k===g.dash||Ae(k))return e.consume(k),o+=String.fromCharCode(k),v;return i(k)}function y(k){if(k===g.greaterThan)return e.consume(k),n.interrupt?t:B;return i(k)}function x(k){if(ee(k))return e.consume(k),x;return T(k)}function S(k){if(k===g.slash)return e.consume(k),T;if(k===g.colon||k===g.underscore||_e(k))return e.consume(k),I;if(ee(k))return e.consume(k),S;return T(k)}function I(k){if(k===g.dash||k===g.dot||k===g.colon||k===g.underscore||Ae(k))return e.consume(k),I;return R(k)}function R(k){if(k===g.equalsTo)return e.consume(k),L;if(ee(k))return e.consume(k),R;return S(k)}function L(k){if(k===g.eof||k===g.lessThan||k===g.equalsTo||k===g.greaterThan||k===g.graveAccent)return i(k);if(k===g.quotationMark||k===g.apostrophe)return e.consume(k),l=k,A;if(ee(k))return e.consume(k),L;return V(k)}function A(k){if(k===l)return e.consume(k),l=null,j;if(k===g.eof||q(k))return i(k);return e.consume(k),A}function V(k){if(k===g.eof||k===g.quotationMark||k===g.apostrophe||k===g.slash||k===g.lessThan||k===g.equalsTo||k===g.greaterThan||k===g.graveAccent||re(k))return R(k);return e.consume(k),V}function j(k){if(k===g.slash||k===g.greaterThan||ee(k))return S(k);return i(k)}function T(k){if(k===g.greaterThan)return e.consume(k),U;return i(k)}function U(k){if(k===g.eof||q(k))return B(k);if(ee(k))return e.consume(k),U;return i(k)}function B(k){if(k===g.dash&&r===P.htmlComment)return e.consume(k),X;if(k===g.lessThan&&r===P.htmlRaw)return e.consume(k),ie;if(k===g.greaterThan&&r===P.htmlDeclaration)return e.consume(k),pe;if(k===g.questionMark&&r===P.htmlInstruction)return e.consume(k),C;if(k===g.rightSquareBracket&&r===P.htmlCdata)return e.consume(k),be;if(q(k)&&(r===P.htmlBasic||r===P.htmlComplete))return e.exit(w.htmlFlowData),e.check(ZC,de,D)(k);if(k===g.eof||q(k))return e.exit(w.htmlFlowData),D(k);return e.consume(k),B}function D(k){return e.check(ds,H,de)(k)}function H(k){return M(q(k)),e.enter(w.lineEnding),e.consume(k),e.exit(w.lineEnding),z}function z(k){if(k===g.eof||q(k))return D(k);return e.enter(w.htmlFlowData),B(k)}function X(k){if(k===g.dash)return e.consume(k),C;return B(k)}function ie(k){if(k===g.slash)return e.consume(k),o="",ye;return B(k)}function ye(k){if(k===g.greaterThan){let ce=o.toLowerCase();if(zh.includes(ce))return e.consume(k),pe;return B(k)}if(_e(k)&&o.length<P.htmlRawSizeMax)return M(k!==null),e.consume(k),o+=String.fromCharCode(k),ye;return B(k)}function be(k){if(k===g.rightSquareBracket)return e.consume(k),C;return B(k)}function C(k){if(k===g.greaterThan)return e.consume(k),pe;if(k===g.dash&&r===P.htmlComment)return e.consume(k),C;return B(k)}function pe(k){if(k===g.eof||q(k))return e.exit(w.htmlFlowData),de(k);return e.consume(k),pe}function de(k){return e.exit(w.htmlFlow),t(k)}}function t2(e,t,i){return n;function n(r){return M(q(r),"expected a line ending"),e.enter(w.lineEnding),e.consume(r),e.exit(w.lineEnding),e.attempt(Qt,t,i)}}var Ph={name:"htmlText",tokenize:i2};function i2(e,t,i){let n=this,r,s,o;return a;function a(C){return M(C===g.lessThan,"expected `<`"),e.enter(w.htmlText),e.enter(w.htmlTextData),e.consume(C),l}function l(C){if(C===g.exclamationMark)return e.consume(C),c;if(C===g.slash)return e.consume(C),R;if(C===g.questionMark)return e.consume(C),S;if(_e(C))return e.consume(C),V;return i(C)}function c(C){if(C===g.dash)return e.consume(C),h;if(C===g.leftSquareBracket)return e.consume(C),s=0,m;if(_e(C))return e.consume(C),x;return i(C)}function h(C){if(C===g.dash)return e.consume(C),f;return i(C)}function d(C){if(C===g.eof)return i(C);if(C===g.dash)return e.consume(C),u;if(q(C))return o=d,ie(C);return e.consume(C),d}function u(C){if(C===g.dash)return e.consume(C),f;return d(C)}function f(C){return C===g.greaterThan?X(C):C===g.dash?u(C):d(C)}function m(C){let pe=P.cdataOpeningString;if(C===pe.charCodeAt(s++))return e.consume(C),s===pe.length?b:m;return i(C)}function b(C){if(C===g.eof)return i(C);if(C===g.rightSquareBracket)return e.consume(C),v;if(q(C))return o=b,ie(C);return e.consume(C),b}function v(C){if(C===g.rightSquareBracket)return e.consume(C),y;return b(C)}function y(C){if(C===g.greaterThan)return X(C);if(C===g.rightSquareBracket)return e.consume(C),y;return b(C)}function x(C){if(C===g.eof||C===g.greaterThan)return X(C);if(q(C))return o=x,ie(C);return e.consume(C),x}function S(C){if(C===g.eof)return i(C);if(C===g.questionMark)return e.consume(C),I;if(q(C))return o=S,ie(C);return e.consume(C),S}function I(C){return C===g.greaterThan?X(C):S(C)}function R(C){if(_e(C))return e.consume(C),L;return i(C)}function L(C){if(C===g.dash||Ae(C))return e.consume(C),L;return A(C)}function A(C){if(q(C))return o=A,ie(C);if(ee(C))return e.consume(C),A;return X(C)}function V(C){if(C===g.dash||Ae(C))return e.consume(C),V;if(C===g.slash||C===g.greaterThan||re(C))return j(C);return i(C)}function j(C){if(C===g.slash)return e.consume(C),X;if(C===g.colon||C===g.underscore||_e(C))return e.consume(C),T;if(q(C))return o=j,ie(C);if(ee(C))return e.consume(C),j;return X(C)}function T(C){if(C===g.dash||C===g.dot||C===g.colon||C===g.underscore||Ae(C))return e.consume(C),T;return U(C)}function U(C){if(C===g.equalsTo)return e.consume(C),B;if(q(C))return o=U,ie(C);if(ee(C))return e.consume(C),U;return j(C)}function B(C){if(C===g.eof||C===g.lessThan||C===g.equalsTo||C===g.greaterThan||C===g.graveAccent)return i(C);if(C===g.quotationMark||C===g.apostrophe)return e.consume(C),r=C,D;if(q(C))return o=B,ie(C);if(ee(C))return e.consume(C),B;return e.consume(C),H}function D(C){if(C===r)return e.consume(C),r=void 0,z;if(C===g.eof)return i(C);if(q(C))return o=D,ie(C);return e.consume(C),D}function H(C){if(C===g.eof||C===g.quotationMark||C===g.apostrophe||C===g.lessThan||C===g.equalsTo||C===g.graveAccent)return i(C);if(C===g.slash||C===g.greaterThan||re(C))return j(C);return e.consume(C),H}function z(C){if(C===g.slash||C===g.greaterThan||re(C))return j(C);return i(C)}function X(C){if(C===g.greaterThan)return e.consume(C),e.exit(w.htmlTextData),e.exit(w.htmlText),t;return i(C)}function ie(C){return M(o,"expected return state"),M(q(C),"expected eol"),e.exit(w.htmlTextData),e.enter(w.lineEnding),e.consume(C),e.exit(w.lineEnding),ye}function ye(C){return M(n.parser.constructs.disable.null,"expected `disable.null` to be populated"),ee(C)?ne(e,be,w.linePrefix,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)(C):be(C)}function be(C){return e.enter(w.htmlTextData),o(C)}}var nn={name:"labelEnd",resolveAll:o2,resolveTo:a2,tokenize:l2},n2={tokenize:c2},r2={tokenize:h2},s2={tokenize:d2};function o2(e){let t=-1,i=[];while(++t<e.length){let n=e[t][1];if(i.push(e[t]),n.type===w.labelImage||n.type===w.labelLink||n.type===w.labelEnd){let r=n.type===w.labelImage?4:2;n.type=w.data,t+=r}}if(e.length!==i.length)Ne(e,0,e.length,i);return e}function a2(e,t){let i=e.length,n=0,r,s,o;while(i--){let h=e[i][1];if(r){if(h.type===w.link||h.type===w.labelLink&&h._inactive)break;if(e[i][0]==="enter"&&h.type===w.labelLink)h._inactive=!0}else if(s){if(e[i][0]==="enter"&&(h.type===w.labelImage||h.type===w.labelLink)&&!h._balanced){if(r=i,h.type!==w.labelLink){n=2;break}}}else if(h.type===w.labelEnd)s=i}M(r!==void 0,"`open` is supposed to be found"),M(s!==void 0,"`close` is supposed to be found");let a={type:e[r][1].type===w.labelLink?w.link:w.image,start:{...e[r][1].start},end:{...e[e.length-1][1].end}},l={type:w.label,start:{...e[r][1].start},end:{...e[s][1].end}},c={type:w.labelText,start:{...e[r+n+2][1].end},end:{...e[s-2][1].start}};return o=[["enter",a,t],["enter",l,t]],o=Oe(o,e.slice(r+1,r+n+3)),o=Oe(o,[["enter",c,t]]),M(t.parser.constructs.insideSpan.null,"expected `insideSpan.null` to be populated"),o=Oe(o,Di(t.parser.constructs.insideSpan.null,e.slice(r+n+4,s-3),t)),o=Oe(o,[["exit",c,t],e[s-2],e[s-1],["exit",l,t]]),o=Oe(o,e.slice(s+1)),o=Oe(o,[["exit",a,t]]),Ne(e,r,e.length,o),e}function l2(e,t,i){let n=this,r=n._labelStarts,s,o;if(r){while(r.length>0&&r[r.length-1]._balanced)r.pop();s=r[r.length-1]}return a;function a(u){if(M(u===g.rightSquareBracket,"expected `]`"),!s)return i(u);if(s._inactive)return d(u);return o=n.parser.defined.includes(et(n.sliceSerialize({start:s.end,end:n.now()}))),e.enter(w.labelEnd),e.enter(w.labelMarker),e.consume(u),e.exit(w.labelMarker),e.exit(w.labelEnd),l}function l(u){if(u===g.leftParenthesis)return e.attempt(n2,h,o?h:d)(u);if(u===g.leftSquareBracket)return e.attempt(r2,h,o?c:d)(u);return o?h(u):d(u)}function c(u){return e.attempt(s2,h,d)(u)}function h(u){return M(r,"expected `labelStarts` to be populated"),r.pop(),t(u)}function d(u){return s._balanced=!0,i(u)}}function c2(e,t,i){return n;function n(d){return M(d===g.leftParenthesis,"expected left paren"),e.enter(w.resource),e.enter(w.resourceMarker),e.consume(d),e.exit(w.resourceMarker),r}function r(d){return re(d)?tn(e,s)(d):s(d)}function s(d){if(d===g.rightParenthesis)return h(d);return sa(e,o,a,w.resourceDestination,w.resourceDestinationLiteral,w.resourceDestinationLiteralMarker,w.resourceDestinationRaw,w.resourceDestinationString,P.linkResourceDestinationBalanceMax)(d)}function o(d){return re(d)?tn(e,l)(d):h(d)}function a(d){return i(d)}function l(d){if(d===g.quotationMark||d===g.apostrophe||d===g.leftParenthesis)return aa(e,c,i,w.resourceTitle,w.resourceTitleMarker,w.resourceTitleString)(d);return h(d)}function c(d){return re(d)?tn(e,h)(d):h(d)}function h(d){if(d===g.rightParenthesis)return e.enter(w.resourceMarker),e.consume(d),e.exit(w.resourceMarker),e.exit(w.resource),t;return i(d)}}function h2(e,t,i){let n=this;return r;function r(a){return M(a===g.leftSquareBracket,"expected left bracket"),oa.call(n,e,s,o,w.reference,w.referenceMarker,w.referenceString)(a)}function s(a){return n.parser.defined.includes(et(n.sliceSerialize(n.events[n.events.length-1][1]).slice(1,-1)))?t(a):i(a)}function o(a){return i(a)}}function d2(e,t,i){return n;function n(s){return M(s===g.leftSquareBracket,"expected left bracket"),e.enter(w.reference),e.enter(w.referenceMarker),e.consume(s),e.exit(w.referenceMarker),r}function r(s){if(s===g.rightSquareBracket)return e.enter(w.referenceMarker),e.consume(s),e.exit(w.referenceMarker),e.exit(w.reference),t;return i(s)}}var Bh={name:"labelStartImage",resolveAll:nn.resolveAll,tokenize:u2};function u2(e,t,i){let n=this,r;return s;function s(l){return M(l===g.exclamationMark,"expected `!`"),e.enter(w.labelImage),e.enter(w.labelImageMarker),e.consume(l),e.exit(w.labelImageMarker),o}function o(l){if(l===g.leftSquareBracket)return e.enter(w.labelMarker),e.consume(l),e.exit(w.labelMarker),r=e.exit(w.labelImage),a;return i(l)}function a(l){if(l===g.caret&&"_hiddenFootnoteSupport"in n.parser.constructs)return i(l);return n._labelStarts=n._labelStarts||[],n._labelStarts.push(r),t(l)}}var Hh={name:"labelStartLink",resolveAll:nn.resolveAll,tokenize:f2};function f2(e,t,i){let n=this,r;return s;function s(a){return M(a===g.leftSquareBracket,"expected `[`"),e.enter(w.labelLink),e.enter(w.labelMarker),e.consume(a),e.exit(w.labelMarker),r=e.exit(w.labelLink),o}function o(a){if(a===g.caret&&"_hiddenFootnoteSupport"in n.parser.constructs)return i(a);return n._labelStarts=n._labelStarts||[],n._labelStarts.push(r),t(a)}}var ps={name:"lineEnding",tokenize:p2};function p2(e,t){return i;function i(n){return M(q(n),"expected eol"),e.enter(w.lineEnding),e.consume(n),e.exit(w.lineEnding),ne(e,t,w.linePrefix)}}var rn={name:"thematicBreak",tokenize:g2};function g2(e,t,i){let n=0,r;return s;function s(c){return e.enter(w.thematicBreak),o(c)}function o(c){return M(c===g.asterisk||c===g.dash||c===g.underscore,"expected `*`, `-`, or `_`"),r=c,a(c)}function a(c){if(c===r)return e.enter(w.thematicBreakSequence),l(c);if(n>=P.thematicBreakMarkerCountMin&&(c===g.eof||q(c)))return e.exit(w.thematicBreak),t(c);return i(c)}function l(c){if(c===r)return e.consume(c),n++,l;return e.exit(w.thematicBreakSequence),ee(c)?ne(e,a,w.whitespace)(c):a(c)}}var Ye={continuation:{tokenize:v2},exit:x2,name:"list",tokenize:b2},m2={partial:!0,tokenize:k2},w2={partial:!0,tokenize:y2};function b2(e,t,i){let n=this,r=n.events[n.events.length-1],s=r&&r[1].type===w.linePrefix?r[2].sliceSerialize(r[1],!0).length:0,o=0;return a;function a(f){M(n.containerState,"expected state");let m=n.containerState.type||(f===g.asterisk||f===g.plusSign||f===g.dash?w.listUnordered:w.listOrdered);if(m===w.listUnordered?!n.containerState.marker||f===n.containerState.marker:ls(f)){if(!n.containerState.type)n.containerState.type=m,e.enter(m,{_container:!0});if(m===w.listUnordered)return e.enter(w.listItemPrefix),f===g.asterisk||f===g.dash?e.check(rn,i,c)(f):c(f);if(!n.interrupt||f===g.digit1)return e.enter(w.listItemPrefix),e.enter(w.listItemValue),l(f)}return i(f)}function l(f){if(M(n.containerState,"expected state"),ls(f)&&++o<P.listItemValueSizeMax)return e.consume(f),l;if((!n.interrupt||o<2)&&(n.containerState.marker?f===n.containerState.marker:f===g.rightParenthesis||f===g.dot))return e.exit(w.listItemValue),c(f);return i(f)}function c(f){return M(n.containerState,"expected state"),M(f!==g.eof,"eof (`null`) is not a marker"),e.enter(w.listItemMarker),e.consume(f),e.exit(w.listItemMarker),n.containerState.marker=n.containerState.marker||f,e.check(Qt,n.interrupt?i:h,e.attempt(m2,u,d))}function h(f){return M(n.containerState,"expected state"),n.containerState.initialBlankLine=!0,s++,u(f)}function d(f){if(ee(f))return e.enter(w.listItemPrefixWhitespace),e.consume(f),e.exit(w.listItemPrefixWhitespace),u;return i(f)}function u(f){return M(n.containerState,"expected state"),n.containerState.size=s+n.sliceSerialize(e.exit(w.listItemPrefix),!0).length,t(f)}}function v2(e,t,i){let n=this;return M(n.containerState,"expected state"),n.containerState._closeFlow=void 0,e.check(Qt,r,s);function r(a){return M(n.containerState,"expected state"),M(typeof n.containerState.size==="number","expected size"),n.containerState.furtherBlankLines=n.containerState.furtherBlankLines||n.containerState.initialBlankLine,ne(e,t,w.listItemIndent,n.containerState.size+1)(a)}function s(a){if(M(n.containerState,"expected state"),n.containerState.furtherBlankLines||!ee(a))return n.containerState.furtherBlankLines=void 0,n.containerState.initialBlankLine=void 0,o(a);return n.containerState.furtherBlankLines=void 0,n.containerState.initialBlankLine=void 0,e.attempt(w2,t,o)(a)}function o(a){return M(n.containerState,"expected state"),n.containerState._closeFlow=!0,n.interrupt=void 0,M(n.parser.constructs.disable.null,"expected `disable.null` to be populated"),ne(e,e.attempt(Ye,t,i),w.linePrefix,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)(a)}}function y2(e,t,i){let n=this;return M(n.containerState,"expected state"),M(typeof n.containerState.size==="number","expected size"),ne(e,r,w.listItemIndent,n.containerState.size+1);function r(s){M(n.containerState,"expected state");let o=n.events[n.events.length-1];return o&&o[1].type===w.listItemIndent&&o[2].sliceSerialize(o[1],!0).length===n.containerState.size?t(s):i(s)}}function x2(e){M(this.containerState,"expected state"),M(typeof this.containerState.type==="string","expected type"),e.exit(this.containerState.type)}function k2(e,t,i){let n=this;return M(n.parser.constructs.disable.null,"expected `disable.null` to be populated"),ne(e,r,w.listItemPrefixWhitespace,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize+1);function r(s){let o=n.events[n.events.length-1];return!ee(s)&&o&&o[1].type===w.listItemPrefixWhitespace?t(s):i(s)}}var la={name:"setextUnderline",resolveTo:S2,tokenize:C2};function S2(e,t){let i=new zi,n=e.length,r,s,o;while(n--)if(e[n][0]==="enter"){if(e[n][1].type===w.content){r=n;break}if(e[n][1].type===w.paragraph)s=n}else{if(e[n][1].type===w.content)i.add(n,1,[]);if(!o&&e[n][1].type===w.definition)o=n}M(s!==void 0,"expected a `text` index to be found"),M(r!==void 0,"expected a `text` index to be found"),M(e[r][2]===t,"enter context should be same"),M(e[e.length-1][2]===t,"enter context should be same");let a={type:w.setextHeading,start:{...e[r][1].start},end:{...e[e.length-1][1].end}};if(e[s][1].type=w.setextHeadingText,o)i.add(s,0,[["enter",a,t]]),i.add(o+1,0,[["exit",e[r][1],t]]),e[r][1].end={...e[o][1].end};else e[r][1]=a;return i.add(e.length,0,[["exit",a,t]]),i.consume(e),e}function C2(e,t,i){let n=this,r;return s;function s(c){let h=n.events.length,d;M(c===g.dash||c===g.equalsTo,"expected `=` or `-`");while(h--)if(n.events[h][1].type!==w.lineEnding&&n.events[h][1].type!==w.linePrefix&&n.events[h][1].type!==w.content){d=n.events[h][1].type===w.paragraph;break}if(!n.parser.lazy[n.now().line]&&(n.interrupt||d))return e.enter(w.setextHeadingLine),r=c,o(c);return i(c)}function o(c){return e.enter(w.setextHeadingLineSequence),a(c)}function a(c){if(c===r)return e.consume(c),a;return e.exit(w.setextHeadingLineSequence),ee(c)?ne(e,l,w.lineSuffix)(c):l(c)}function l(c){if(c===g.eof||q(c))return e.exit(w.setextHeadingLine),t(c);return i(c)}}var tb={tokenize:L2};function L2(e){let t=this,i=e.attempt(Qt,n,e.attempt(this.parser.constructs.flowInitial,r,ne(e,e.attempt(this.parser.constructs.flow,r,e.attempt(Rh,r)),w.linePrefix)));return i;function n(s){if(M(s===g.eof||q(s),"expected eol or eof"),s===g.eof){e.consume(s);return}return e.enter(w.lineEndingBlank),e.consume(s),e.exit(w.lineEndingBlank),t.currentConstruct=void 0,i}function r(s){if(M(s===g.eof||q(s),"expected eol or eof"),s===g.eof){e.consume(s);return}return e.enter(w.lineEnding),e.consume(s),e.exit(w.lineEnding),t.currentConstruct=void 0,i}}var ib={resolveAll:ob()},nb=sb("string"),rb=sb("text");function sb(e){return{resolveAll:ob(e==="text"?M2:void 0),tokenize:t};function t(i){let n=this,r=this.parser.constructs[e],s=i.attempt(r,o,a);return o;function o(h){return c(h)?s(h):a(h)}function a(h){if(h===g.eof){i.consume(h);return}return i.enter(w.data),i.consume(h),l}function l(h){if(c(h))return i.exit(w.data),s(h);return i.consume(h),l}function c(h){if(h===g.eof)return!0;let d=r[h],u=-1;if(d){M(Array.isArray(d),"expected `disable.null` to be populated");while(++u<d.length){let f=d[u];if(!f.previous||f.previous.call(n,n.previous))return!0}}return!1}}}function ob(e){return t;function t(i,n){let r=-1,s;while(++r<=i.length)if(s===void 0){if(i[r]&&i[r][1].type===w.data)s=r,r++}else if(!i[r]||i[r][1].type!==w.data){if(r!==s+2)i[s][1].end=i[r-1][1].end,i.splice(s+2,r-s-2),r=s+2;s=void 0}return e?e(i,n):i}}function M2(e,t){let i=new zi,n=0;while(++n<=e.length)if((n===e.length||e[n][1].type===w.lineEnding)&&e[n-1][1].type===w.data){let r=e[n-1][1],s=t.sliceStream(r),o=s.length,a=-1,l=0,c;while(o--){let h=s[o];if(typeof h==="string"){a=h.length;while(h.charCodeAt(a-1)===g.space)l++,a--;if(a)break;a=-1}else if(h===g.horizontalTab)c=!0,l++;else if(h===g.virtualSpace);else{o++;break}}if(t._contentTypeTextTrailing&&n===e.length)l=0;if(l){let h={type:n===e.length||c||l<P.hardBreakPrefixSizeMin?w.lineSuffix:w.hardBreakTrailing,start:{_bufferIndex:o?a:r.start._bufferIndex+a,_index:r.start._index+o,line:r.end.line,column:r.end.column-l,offset:r.end.offset-l},end:{...r.end}};if(r.end={...h.start},r.start.offset===r.end.offset)Object.assign(r,h);else i.add(n,0,[["enter",h,t],["exit",h,t]])}n++}return i.consume(e),e}var A2={[g.asterisk]:Ye,[g.plusSign]:Ye,[g.dash]:Ye,[g.digit0]:Ye,[g.digit1]:Ye,[g.digit2]:Ye,[g.digit3]:Ye,[g.digit4]:Ye,[g.digit5]:Ye,[g.digit6]:Ye,[g.digit7]:Ye,[g.digit8]:Ye,[g.digit9]:Ye,[g.greaterThan]:ea},E2={[g.leftSquareBracket]:Fh},T2={[g.horizontalTab]:us,[g.virtualSpace]:us,[g.space]:us},O2={[g.numberSign]:_h,[g.asterisk]:rn,[g.dash]:[la,rn],[g.lessThan]:Dh,[g.equalsTo]:la,[g.underscore]:rn,[g.graveAccent]:na,[g.tilde]:na},R2={[g.ampersand]:ia,[g.backslash]:ta},F2={[g.carriageReturn]:ps,[g.lineFeed]:ps,[g.carriageReturnLineFeed]:ps,[g.exclamationMark]:Bh,[g.ampersand]:ia,[g.asterisk]:hs,[g.lessThan]:[Eh,Ph],[g.leftSquareBracket]:Hh,[g.backslash]:[Ih,ta],[g.rightSquareBracket]:nn,[g.underscore]:hs,[g.graveAccent]:Th},I2={null:[hs,ib]},_2={null:[g.asterisk,g.underscore]},z2={null:[]};var ub=Gy(db(),1);var on=ub.default("micromark");function fb(e,t,i){let n={_bufferIndex:-1,_index:0,line:i&&i.line||1,column:i&&i.column||1,offset:i&&i.offset||0},r={},s=[],o=[],a=[],l=!0,c={attempt:j(A),check:j(V),consume:I,enter:R,exit:L,interrupt:j(V,{interrupt:!0})},h={code:g.eof,containerState:{},defineSkip:y,events:[],now:v,parser:e,previous:g.eof,sliceSerialize:m,sliceStream:b,write:f},d=t.tokenize.call(h,c),u;if(t.resolveAll)s.push(t);return h;function f(D){if(o=Oe(o,D),x(),o[o.length-1]!==g.eof)return[];return T(t,0),h.events=Di(s,h.events,h),h.events}function m(D,H){return iL(b(D),H)}function b(D){return tL(o,D)}function v(){let{_bufferIndex:D,_index:H,line:z,column:X,offset:ie}=n;return{_bufferIndex:D,_index:H,line:z,column:X,offset:ie}}function y(D){r[D.line]=D.column,B(),on("position: define skip: `%j`",n)}function x(){while(n._index<o.length){let D=o[n._index];if(typeof D==="string"){let H=n._index;if(n._bufferIndex<0)n._bufferIndex=0;while(n._index===H&&n._bufferIndex<D.length)S(D.charCodeAt(n._bufferIndex))}else S(D)}}function S(D){M(l===!0,"expected character to be consumed"),l=void 0,on("main: passing `%s` to %s",D,d&&d.name),u=D,M(typeof d==="function","expected state"),d=d(D)}function I(D){if(M(D===u,"expected given code to equal expected code"),on("consume: `%s`",D),M(l===void 0,"expected code to not have been consumed: this might be because `return x(code)` instead of `return x` was used"),M(D===null?h.events.length===0||h.events[h.events.length-1][0]==="exit":h.events[h.events.length-1][0]==="enter","expected last token to be open"),q(D))n.line++,n.column=1,n.offset+=D===g.carriageReturnLineFeed?2:1,B(),on("position: after eol: `%j`",n);else if(D!==g.virtualSpace)n.column++,n.offset++;if(n._bufferIndex<0)n._index++;else if(n._bufferIndex++,n._bufferIndex===o[n._index].length)n._bufferIndex=-1,n._index++;h.previous=D,l=!0}function R(D,H){let z=H||{};return z.type=D,z.start=v(),M(typeof D==="string","expected string type"),M(D.length>0,"expected non-empty string"),on("enter: `%s`",D),h.events.push(["enter",z,h]),a.push(z),z}function L(D){M(typeof D==="string","expected string type"),M(D.length>0,"expected non-empty string");let H=a.pop();return M(H,"cannot close w/o open tokens"),H.end=v(),M(D===H.type,"expected exit token to match current token"),M(!(H.start._index===H.end._index&&H.start._bufferIndex===H.end._bufferIndex),"expected non-empty token (`"+D+"`)"),on("exit: `%s`",H.type),h.events.push(["exit",H,h]),H}function A(D,H){T(D,H.from)}function V(D,H){H.restore()}function j(D,H){return z;function z(X,ie,ye){let be,C,pe,de;return Array.isArray(X)?ce(X):("tokenize"in X)?ce([X]):k(X);function k(Ce){return ar;function ar(Jt){let un=Jt!==null&&Ce[Jt],fn=Jt!==null&&Ce.null,ks=[...Array.isArray(un)?un:un?[un]:[],...Array.isArray(fn)?fn:fn?[fn]:[]];return ce(ks)(Jt)}}function ce(Ce){if(be=Ce,C=0,Ce.length===0)return M(ye,"expected `bogusState` to be given"),ye;return xe(Ce[C])}function xe(Ce){return ar;function ar(Jt){if(de=U(),pe=Ce,!Ce.partial)h.currentConstruct=Ce;if(M(h.parser.constructs.disable.null,"expected `disable.null` to be populated"),Ce.name&&h.parser.constructs.disable.null.includes(Ce.name))return ct(Jt);return Ce.tokenize.call(H?Object.assign(Object.create(h),H):h,c,tt,ct)(Jt)}}function tt(Ce){return M(Ce===u,"expected code"),l=!0,D(pe,de),ie}function ct(Ce){if(M(Ce===u,"expected code"),l=!0,de.restore(),++C<be.length)return xe(be[C]);return ye}}}function T(D,H){if(D.resolveAll&&!s.includes(D))s.push(D);if(D.resolve)Ne(h.events,H,h.events.length-H,D.resolve(h.events.slice(H),h));if(D.resolveTo)h.events=D.resolveTo(h.events,h);M(D.partial||h.events.length===0||h.events[h.events.length-1][0]==="exit","expected last token to end")}function U(){let D=v(),{previous:H,currentConstruct:z}=h,X=h.events.length,ie=Array.from(a);return{from:X,restore:ye};function ye(){n=D,h.previous=H,h.currentConstruct=z,h.events.length=X,a=ie,B(),on("position: restore: `%j`",n)}}function B(){if(n.line in r&&n.column<2)n.column=r[n.line],n.offset+=r[n.line]-1}}function tL(e,t){let i=t.start._index,n=t.start._bufferIndex,r=t.end._index,s=t.end._bufferIndex,o;if(i===r)M(s>-1,"expected non-negative end buffer index"),M(n>-1,"expected non-negative start buffer index"),o=[e[i].slice(n,s)];else{if(o=e.slice(i,r),n>-1){let a=o[0];if(typeof a==="string")o[0]=a.slice(n);else M(n===0,"expected `startBufferIndex` to be `0`"),o.shift()}if(s>0)o.push(e[r].slice(0,s))}return o}function iL(e,t){let i=-1,n=[],r;while(++i<e.length){let s=e[i],o;if(typeof s==="string")o=s;else switch(s){case g.carriageReturn:{o=Je.cr;break}case g.lineFeed:{o=Je.lf;break}case g.carriageReturnLineFeed:{o=Je.cr+Je.lf;break}case g.horizontalTab:{o=t?Je.space:Je.ht;break}case g.virtualSpace:{if(!t&&r)continue;o=Je.space;break}default:M(typeof s==="number","expected number"),o=String.fromCharCode(s)}r=s===g.horizontalTab,n.push(o)}return n.join("")}function pb(e){let n={constructs:Xo([Nh,...(e||{}).extensions||[]]),content:r(Uw),defined:[],document:r(Xw),flow:r(tb),lazy:{},string:r(nb),text:r(rb)};return n;function r(s){return o;function o(a){return fb(n,s,a)}}}function gb(e){while(!ra(e));return e}var mb=/[\0\t\n\r]/g;function wb(){let e=1,t="",i=!0,n;return r;function r(s,o,a){s=t+(typeof s==="string"?s.toString():new TextDecoder(o||void 0).decode(s));let l=[],c=0;if(t="",i){if(s.charCodeAt(0)===g.byteOrderMarker)c++;i=void 0}while(c<s.length){mb.lastIndex=c;let h=mb.exec(s),d=h&&h.index!==void 0?h.index:s.length,u=s.charCodeAt(d);if(!h){t=s.slice(c);break}if(u===g.lf&&c===d&&n)l.push(g.carriageReturnLineFeed),n=void 0;else{if(n)l.push(g.carriageReturn),n=void 0;if(c<d)l.push(s.slice(c,d)),e+=d-c;switch(u){case g.nul:{l.push(g.replacementCharacter),e++;break}case g.ht:{let f=Math.ceil(e/P.tabSize)*P.tabSize;l.push(g.horizontalTab);while(e++<f)l.push(g.virtualSpace);break}case g.lf:{l.push(g.lineFeed),e=1;break}default:n=!0,e=1}}c=d+1}if(a){if(n)l.push(g.carriageReturn);if(t)l.push(t);l.push(g.eof)}return l}}function bb(e,t,i){if(typeof t!=="string")i=t,t=void 0;return Kw(i)(gb(pb(i).document().write(wb()(e,t,!0))))}var nL={tokenize:lL,partial:!0},vb={tokenize:cL,partial:!0},yb={tokenize:hL,partial:!0},xb={tokenize:dL,partial:!0},rL={tokenize:uL,partial:!0},kb={name:"wwwAutolink",tokenize:oL,previous:Cb},Sb={name:"protocolAutolink",tokenize:aL,previous:Lb},fi={name:"emailAutolink",tokenize:sL,previous:Mb},Xt={};function Wh(){return{text:Xt}}var an=g.digit0;while(an<g.leftCurlyBrace)if(Xt[an]=fi,an++,an===g.colon)an=g.uppercaseA;else if(an===g.leftSquareBracket)an=g.lowercaseA;Xt[g.plusSign]=fi;Xt[g.dash]=fi;Xt[g.dot]=fi;Xt[g.underscore]=fi;Xt[g.uppercaseH]=[fi,Sb];Xt[g.lowercaseH]=[fi,Sb];Xt[g.uppercaseW]=[fi,kb];Xt[g.lowercaseW]=[fi,kb];function sL(e,t,i){let n=this,r,s;return o;function o(d){if(!qh(d)||!Mb.call(n,n.previous)||Gh(n.events))return i(d);return e.enter("literalAutolink"),e.enter("literalAutolinkEmail"),a(d)}function a(d){if(qh(d))return e.consume(d),a;if(d===g.atSign)return e.consume(d),l;return i(d)}function l(d){if(d===g.dot)return e.check(rL,h,c)(d);if(d===g.dash||d===g.underscore||Ae(d))return s=!0,e.consume(d),l;return h(d)}function c(d){return e.consume(d),r=!0,l}function h(d){if(s&&r&&_e(n.previous))return e.exit("literalAutolinkEmail"),e.exit("literalAutolink"),t(d);return i(d)}}function oL(e,t,i){let n=this;return r;function r(o){if(o!==g.uppercaseW&&o!==g.lowercaseW||!Cb.call(n,n.previous)||Gh(n.events))return i(o);return e.enter("literalAutolink"),e.enter("literalAutolinkWww"),e.check(nL,e.attempt(vb,e.attempt(yb,s),i),i)(o)}function s(o){return e.exit("literalAutolinkWww"),e.exit("literalAutolink"),t(o)}}function aL(e,t,i){let n=this,r="",s=!1;return o;function o(d){if((d===g.uppercaseH||d===g.lowercaseH)&&Lb.call(n,n.previous)&&!Gh(n.events))return e.enter("literalAutolink"),e.enter("literalAutolinkHttp"),r+=String.fromCodePoint(d),e.consume(d),a;return i(d)}function a(d){if(_e(d)&&r.length<5)return r+=String.fromCodePoint(d),e.consume(d),a;if(d===g.colon){let u=r.toLowerCase();if(u==="http"||u==="https")return e.consume(d),l}return i(d)}function l(d){if(d===g.slash){if(e.consume(d),s)return c;return s=!0,l}return i(d)}function c(d){return d===g.eof||en(d)||re(d)||Ii(d)||cs(d)?i(d):e.attempt(vb,e.attempt(yb,h),i)(d)}function h(d){return e.exit("literalAutolinkHttp"),e.exit("literalAutolink"),t(d)}}function lL(e,t,i){let n=0;return r;function r(o){if((o===g.uppercaseW||o===g.lowercaseW)&&n<3)return n++,e.consume(o),r;if(o===g.dot&&n===3)return e.consume(o),s;return i(o)}function s(o){return o===g.eof?i(o):t(o)}}function cL(e,t,i){let n,r,s;return o;function o(c){if(c===g.dot||c===g.underscore)return e.check(xb,l,a)(c);if(c===g.eof||re(c)||Ii(c)||c!==g.dash&&cs(c))return l(c);return s=!0,e.consume(c),o}function a(c){if(c===g.underscore)n=!0;else r=n,n=void 0;return e.consume(c),o}function l(c){if(r||n||!s)return i(c);return t(c)}}function hL(e,t){let i=0,n=0;return r;function r(o){if(o===g.leftParenthesis)return i++,e.consume(o),r;if(o===g.rightParenthesis&&n<i)return s(o);if(o===g.exclamationMark||o===g.quotationMark||o===g.ampersand||o===g.apostrophe||o===g.rightParenthesis||o===g.asterisk||o===g.comma||o===g.dot||o===g.colon||o===g.semicolon||o===g.lessThan||o===g.questionMark||o===g.rightSquareBracket||o===g.underscore||o===g.tilde)return e.check(xb,t,s)(o);if(o===g.eof||re(o)||Ii(o))return t(o);return e.consume(o),r}function s(o){if(o===g.rightParenthesis)n++;return e.consume(o),r}}function dL(e,t,i){return n;function n(a){if(a===g.exclamationMark||a===g.quotationMark||a===g.apostrophe||a===g.rightParenthesis||a===g.asterisk||a===g.comma||a===g.dot||a===g.colon||a===g.semicolon||a===g.questionMark||a===g.underscore||a===g.tilde)return e.consume(a),n;if(a===g.ampersand)return e.consume(a),s;if(a===g.rightSquareBracket)return e.consume(a),r;if(a===g.lessThan||a===g.eof||re(a)||Ii(a))return t(a);return i(a)}function r(a){if(a===g.eof||a===g.leftParenthesis||a===g.leftSquareBracket||re(a)||Ii(a))return t(a);return n(a)}function s(a){return _e(a)?o(a):i(a)}function o(a){if(a===g.semicolon)return e.consume(a),n;if(_e(a))return e.consume(a),o;return i(a)}}function uL(e,t,i){return n;function n(s){return e.consume(s),r}function r(s){return Ae(s)?i(s):t(s)}}function Cb(e){return e===g.eof||e===g.leftParenthesis||e===g.asterisk||e===g.underscore||e===g.leftSquareBracket||e===g.rightSquareBracket||e===g.tilde||re(e)}function Lb(e){return!_e(e)}function Mb(e){return!(e===g.slash||qh(e))}function qh(e){return e===g.plusSign||e===g.dash||e===g.dot||e===g.underscore||Ae(e)}function Gh(e){let t=e.length,i=!1;while(t--){let n=e[t][1];if((n.type==="labelLink"||n.type==="labelImage")&&!n._balanced){i=!0;break}if(n._gfmAutolinkLiteralWalkedInto){i=!1;break}}if(e.length>0&&!i)e[e.length-1][1]._gfmAutolinkLiteralWalkedInto=!0;return i}function jh(){return{exit:{literalAutolinkEmail:pL,literalAutolinkHttp:gL,literalAutolinkWww:fL}}}function fL(e){$h.call(this,e,"http://")}function pL(e){$h.call(this,e,"mailto:")}function gL(e){$h.call(this,e)}function $h(e,t){let i=this.sliceSerialize(e);this.tag('<a href="'+Yt((t||"")+i)+'">'),this.raw(this.encode(i)),this.tag("</a>")}var mL={tokenize:SL,partial:!0};function Kh(){return{document:{[g.leftSquareBracket]:{name:"gfmFootnoteDefinition",tokenize:yL,continuation:{tokenize:xL},exit:kL}},text:{[g.leftSquareBracket]:{name:"gfmFootnoteCall",tokenize:vL},[g.rightSquareBracket]:{name:"gfmPotentialFootnoteCall",add:"after",tokenize:wL,resolveTo:bL}}}}function wL(e,t,i){let n=this,r=n.events.length,s=n.parser.gfmFootnotes||(n.parser.gfmFootnotes=[]),o;while(r--){let l=n.events[r][1];if(l.type===w.labelImage){o=l;break}if(l.type==="gfmFootnoteCall"||l.type===w.labelLink||l.type===w.label||l.type===w.image||l.type===w.link)break}return a;function a(l){if(M(l===g.rightSquareBracket,"expected `]`"),!o||!o._balanced)return i(l);let c=et(n.sliceSerialize({start:o.end,end:n.now()}));if(c.codePointAt(0)!==g.caret||!s.includes(c.slice(1)))return i(l);return e.enter("gfmFootnoteCallLabelMarker"),e.consume(l),e.exit("gfmFootnoteCallLabelMarker"),t(l)}}function bL(e,t){let i=e.length,n;while(i--)if(e[i][1].type===w.labelImage&&e[i][0]==="enter"){n=e[i][1];break}M(n,"expected `labelStart` to resolve"),e[i+1][1].type=w.data,e[i+3][1].type="gfmFootnoteCallLabelMarker";let r={type:"gfmFootnoteCall",start:Object.assign({},e[i+3][1].start),end:Object.assign({},e[e.length-1][1].end)},s={type:"gfmFootnoteCallMarker",start:Object.assign({},e[i+3][1].end),end:Object.assign({},e[i+3][1].end)};s.end.column++,s.end.offset++,s.end._bufferIndex++;let o={type:"gfmFootnoteCallString",start:Object.assign({},s.end),end:Object.assign({},e[e.length-1][1].start)},a={type:w.chunkString,contentType:"string",start:Object.assign({},o.start),end:Object.assign({},o.end)},l=[e[i+1],e[i+2],["enter",r,t],e[i+3],e[i+4],["enter",s,t],["exit",s,t],["enter",o,t],["enter",a,t],["exit",a,t],["exit",o,t],e[e.length-2],e[e.length-1],["exit",r,t]];return e.splice(i,e.length-i+1,...l),e}function vL(e,t,i){let n=this,r=n.parser.gfmFootnotes||(n.parser.gfmFootnotes=[]),s=0,o;return a;function a(d){return M(d===g.leftSquareBracket,"expected `[`"),e.enter("gfmFootnoteCall"),e.enter("gfmFootnoteCallLabelMarker"),e.consume(d),e.exit("gfmFootnoteCallLabelMarker"),l}function l(d){if(d!==g.caret)return i(d);return e.enter("gfmFootnoteCallMarker"),e.consume(d),e.exit("gfmFootnoteCallMarker"),e.enter("gfmFootnoteCallString"),e.enter("chunkString").contentType="string",c}function c(d){if(s>P.linkReferenceSizeMax||d===g.rightSquareBracket&&!o||d===g.eof||d===g.leftSquareBracket||re(d))return i(d);if(d===g.rightSquareBracket){e.exit("chunkString");let u=e.exit("gfmFootnoteCallString");if(!r.includes(et(n.sliceSerialize(u))))return i(d);return e.enter("gfmFootnoteCallLabelMarker"),e.consume(d),e.exit("gfmFootnoteCallLabelMarker"),e.exit("gfmFootnoteCall"),t}if(!re(d))o=!0;return s++,e.consume(d),d===g.backslash?h:c}function h(d){if(d===g.leftSquareBracket||d===g.backslash||d===g.rightSquareBracket)return e.consume(d),s++,c;return c(d)}}function yL(e,t,i){let n=this,r=n.parser.gfmFootnotes||(n.parser.gfmFootnotes=[]),s,o=0,a;return l;function l(m){return M(m===g.leftSquareBracket,"expected `[`"),e.enter("gfmFootnoteDefinition")._container=!0,e.enter("gfmFootnoteDefinitionLabel"),e.enter("gfmFootnoteDefinitionLabelMarker"),e.consume(m),e.exit("gfmFootnoteDefinitionLabelMarker"),c}function c(m){if(m===g.caret)return e.enter("gfmFootnoteDefinitionMarker"),e.consume(m),e.exit("gfmFootnoteDefinitionMarker"),e.enter("gfmFootnoteDefinitionLabelString"),e.enter("chunkString").contentType="string",h;return i(m)}function h(m){if(o>P.linkReferenceSizeMax||m===g.rightSquareBracket&&!a||m===g.eof||m===g.leftSquareBracket||re(m))return i(m);if(m===g.rightSquareBracket){e.exit("chunkString");let b=e.exit("gfmFootnoteDefinitionLabelString");return s=et(n.sliceSerialize(b)),e.enter("gfmFootnoteDefinitionLabelMarker"),e.consume(m),e.exit("gfmFootnoteDefinitionLabelMarker"),e.exit("gfmFootnoteDefinitionLabel"),u}if(!re(m))a=!0;return o++,e.consume(m),m===g.backslash?d:h}function d(m){if(m===g.leftSquareBracket||m===g.backslash||m===g.rightSquareBracket)return e.consume(m),o++,h;return h(m)}function u(m){if(m===g.colon){if(e.enter("definitionMarker"),e.consume(m),e.exit("definitionMarker"),!r.includes(s))r.push(s);return ne(e,f,"gfmFootnoteDefinitionWhitespace")}return i(m)}function f(m){return t(m)}}function xL(e,t,i){return e.check(Qt,t,e.attempt(mL,t,i))}function kL(e){e.exit("gfmFootnoteDefinition")}function SL(e,t,i){let n=this;return ne(e,r,"gfmFootnoteDefinitionIndent",P.tabSize+1);function r(s){let o=n.events[n.events.length-1];return o&&o[1].type==="gfmFootnoteDefinitionIndent"&&o[2].sliceSerialize(o[1],!0).length===P.tabSize?t(s):i(s)}}var CL={}.hasOwnProperty,LL={};function Ab(e,t){return"Back to reference "+(e+1)+(t>1?"-"+t:"")}function Uh(e){let t=e||LL,i=t.label||"Footnotes",n=t.labelTagName||"h2",r=t.labelAttributes===null||t.labelAttributes===void 0?'class="sr-only"':t.labelAttributes,s=t.backLabel||Ab,o=t.clobberPrefix===null||t.clobberPrefix===void 0?"user-content-":t.clobberPrefix;return{enter:{gfmFootnoteDefinition(){this.getData("tightStack").push(!1)},gfmFootnoteDefinitionLabelString(){this.buffer()},gfmFootnoteCallString(){this.buffer()}},exit:{gfmFootnoteDefinition(){let a=this.getData("gfmFootnoteDefinitions"),l=this.getData("gfmFootnoteDefinitionStack");M(l,"expected `footnoteStack`");let c=this.getData("tightStack"),h=l.pop(),d=this.resume();if(M(h,"expected to be in a footnote"),!a)this.setData("gfmFootnoteDefinitions",a={});if(!CL.call(a,h))a[h]=d;c.pop(),this.setData("slurpOneLineEnding",!0),this.setData("lastWasTag")},gfmFootnoteDefinitionLabelString(a){let l=this.getData("gfmFootnoteDefinitionStack");if(!l)this.setData("gfmFootnoteDefinitionStack",l=[]);l.push(et(this.sliceSerialize(a))),this.resume(),this.buffer()},gfmFootnoteCallString(a){let l=this.getData("gfmFootnoteCallOrder"),c=this.getData("gfmFootnoteCallCounts"),h=et(this.sliceSerialize(a)),d;if(this.resume(),!l)this.setData("gfmFootnoteCallOrder",l=[]);if(!c)this.setData("gfmFootnoteCallCounts",c={});let u=l.indexOf(h),f=Yt(h.toLowerCase());if(u===-1)l.push(h),c[h]=1,d=l.length;else c[h]++,d=u+1;let m=c[h];this.tag('<sup><a href="#'+o+"fn-"+f+'" id="'+o+"fnref-"+f+(m>1?"-"+m:"")+'" data-footnote-ref="" aria-describedby="footnote-label">'+String(d)+"</a></sup>")},null(){let a=this.getData("gfmFootnoteCallOrder")||[],l=this.getData("gfmFootnoteCallCounts")||{},c=this.getData("gfmFootnoteDefinitions")||{},h=-1;if(a.length>0)this.lineEndingIfNeeded(),this.tag('<section data-footnotes="" class="footnotes"><'+n+' id="footnote-label"'+(r?" "+r:"")+">"),this.raw(this.encode(i)),this.tag("</"+n+">"),this.lineEndingIfNeeded(),this.tag("<ol>");while(++h<a.length){let d=a[h],u=Yt(d.toLowerCase()),f=0,m=[];while(++f<=l[d])m.push('<a href="#'+o+"fnref-"+u+(f>1?"-"+f:"")+'" data-footnote-backref="" aria-label="'+this.encode(typeof s==="string"?s:s(h,f))+'" class="data-footnote-backref">↩'+(f>1?"<sup>"+f+"</sup>":"")+"</a>");let b=m.join(" "),v=!1;if(this.lineEndingIfNeeded(),this.tag('<li id="'+o+"fn-"+u+'">'),this.lineEndingIfNeeded(),this.tag(c[d].replace(/<\/p>(?:\r?\n|\r)?$/,function(y){return v=!0," "+b+y})),!v)this.lineEndingIfNeeded(),this.tag(b);this.lineEndingIfNeeded(),this.tag("</li>")}if(a.length>0)this.lineEndingIfNeeded(),this.tag("</ol>"),this.lineEndingIfNeeded(),this.tag("</section>")}}}}function Yh(){return{enter:{strikethrough(){this.tag("<del>")}},exit:{strikethrough(){this.tag("</del>")}}}}function Qh(e){let i=(e||{}).singleTilde,n={name:"strikethrough",tokenize:s,resolveAll:r};if(i===null||i===void 0)i=!0;return{text:{[g.tilde]:n},insideSpan:{null:[n]},attentionMarkers:{null:[g.tilde]}};function r(o,a){let l=-1;while(++l<o.length)if(o[l][0]==="enter"&&o[l][1].type==="strikethroughSequenceTemporary"&&o[l][1]._close){let c=l;while(c--)if(o[c][0]==="exit"&&o[c][1].type==="strikethroughSequenceTemporary"&&o[c][1]._open&&o[l][1].end.offset-o[l][1].start.offset===o[c][1].end.offset-o[c][1].start.offset){o[l][1].type="strikethroughSequence",o[c][1].type="strikethroughSequence";let h={type:"strikethrough",start:Object.assign({},o[c][1].start),end:Object.assign({},o[l][1].end)},d={type:"strikethroughText",start:Object.assign({},o[c][1].end),end:Object.assign({},o[l][1].start)},u=[["enter",h,a],["enter",o[c][1],a],["exit",o[c][1],a],["enter",d,a]],f=a.parser.constructs.insideSpan.null;if(f)Ne(u,u.length,0,Di(f,o.slice(c+1,l),a));Ne(u,u.length,0,[["exit",d,a],["enter",o[l][1],a],["exit",o[l][1],a],["exit",h,a]]),Ne(o,c-1,l-c+3,u),l=c+u.length-2;break}}l=-1;while(++l<o.length)if(o[l][1].type==="strikethroughSequenceTemporary")o[l][1].type=w.data;return o}function s(o,a,l){let c=this.previous,h=this.events,d=0;return u;function u(m){if(M(m===g.tilde,"expected `~`"),c===g.tilde&&h[h.length-1][1].type!==w.characterEscape)return l(m);return o.enter("strikethroughSequenceTemporary"),f(m)}function f(m){let b=Xn(c);if(m===g.tilde){if(d>1)return l(m);return o.consume(m),d++,f}if(d<2&&!i)return l(m);let v=o.exit("strikethroughSequenceTemporary"),y=Xn(m);return v._open=!y||y===P.attentionSideAfter&&Boolean(b),v._close=!b||b===P.attentionSideAfter&&Boolean(y),a(m)}}}var Xh={none:"",left:' align="left"',right:' align="right"',center:' align="center"'};function Zh(){return{enter:{table(e){let t=e._align;M(t,"expected `_align`"),this.lineEndingIfNeeded(),this.tag("<table>"),this.setData("tableAlign",t)},tableBody(){this.tag("<tbody>")},tableData(){let e=this.getData("tableAlign"),t=this.getData("tableColumn");M(e,"expected `tableAlign`"),M(typeof t==="number","expected `tableColumn`");let i=Xh[e[t]];if(i===void 0)this.buffer();else this.lineEndingIfNeeded(),this.tag("<td"+i+">")},tableHead(){this.lineEndingIfNeeded(),this.tag("<thead>")},tableHeader(){let e=this.getData("tableAlign"),t=this.getData("tableColumn");M(e,"expected `tableAlign`"),M(typeof t==="number","expected `tableColumn`");let i=Xh[e[t]];this.lineEndingIfNeeded(),this.tag("<th"+i+">")},tableRow(){this.setData("tableColumn",0),this.lineEndingIfNeeded(),this.tag("<tr>")}},exit:{codeTextData(e){let t=this.sliceSerialize(e);if(this.getData("tableAlign"))t=t.replace(/\\([\\|])/g,ML);this.raw(this.encode(t))},table(){this.setData("tableAlign"),this.setData("slurpAllLineEndings"),this.lineEndingIfNeeded(),this.tag("</table>")},tableBody(){this.lineEndingIfNeeded(),this.tag("</tbody>")},tableData(){let e=this.getData("tableAlign"),t=this.getData("tableColumn");if(M(e,"expected `tableAlign`"),M(typeof t==="number","expected `tableColumn`"),t in e)this.tag("</td>"),this.setData("tableColumn",t+1);else this.resume()},tableHead(){this.lineEndingIfNeeded(),this.tag("</thead>")},tableHeader(){let e=this.getData("tableColumn");M(typeof e==="number","expected `tableColumn`"),this.tag("</th>"),this.setData("tableColumn",e+1)},tableRow(){let e=this.getData("tableAlign"),t=this.getData("tableColumn");M(e,"expected `tableAlign`"),M(typeof t==="number","expected `tableColumn`");while(t<e.length)this.lineEndingIfNeeded(),this.tag("<td"+Xh[e[t]]+"></td>"),t++;this.setData("tableColumn",t),this.lineEndingIfNeeded(),this.tag("</tr>")}}}}function ML(e,t){return t==="|"?t:e}class Jh{constructor(){this.map=[],this.index=new Map}add(e,t,i){AL(this,e,t,i)}consume(e){if(this.map.sort(function(r,s){return r[0]-s[0]}),this.map.length===0)return;let t=this.map.length,i=[];while(t>0)t-=1,i.push(e.slice(this.map[t][0]+this.map[t][1]),this.map[t][2]),e.length=this.map[t][0];i.push(e.slice()),e.length=0;let n=i.pop();while(n){for(let r of n)e.push(r);n=i.pop()}this.map.length=0,this.index.clear()}}function AL(e,t,i,n){if(i===0&&n.length===0)return;let r=e.index.get(t);if(r){r[1]+=i,r[2].push(...n);return}let s=[t,i,n];e.map.push(s),e.index.set(t,s)}function Eb(e,t){M(e[t][1].type==="table","expected table");let i=!1,n=[];while(t<e.length){let r=e[t];if(i){if(r[0]==="enter"){if(r[1].type==="tableContent")n.push(e[t+1][1].type==="tableDelimiterMarker"?"left":"none")}else if(r[1].type==="tableContent"){if(e[t-1][1].type==="tableDelimiterMarker"){let s=n.length-1;n[s]=n[s]==="left"?"center":"right"}}else if(r[1].type==="tableDelimiterRow")break}else if(r[0]==="enter"&&r[1].type==="tableDelimiterRow")i=!0;t+=1}return n}function ed(){return{flow:{null:{name:"table",tokenize:EL,resolveAll:TL}}}}function EL(e,t,i){let n=this,r=0,s=0,o;return a;function a(T){let U=n.events.length-1;while(U>-1){let{type:H}=n.events[U][1];if(H===w.lineEnding||H===w.linePrefix)U--;else break}let B=U>-1?n.events[U][1].type:null,D=B==="tableHead"||B==="tableRow"?L:l;if(D===L&&n.parser.lazy[n.now().line])return i(T);return D(T)}function l(T){return e.enter("tableHead"),e.enter("tableRow"),c(T)}function c(T){if(T===g.verticalBar)return h(T);return o=!0,s+=1,h(T)}function h(T){if(T===g.eof)return i(T);if(q(T)){if(s>1)return s=0,n.interrupt=!0,e.exit("tableRow"),e.enter(w.lineEnding),e.consume(T),e.exit(w.lineEnding),f;return i(T)}if(ee(T))return ne(e,h,w.whitespace)(T);if(s+=1,o)o=!1,r+=1;if(T===g.verticalBar)return e.enter("tableCellDivider"),e.consume(T),e.exit("tableCellDivider"),o=!0,h;return e.enter(w.data),d(T)}function d(T){if(T===g.eof||T===g.verticalBar||re(T))return e.exit(w.data),h(T);return e.consume(T),T===g.backslash?u:d}function u(T){if(T===g.backslash||T===g.verticalBar)return e.consume(T),d;return d(T)}function f(T){if(n.interrupt=!1,n.parser.lazy[n.now().line])return i(T);if(e.enter("tableDelimiterRow"),o=!1,ee(T))return M(n.parser.constructs.disable.null,"expected `disabled.null`"),ne(e,m,w.linePrefix,n.parser.constructs.disable.null.includes("codeIndented")?void 0:P.tabSize)(T);return m(T)}function m(T){if(T===g.dash||T===g.colon)return v(T);if(T===g.verticalBar)return o=!0,e.enter("tableCellDivider"),e.consume(T),e.exit("tableCellDivider"),b;return R(T)}function b(T){if(ee(T))return ne(e,v,w.whitespace)(T);return v(T)}function v(T){if(T===g.colon)return s+=1,o=!0,e.enter("tableDelimiterMarker"),e.consume(T),e.exit("tableDelimiterMarker"),y;if(T===g.dash)return s+=1,y(T);if(T===g.eof||q(T))return I(T);return R(T)}function y(T){if(T===g.dash)return e.enter("tableDelimiterFiller"),x(T);return R(T)}function x(T){if(T===g.dash)return e.consume(T),x;if(T===g.colon)return o=!0,e.exit("tableDelimiterFiller"),e.enter("tableDelimiterMarker"),e.consume(T),e.exit("tableDelimiterMarker"),S;return e.exit("tableDelimiterFiller"),S(T)}function S(T){if(ee(T))return ne(e,I,w.whitespace)(T);return I(T)}function I(T){if(T===g.verticalBar)return m(T);if(T===g.eof||q(T)){if(!o||r!==s)return R(T);return e.exit("tableDelimiterRow"),e.exit("tableHead"),t(T)}return R(T)}function R(T){return i(T)}function L(T){return e.enter("tableRow"),A(T)}function A(T){if(T===g.verticalBar)return e.enter("tableCellDivider"),e.consume(T),e.exit("tableCellDivider"),A;if(T===g.eof||q(T))return e.exit("tableRow"),t(T);if(ee(T))return ne(e,A,w.whitespace)(T);return e.enter(w.data),V(T)}function V(T){if(T===g.eof||T===g.verticalBar||re(T))return e.exit(w.data),A(T);return e.consume(T),T===g.backslash?j:V}function j(T){if(T===g.backslash||T===g.verticalBar)return e.consume(T),V;return V(T)}}function TL(e,t){let i=-1,n=!0,r=0,s=[0,0,0,0],o=[0,0,0,0],a=!1,l=0,c,h,d,u=new Jh;while(++i<e.length){let f=e[i],m=f[1];if(f[0]==="enter"){if(m.type==="tableHead"){if(a=!1,l!==0)M(c,"there should be a table opening"),Tb(u,t,l,c,h),h=void 0,l=0;c={type:"table",start:Object.assign({},m.start),end:Object.assign({},m.end)},u.add(i,0,[["enter",c,t]])}else if(m.type==="tableRow"||m.type==="tableDelimiterRow"){if(n=!0,d=void 0,s=[0,0,0,0],o=[0,i+1,0,0],a)a=!1,h={type:"tableBody",start:Object.assign({},m.start),end:Object.assign({},m.end)},u.add(i,0,[["enter",h,t]]);r=m.type==="tableDelimiterRow"?2:h?3:1}else if(r&&(m.type===w.data||m.type==="tableDelimiterMarker"||m.type==="tableDelimiterFiller")){if(n=!1,o[2]===0){if(s[1]!==0)o[0]=o[1],d=da(u,t,s,r,void 0,d),s=[0,0,0,0];o[2]=i}}else if(m.type==="tableCellDivider")if(n)n=!1;else{if(s[1]!==0)o[0]=o[1],d=da(u,t,s,r,void 0,d);s=o,o=[s[1],i,0,0]}}else if(m.type==="tableHead")a=!0,l=i;else if(m.type==="tableRow"||m.type==="tableDelimiterRow"){if(l=i,s[1]!==0)o[0]=o[1],d=da(u,t,s,r,i,d);else if(o[1]!==0)d=da(u,t,o,r,i,d);r=0}else if(r&&(m.type===w.data||m.type==="tableDelimiterMarker"||m.type==="tableDelimiterFiller"))o[3]=i}if(l!==0)M(c,"expected table opening"),Tb(u,t,l,c,h);u.consume(t.events),i=-1;while(++i<t.events.length){let f=t.events[i];if(f[0]==="enter"&&f[1].type==="table")f[1]._align=Eb(t.events,i)}return e}function da(e,t,i,n,r,s){let o=n===1?"tableHeader":n===2?"tableDelimiter":"tableData",a="tableContent";if(i[0]!==0)M(s,"expected previous cell enter"),s.end=Object.assign({},tr(t.events,i[0])),e.add(i[0],0,[["exit",s,t]]);let l=tr(t.events,i[1]);if(s={type:o,start:Object.assign({},l),end:Object.assign({},l)},e.add(i[1],0,[["enter",s,t]]),i[2]!==0){let c=tr(t.events,i[2]),h=tr(t.events,i[3]),d={type:"tableContent",start:Object.assign({},c),end:Object.assign({},h)};if(e.add(i[2],0,[["enter",d,t]]),M(i[3]!==0),n!==2){let u=t.events[i[2]],f=t.events[i[3]];if(u[1].end=Object.assign({},f[1].end),u[1].type=w.chunkText,u[1].contentType=P.contentTypeText,i[3]>i[2]+1){let m=i[2]+1,b=i[3]-i[2]-1;e.add(m,b,[])}}e.add(i[3]+1,0,[["exit",d,t]])}if(r!==void 0)s.end=Object.assign({},tr(t.events,r)),e.add(r,0,[["exit",s,t]]),s=void 0;return s}function Tb(e,t,i,n,r){let s=[],o=tr(t.events,i);if(r)r.end=Object.assign({},o),s.push(["exit",r,t]);n.end=Object.assign({},o),s.push(["exit",n,t]),e.add(i+1,0,s)}function tr(e,t){let i=e[t],n=i[0]==="enter"?"start":"end";return i[1][n]}var Rb=/<(\/?)(iframe|noembed|noframes|plaintext|script|style|title|textarea|xmp)(?=[\t\n\f\r />])/gi,OL=new RegExp("^"+Rb.source,"i");function td(){return{exit:{htmlFlowData(e){Ob.call(this,e,Rb)},htmlTextData(e){Ob.call(this,e,OL)}}}}function Ob(e,t){let i=this.sliceSerialize(e);if(this.options.allowDangerousHtml)i=i.replace(t,"&lt;$1$2");this.raw(this.encode(i))}function id(){return{enter:{taskListCheck(){this.tag('<input type="checkbox" disabled="" ')}},exit:{taskListCheck(){this.tag("/>")},taskListCheckValueChecked(){this.tag('checked="" ')}}}}var RL={name:"tasklistCheck",tokenize:FL};function nd(){return{text:{[g.leftSquareBracket]:RL}}}function FL(e,t,i){let n=this;return r;function r(l){if(M(l===g.leftSquareBracket,"expected `[`"),n.previous!==g.eof||!n._gfmTasklistFirstContentOfListItem)return i(l);return e.enter("taskListCheck"),e.enter("taskListCheckMarker"),e.consume(l),e.exit("taskListCheckMarker"),s}function s(l){if(re(l))return e.enter("taskListCheckValueUnchecked"),e.consume(l),e.exit("taskListCheckValueUnchecked"),o;if(l===g.uppercaseX||l===g.lowercaseX)return e.enter("taskListCheckValueChecked"),e.consume(l),e.exit("taskListCheckValueChecked"),o;return i(l)}function o(l){if(l===g.rightSquareBracket)return e.enter("taskListCheckMarker"),e.consume(l),e.exit("taskListCheckMarker"),e.exit("taskListCheck"),a;return i(l)}function a(l){if(q(l))return t(l);if(ee(l))return e.check({tokenize:IL},t,i)(l);return i(l)}}function IL(e,t,i){return ne(e,n,w.whitespace);function n(r){return r===g.eof?i(r):t(r)}}function Fb(e){return Xo([Wh(),Kh(),Qh(e),ed(),nd()])}function Ib(e){return Zo([jh(),Uh(e),Yh(),Zh(),td(),id()])}var _L=2000,zL=20,DL=(e)=>{if("requestIdleCallback"in window)requestIdleCallback(e,{timeout:200});else setTimeout(e)},_b=(e)=>{let t=p("template");t.innerHTML=bb(e,{extensions:[Fb()],htmlExtensions:[Ib()]});for(let i of t.content.querySelectorAll("a[href]"))if(!i.getAttribute("href")?.startsWith("#"))i.setAttribute("target","_blank"),i.setAttribute("rel","noopener noreferrer");for(let i of t.content.querySelectorAll('li > input[type="checkbox"]')){let n=i.parentElement?.textContent?.trim()??"";if(n!=="")i.setAttribute("aria-label",n)}return[...t.content.childNodes]};class rd extends F{static properties={content:{}};static styles=[_,O`
      :host {
        display: block;
        min-width: 0;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      .content > :first-child {
        margin-block-start: 0;
      }

      .content > :last-child {
        margin-block-end: 0;
      }

      p,
      ul,
      ol,
      pre,
      blockquote,
      table {
        margin-block: 0 var(--gw-space-3);
      }

      h1,
      h2,
      h3,
      h4,
      h5,
      h6 {
        margin-block: var(--gw-space-4) var(--gw-space-2);
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        line-height: 1.3;
        color: var(--gw-color-text-strong);
      }

      h1 {
        font-size: var(--gw-font-size-l);
      }

      ul,
      ol {
        padding-inline-start: var(--gw-space-5);
      }

      li + li {
        margin-block-start: var(--gw-space-1);
      }

      li:has(> input[type="checkbox"]) {
        list-style: none;
      }

      a {
        color: var(--gw-color-link);
      }

      code {
        padding: 0.1em 0.3em;
        font-family: var(--gw-font-mono);
        font-size: 0.9em;
        background: var(--gw-color-fill-neutral-resting);
        border-radius: var(--gw-radius-xs);
      }

      pre {
        max-height: var(--gw-markdown-code-max-height, 24rem);
        padding: var(--gw-space-3);
        overflow: auto;
        overscroll-behavior-x: contain;
        background: var(
          --gw-color-surface-lower,
          var(--gw-color-surface-default)
        );
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-control);
      }

      pre code {
        padding: 0;
        background: none;
        overflow-wrap: normal;
      }

      blockquote {
        padding-inline-start: var(--gw-space-3);
        margin-inline: 0;
        color: var(--gw-color-text-secondary);
        border-inline-start: 0.25rem solid var(--gw-color-border-normal);
      }

      table {
        display: block;
        max-width: 100%;
        overflow-x: auto;
        border-collapse: collapse;
      }

      th,
      td {
        padding: var(--gw-space-1) var(--gw-space-2);
        text-align: start;
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
      }

      th {
        font-weight: var(--gw-font-weight-strong);
      }

      hr {
        margin-block: var(--gw-space-4);
        border: 0;
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      img {
        max-width: 100%;
      }
    `];#e;#t;#i;constructor(){super();this.#e=p("div",{class:"content",part:"content"});this.#t=p("gw-skeleton-lines",{lines:3,hidden:!0});this.#i=0;this.content=""}#n(e,t){this.#t.hidden=!1,DL(()=>{if(t!==this.#i)return;let i=_b(e);this.#e.replaceChildren(),this.#t.hidden=!0;let n=()=>{if(t!==this.#i)return;if(this.#e.append(...i.splice(0,zL)),i.length>0)requestAnimationFrame(n)};n()})}create(e){e.append(this.#t,this.#e)}update(e){if(!e.has("content"))return;this.#i+=1;let t=this.content;if(t.length<=_L){this.#t.hidden=!0,this.#e.replaceChildren(..._b(t));return}this.#n(t,this.#i)}}rd.define("gw-markdown");class sd extends F{static properties={label:{},value:{type:"number"},min:{type:"number"},max:{type:"number"},high:{type:"number"},critical:{type:"number"},inverted:{type:"boolean"},display:{},caption:{},tone:{reflect:!0},loading:{type:"boolean",reflect:!0},unknownLabel:{attribute:"unknown-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      .top {
        display: flex;
        gap: var(--gw-space-2);
        justify-content: space-between;
        margin-block-end: var(--gw-space-1);
        font-size: var(--gw-font-size-s);
      }

      .value {
        font-variant-numeric: var(--gw-font-figures);
        color: var(--gw-color-text-strong);
      }

      .track {
        height: var(--gw-meter-height, 0.5rem);
        overflow: hidden;
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-pill);
      }

      .fill {
        height: 100%;
        background: var(--gw-meter-color, var(--gw-color-fill-accent-resting));
        border-radius: inherit;
        transition: width var(--gw-motion-slow) var(--gw-motion-easing);
      }

      /* Forced colors drop the fill's background, so it draws in the
         system's selection color */
      @media (forced-colors: active) {
        .fill {
          background: Highlight;
          forced-color-adjust: none;
        }
      }

      .bar {
        min-height: 0;
        height: var(--gw-meter-height, 0.5rem);
        --gw-skeleton-radius: var(--gw-radius-pill);
      }

      .caption {
        display: block;
        margin-block-start: var(--gw-space-1);
        overflow: hidden;
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .caption[hidden] {
        display: none;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;constructor(){super();this.#e=p("div",{class:"top",part:"top"});this.#t=p("span",{class:"label",part:"label"});this.#i=p("gw-skeleton-text",{style:"--gw-skeleton-width: 6rem"});this.#n=p("span",{class:"value",part:"value","aria-hidden":"true"});this.#s=p("gw-skeleton-text",{style:"--gw-skeleton-width: 2.5rem"});this.#o=p("div",{class:"fill",part:"fill"});this.#r=p("div",{class:"track",part:"track",role:"meter"},this.#o);this.#l=p("gw-skeleton",{class:"bar"});this.#a=p("span",{class:"caption",part:"caption"});this.#c=!1;this.label="",this.value=0,this.min=0,this.max=100,this.high=void 0,this.critical=void 0,this.inverted=!1,this.display="",this.caption="",this.tone=void 0,this.loading=!1,this.unknownLabel="Unknown"}get#h(){return this.value!==void 0&&Number.isFinite(this.value)?this.value:void 0}#d(e){let t=this.#h;if(e===void 0||t===void 0)return!1;return this.inverted?t<=e:t>=e}get#u(){if(this.tone!==void 0)return"var(--gw-tone)";if(this.#d(this.critical))return"var(--gw-color-danger)";if(this.#d(this.high))return"var(--gw-color-warning)";return"var(--gw-color-fill-accent-resting)"}create(e){this.#e.append(p("span",{},this.#t,this.#i),this.#n,this.#s),e.append(this.#e,this.#r,this.#l,this.#a)}update(e){let t=this.#h,i=this.max-this.min||1,n=t===void 0?0:Math.min(100,Math.max(0,(t-this.min)/i*100)),r=this.display||(t===void 0?"-":`${Math.round(n)}%`);if(E(this.#e,"aria-busy",this.loading?"true":null),this.#t.textContent=this.label,this.#i.hidden=!this.loading||this.label!=="",this.#n.textContent=r,this.#n.hidden=this.loading,this.#s.hidden=!this.loading,this.#r.hidden=this.loading,this.#l.hidden=!this.loading,this.#a.textContent=this.caption,this.#a.hidden=this.loading||this.caption==="",E(this.#r,"aria-label",this.label||null),E(this.#r,"aria-valuemin",this.min),E(this.#r,"aria-valuemax",this.max),E(this.#r,"aria-valuenow",t??this.min),E(this.#r,"aria-valuetext",t!==void 0||this.display!==""?r:this.unknownLabel),this.#o.style.width=`${n}%`,this.#o.style.setProperty("--gw-meter-color",this.#u),this.#c&&e.has("loading")&&!this.loading)Re(this.#n),Re(this.#a);this.#c=!0}}sd.define("gw-meter");var PL="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",ms=(e)=>e.value??e.href??e.label,zb=(e,t)=>(e.children??[]).some((i)=>ms(i)===t||zb(i,t));class od extends F{static properties={items:{type:"json"},current:{reflect:!0},label:{},storageKey:{attribute:"storage-key"}};static styles=[_,Qe(".link, .toggle"),O`
      :host {
        display: block;
        font-size: var(--gw-font-size-m);
      }

      ul {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 0;
        margin: 0;
        list-style: none;
      }

      ul[hidden] {
        display: none;
      }

      .heading {
        margin: var(--gw-space-4) 0 var(--gw-space-1);
        padding-inline: var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      li:first-child > .heading {
        margin-block-start: 0;
      }

      .row {
        display: flex;
        align-items: center;
        min-height: var(--gw-nav-list-row-height, 2.25rem);
        padding-inline-start: calc(
          var(--depth, 0) * var(--gw-nav-list-indent, 1.25rem)
        );
        border-radius: var(--gw-radius-control);
      }

      .row:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .row.current {
        background: var(
          --gw-nav-list-current-background,
          var(--gw-color-fill-accent-quiet)
        );
      }

      .toggle,
      .spacer {
        flex: none;
        width: 1.5rem;
        align-self: stretch;
      }

      .toggle {
        position: relative;
        display: grid;
        place-items: center;
        padding: 0;
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1rem;
      }

      .toggle:hover {
        color: var(--gw-color-text-primary);
      }

      .toggle:focus-visible,
      .link:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .toggle .icon {
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      :host(:dir(rtl)) .toggle[aria-expanded="false"] .icon {
        rotate: 180deg;
      }

      .link {
        position: relative;
        display: flex;
        flex: 1;
        gap: var(--gw-space-2);
        align-items: center;
        min-width: 0;
        min-height: var(--gw-nav-list-row-height, 2.25rem);
        padding: 0 var(--gw-space-2);
        font: inherit;
        color: var(--gw-color-text-primary);
        text-align: start;
        text-decoration: none;
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1.15rem;
      }

      .row.indented .link {
        padding-inline-start: 0;
      }

      .row.current .link {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-nav-list-current-color, var(--gw-color-text-strong));
      }

      .link .icon {
        color: var(--gw-color-text-secondary);
      }

      .row.current .link .icon {
        color: var(--gw-color-accent);
      }

      .label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      gw-chip {
        flex: none;
        --gw-chip-scale: var(--gw-nav-list-chip-scale, 0.6);
      }

      .count {
        flex: none;
        font-size: var(--gw-font-size-s);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-text-secondary);
      }

      @media (forced-colors: active) {
        .row.current {
          outline: var(--gw-border-width) solid Highlight;
          forced-color-adjust: none;
          background: Highlight;
        }

        .row.current .link,
        .row.current .link .icon,
        .row.current .count {
          color: HighlightText;
        }

        .row:hover {
          outline: var(--gw-border-width) solid CanvasText;
        }
      }
    `];#e;#t;constructor(){super();this.#e=p("nav",{part:"nav"});this.#t=new Map;this.#h=(e)=>{if(e.altKey||e.ctrlKey||e.metaKey)return;let t=this.#l("link").filter((o)=>o.closest("ul[hidden]")===null),n=this.shadowRoot?.activeElement?.getAttribute("data-key")??"",r=t.findIndex((o)=>o.dataset.key===n);if(e.key==="ArrowRight"||e.key==="ArrowLeft"){let o=this.#c(n);if(o===void 0||(o.children??[]).length===0)return;let a=getComputedStyle(this).direction==="rtl",l=e.key==="ArrowRight"!==a;if(l!==this.#i(o))e.preventDefault(),this.#n(o,l),this.#a(n,"link")?.focus();return}let s=$n(e.key,Math.max(r,0),t.length);if(s===void 0)return;e.preventDefault(),t[s]?.focus()};this.items=[],this.current="",this.label="Navigation",this.storageKey=""}#i(e){let t=ms(e);return this.#t.get(t)??(e.open===!0||this.current!==""&&(t===this.current||zb(e,this.current)))}#n(e,t){let i=ms(e);if(this.#t.set(i,t),this.storageKey!=="")He().set(this.storageKey,Object.fromEntries(this.#t));this.#r(i,"toggle"),this.dispatchEvent(new CustomEvent("toggle",{detail:{value:i,open:t},bubbles:!0,composed:!0}))}#s(e,t,i,n){let r=ms(e),s=e.children??[],o=this.current!==""&&r===this.current,a=s.length>0&&this.#i(e),l=[e.icon===void 0?null:Q(e.icon,{part:"icon"}),p("span",{class:"label",part:"label"},e.label),e.chip===void 0?null:p("gw-chip",{part:"chip",tone:e.chipTone??"neutral"},e.chip),e.count===void 0?null:p("span",{class:"count",part:"count"},String(e.count))],c=e.href===void 0?p("button",{type:"button",class:"link",part:"link","data-key":r},...l):p("a",{class:"link",part:"link",href:e.href,"data-key":r,"aria-current":o?"page":null},...l);c.addEventListener("click",(u)=>{if(!this.dispatchEvent(new CustomEvent("pick",{detail:{value:r,href:e.href},bubbles:!0,composed:!0,cancelable:!0})))u.preventDefault()});let h=s.length===0?i?p("span",{class:"spacer"}):null:p("button",{type:"button",class:"toggle",part:"toggle","data-key":r,"aria-expanded":String(a),"aria-controls":n,"aria-label":e.label},Q(PL));h?.addEventListener("click",()=>this.#n(e,!a));let d=p("div",{class:["row",o?"current":"",h===null?"":"indented"].join(" "),part:o?"row current":"row",style:`--depth: ${t}`},h,c);return p("li",{},d,s.length===0?null:this.#o(s,t+1,n,!a))}#o(e,t,i,n=!1){let r=e.some((s)=>(s.children??[]).length>0);return p("ul",{part:"list",id:i,hidden:n},...e.map((s,o)=>{let a=`${i}-${o}`;if(s.heading!==!0)return this.#s(s,t,r,a);let l=`${a}-heading`,c=this.#o(s.children??[],t,a);return c.setAttribute("aria-labelledby",l),p("li",{},p("p",{class:"heading",part:"heading",id:l},s.label),c)}))}#r(e,t){let i=this.shadowRoot?.activeElement,n=e??i?.getAttribute("data-key")??void 0,r=t??(i?.classList.contains("toggle")?"toggle":"link");if(this.#e.replaceChildren(this.#o(this.items,0,"nav")),n===void 0||e===void 0&&i==null)return;this.#a(n,r)?.focus()}#l(e){return[...this.#e.querySelectorAll(`.${e}`)].filter((t)=>t instanceof HTMLElement)}#a(e,t){return this.#l(t).find((i)=>i.dataset.key===e)}#c(e,t=this.items){for(let i of t){if(ms(i)===e)return i;let n=this.#c(e,i.children??[]);if(n!==void 0)return n}return}#h;create(e){this.#e.addEventListener("keydown",this.#h),e.append(this.#e)}update(e){if(e.has("storageKey")&&this.storageKey!==""){let t=He().get(this.storageKey);this.#t=new Map(t instanceof Object&&!Array.isArray(t)?Object.entries(t).flatMap(([i,n])=>n===!0||n===!1?[[i,n]]:[]):[])}if(E(this.#e,"aria-label",this.label),e.has("items")||e.has("current")||e.has("storageKey"))this.#r()}}od.define("gw-nav-list");var BL="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";class ad extends F{static properties={heading:{},icon:{},tone:{reflect:!0},time:{},unread:{type:"boolean",reflect:!0},dismissLabel:{attribute:"dismiss-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      .card {
        display: grid;
        grid-template-columns: auto 1fr auto;
        gap: var(--gw-space-1) var(--gw-space-2);
        align-items: start;
        padding: var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-primary);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
      }

      /* An inset stripe, so unread and read cards line up */
      :host([unread]) .card {
        box-shadow: inset calc(var(--gw-border-width) * 4) 0 0
          var(--gw-tone, var(--gw-color-accent));
      }

      :host([unread]:dir(rtl)) .card {
        box-shadow: inset calc(var(--gw-border-width) * -4) 0 0
          var(--gw-tone, var(--gw-color-accent));
      }

      .card > .icon {
        margin-block-start: 0.1em;
        color: var(--gw-tone, var(--gw-color-text-secondary));
      }

      .card > .icon[hidden] {
        display: none;
      }

      .body {
        display: grid;
        gap: var(--gw-space-1);
        min-width: 0;
      }

      strong {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      time {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      time:empty {
        display: none;
      }

      ::slotted(p) {
        margin: 0;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1);
        margin-block-start: var(--gw-space-1);
      }

      .close {
        --gw-button-scale: var(--gw-notification-dismiss-scale, 0.6);
        margin: calc(var(--gw-space-1) * -1);
      }
    `];#e;#t;#i;#n;constructor(){super();this.#e=Q("",{part:"icon"});this.#t=p("strong",{part:"heading"});this.#i=p("time",{part:"time"});this.#n=p("gw-button",{class:"close",part:"dismiss",variant:"neutral",appearance:"plain",labels:"hide",icon:BL},"Dismiss");this.#s=!1;this.heading="",this.icon="",this.tone="neutral",this.time="",this.unread=!1,this.dismissLabel="Dismiss"}#s;dismiss(){if(this.#s)return;let e=new Event("dismiss",{bubbles:!0,composed:!0,cancelable:!0});if(!this.dispatchEvent(e))return;this.#s=!0;let t=ht()?0:wt(this,"--gw-motion-normal",250),i=this.animate([{opacity:1,height:`${this.offsetHeight}px`,overflow:"clip"},{opacity:0,height:"0px",overflow:"clip"}],{duration:t,easing:Ct,fill:"forwards"});i.addEventListener("finish",()=>this.remove()),i.addEventListener("cancel",()=>this.remove())}create(e){this.#n.addEventListener("click",()=>{this.dismiss()}),e.append(p("article",{class:"card",part:"card"},this.#e,p("div",{class:"body",part:"body"},this.#t,p("slot"),this.#i,p("div",{class:"actions",part:"actions"},p("slot",{name:"actions"}))),this.#n))}update(){ue(this.#e,this.icon),this.#e.toggleAttribute("hidden",!this.icon),this.#t.textContent=this.heading,this.#t.hidden=!this.heading,this.#i.textContent=this.time,this.#n.textContent=this.dismissLabel}}ad.define("gw-notification");var HL="M11.5 21.97C10.7 21.85 10 21.22 10 20.38H11.5V21.97M21.5 13.5L20.08 12.09L16 16.17L13.92 14.09L12.5 15.5L16 19L21.5 13.5M6 17H11.08C11.03 17.33 11 17.66 11 18C11 18.34 11.03 18.67 11.08 19H3V18L5 16V10C5 6.9 7.03 4.17 10 3.29V3A2 2 0 0 1 12 1A2 2 0 0 1 14 3V3.29C16.97 4.17 19 6.9 19 10V11.18C18.37 11.07 17.7 11 17 11V10A5 5 0 0 0 12 5A5 5 0 0 0 7 10V17H6Z";class ld extends F{static properties={heading:{},clearLabel:{attribute:"clear-label"},emptyHeading:{attribute:"empty-heading"},emptyText:{attribute:"empty-text"}};static styles=[_,O`
      :host {
        display: block;
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        justify-content: space-between;
        margin-block-end: var(--gw-space-2);
      }

      .clear {
        --gw-button-scale: var(--gw-notification-center-clear-scale, 0.8);
      }

      h2 {
        flex: 1;
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .list {
        display: grid;
        gap: var(--gw-notification-center-gap, var(--gw-space-2));
      }

      [hidden] {
        display: none;
      }

      /* Through its property, so ::part(empty) can still change it */
      gw-empty-state {
        --gw-empty-state-padding: var(--gw-space-6) var(--gw-space-3);
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;constructor(){super();this.#e=p("h2",{part:"heading"});this.#t=p("gw-button",{class:"clear",part:"clear",variant:"neutral",appearance:"plain"});this.#i=p("div",{class:"list",part:"list",role:"list"},p("slot"));this.#n=p("p");this.#s=p("gw-empty-state",{icon:HL,part:"empty"},this.#n);this.#o=p("slot",{name:"empty"},this.#s);this.#r=p("div",{},this.#i,this.#o);this.heading="Notifications",this.clearLabel="Clear all",this.emptyHeading="You're all caught up",this.emptyText="New notifications show up here."}clear(){this.dispatchEvent(new Event("clear",{bubbles:!0,composed:!0}));for(let e of this.querySelectorAll("gw-notification"))e.dismiss()}connectedCallback(){super.connectedCallback(),this.#l=new MutationObserver((e)=>{this.#a(),this.#c(e)}),this.#l.observe(this,{childList:!0}),this.#a(!1)}disconnectedCallback(){this.#l?.disconnect(),super.disconnectedCallback()}#a(e=!0){let t=this.#r.offsetHeight,i=this.querySelector("gw-notification")===null;this.#i.hidden=i,this.#o.hidden=!i,this.#t.hidden=i;for(let n of this.querySelectorAll("gw-notification"))n.setAttribute("role","listitem");if(e)mi(this.#r,t)}#c(e){if(ht())return;let t=wt(this,"--gw-motion-normal",250);for(let i of e)for(let n of i.addedNodes){if(!(n instanceof HTMLElement)||!n.matches("gw-notification"))continue;n.animate([{opacity:0,height:"0px",overflow:"clip"},{opacity:1,height:`${n.offsetHeight}px`,overflow:"clip"}],{duration:t,easing:Ct})}}create(e){this.#t.addEventListener("click",()=>{this.clear()}),e.append(p("header",{part:"header"},this.#e,p("slot",{name:"actions"}),this.#t),this.#r)}update(){this.#e.textContent=this.heading,this.#t.textContent=this.clearLabel,this.#s.setAttribute("heading",this.emptyHeading),this.#n.textContent=this.emptyText}}ld.define("gw-notification-center");var NL=["h1","h2","h3","h4","h5","h6"];class cd extends F{static properties={heading:{},description:{},icon:{},level:{type:"number",reflect:!0},nowrap:{type:"boolean",reflect:!0}};static styles=[_,O`
      /* The actions move under the title when they and the title's least
         room don't fit on one line */
      :host {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-3);
        align-items: flex-start;
      }

      :host([nowrap]) {
        flex-wrap: nowrap;
      }

      .start {
        display: flex;
        flex: none;
        align-items: center;
        min-height: var(--gw-page-header-start-height, 3rem);
      }

      .start[hidden] {
        display: none;
      }

      .tile {
        display: grid;
        flex: none;
        place-items: center;
        width: var(--gw-page-header-tile-size, 3rem);
        height: var(--gw-page-header-tile-size, 3rem);
        color: var(--gw-page-header-tile-color, var(--gw-color-accent));
        background: var(
          --gw-page-header-tile-background,
          var(--gw-color-fill-accent-quiet)
        );
        border-radius: var(--gw-radius-l);
        --gw-icon-size: 1.625rem;
      }

      /* The back button, tile and titles stay together on the first line:
         it asks for its least room there, then grows into what the actions
         leave */
      .lead {
        display: flex;
        flex: 1 1 var(--gw-page-header-title-min-size, 16rem);
        gap: var(--gw-space-3);
        align-items: flex-start;
        min-width: 0;
      }

      .titles {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        min-width: 0;
      }

      :host([nowrap]) :is(.lead, .titles) {
        flex: 0 1 auto;
      }

      :host(:not([level="1"])) .tile {
        width: var(--gw-page-header-tile-size, 2.5rem);
        height: var(--gw-page-header-tile-size, 2.5rem);
        border-radius: var(--gw-radius-m);
        --gw-icon-size: 1.375rem;
      }

      :host(:not([level="1"])) .heading {
        font-size: var(--gw-font-size-l);
      }

      :host(:not([level="1"])) .actions.beside-tile {
        min-height: var(--gw-page-header-tile-size, 2.5rem);
      }

      .heading {
        margin: 0;
        font-size: var(--gw-font-size-2xl);
        font-weight: var(--gw-font-weight-strong);
        line-height: 1.2;
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      p {
        margin: 0;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        text-wrap: balance;
      }

      /* Beside the title it's as wide as its items; on its own line it
         takes the line and wraps them */
      .actions {
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: flex-end;
        max-width: 100%;
        margin-inline-start: auto;
      }

      /* Takes the room the titles leave, and gives it up before them, down
         to its items' smallest */
      :host([nowrap]) .actions {
        flex: 1 1000 auto;
        flex-wrap: nowrap;
        max-width: none;
        margin-inline-start: 0;
      }

      /* Centered on the tile when there is one */
      .actions.beside-tile {
        min-height: var(--gw-page-header-tile-size, 3rem);
      }
    `];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#e=Q("",{part:"icon"});this.#t=p("slot",{name:"start"});this.#i=p("div",{class:"start",part:"start",hidden:!0},this.#t);this.#n=p("span",{class:"tile",part:"tile"},this.#e);this.#s=p("h1",{class:"heading",part:"heading"});this.#o=p("p",{part:"description"});this.#r=p("div",{class:"actions",part:"actions"},p("slot",{name:"actions"}));this.heading="",this.description="",this.icon="",this.level=1,this.nowrap=!1}create(e){this.#t.addEventListener("slotchange",()=>{this.#i.hidden=this.#t.assignedElements().length===0}),e.append(p("div",{class:"lead",part:"lead"},this.#i,this.#n,p("div",{class:"titles",part:"titles"},this.#s,this.#o)),this.#r)}update(){let e=Math.min(6,Math.max(1,Math.round(this.level)||1)),t=NL[e-1]??"h1";if(this.#s.localName!==t){let i=p(t,{class:"heading",part:"heading"});this.#s.replaceWith(i),this.#s=i}ue(this.#e,this.icon),this.#n.hidden=!this.icon,this.#r.classList.toggle("beside-tile",Boolean(this.icon)),this.#s.textContent=this.heading,this.#o.textContent=this.description,this.#o.hidden=!this.description}}cd.define("gw-page-header");var ln=((e)=>(e[e.Border=-1]="Border",e[e.Data=0]="Data",e[e.Function=1]="Function",e[e.Position=2]="Position",e[e.Timing=3]="Timing",e[e.Alignment=4]="Alignment",e))(ln||{}),VL=[0,1],Pb=[1,0],Bb=[2,3],Hb=[3,2],qL={L:VL,M:Pb,Q:Bb,H:Hb},WL=/^\d*$/,GL=/^[A-Z0-9 $%*+./:-]*$/,hd="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:",fd=1,pd=40,Db=3,jL=3,ua=40,$L=10,Nb=[[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],[-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],[-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]],Vb=[[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],[-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],[-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]];class qb{constructor(e,t,i,n){if(this.version=e,this.ecc=t,e<fd||e>pd)throw RangeError("Version value out of range");if(n<-1||n>7)throw RangeError("Mask value out of range");this.size=e*4+17;let r=Array.from({length:this.size}).fill(!1);for(let o=0;o<this.size;o++)this.modules.push(r.slice()),this.types.push(r.map(()=>0));this.drawFunctionPatterns();let s=this.addEccAndInterleave(i);if(this.drawCodewords(s),n===-1){let o=1e9;for(let a=0;a<8;a++){this.applyMask(a),this.drawFormatBits(a);let l=this.getPenaltyScore();if(l<o)n=a,o=l;this.applyMask(a)}}this.mask=n,this.applyMask(n),this.drawFormatBits(n)}size;mask;modules=[];types=[];getModule(e,t){return e>=0&&e<this.size&&t>=0&&t<this.size&&this.modules[t][e]}drawFunctionPatterns(){for(let i=0;i<this.size;i++)this.setFunctionModule(6,i,i%2===0,ln.Timing),this.setFunctionModule(i,6,i%2===0,ln.Timing);this.drawFinderPattern(3,3),this.drawFinderPattern(this.size-4,3),this.drawFinderPattern(3,this.size-4);let e=this.getAlignmentPatternPositions(),t=e.length;for(let i=0;i<t;i++)for(let n=0;n<t;n++)if(!(i===0&&n===0||i===0&&n===t-1||i===t-1&&n===0))this.drawAlignmentPattern(e[i],e[n]);this.drawFormatBits(0),this.drawVersion()}drawFormatBits(e){let t=this.ecc[1]<<3|e,i=t;for(let r=0;r<10;r++)i=i<<1^(i>>>9)*1335;let n=(t<<10|i)^21522;for(let r=0;r<=5;r++)this.setFunctionModule(8,r,pi(n,r));this.setFunctionModule(8,7,pi(n,6)),this.setFunctionModule(8,8,pi(n,7)),this.setFunctionModule(7,8,pi(n,8));for(let r=9;r<15;r++)this.setFunctionModule(14-r,8,pi(n,r));for(let r=0;r<8;r++)this.setFunctionModule(this.size-1-r,8,pi(n,r));for(let r=8;r<15;r++)this.setFunctionModule(8,this.size-15+r,pi(n,r));this.setFunctionModule(8,this.size-8,!0)}drawVersion(){if(this.version<7)return;let e=this.version;for(let i=0;i<12;i++)e=e<<1^(e>>>11)*7973;let t=this.version<<12|e;for(let i=0;i<18;i++){let n=pi(t,i),r=this.size-11+i%3,s=Math.floor(i/3);this.setFunctionModule(r,s,n),this.setFunctionModule(s,r,n)}}drawFinderPattern(e,t){for(let i=-4;i<=4;i++)for(let n=-4;n<=4;n++){let r=Math.max(Math.abs(n),Math.abs(i)),s=e+n,o=t+i;if(s>=0&&s<this.size&&o>=0&&o<this.size)this.setFunctionModule(s,o,r!==2&&r!==4,ln.Position)}}drawAlignmentPattern(e,t){for(let i=-2;i<=2;i++)for(let n=-2;n<=2;n++)this.setFunctionModule(e+n,t+i,Math.max(Math.abs(n),Math.abs(i))!==1,ln.Alignment)}setFunctionModule(e,t,i,n=ln.Function){this.modules[t][e]=i,this.types[t][e]=n}addEccAndInterleave(e){let t=this.version,i=this.ecc;if(e.length!==fa(t,i))throw RangeError("Invalid argument");let n=Vb[i[0]][t],r=Nb[i[0]][t],s=Math.floor(dd(t)/8),o=n-s%n,a=Math.floor(s/n),l=[],c=tM(r);for(let d=0,u=0;d<n;d++){let f=e.slice(u,u+a-r+(d<o?0:1));u+=f.length;let m=iM(f,c);if(d<o)f.push(0);l.push(f.concat(m))}let h=[];for(let d=0;d<l[0].length;d++)l.forEach((u,f)=>{if(d!==a-r||f>=o)h.push(u[d])});return h}drawCodewords(e){if(e.length!==Math.floor(dd(this.version)/8))throw RangeError("Invalid argument");let t=0;for(let i=this.size-1;i>=1;i-=2){if(i===6)i=5;for(let n=0;n<this.size;n++)for(let r=0;r<2;r++){let s=i-r,a=(i+1&2)===0?this.size-1-n:n;if(!this.types[a][s]&&t<e.length*8)this.modules[a][s]=pi(e[t>>>3],7-(t&7)),t++}}}applyMask(e){if(e<0||e>7)throw RangeError("Mask value out of range");for(let t=0;t<this.size;t++)for(let i=0;i<this.size;i++){let n;switch(e){case 0:n=(i+t)%2===0;break;case 1:n=t%2===0;break;case 2:n=i%3===0;break;case 3:n=(i+t)%3===0;break;case 4:n=(Math.floor(i/3)+Math.floor(t/2))%2===0;break;case 5:n=i*t%2+i*t%3===0;break;case 6:n=(i*t%2+i*t%3)%2===0;break;case 7:n=((i+t)%2+i*t%3)%2===0;break;default:throw Error("Unreachable")}if(!this.types[t][i]&&n)this.modules[t][i]=!this.modules[t][i]}}getPenaltyScore(){let e=0;for(let r=0;r<this.size;r++){let s=!1,o=0,a=[0,0,0,0,0,0,0];for(let l=0;l<this.size;l++)if(this.modules[r][l]===s){if(o++,o===5)e+=Db;else if(o>5)e++}else{if(this.finderPenaltyAddHistory(o,a),!s)e+=this.finderPenaltyCountPatterns(a)*ua;s=this.modules[r][l],o=1}e+=this.finderPenaltyTerminateAndCount(s,o,a)*ua}for(let r=0;r<this.size;r++){let s=!1,o=0,a=[0,0,0,0,0,0,0];for(let l=0;l<this.size;l++)if(this.modules[l][r]===s){if(o++,o===5)e+=Db;else if(o>5)e++}else{if(this.finderPenaltyAddHistory(o,a),!s)e+=this.finderPenaltyCountPatterns(a)*ua;s=this.modules[l][r],o=1}e+=this.finderPenaltyTerminateAndCount(s,o,a)*ua}for(let r=0;r<this.size-1;r++)for(let s=0;s<this.size-1;s++){let o=this.modules[r][s];if(o===this.modules[r][s+1]&&o===this.modules[r+1][s]&&o===this.modules[r+1][s+1])e+=jL}let t=0;for(let r of this.modules)t=r.reduce((s,o)=>s+(o?1:0),t);let i=this.size*this.size,n=Math.ceil(Math.abs(t*20-i*10)/i)-1;return e+=n*$L,e}getAlignmentPatternPositions(){if(this.version===1)return[];else{let e=Math.floor(this.version/7)+2,t=this.version===32?26:Math.ceil((this.version*4+4)/(e*2-2))*2,i=[6];for(let n=this.size-7;i.length<e;n-=t)i.splice(1,0,n);return i}}finderPenaltyCountPatterns(e){let t=e[1],i=t>0&&e[2]===t&&e[3]===t*3&&e[4]===t&&e[5]===t;return(i&&e[0]>=t*4&&e[6]>=t?1:0)+(i&&e[6]>=t*4&&e[0]>=t?1:0)}finderPenaltyTerminateAndCount(e,t,i){if(e)this.finderPenaltyAddHistory(t,i),t=0;return t+=this.size,this.finderPenaltyAddHistory(t,i),this.finderPenaltyCountPatterns(i)}finderPenaltyAddHistory(e,t){if(t[0]===0)e+=this.size;t.pop(),t.unshift(e)}}function gi(e,t,i){if(t<0||t>31||e>>>t!==0)throw RangeError("Value out of range");for(let n=t-1;n>=0;n--)i.push(e>>>n&1)}function pi(e,t){return(e>>>t&1)!==0}class pa{constructor(e,t,i){if(this.mode=e,this.numChars=t,this.bitData=i,t<0)throw RangeError("Invalid argument");this.bitData=i.slice()}getData(){return this.bitData.slice()}}var KL=[1,10,12,14],UL=[2,9,11,13],YL=[4,8,16,16];function Wb(e,t){return e[Math.floor((t+7)/17)+1]}function Gb(e){let t=[];for(let i of e)gi(i,8,t);return new pa(YL,e.length,t)}function QL(e){if(!jb(e))throw RangeError("String contains non-numeric characters");let t=[];for(let i=0;i<e.length;){let n=Math.min(e.length-i,3);gi(Number.parseInt(e.substring(i,i+n),10),n*3+1,t),i+=n}return new pa(KL,e.length,t)}function XL(e){if(!$b(e))throw RangeError("String contains unencodable characters in alphanumeric mode");let t=[],i;for(i=0;i+2<=e.length;i+=2){let n=hd.indexOf(e.charAt(i))*45;n+=hd.indexOf(e.charAt(i+1)),gi(n,11,t)}if(i<e.length)gi(hd.indexOf(e.charAt(i)),6,t);return new pa(UL,e.length,t)}function ZL(e){if(e==="")return[];else if(jb(e))return[QL(e)];else if($b(e))return[XL(e)];else return[Gb(eM(e))]}function jb(e){return WL.test(e)}function $b(e){return GL.test(e)}function JL(e,t){let i=0;for(let n of e){let r=Wb(n.mode,t);if(n.numChars>=1<<r)return Number.POSITIVE_INFINITY;i+=4+r+n.bitData.length}return i}function eM(e){e=encodeURI(e);let t=[];for(let i=0;i<e.length;i++)if(e.charAt(i)!=="%")t.push(e.charCodeAt(i));else t.push(Number.parseInt(e.substring(i+1,i+3),16)),i+=2;return t}function dd(e){if(e<fd||e>pd)throw RangeError("Version number out of range");let t=(16*e+128)*e+64;if(e>=2){let i=Math.floor(e/7)+2;if(t-=(25*i-10)*i-55,e>=7)t-=36}return t}function fa(e,t){return Math.floor(dd(e)/8)-Nb[t[0]][e]*Vb[t[0]][e]}function tM(e){if(e<1||e>255)throw RangeError("Degree out of range");let t=[];for(let n=0;n<e-1;n++)t.push(0);t.push(1);let i=1;for(let n=0;n<e;n++){for(let r=0;r<t.length;r++)if(t[r]=ud(t[r],i),r+1<t.length)t[r]^=t[r+1];i=ud(i,2)}return t}function iM(e,t){let i=t.map((n)=>0);for(let n of e){let r=n^i.shift();i.push(0),t.forEach((s,o)=>i[o]^=ud(s,r))}return i}function ud(e,t){if(e>>>8!==0||t>>>8!==0)throw RangeError("Byte out of range");let i=0;for(let n=7;n>=0;n--)i=i<<1^(i>>>7)*285,i^=(t>>>n&1)*e;return i}function nM(e,t,i=1,n=40,r=-1,s=!0){if(!(fd<=i&&i<=n&&n<=pd)||r<-1||r>7)throw RangeError("Invalid value");let o,a;for(o=i;;o++){let d=fa(o,t)*8,u=JL(e,o);if(u<=d){a=u;break}if(o>=n)throw RangeError("Data too long")}for(let d of[Pb,Bb,Hb])if(s&&a<=fa(o,d)*8)t=d;let l=[];for(let d of e){gi(d.mode[0],4,l),gi(d.numChars,Wb(d.mode,o),l);for(let u of d.getData())l.push(u)}let c=fa(o,t)*8;gi(0,Math.min(4,c-l.length),l),gi(0,(8-l.length%8)%8,l);for(let d=236;l.length<c;d^=253)gi(d,8,l);let h=Array.from({length:Math.ceil(l.length/8)},()=>0);return l.forEach((d,u)=>h[u>>>3]|=d<<7-(u&7)),new qb(o,t,h,r)}function Kb(e,t){let{ecc:i="L",boostEcc:n=!1,minVersion:r=1,maxVersion:s=40,maskPattern:o=-1,border:a=1}=t||{},l=typeof e==="string"?ZL(e):Array.isArray(e)?[Gb(e)]:void 0;if(!l)throw Error(`uqr only supports encoding string and binary data, but got: ${typeof e}`);let c=nM(l,qL[i],r,s,o,n),h=rM({version:c.version,maskPattern:c.mask,size:c.size,data:c.modules,types:c.types},a);if(t?.invert)h.data=h.data.map((d)=>d.map((u)=>!u));return t?.onEncoded?.(h),h}function rM(e,t=1){if(!t)return e;let{size:i}=e,n=i+t*2;e.size=n,e.data.forEach((s)=>{for(let o=0;o<t;o++)s.unshift(!1),s.push(!1)});for(let s=0;s<t;s++)e.data.unshift(Array.from({length:n},(o)=>!1)),e.data.push(Array.from({length:n},(o)=>!1));let r=ln.Border;e.types.forEach((s)=>{for(let o=0;o<t;o++)s.unshift(r),s.push(r)});for(let s=0;s<t;s++)e.types.unshift(Array.from({length:n},(o)=>r)),e.types.push(Array.from({length:n},(o)=>r));return e}var gd="http://www.w3.org/2000/svg",sM=["L","M","Q","H"],oM=(e)=>sM.some((t)=>t===e),aM=(e)=>{let t=[];for(let[i,n]of e.entries()){let r=-1;for(let s=0;s<=n.length;s++){let o=n[s]===!0;if(o&&r===-1)r=s;if(!o&&r!==-1)t.push(`M${r} ${i}h${s-r}v1h${r-s}z`),r=-1}}return t.join("")};class md extends F{static properties={value:{},label:{},level:{},margin:{type:"number"}};static styles=[_,O`
      :host {
        display: inline-block;
        width: var(--gw-qr-size, 12rem);
        max-width: 100%;
        aspect-ratio: 1;
        vertical-align: middle;
        forced-color-adjust: none;
        print-color-adjust: exact;
      }

      svg {
        display: block;
        width: 100%;
        height: 100%;
        shape-rendering: crispEdges;
      }

      .light {
        fill: var(--gw-qr-light, #fff);
      }

      .dark {
        fill: var(--gw-qr-dark, #000);
      }
    `];#e;#t;#i;constructor(){super();this.#e=document.createElementNS(gd,"svg");this.#t=document.createElementNS(gd,"rect");this.#i=document.createElementNS(gd,"path");this.value="",this.label="QR code",this.level="M",this.margin=4}create(e){this.#e.setAttribute("part","code"),this.#e.setAttribute("role","img"),this.#t.setAttribute("class","light"),this.#t.setAttribute("width","100%"),this.#t.setAttribute("height","100%"),this.#i.setAttribute("class","dark"),this.#e.append(this.#t,this.#i),e.append(this.#e)}update(e){if(E(this.#e,"aria-label",this.label),!e.has("value")&&!e.has("level")&&!e.has("margin"))return;let t=Number.isFinite(this.margin)?Math.max(0,Math.round(this.margin)):4,i=[];try{i=this.value===""?[]:Kb(this.value,{ecc:oM(this.level)?this.level:"M",border:t}).data}catch{i=[]}this.#e.toggleAttribute("hidden",i.length===0),this.#e.setAttribute("viewBox",`0 0 ${i.length} ${i.length}`),this.#i.setAttribute("d",aM(i))}}md.define("gw-qr");var lM="M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z",Ub=(e,t)=>e.replaceAll(/\{(\w+)\}/g,(i,n)=>Object.hasOwn(t,n)?t[n]??i:i),cM=(e,t)=>{let i=e.replaceAll(/[^\da-z]/gi,"");if(!Number.isInteger(t)||t<=0||i==="")return e;return(i.match(new RegExp(`.{1,${t}}`,"g"))??[i]).join("-")},wd=(e)=>{if(e==="")return;let t=/^\d+$/.test(e)?Number(e):new Date(e).getTime();return Number.isNaN(t)?void 0:t},hM=(e)=>{let t=Math.max(0,Math.ceil(e/1000));return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`};class bd extends F{static properties={code:{},link:{},expires:{},device:{reflect:!0},group:{type:"number"},copies:{},label:{},qrLabel:{attribute:"qr-label"},instructionsLabel:{attribute:"instructions-label"},expiresLabel:{attribute:"expires-label"},expiredLabel:{attribute:"expired-label"},renewLabel:{attribute:"renew-label"},makingLabel:{attribute:"making-label"},failedLabel:{attribute:"failed-label"},pairedLabel:{attribute:"paired-label"},doneLabel:{attribute:"done-label"},copyLinkLabel:{attribute:"copy-link-label"},copyCodeLabel:{attribute:"copy-code-label"},copiedLabel:{attribute:"copied-label"},copyFailedLabel:{attribute:"copy-failed-label"},make:{attribute:!1},wait:{attribute:!1}};static styles=[_,O`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-3);
        align-items: center;
        width: 100%;
        max-width: var(--gw-pairing-width, 24rem);
        margin-inline: auto;
        text-align: center;
      }

      .instructions,
      .countdown {
        margin: 0;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
      }

      gw-qr {
        --gw-qr-size: var(--gw-pairing-qr-size, 12rem);
      }

      gw-copy {
        align-self: stretch;
        --gw-copy-font-size: var(
          --gw-pairing-code-size,
          var(--gw-font-size-2xl)
        );
      }

      gw-copy::part(value) {
        text-align: center;
        letter-spacing: 0.05em;
      }

      .countdown {
        font-variant-numeric: tabular-nums;
      }

      gw-spinner {
        --gw-spinner-size: 2rem;
        margin-block: var(--gw-space-6);
      }

      .status {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        justify-content: center;
        margin: 0;
        color: var(--gw-color-text-primary);
      }

      .status[data-empty] {
        display: none;
      }

      :host([device]) .status {
        font-size: var(--gw-font-size-l);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .status .icon {
        --gw-icon-size: 1.5rem;
        color: var(--gw-color-success);
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        justify-content: center;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;constructor(){super();this.#e=p("p",{class:"instructions",part:"instructions"});this.#t=p("gw-qr",{part:"qr"});this.#i=p("gw-copy",{part:"copy"});this.#n=p("p",{class:"countdown",part:"countdown",role:"timer","aria-live":"off"});this.#s=p("gw-spinner");this.#o=Q(lM,{part:"paired-icon"});this.#r=p("span");this.#l=p("p",{class:"status",part:"status",role:"status"},this.#o,this.#r);this.#a=p("gw-button",{part:"renew",variant:"neutral",appearance:"outlined"});this.#c=p("gw-button",{part:"done"});this.#h=!1;this.#d=!1;this.#u=!1;this.#m=()=>{let e=wd(this.expires);if(e===void 0||this.code===""||this.device!==""||this.#h||this.#u)return;if(Date.now()>=e)this.#u=!0,this.#f?.abort(),this.dispatchEvent(new Event("expired",{bubbles:!0,composed:!0}));this.requestUpdate("expires")};this.code="",this.link="",this.expires="",this.device="",this.group=4,this.copies="link",this.label="Pairing code",this.qrLabel="QR code of the pairing link",this.instructionsLabel="Scan this with the other device's camera, or enter the code on it.",this.expiresLabel="Works once. Expires in {time}",this.expiredLabel="This code expired.",this.renewLabel="Make a new code",this.makingLabel="Making a code",this.failedLabel="Couldn't make a code.",this.pairedLabel="Paired with {name}",this.doneLabel="Done",this.copyLinkLabel="Copy link",this.copyCodeLabel="Copy code",this.copiedLabel="Copied",this.copyFailedLabel="Couldn't copy",this.make=void 0,this.wait=void 0}connectedCallback(){super.connectedCallback(),this.#p=setInterval(this.#m,1000),document.addEventListener("visibilitychange",this.#m)}disconnectedCallback(){super.disconnectedCallback(),clearInterval(this.#p),document.removeEventListener("visibilitychange",this.#m)}async refresh(){let e=this.make;if(e===void 0)return;this.#f?.abort();let t=new AbortController;this.#f=t,this.#h=!0,this.#d=!1,this.device="",this.requestUpdate("code");try{let i=await e();if(t.signal.aborted)return;let n=i.expires===void 0?Number.NaN:new Date(i.expires).getTime();this.code=i.code,this.link=i.link??"",this.expires=Number.isNaN(n)?"":new Date(n).toISOString(),this.#h=!1,this.requestUpdate("code"),this.#g(i,t.signal)}catch{if(t.signal.aborted)return;this.#h=!1,this.#d=!0,this.requestUpdate("code")}}#g(e,t){let i=this.wait;if(i===void 0)return;i(e,t).then((n)=>{if(t.aborted||n===void 0||n==="")return;this.device=n,this.dispatchEvent(new CustomEvent("paired",{bubbles:!0,composed:!0,detail:{name:n}}))}).catch(()=>{})}#m;create(e){this.#a.addEventListener("click",()=>void this.refresh()),this.#c.addEventListener("click",()=>{this.dispatchEvent(new Event("done",{bubbles:!0,composed:!0}))}),e.append(this.#e,this.#s,this.#t,this.#i,this.#n,this.#l,p("div",{class:"actions"},this.#a,this.#c))}update(e){let t=this.device!=="";if(e.has("device")&&t)this.#f?.abort(),this.code="",this.link="",this.expires="";if(e.has("code")||e.has("expires")){let s=wd(this.expires);this.#u=s!==void 0&&Date.now()>=s}if((e.has("make")||e.has("device"))&&this.make!==void 0&&this.code===""&&!t&&!this.#h)this.refresh();let i=!t&&!this.#h&&!this.#d&&!this.#u&&this.code!=="",n=wd(this.expires),r=this.copies==="code"||this.link==="";this.#e.textContent=this.instructionsLabel,this.#e.hidden=!i,this.#s.hidden=!this.#h||t,E(this.#s,"label",this.makingLabel),this.#t.hidden=!i,this.#t.value=i?this.link||this.code:"",this.#t.label=this.qrLabel,this.#i.hidden=!i,this.#i.value=i?r?this.code:this.link:"",this.#i.display=i?cM(this.code,this.group):"",this.#i.label=this.label,this.#i.copyLabel=r?this.copyCodeLabel:this.copyLinkLabel,this.#i.copiedLabel=this.copiedLabel,this.#i.copyFailedLabel=this.copyFailedLabel,this.#n.hidden=!i||n===void 0,this.#n.textContent=n===void 0?"":Ub(this.expiresLabel,{time:hM(n-Date.now())}),this.#o.toggleAttribute("hidden",!t),this.#r.textContent=t?Ub(this.pairedLabel,{name:this.device}):this.#d?this.failedLabel:this.#u&&this.code!==""&&!this.#h?this.expiredLabel:"",this.#l.toggleAttribute("data-empty",this.#r.textContent===""),this.#a.textContent=this.renewLabel,this.#a.hidden=t||this.make===void 0,this.#a.loading=this.#h,this.#c.textContent=this.doneLabel,this.#c.hidden=!t}}bd.define("gw-pairing");class vd extends Mt{static properties={label:{},labelHidden:{type:"boolean",attribute:"label-hidden"},name:{},value:{type:"number"},min:{type:"number"},max:{type:"number"},step:{type:"number"},unit:{},readout:{type:"boolean"},hint:{},disabled:{type:"boolean"}};#e;#t;#i;#n;#s;#o;constructor(){super();this.#e=Nt();this.#t=p("label",{for:this.#e});this.#i=p("input",{type:"range",id:this.#e});this.#n=p("span",{class:"gw-range-bubble","aria-hidden":"true",hidden:""});this.#s=p("output",{class:"gw-range-readout",for:this.#e,"aria-hidden":"true"});this.#o=p("p",{class:"gw-hint",id:`${this.#e}-hint`});this.#a=()=>{this.#n.hidden=!0,window.removeEventListener("pointerup",this.#a),window.removeEventListener("pointercancel",this.#a)};this.label="",this.labelHidden=!1,this.name="",this.value=0,this.min=0,this.max=100,this.step=1,this.unit="",this.readout=!1,this.hint="",this.disabled=!1}#r(e){if(!this.unit)return String(e);return this.unit==="%"?`${e}%`:`${e} ${this.unit}`}#l(){let e=this.#i.valueAsNumber,t=this.max-this.min,i=t>0?(e-this.min)/t:0;this.#n.textContent=this.#r(e),this.#n.style.left=`calc(${i*100}% + (0.5 - ${i}) * var(--gw-range-thumb, 1rem))`}#a;create(e){this.#i.addEventListener("pointerdown",()=>{if(this.#i.disabled)return;this.#l(),this.#n.hidden=!1,window.addEventListener("pointerup",this.#a),window.addEventListener("pointercancel",this.#a)}),this.#i.addEventListener("input",()=>{this.value=this.#i.valueAsNumber,this.#l(),this.#s.textContent=this.#r(this.value)}),e.append(this.#t,p("span",{class:"gw-range-row"},p("span",{class:"gw-range-control"},this.#i,this.#n),this.#s),this.#o)}disconnectedCallback(){super.disconnectedCallback(),this.#a()}update(){let e=this.#i;if(this.#t.textContent=this.label,this.#t.className=this.labelHidden?"gw-visually-hidden":"",E(e,"name",this.name||null),e.min=String(this.min),e.max=String(this.max),e.step=String(this.step),e.disabled=this.disabled,e.valueAsNumber!==this.value)e.value=String(this.value);E(e,"aria-valuetext",this.unit?this.#r(this.value):null),E(e,"aria-describedby",this.hint?this.#o.id:null),this.#s.textContent=this.#r(this.value),this.#s.hidden=!this.readout,this.#o.textContent=this.hint,this.#o.hidden=!this.hint}}vd.define("gw-range");var dM="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";class yd extends F{static properties={heading:{},count:{},level:{type:"number"},collapsed:{type:"boolean",reflect:!0},storageKey:{attribute:"storage-key"}};static styles=[_,Qe(".toggle"),O`
      :host {
        display: block;
      }

      .header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .title {
        flex: 1;
        min-width: 0;
        margin: 0;
        font: inherit;
      }

      .toggle {
        position: relative;
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        width: 100%;
        padding: var(--gw-space-1) var(--gw-space-2);
        font: inherit;
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1.35em;
      }

      .toggle:hover {
        color: var(--gw-color-text-primary);
        background: var(--gw-color-fill-neutral-hovered);
      }

      .toggle:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .toggle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .toggle .icon {
        flex: none;
        color: var(--gw-color-accent);
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      .toggle gw-chip {
        --gw-chip-scale: var(--gw-section-count-scale, 0.8);
      }

      .toggle gw-chip[hidden],
      .actions[hidden] {
        display: none;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .content {
        padding-block-start: var(--gw-section-gap, var(--gw-space-2));
      }

      /* Folded content is hidden until found, which keeps its box */
      .content[hidden] {
        padding: 0;
      }

      @media (forced-colors: active) {
        .toggle:hover {
          outline: var(--gw-border-width) solid CanvasText;
        }
      }
    `];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#e=p("span",{part:"heading"});this.#t=p("gw-chip",{part:"count",hidden:!0});this.#i=p("button",{type:"button",class:"toggle",part:"toggle","aria-controls":"content"},Q(dM,{part:"icon"}),this.#e,this.#t);this.#n=p("div",{class:"title",role:"heading"},this.#i);this.#s=p("slot",{name:"actions"});this.#o=p("div",{class:"actions",part:"actions",hidden:!0},this.#s);this.#r=p("div",{class:"content",part:"content",id:"content"},p("slot"));this.heading="",this.count="",this.level=2,this.collapsed=!1,this.storageKey=""}#l(e){if(this.collapsed=e,this.storageKey!=="")He().set(this.storageKey,!e);this.dispatchEvent(new Event("toggle",{bubbles:!0,composed:!0}))}create(e){this.#i.addEventListener("click",()=>this.#l(!this.collapsed)),this.#r.addEventListener("beforematch",()=>this.#l(!1)),this.#s.addEventListener("slotchange",()=>{this.#o.hidden=this.#s.assignedNodes({flatten:!0}).length===0}),e.append(p("div",{class:"header",part:"header"},this.#n,this.#o),this.#r)}update(e){if(e.has("storageKey")&&this.storageKey!==""){let t=He().get(this.storageKey);if(t===!0||t===!1)this.collapsed=!t}E(this.#n,"aria-level",this.level),this.#e.textContent=this.heading,this.#t.textContent=this.count,this.#t.hidden=this.count==="",E(this.#i,"aria-expanded",String(!this.collapsed)),E(this.#r,"hidden",this.collapsed?"until-found":null)}}yd.define("gw-section");class xd extends F{static properties={level:{type:"number"}};static styles=[_,O`
      :host {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
      }

      [role="heading"] {
        flex: 1;
        margin: 0;
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        text-wrap: balance;
      }
    `];#e;constructor(){super();this.#e=p("div",{role:"heading",part:"heading"},p("slot"));this.level=2}create(e){e.append(this.#e,p("slot",{name:"actions"}))}update(){this.#e.setAttribute("aria-level",String(this.level))}}xd.define("gw-section-title");var uM="M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z";class kd extends F{static formAssociated=!0;static properties={label:{},name:{},value:{reflect:!0},labels:{reflect:!0},labelsBelow:{attribute:"labels-below"},options:{type:"json"},size:{reflect:!0},overflow:{type:"boolean",reflect:!0},menuItems:{type:"json",attribute:"menu-items"},moreLabel:{attribute:"more-label"},moreIcon:{attribute:"more-icon"},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"}};static styles=[_,Pe("segmented"),O`
      :host {
        --gw-size: var(--gw-segmented-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));

        display: inline-block;
      }

      /* A pill track with the picked option as a pill inside, as Home
         Assistant's toggles are */
      fieldset {
        display: inline-flex;
        gap: 2px;
        padding: 3px;
        margin: 0;
        background: var(--gw-color-surface-lower);
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-color-border-normal);
        border-radius: var(--gw-radius-pill);
      }

      legend {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      label {
        position: relative;
        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        box-sizing: border-box;
        /* 32px options in a 40px track at medium, matching fields and
           buttons */
        height: calc(2rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-3) * var(--gw-size));
        font-size: calc(var(--gw-font-size-s) * var(--gw-size));
        color: var(--gw-color-text-primary);
        cursor: pointer;
        background: transparent;
        border-radius: var(--gw-radius-pill);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
        --gw-icon-size: calc(1.125rem * var(--gw-scale));
      }

      label.compact.has-icon {
        padding-inline: var(--gw-space-2);
      }

      label.compact.has-icon .text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      label:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      label:active:not(:has(input:checked)) {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      label:has(input:disabled) {
        color: var(--gw-color-text-disabled);
        cursor: not-allowed;
        background: transparent;
      }

      input:disabled {
        cursor: not-allowed;
      }

      input {
        position: absolute;
        inset: 0;
        margin: 0;
        cursor: pointer;
        opacity: 0;
      }

      /* The picked pill is one element that slides between options, under
         their text, so the choice moves rather than jumps */
      fieldset {
        position: relative;
        isolation: isolate;
      }

      .indicator {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: 0;
        z-index: -1;
        background: var(--gw-color-fill-accent-resting);
        border-radius: var(--gw-radius-pill);
        box-shadow: var(--gw-shadow-s);
        opacity: 0;
      }

      .indicator.placed {
        opacity: 1;
      }

      .indicator.moving {
        transition:
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          width var(--gw-motion-normal) var(--gw-motion-easing),
          height var(--gw-motion-normal) var(--gw-motion-easing);
      }

      label {
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          color var(--gw-motion-normal) var(--gw-motion-easing);
      }

      label:has(input:checked),
      label:has(input:checked):hover {
        color: var(--gw-color-on-accent);
        background: transparent;
      }

      label:has(input:focus-visible) {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        /* Inset, so the ring sits inside the track rather than on its border */
        outline-offset: calc(var(--gw-focus-width) * -1);
      }

      /* Forced colors drop the pill's background, so the picked option
         takes the system's selection colors instead */
      @media (forced-colors: active) {
        .indicator {
          background: Highlight;
          forced-color-adjust: none;
        }

        label:has(input:checked) {
          color: HighlightText;
          forced-color-adjust: none;
        }
      }

      /* With overflow it's as wide as every option, or the room it has,
         down to the chosen one and More; the widths come from measuring */
      :host([overflow]) {
        inline-size: var(--_gw-segmented-natural, auto);
        min-inline-size: var(--_gw-segmented-least, 0);
        max-inline-size: 100%;
      }

      :host([overflow]) label {
        flex: none;
        white-space: nowrap;
      }

      label[hidden],
      .more[hidden] {
        display: none;
      }

      /* More reads as one more option: the same height and pill, quiet
         until hovered */
      .more {
        --gw-menu-button-scale: var(--gw-size);

        flex: none;
      }

      .more::part(trigger) {
        justify-content: center;
        min-inline-size: calc(2rem * var(--gw-scale));
        height: calc(2rem * var(--gw-scale));
        padding: 0;
        color: var(--gw-color-text-primary);
        border-radius: var(--gw-radius-pill);
      }

      .more::part(trigger):hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .more::part(trigger):active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .more::part(trigger):focus-visible {
        outline-offset: calc(var(--gw-focus-width) * -1);
      }

      /* A finger needs a bigger target than the 32px option: a touch area
         that reaches past the track top and bottom, and options at least as
         wide, since they sit side by side with no room to reach into */
      @media (any-pointer: coarse) {
        :host {
          --_gw-segmented-touch: var(
            --gw-segmented-touch-size,
            max(var(--gw-target-min, 0px), calc(2.75rem * var(--gw-scale)))
          );
        }

        label,
        .more::part(trigger) {
          justify-content: center;
          min-inline-size: var(--_gw-segmented-touch);
        }

        input,
        .more::part(trigger)::after {
          inset-block: min(
            0px,
            calc((2rem * var(--gw-scale) - var(--_gw-segmented-touch)) / 2)
          );
        }

        .more::part(trigger)::after {
          position: absolute;
          inset-inline: 0;
          content: "";
        }
      }
    `];constructor(){super();this.#e=this.attachInternals();this.#t="";this.#i=!1;this.#n=p("legend");this.#s=p("span",{class:"indicator",part:"indicator"});this.#o=p("gw-menu-button",{class:"more",part:"more",exportparts:"trigger: more-trigger, menu: more-menu, item: more-item",appearance:"plain",labels:"hide",hidden:!0});this.#r=p("fieldset",{part:"track"},this.#n,this.#s,this.#o);this.#l=new CSSStyleSheet;this.#a=0;this.#c=0;this.#h=0;this.#d=new ti(()=>this.requestUpdate("labels"));this.#u=[];this.#p=new ResizeObserver(()=>{this.#m(!1),this.#b()});this.#b=()=>{if(this.#h!==0)return;this.#h=requestAnimationFrame(()=>{this.#h=0,this.#k(),this.#m(!1)})};this.#y=new Set;this.#x="";this.#v="";this.#T=(e)=>{if(e.stopPropagation(),!(e instanceof CustomEvent))return;let t=e.detail!==null&&"value"in e.detail?String(e.detail.value):"";if(this.#y.has(t)){this.#g(t);return}this.dispatchEvent(new CustomEvent("menu-select",{detail:{value:t},bubbles:!0,composed:!0}))};this.label="",this.name=`gw-segmented-${Math.random().toString(36).slice(2)}`,this.value="",this.labels="show",this.labelsBelow=pn,this.options=[],this.size="medium",this.overflow=!1,this.menuItems=[],this.moreLabel="More",this.moreIcon=uM,this.sheetBelow=ze,this.sheetBelowHeight=De}#e;#t;#i;formResetCallback(){this.value=this.#t}formDisabledCallback(e){this.#i=e,this.requestUpdate("value")}#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f(e){if(e===this.value)return;this.value=e,this.#k(),this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#g(e){this.#f(e),this.dispatchEvent(new CustomEvent("pick",{detail:{value:e},bubbles:!0,composed:!0}))}optionFor(e){return this.#u.find(({option:t})=>t.value===e)?.input}get inlineWidth(){if(!this.overflow)return this.getBoundingClientRect().width;if(this.#a===0)this.#k();return this.#a}get minInlineWidth(){if(!this.overflow)return this.getBoundingClientRect().width;if(this.#a===0)this.#k();return this.#c}focus(e){(this.#u.find(({input:i})=>i.checked)??this.#u.find(({input:i})=>!i.disabled))?.input.focus(e)}#m(e){let t=this.#s,i=this.#u.find(({input:n})=>n.checked)?.label;if(i===void 0){t.classList.remove("placed");return}t.classList.toggle("moving",e&&t.classList.contains("placed")),t.style.translate=`${i.offsetLeft}px ${i.offsetTop}px`,t.style.width=`${i.offsetWidth}px`,t.style.height=`${i.offsetHeight}px`,t.classList.add("placed")}connectedCallback(){super.connectedCallback(),this.#p.observe(this);let e=this.getRootNode(),t=this.parentElement??(e instanceof ShadowRoot?e.host:null);if(t!==null)this.#p.observe(t);this.requestUpdate("labels"),document.fonts.ready.then(this.#b)}disconnectedCallback(){super.disconnectedCallback(),this.#p.disconnect(),this.#d.stop(),cancelAnimationFrame(this.#h),this.#h=0}#b;get#w(){return Array.isArray(this.menuItems)?this.menuItems:[]}#y;#x;#v;#k(){let e=this.#u;for(let{label:b}of e)b.hidden=!1;if(!this.overflow||!this.isConnected){this.#S(""),this.#a=0,this.#c=0,this.#y=new Set,this.#o.close(),this.#o.hidden=!0;return}let t=this.#o;t.hidden=!1;let i=e.map(({label:b})=>b.getBoundingClientRect().width);if(i.length>0&&i.every((b)=>b===0))return;let n=getComputedStyle(this.#r),r=[n.paddingInlineStart,n.paddingInlineEnd,n.borderInlineStartWidth,n.borderInlineEndWidth].reduce((b,v)=>b+(Number.parseFloat(v)||0),0),s=Number.parseFloat(n.columnGap)||0,o=t.getBoundingClientRect().width,a=(b,v)=>r+b.reduce((y,x)=>y+(i[x]??0),0)+(v?o:0)+s*Math.max(0,b.length+(v?1:0)-1),l=e.map((b,v)=>v),c=e.findIndex(({option:b})=>b.value===this.value),h=this.#w.length>0,d=c===-1?a([],!0):a([c],e.length>1||h);this.#a=a(l,h),this.#c=d,this.#S(`:host { --_gw-segmented-natural: ${Math.ceil(this.#a)}px; --_gw-segmented-least: ${Math.ceil(d)}px; }`);let u=this.getBoundingClientRect().width+0.5,f=l;if(this.#a>u){f=c===-1?[]:[c];for(let b=e.length-1;b>=1;b-=1){let v=l.slice(0,b),y=c<b?v:[...v.slice(0,-1),c];if(a(y,!0)<=u){f=y;break}}}let m=new Set(f);for(let[b,{label:v}]of e.entries())v.hidden=!m.has(b);this.#C(e.filter((b,v)=>!m.has(v)).map(({option:b})=>b))}#C(e){let t=this.#w,i=e.map((r)=>({value:r.value,label:r.label,icon:r.icon??"",checked:r.value===this.value,disabled:r.disabled===!0}));for(let[r,s]of t.entries()){let o=r===0&&e.length>0&&s.group===void 0;i.push(o?{...s,separator:!0}:s)}if(this.#y=new Set(e.map((r)=>r.value)),i.length===0)this.#o.close();this.#o.hidden=i.length===0;let n=JSON.stringify(i);if(n!==this.#x)this.#x=n,this.#o.items=i}#S(e){if(e===this.#v)return;this.#v=e,this.#l.replaceSync(e)}#T;create(e){this.#t=this.value,e.adoptedStyleSheets=[...e.adoptedStyleSheets,this.#l],this.#o.addEventListener("select",this.#T),e.append(this.#r)}update(e){if(this.#n.textContent=this.label,e.has("options")){let n=Array.isArray(this.options)?this.options:[];for(let{label:r}of this.#u)r.remove();this.#u=n.map((r)=>{let s=p("input",{type:"radio",value:r.value});return s.addEventListener("change",()=>this.#f(r.value)),s.addEventListener("click",()=>this.#g(r.value)),{label:p("label",{class:r.icon?"has-icon":null,part:"option"},s,r.icon?Q(r.icon,{part:"option-icon"}):null,p("span",{class:"text",part:"option-label"},r.label)),input:s,option:r}}),this.#o.before(...this.#u.map(({label:r})=>r))}let t=this.#o;t.label=this.moreLabel,t.icon=this.moreIcon,t.sheetBelow=this.sheetBelow,t.sheetBelowHeight=this.sheetBelowHeight,this.#d.follow(this.labels==="auto"?this.labelsBelow:"");let i=this.labels==="hide"||this.labels==="auto"&&this.#d.matches;for(let{label:n,input:r,option:s}of this.#u)n.classList.toggle("compact",i),r.name=this.name,r.checked=s.value===this.value,r.disabled=s.disabled===!0||this.#i,E(n,"title",s.hint??(s.icon&&this.labels!=="show"?s.label:null));this.#e.setFormValue(this.value===""?null:this.value),this.#k(),this.#m(!0)}}kd.define("gw-segmented");var fM="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z";class Sd extends Mt{static properties={label:{},name:{},value:{},multiple:{type:"boolean",reflect:!0},values:{type:"json"},hint:{},info:{},infoLabel:{attribute:"info-label"},placeholder:{},search:{},searchFrom:{type:"number",attribute:"search-from"},searchLabel:{attribute:"search-label"},noMatchLabel:{attribute:"no-match-label"},match:{},focusSearch:{attribute:"focus-search"},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},disabled:{type:"boolean"},open:{type:"boolean",reflect:!0},options:{type:"json"},labelHidden:{type:"boolean",attribute:"label-hidden"},inlineLabel:{type:"boolean",attribute:"inline-label",reflect:!0},size:{reflect:!0},clearLabel:{attribute:"clear-label"},doneLabel:{attribute:"done-label"}};#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;#g;constructor(){super();this.#e=Nt();this.#t=p("label",{id:`${this.#e}-label`});this.#i=new Xi(this.#t);this.#n=Q("");this.#s=p("span",{class:"gw-select-inline-label","aria-hidden":"true"});this.#o=p("span",{class:"gw-select-value"});this.#r=p("button",{type:"button",class:"gw-select-trigger",id:this.#e,"aria-haspopup":"listbox","aria-labelledby":`${this.#e}-label ${this.#e}`},this.#n,this.#s," ",this.#o,Q(fM));this.#l=p("input",{type:"hidden"});this.#a=p("span",{hidden:!0});this.#c=p("p",{class:"gw-hint",id:`${this.#e}-hint`});this.#h=p("gw-option-list");this.#d=p("button",{type:"button",class:"gw-select-clear"},"Clear");this.#u=p("button",{type:"button",class:"gw-select-done"},"Done");this.#p=p("div",{class:"gw-select-actions"},this.#d,this.#u);this.#f=p("div",{class:"gw-select-popup",popover:"manual"},this.#h,this.#p);this.#g=new _t(()=>{this.close(),this.#r.focus()});this.#w=()=>{this.#f.dataset.placement=this.#m()?"sheet":"below"};this.#y=(e)=>{if(this.open=e.newState==="open",this.open){this.#w(),this.#h.reset(),window.addEventListener("resize",this.#w);return}this.#g.hide(),this.#x()};this.label="",this.name="",this.value="",this.multiple=!1,this.values=[],this.hint="",this.info="",this.infoLabel="",this.placeholder="Choose",this.search="auto",this.searchFrom=7,this.searchLabel="Search",this.noMatchLabel="No matches",this.match="ranked",this.focusSearch="auto",this.sheetBelow=ze,this.sheetBelowHeight=De,this.disabled=!1,this.open=!1,this.options=[],this.labelHidden=!1,this.inlineLabel=!1,this.size="medium",this.clearLabel="Clear",this.doneLabel="Done"}show(){if(this.disabled||this.#f.matches(":popover-open"))return;this.#f.dataset.placement=this.#m()?"sheet":"below",this.#g.show(),this.#f.showPopover({source:this.#r})}#m(){return it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight})}close(){if(this.#f.matches(":popover-open"))this.#f.hidePopover()}#b(){let e=[...this.querySelectorAll("option")];if(this.options.length===0&&e.length>0){this.options=e.map((i)=>{let n=i.parentElement,r={value:i.value,label:i.textContent.trim()};if(i.dataset.icon!==void 0)r.icon=i.dataset.icon;if(i.dataset.swatch!==void 0)r.swatch=i.dataset.swatch;if(i.dataset.description!==void 0)r.description=i.dataset.description;if(i.disabled)r.disabled=!0;if(n instanceof HTMLOptGroupElement)r.group=n.label;return r});let t=e.filter((i)=>i.selected);if(this.multiple){if(this.values.length===0&&t.length>0)this.values=t.map((i)=>i.value)}else if(this.value===""&&t[0]!==void 0)this.value=t[0].value}for(let t of this.querySelectorAll("option, optgroup"))t.remove()}#w;#y;#x(){window.removeEventListener("resize",this.#w)}disconnectedCallback(){this.#x(),super.disconnectedCallback()}create(e){this.#b(),this.#t.addEventListener("click",()=>{this.#r.focus()}),this.#r.addEventListener("click",()=>{if(this.open)this.close();else this.show()}),this.#r.addEventListener("keydown",(t)=>{if(t.key==="ArrowDown"||t.key==="ArrowUp")t.preventDefault(),this.show()}),this.#f.addEventListener("toggle",this.#y),this.#f.addEventListener("keydown",(t)=>{if(t.key==="Escape")t.preventDefault(),t.stopPropagation(),this.close(),this.#r.focus();else if(t.key==="Tab")this.close(),this.#r.focus()}),this.#h.addEventListener("pick",(t)=>{t.stopPropagation();let i=t instanceof CustomEvent&&t.detail!==null&&"value"in t.detail?String(t.detail.value):"";if(this.multiple){let n=Array.isArray(this.values)?this.values:[];this.values=n.includes(i)?n.filter((r)=>r!==i):[...n,i],this.dispatchEvent(new Event("change",{bubbles:!0}));return}if(this.close(),this.#r.focus(),i!==this.value)this.value=i,this.dispatchEvent(new Event("change",{bubbles:!0}))}),this.#d.addEventListener("click",()=>{this.values=[],this.close(),this.#r.focus(),this.dispatchEvent(new Event("change",{bubbles:!0}))}),this.#u.addEventListener("click",()=>{this.close(),this.#r.focus()}),e.append(this.#i.heading,this.#r,this.#l,this.#a,this.#c,this.#g.element,this.#f)}#v(e){if(!this.multiple)return Wc(e,this.value);let t=Array.isArray(this.values)?this.values:[],i=Ri(e).filter((r)=>t.includes(r.value)),[n]=i;if(n===void 0)return;return i.length===1?n:{...n,label:`${n.label} +${i.length-1}`}}update(){if(this.open!==this.#f.matches(":popover-open")){if(this.open)this.show();else this.close();if(this.open&&!this.#f.matches(":popover-open"))this.open=!1}let e=Array.isArray(this.options)?this.options:[],t=this.#v(e),i=Array.isArray(this.values)?this.values:[];this.#t.textContent=this.label,this.#i.update(this.label,this.info,this.infoLabel),this.#i.heading.classList.toggle("gw-visually-hidden",this.labelHidden||this.inlineLabel),this.#s.textContent=this.label,this.#s.hidden=!this.inlineLabel,this.#o.textContent=t?.label??this.placeholder,this.#o.toggleAttribute("data-placeholder",t===void 0),ue(this.#n,t?.icon??""),this.#n.toggleAttribute("hidden",t?.icon===void 0);let n=this.#r;n.disabled=this.disabled,E(n,"aria-expanded",this.open?"true":"false"),E(n,"aria-describedby",this.hint?this.#c.id:null),E(this.#l,"name",this.multiple?null:this.name||null),this.#l.value=this.multiple?"":this.value,this.#a.replaceChildren(...this.multiple&&this.name?i.map((s)=>p("input",{type:"hidden",name:this.name,value:s})):[]),this.#d.hidden=!this.multiple||i.length===0,this.#d.textContent=this.clearLabel,this.#u.textContent=this.doneLabel,this.#p.hidden=!this.multiple;let r=this.#h;r.options=e,r.value=this.value,r.multiple=this.multiple,r.values=i,r.label=this.label,r.placeholder=this.searchLabel,r.noMatchLabel=this.noMatchLabel,r.match=this.match,r.focusSearch=this.focusSearch,r.search=this.search==="always"||this.search!=="never"&&Ri(e).length>=this.searchFrom,this.#c.textContent=this.hint,this.#c.hidden=!this.hint}}Sd.define("gw-select");class Cd extends F{static properties={heading:{},description:{},loading:{type:"boolean",reflect:!0},size:{reflect:!0}};static styles=[_,Pe("setting-row"),O`
      :host {
        --gw-size: var(--gw-setting-row-scale, 1);

        display: block;
      }

      .row {
        display: flex;
        flex-wrap: wrap;
        gap: calc(var(--gw-space-1) * var(--gw-size))
          calc(var(--gw-space-3) * var(--gw-size));
        align-items: center;
        justify-content: space-between;
        padding: var(--gw-row-padding, calc(var(--gw-space-2) * var(--gw-size)))
          0;
      }

      /* A full line even in themes without borders, since it separates rows */
      :host(:not(:first-of-type)) .row {
        border-block-start: max(var(--gw-border-width), 1px) solid
          var(--gw-color-border-quiet);
      }

      .text {
        flex: 1 1 var(--gw-setting-row-text-width, 12rem);
        min-width: 0;
      }

      .heading {
        font-size: max(
          var(--gw-font-size-xs),
          calc(var(--gw-font-size-s) * var(--gw-size))
        );
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .description {
        font-size: max(
          var(--gw-font-size-2xs),
          calc(var(--gw-font-size-xs) * var(--gw-size))
        );
        color: var(--gw-color-text-secondary);
      }

      .control {
        max-width: 100%;
      }

      .control-skeleton {
        width: 3.25rem;
        min-height: 0;
        height: 2rem;
        --gw-skeleton-radius: var(--gw-radius-pill);
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;constructor(){super();this.#e=p("div",{class:"row",part:"row"});this.#t=p("span");this.#i=p("gw-skeleton-text",{style:"--gw-skeleton-width: 8rem"});this.#n=p("div",{class:"description",part:"description"});this.#s=p("div",{class:"description"},p("gw-skeleton-text",{style:"--gw-skeleton-width: 12rem"}));this.#o=p("slot");this.#r=p("gw-skeleton",{class:"control-skeleton"});this.#l=p("div",{class:"control",part:"control"},this.#r,this.#o);this.#a=!1;this.heading="",this.description="",this.loading=!1,this.size="medium"}create(e){this.#e.append(p("div",{class:"text",part:"text"},p("div",{class:"heading",part:"heading"},this.#t,this.#i),this.#n,this.#s),this.#l),e.append(this.#e)}update(e){if(E(this.#e,"aria-busy",this.loading?"true":null),this.#t.textContent=this.heading,this.#i.hidden=!this.loading||this.heading!=="",this.#n.textContent=this.description,this.#n.hidden=!this.description,this.#s.hidden=!this.loading||this.heading!==""||this.description!=="",this.#r.hidden=!this.loading,this.#o.hidden=this.loading,this.#a&&e.has("loading")&&!this.loading)Re(this.#l);this.#a=!0}}Cd.define("gw-setting-row");var pM={start:"M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z",end:"M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",bottom:"M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z"};class Ld extends F{static properties={heading:{},side:{reflect:!0},wideSide:{attribute:"wide-side"},sheetBelow:{type:"number",attribute:"sheet-below"},sheetBelowHeight:{type:"number",attribute:"sheet-below-height"},closeLabel:{attribute:"close-label"},live:{type:"boolean",reflect:!0}};static styles=[_,O`
      [part="surface"] {
        position: fixed;
        box-sizing: border-box;
        flex-direction: column;
        padding: 0;
        margin: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(--gw-sheet-background, var(--gw-color-surface-overlay));
        border: 0 solid
          var(--gw-sheet-border-color, var(--gw-color-border-normal));
        box-shadow: var(--gw-sheet-shadow, var(--gw-shadow-l));
        transition:
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      [part="surface"]:popover-open {
        display: flex;
        translate: 0 0;
      }

      /* The page dims as the sheet slides in, and back as it leaves */
      [part="surface"]::backdrop {
        background: rgb(0 0 0 / 0%);
        transition:
          background-color var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      [part="surface"]:popover-open::backdrop {
        background: var(--gw-sheet-backdrop, rgb(0 0 0 / 40%));
      }

      /* Over live content, the change being made shows through */
      :host([live]) [part="surface"]:popover-open::backdrop {
        background: var(--gw-sheet-backdrop, rgb(0 0 0 / 15%));
      }

      @starting-style {
        [part="surface"]:popover-open::backdrop {
          background: rgb(0 0 0 / 0%);
        }
      }

      /* Full height from the start or end edge */
      [data-side="start"],
      [data-side="end"] {
        inset: 0 auto;
        width: min(var(--gw-sheet-width, 20rem), 100vw);
        height: 100%;
        max-height: none;
      }

      [data-side="start"] {
        inset-inline-start: 0;
        border-inline-end-width: max(var(--gw-border-width), 1px);
        translate: -100% 0;
      }

      [data-side="end"] {
        inset-inline-end: 0;
        border-inline-start-width: max(var(--gw-border-width), 1px);
        translate: 100% 0;
      }

      :host(:dir(rtl)) [data-side="start"] {
        translate: 100% 0;
      }

      :host(:dir(rtl)) [data-side="end"] {
        translate: -100% 0;
      }

      /* Up from the bottom, with room for the phone's home bar */
      [data-side="bottom"] {
        inset: auto 0 0;
        width: 100%;
        max-width: none;
        max-height: var(--gw-sheet-height, 85vh);
        padding-block-end: env(safe-area-inset-bottom);
        border-block-start-width: max(var(--gw-border-width), 1px);
        border-start-start-radius: var(
          --gw-sheet-radius,
          var(--gw-radius-panel)
        );
        border-start-end-radius: var(--gw-sheet-radius, var(--gw-radius-panel));
        translate: 0 100%;
      }

      @starting-style {
        [data-side="start"]:popover-open {
          translate: -100% 0;
        }

        [data-side="end"]:popover-open {
          translate: 100% 0;
        }

        [data-side="bottom"]:popover-open {
          translate: 0 100%;
        }
      }

      header {
        display: flex;
        flex: none;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-2) var(--gw-space-3);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .close {
        --gw-button-scale: var(--gw-sheet-close-scale, 0.8);
      }

      .body {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--gw-space-3);
        min-height: 0;
        padding: var(--gw-space-4);
        /* It scrolls down only, so content reaching into its padding never
           makes it scroll sideways */
        overflow: hidden auto;
        overscroll-behavior: contain;
      }
    `];#e;#t;#i;#n;#s;#o;constructor(){super();this.#e=p("h2",{id:"heading",part:"heading"});this.#t=p("gw-button",{class:"close",part:"close",variant:"neutral",appearance:"plain",labels:"hide"},"Close");this.#i=p("div",{popover:"manual",role:"dialog","aria-modal":"true",tabindex:"-1",part:"surface"},p("header",{part:"header"},this.#t,this.#e,p("slot",{name:"actions"})),p("div",{class:"body",part:"body"},p("slot")));this.#n=new _t(()=>this.close());this.#s=window.matchMedia(Oa());this.#l=()=>{let e=this.#r();this.#i.dataset.side=e,this.#t.icon=pM[e]};this.#a=(e)=>{if(e.newState==="open"){this.#s.addEventListener("change",this.#l),this.#t.focus();return}this.#s.removeEventListener("change",this.#l),this.#n.hide(),this.#o?.focus(),this.#o=void 0,this.dispatchEvent(new Event("close",{bubbles:!0,composed:!0}))};this.heading="",this.side="auto",this.wideSide="start",this.sheetBelow=ze,this.sheetBelowHeight=De,this.closeLabel="Close",this.live=!1}get open(){return this.#i.matches(":popover-open")}show(){if(this.open)return;let e=document.activeElement;this.#o=e instanceof HTMLElement?e:void 0,this.#l(),this.#n.show(),this.#i.showPopover()}close(){if(this.open)this.#i.hidePopover()}toggle(){if(this.open)this.close();else this.show()}#r(){if(this.side!=="auto")return this.side;if(it({below:this.sheetBelow,belowHeight:this.sheetBelowHeight}))return"bottom";return this.wideSide==="end"?"end":"start"}#l;#a;disconnectedCallback(){this.#s.removeEventListener("change",this.#l),super.disconnectedCallback()}create(e){this.#i.addEventListener("toggle",this.#a),this.#i.addEventListener("keydown",(t)=>{if(t.key!=="Escape"){Un(t,this.#i);return}t.preventDefault(),t.stopPropagation(),this.close()}),this.#t.addEventListener("click",()=>this.close()),e.append(this.#n.element,this.#i)}update(e){if(e.has("sheetBelow")||e.has("sheetBelowHeight")){let{open:t}=this;if(t)this.#s.removeEventListener("change",this.#l);if(this.#s=window.matchMedia(Oa({below:this.sheetBelow,belowHeight:this.sheetBelowHeight})),t)this.#s.addEventListener("change",this.#l)}this.#e.textContent=this.heading,E(this.#i,"aria-labelledby",this.heading?"heading":null),this.#e.hidden=!this.heading,this.#t.textContent=this.closeLabel,this.#l()}}Ld.define("gw-sheet");var gM="M3,4H21A1,1 0 0,1 22,5V19A1,1 0 0,1 21,20H3A1,1 0 0,1 2,19V5A1,1 0 0,1 3,4M4,6V18H8V6H4M10,6V18H20V6H10Z";class Md extends F{static properties={side:{reflect:!0},sideBelow:{attribute:"side-below"},label:{},browseLabel:{attribute:"browse-label"},browseIcon:{attribute:"browse-icon"},noBrowse:{type:"boolean",attribute:"no-browse",reflect:!0},closeLabel:{attribute:"close-label"}};static styles=[_,O`
      :host {
        display: block;
        --top: var(
          --gw-side-layout-top,
          calc(
            var(--gw-app-bar-height, 3.5rem) + env(safe-area-inset-top, 0px) +
              var(--gw-space-3)
          )
        );
      }

      .layout {
        display: grid;
        grid-template-columns:
          var(--gw-side-layout-width, 16rem)
          minmax(0, 1fr);
        gap: var(--gw-side-layout-gap, var(--gw-space-6));
        align-items: start;
      }

      :host([side="end"]) .layout {
        grid-template-columns:
          minmax(0, 1fr)
          var(--gw-side-layout-width, 16rem);
      }

      :host([side="end"]) .side {
        order: 1;
      }

      .side {
        position: sticky;
        top: var(--top);
        max-height: calc(100dvh - var(--top) - var(--gw-space-3));
        overflow: hidden auto;
        overscroll-behavior: contain;
        /* Room for focus rings at the column's edges */
        padding: var(--gw-focus-width);
        margin: calc(-1 * var(--gw-focus-width));
      }

      .content {
        min-width: 0;
      }

      .bar {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        margin-block-end: var(--gw-space-4);
      }

      :host([narrow]) .layout {
        grid-template-columns: minmax(0, 1fr);
      }

      :host([narrow]) .side,
      :host(:not([narrow])) .bar,
      :host([no-browse]) .bar {
        display: none;
      }
    `];#e;#t;#i;#n;#s;constructor(){super();this.#e=p("slot",{name:"side"});this.#t=p("aside",{class:"side",part:"side"},this.#e);this.#i=p("gw-button",{part:"browse",variant:"neutral",appearance:"outlined",size:"small"},"Browse");this.#n=p("gw-sheet",{part:"sheet",exportparts:"surface: sheet-surface, header: sheet-header, close: sheet-close, heading: sheet-heading, body: sheet-body"});this.#s=new ti(()=>this.#o());this.#r=(e)=>{if(!this.sideOpen||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;let t=e.composedPath();if(t.find((n)=>n instanceof HTMLAnchorElement)?.hasAttribute("href")===!0&&t.includes(this.#n))this.closeSide()};this.side="start",this.sideBelow="60rem",this.label="Browse",this.browseLabel="Browse",this.browseIcon=gM,this.noBrowse=!1,this.closeLabel="Close"}get narrow(){return this.#s.matches}get sideOpen(){return this.narrow&&this.#n.open}showSide(){if(!this.narrow||this.#n.open)return;this.#n.show(),this.dispatchEvent(new Event("side-toggle",{bubbles:!0,composed:!0}))}closeSide(){this.#n.close()}toggleSide(){if(this.sideOpen)this.closeSide();else this.showSide()}#o(){let e=this.narrow;if(E(this,"narrow",e),e){if(this.#e.parentElement!==this.#n)this.#n.append(this.#e)}else if(this.#n.close(),this.#e.parentElement!==this.#t)this.#t.append(this.#e)}#r;connectedCallback(){super.connectedCallback(),this.#s.follow(this.sideBelow==="0"?"":this.sideBelow),this.#o()}disconnectedCallback(){this.#s.stop(),super.disconnectedCallback()}create(e){this.#i.addEventListener("click",()=>this.toggleSide()),this.#n.addEventListener("close",()=>this.dispatchEvent(new Event("side-toggle",{bubbles:!0,composed:!0}))),this.addEventListener("click",this.#r),e.append(p("div",{class:"layout",part:"layout"},this.#t,p("div",{class:"content",part:"content"},p("div",{class:"bar",part:"bar"},this.#i),p("slot"))),this.#n)}update(e){if(e.has("sideBelow")&&this.isConnected)this.#s.follow(this.sideBelow==="0"?"":this.sideBelow),this.#o();E(this.#t,"aria-label",this.label),this.#n.heading=this.label,this.#n.side=this.side==="end"?"end":"start",this.#n.closeLabel=this.closeLabel,this.#i.textContent=this.browseLabel,this.#i.icon=this.browseIcon}}Md.define("gw-side-layout");var mM="M9,3H11V5H9V3M13,3H15V5H13V3M9,7H11V9H9V7M13,7H15V9H13V7M9,11H11V13H9V11M13,11H15V13H13V11M9,15H11V17H9V15M13,15H15V17H13V15M9,19H11V21H9V19M13,19H15V21H13V19Z",wM="M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z",bM="M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z",vM="M4.08,11.92L12,4L19.92,11.92L18.5,13.33L13,7.83V22H11V7.83L5.5,13.33L4.08,11.92M12,4H22V2H2V4H12Z",yM="M19.92,12.08L12,20L4.08,12.08L5.5,10.67L11,16.17V2H13V16.17L18.5,10.66L19.92,12.08M12,20H2V22H22V20H12Z",xM=4,kM=["move-up","move-down","move-to-top","move-to-bottom"],Yb=(e,t)=>e.replaceAll(/\{(\w+)\}/g,(i,n)=>Object.hasOwn(t,n)?t[n]??i:i);class ws extends F{static properties={label:{},items:{type:"json"},disabled:{type:"boolean",reflect:!0},handleIcon:{attribute:"handle-icon"},handleLabel:{attribute:"handle-label"},movedLabel:{attribute:"moved-label"},moveUpLabel:{attribute:"move-up-label"},moveDownLabel:{attribute:"move-down-label"},moveToTopLabel:{attribute:"move-to-top-label"},moveToBottomLabel:{attribute:"move-to-bottom-label"},emptyLabel:{attribute:"empty-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      ol {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--gw-sortable-gap, var(--gw-space-2));
        padding: 0;
        margin: 0;
        list-style: none;
      }

      li {
        position: relative;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        padding: var(--gw-space-1) var(--gw-space-3) var(--gw-space-1)
          var(--gw-space-1);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: var(
          --gw-sortable-item-background,
          var(--gw-color-surface-raised)
        );
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-sortable-item-radius, var(--gw-radius-control));
      }

      /* Making way for the item being dragged, from where it was */
      li.settling {
        transition: translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      li.dragging {
        z-index: 1;
        box-shadow: var(--gw-sortable-dragging-shadow, var(--gw-shadow-m));
      }

      .handle {
        --gw-button-scale: var(--gw-sortable-handle-scale, 0.8);

        cursor: grab;
        touch-action: none;
      }

      li.dragging .handle {
        cursor: grabbing;
      }

      :host([disabled]) .handle {
        cursor: not-allowed;
      }

      li > .icon {
        color: var(--gw-color-text-primary);
      }

      .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }

      .text span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .none {
        padding: var(--gw-space-6) var(--gw-space-4);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .moves {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .moves gw-button {
        justify-content: start;
      }

      /* Forced colors drop the shadow, so the dragged item takes an outline
         in the system's selection color instead */
      @media (forced-colors: active) {
        li.dragging {
          outline: var(--gw-focus-width) solid Highlight;
        }
      }
    `];constructor(){super();this.#e=p("ol",{part:"list"});this.#t=p("div",{class:"none",part:"none",hidden:!0});this.#i=p("div",{class:"status",role:"status"});this.#n=new Map;this.#r={"move-up":this.#m("move-up",wM),"move-down":this.#m("move-down",bM),"move-to-top":this.#m("move-to-top",vM),"move-to-bottom":this.#m("move-to-bottom",yM)};this.#l=p("gw-popover",{part:"move-menu",fit:!0},p("div",{class:"moves"},...Object.values(this.#r)));this.#v=(e)=>{let t=this.#o;if(this.#o=void 0,t!==void 0){this.#y(t);return}if(e.detail!==0)return;let i=e.composedPath(),n=[...this.#n].find(([,{handle:r}])=>i.includes(r))?.[0];if(n!==void 0)this.#y(n)};this.label="",this.items=[],this.disabled=!1,this.handleIcon=mM,this.handleLabel="Move {label}",this.movedLabel="{label}, {position} of {count}",this.moveUpLabel="Move up",this.moveDownLabel="Move down",this.moveToTopLabel="Move to top",this.moveToBottomLabel="Move to bottom",this.emptyLabel="Nothing to sort"}#e;#t;#i;#n;#s;#o;#r;#l;#a;#c(){let e=Array.isArray(this.items)?this.items:[],t=new Set;return e.filter((i)=>{if(t.has(i.value))return!1;return t.add(i.value),!0})}#h(e){let t=this.#n.get(e.value);if(t!==void 0)return t;let i=p("gw-button",{class:"handle",part:"handle",variant:"neutral",appearance:"plain",labels:"hide"}),n={handle:i,icon:Q("",{part:"item-icon"}),label:p("span",{part:"label"}),description:p("span",{class:"description",part:"description"}),slot:p("slot")},r=p("li",{part:"item"},i,n.icon,p("span",{class:"text"},n.label,n.description),n.slot);i.addEventListener("keydown",(o)=>this.#f(o,e.value)),i.addEventListener("pointerdown",(o)=>this.#k(o,e.value));let s={row:r,...n};return this.#n.set(e.value,s),s}#d(){let e=new Map([...this.#n].map(([t,{row:i}])=>[i,t]));return[...this.#e.children].flatMap((t)=>{let i=e.get(t);return i===void 0?[]:[i]})}#u(){let e=this.#d(),t=this.#c();if(e.every((n,r)=>t[r]?.value===n))return;let i=new Map(t.map((n)=>[n.value,n]));this.items=e.flatMap((n)=>{let r=i.get(n);return r===void 0?[]:[r]}),this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#p(e,t){let i=[...this.#e.children].flatMap((r)=>r instanceof HTMLElement&&r!==e?[r]:[]),n=new Map(i.map((r)=>[r,r.offsetTop]));this.#e.insertBefore(e,i[t]??null);for(let[r,s]of n){let o=s-r.offsetTop;if(o===0)continue;r.classList.remove("settling"),r.style.translate=`0 ${o}px`,r.getBoundingClientRect(),r.classList.add("settling"),r.style.translate=""}}#f(e,t){if(this.disabled)return;let i=this.#n.get(t),n=this.#d(),r=n.indexOf(t),s=n.length-1,o={ArrowUp:r-1,ArrowDown:r+1,Home:0,End:s}[e.key];if(i===void 0||o===void 0)return;if(e.preventDefault(),this.#g(t,o))i.handle.focus()}#g(e,t){let i=this.#n.get(e),n=this.#d(),r=n.indexOf(e);if(i===void 0||r<0||t<0||t>=n.length||t===r)return!1;this.#p(i.row,t),this.#u();let s=this.#c().find((o)=>o.value===e);return this.#i.textContent=Yb(this.movedLabel,{label:s?.label??e,position:String(t+1),count:String(n.length)}),!0}#m(e,t){let i=p("gw-button",{part:e,icon:t,appearance:"plain",variant:"neutral"});return i.addEventListener("click",()=>this.#x(e)),i}static#b(e,t,i){return{"move-up":t-1,"move-down":t+1,"move-to-top":0,"move-to-bottom":i-1}[e]}#w(){let e=this.#a,t=this.#d(),i=e===void 0?-1:t.indexOf(e);for(let n of kM){let r=ws.#b(n,i,t.length);this.#r[n].disabled=this.disabled||i<0||r<0||r>=t.length||r===i}}#y(e){let t=this.#n.get(e),i=this.#c().find((n)=>n.value===e);if(this.disabled||t===void 0||i===void 0)return;this.#a=e,E(this.#l,"heading",i.label),this.#w(),this.#l.show(t.handle)}#x(e){let t=this.#a;if(t===void 0)return;let i=this.#d(),n=ws.#b(e,i.indexOf(t),i.length);if(this.#g(t,n),e==="move-to-top"||e==="move-to-bottom"){this.#l.close();return}if(this.#w(),this.#r[e].disabled)this.#r[e==="move-up"?"move-down":"move-up"].focus()}#v;#k(e,t){let i=this.#n.get(t);if(this.disabled||i===void 0||this.#s!==void 0||!e.isPrimary||e.button!==0)return;e.preventDefault();let{row:n}=i;this.#o=void 0,this.#s={value:t,pointer:e.pointerId,grip:e.clientY-n.getBoundingClientRect().top,x:e.clientX,y:e.clientY,moved:!1},this.setPointerCapture(e.pointerId),n.classList.remove("settling"),n.classList.add("dragging"),n.part.add("dragging");let r=(o)=>{if(o.pointerId===this.#s?.pointer)this.#C(o)},s=(o)=>{if(o.pointerId!==this.#s?.pointer)return;this.removeEventListener("pointermove",r),this.removeEventListener("pointerup",s),this.removeEventListener("pointercancel",s),this.#S(o.type==="pointerup")};this.addEventListener("pointermove",r),this.addEventListener("pointerup",s),this.addEventListener("pointercancel",s)}#C(e){let t=this.#s,i=t===void 0?void 0:this.#n.get(t.value)?.row;if(t===void 0||i===void 0)return;if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>=xM)t.moved=!0;let n=e.clientY-this.#e.getBoundingClientRect().top-t.grip,r=n+i.offsetHeight/2,s=[...this.#e.children].filter((a)=>a!==i&&a instanceof HTMLElement),o=s.filter((a)=>a.offsetTop+a.offsetHeight/2<r).length;if((s[o]??null)!==i.nextElementSibling)this.#p(i,o);i.style.translate=`0 ${n-i.offsetTop}px`}#S(e){let t=this.#s,i=t===void 0?void 0:this.#n.get(t.value)?.row;if(this.#s=void 0,i===void 0||t===void 0)return;if(e&&!t.moved)this.#o=t.value;i.classList.remove("dragging"),i.part.remove("dragging"),i.classList.add("settling"),i.style.translate="",this.#u()}create(e){this.addEventListener("click",this.#v),this.#l.addEventListener("close",()=>{this.#a=void 0}),e.append(this.#e,this.#t,this.#i,this.#l)}update(e){let t=this.#c();if(E(this.#e,"aria-label",this.label||null),this.#t.hidden=t.length>0,this.#t.textContent=this.emptyLabel,e.has("items")){let n=new Set(t.map((s)=>s.value));for(let[s,{row:o}]of this.#n)if(!n.has(s))o.remove(),this.#n.delete(s);let r=this.#e.firstElementChild;for(let s of t){let{row:o}=this.#h(s);if(r===o)r=o.nextElementSibling;else this.#e.insertBefore(o,r)}}for(let n of t){let r=this.#h(n);ue(r.icon,n.icon??""),E(r.icon,"hidden",!n.icon),r.label.textContent=n.label,r.description.textContent=n.description??"",r.description.hidden=!n.description,r.slot.name=`end-${n.value}`,r.handle.icon=this.handleIcon,r.handle.disabled=this.disabled,r.handle.textContent=Yb(this.handleLabel,{label:n.label})}this.#r["move-up"].textContent=this.moveUpLabel,this.#r["move-down"].textContent=this.moveDownLabel,this.#r["move-to-top"].textContent=this.moveToTopLabel,this.#r["move-to-bottom"].textContent=this.moveToBottomLabel;let i=this.#a;if(i!==void 0)if(this.disabled||!t.some((n)=>n.value===i))this.#l.close();else this.#w()}}ws.define("gw-sortable");var SM={done:"success",doing:"accent",todo:"neutral","needs-you":"warning",dropped:"neutral"},CM=["done","doing","todo","needs-you","dropped"];class Ad extends F{static properties={items:{type:"json"},doneLabel:{attribute:"done-label"},doingLabel:{attribute:"doing-label"},todoLabel:{attribute:"todo-label"},needsYouLabel:{attribute:"needs-you-label"},droppedLabel:{attribute:"dropped-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      ol {
        display: flex;
        flex-direction: column;
        gap: var(--gw-steps-gap, var(--gw-space-3));
        padding: 0;
        margin: 0;
        font-size: var(--gw-font-size-s);
        list-style: none;
      }

      li {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: var(--gw-space-1) var(--gw-space-3);
        align-items: baseline;
      }

      ::slotted(li) {
        margin: 0;
        list-style: none;
      }

      /* Centered on the first line of text */
      gw-dot {
        --gw-dot-size: var(--gw-steps-marker-size, 0.75rem);

        align-self: center;
      }

      .title {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        overflow-wrap: anywhere;
      }

      .detail {
        grid-column: 2 / -1;
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        overflow-wrap: anywhere;
      }

      .label {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      li[data-state="needs-you"] .label {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      li[data-state="todo"] .title {
        font-weight: inherit;
        color: var(--gw-color-text-primary);
      }

      li[data-state="dropped"] .title {
        font-weight: inherit;
        color: var(--gw-color-text-secondary);
        text-decoration: line-through;
      }

      /* The word says the state, so forced colors only need the dot to stay
         visible: a doing dot is a ring, a todo or dropped one is hollow */
      @media (forced-colors: active) {
        li[data-state="doing"] gw-dot {
          outline: 2px solid CanvasText;
          outline-offset: 2px;
        }

        li[data-state="todo"] gw-dot,
        li[data-state="dropped"] gw-dot {
          background: Canvas;
          border: 2px solid CanvasText;
        }
      }
    `];#e;constructor(){super();this.#e=p("ol",{part:"list"});this.items=[],this.doneLabel="Done",this.doingLabel="In progress",this.todoLabel="To do",this.needsYouLabel="Needs you",this.droppedLabel="Dropped"}create(e){e.append(this.#e)}update(){let e=Array.isArray(this.items)?this.items:[],t={done:this.doneLabel,doing:this.doingLabel,todo:this.todoLabel,"needs-you":this.needsYouLabel,dropped:this.droppedLabel};this.#e.replaceChildren(p("slot"),...e.map((i)=>{let n=CM.find((r)=>r===i.state)??"todo";return p("li",{part:"step","data-state":n},p("gw-dot",{part:"marker",tone:SM[n],pulse:n==="doing"}),p("span",{class:"title",part:"title"},i.label),p("span",{class:"label",part:"label"},t[n]),i.detail?p("span",{class:"detail",part:"detail"},i.detail):null)}))}}Ad.define("gw-steps");function Ed(){return{accessor:(e,t)=>typeof e==="function"?{...t,accessorFn:e}:{...t,accessorKey:e},columns:(e)=>e,display:(e)=>e,group:(e)=>e}}function Td(e){return e}function cn(e,t){return typeof e==="function"?e(t):e}function lt(e){if(Array.isArray(e))return e.map(lt);if(e&&typeof e==="object"){let t=Object.getPrototypeOf(e);if(t!==Object.prototype&&t!==null)return e;let i=t===null?ge():{},n=Object.keys(e);for(let r=0;r<n.length;r++){let s=n[r];Object.defineProperty(i,s,{configurable:!0,enumerable:!0,value:lt(e[s]),writable:!0})}return i}return e}function Zb(e,t){let i=Object.keys(t),n=e;for(let r=0;r<i.length;r++){let s=i[r];if(!s.startsWith("_memo_")&&s!=="_cellsCache")n[s]=t[s]}return e}function ge(){return Object.create(null)}function Dt(e,t){return Object.prototype.hasOwnProperty.call(e,t)}function Pi(e,t){return(i)=>{(t.options.atoms?.[e]??t.baseAtoms[e]).set((n)=>cn(i,n))}}function Qb(e){if(typeof e!=="object"||e===null)return!1;if(Array.isArray(e))return!0;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Xb(e){return Reflect.ownKeys(e).filter((t)=>Object.prototype.propertyIsEnumerable.call(e,t))}var LM=3;function MM(e,t){return Jb(e,t,LM)}function Jb(e,t,i){if(Object.is(e,t))return!0;if(i<=0||!Qb(e)||!Qb(t))return!1;if(Array.isArray(e)||Array.isArray(t)){if(!Array.isArray(e)||!Array.isArray(t)||e.length!==t.length)return!1}let n=Xb(e),r=Xb(t);if(n.length!==r.length)return!1;let s=e,o=t;for(let a=0;a<n.length;a++){let l=n[a];if(!Object.prototype.propertyIsEnumerable.call(t,l))return!1;if(!Jb(s[l],o[l],i-1))return!1}return!0}function ir(e,t,i,n=MM){let r=`on${t.charAt(0).toUpperCase()}${t.slice(1)}Change`,s=e.options[r];if(!s)return;s((o)=>{let a=cn(i,o);return n(o,a)?o:a})}function nr(e){return e instanceof Function}function ev(e,t){let i=[],n=(r)=>{r.forEach((s)=>{i.push(s);let o=t(s);if(o.length)n(o)})};return n(e),i}var AM=({fn:e,memoDeps:t,onAfterCompare:i,onAfterUpdate:n,onBeforeCompare:r,onBeforeUpdate:s})=>{let o=[],a;return(c)=>{r?.();let h=t?.(c),d=!h||h.length!==o?.length;if(!d&&h){for(let u=0;u<h.length;u++)if(h[u]!==o[u]){d=!0;break}}if(i?.(d),!d)return a;return o=h,s?.(),a=e(...h??[]),n?.(a),a}};function rr(e){let t=!1;return()=>{if(!t){t=!0;return}e()}}var EM=(e,t)=>{e=String(e);while(e.length<t)e=" "+e;return e};function Zt({feature:e,fnName:t,objectId:i,onAfterUpdate:n,table:r,...s}){let o,a,l=0,c;{let{debugAll:f}=r.options,{parentName:m}=Od(t,"."),b=r.options[`debug${(m!="table"?m+"s":m).replace(m,m.charAt(0).toUpperCase()+m.slice(1))}`],v=e?r.options[`debug${e.charAt(0).toUpperCase()+e.slice(1)}`]:!1;c=f||b||v}function h(f,m){let b=l===0?"(1st run)":m?"(rerun #"+l+")":"(cache)";l++,console.groupCollapsed(`%c⏱ ${EM(`${f.toFixed(1)} ms`,12)} %c${b}%c ${t}%c ${i?`(${t.split(".")[0]}Id: ${i})`:""}`,`font-size: .6rem; font-weight: bold; ${m?`color: hsl(
        ${Math.max(0,Math.min(120-Math.log10(f)*60,120))}deg 100% 31%);`:""} `,`color: ${l<2?"#FF00FF":"#FF1493"}`,"color: #666","color: #87CEEB"),console.info({feature:e,state:r.store.state,deps:s.memoDeps?.toString()}),console.trace(),console.groupEnd()}let d=n?()=>{let{schedule:f,untrack:m}=r._reactivity;f(()=>m(()=>n()))}:void 0;return AM({...s,...{onBeforeCompare:()=>{},onAfterCompare:(f)=>{},onBeforeUpdate:()=>{if(c)o=performance.now()},onAfterUpdate:()=>{if(c)a=performance.now(),h(Math.round((a-o)*100)/100,!0);d?.()}}})}function Od(e,t="_"){let[i,n]=e.replace(t," ").split(" ");return{fnKey:n,fnName:`${i}.${n}`,parentName:i}}function Ve(e,t,i){for(let[n,{fn:r,memoDeps:s}]of Object.entries(i)){let{fnKey:o,fnName:a}=Od(n);t[o]=s?Zt({memoDeps:s,fn:r,fnName:a,table:t,feature:e}):r}}function qe(e,t,i,n){for(let[r,{fn:s,memoDeps:o}]of Object.entries(n)){let{fnKey:a,fnName:l}=Od(r);if(o){let c=`_memo_${a}`;t[a]=function(...h){if(!this[c]){let d=this;this[c]=Zt({memoDeps:(u)=>o(d,u),fn:(...u)=>s(d,...u),fnName:l,objectId:d.id,table:i,feature:e})}return this[c](...h)}}else t[a]=function(...c){return s(this,...c)}}}function Rd(e,t,i=(n,r)=>n===r){let n=t===void 0?e.options.state:t;e._reactivity.batch(()=>{if(n)for(let r in n){let s=e.baseAtoms[r];if(!s)continue;let o=n[r],a=o===void 0?e.initialState[r]:o;if(!i(e._reactivity.untrack(()=>s.get()),a))s.set(()=>a)}})}function TM(e,t,i=(n,r)=>n===r){e._reactivity.batch(()=>{Rd(e,t,i),e._reactivity.commit?.()})}function tv(e){let t=lt(e.initialState);e._reactivity.batch(()=>{let n=Object.keys(t);for(let r=0;r<n.length;r++){let s=n[r];e.baseAtoms[s].set(t[s])}});let i=Object.values(e._features);for(let n=0;n<i.length;n++)i[n].resetTableInstanceData?.(e)}function OM(e,t){let{features:i,atoms:n,initialState:r}=e.options;if(!e.options.mergeOptions)return{...e.options,...t,features:i,atoms:n,initialState:r};let s=e.options.mergeOptions(e.options,t),o={...Object.getOwnPropertyDescriptors(s)};return Object.defineProperties(Object.create(Object.getPrototypeOf(s)),{...o,features:{value:i,enumerable:!0,configurable:!0,writable:!0},atoms:{value:n,enumerable:!0,configurable:!0,writable:!0},initialState:{value:r,enumerable:!0,configurable:!0,writable:!0}})}function iv(e,t,i){let n=OM(e,cn(t,e.options));if(e.optionsStore)e.optionsStore.set(()=>n);else e.options=n;if(i?.syncExternalState!==!1)TM(e,n.state??null)}function nv(e){return e.row.getValue(e.column.id)}function rv(e){return e.getValue()??e.table.options.renderFallbackValue}function sv(e){return{table:e.table,column:e.column,row:e.row,cell:e,getValue:()=>e.getValue(),renderValue:()=>e.renderValue()}}var ov={assignCellPrototype:(e,t)=>{qe("coreCellsFeature",e,t,{cell_getValue:{fn:(i)=>nv(i)},cell_renderValue:{fn:(i)=>rv(i)},cell_getContext:{fn:(i)=>sv(i),memoDeps:(i)=>[i]}})}};function ga(e){return e.getIsVisible?.()??!0}function av(e){return e.getVisibleLeafColumns?.()??e.getAllLeafColumns()}function Fd(e,t){let i=e,n=t;return i.getOrderColumnsFn?.()(n)??i._orderGroupedColumns?.(n)??t}function lv(e,t,i,n){return e._orderByColumnPinning?.(t,i,n)??t}function cv(e){return e.getGlobalFilterFn?.()}function hv(e){return e.getCanGlobalFilter?.()??!1}function dv(e,t){return e._expandRows?.(t)??t}function ma(e){e.autoResetExpanded?.()}function Bi(e){e.autoResetPageIndex?.()}function uv(e){e.autoResetSorting?.()}function fv(e){e.autoResetCellSelection?.()}function pv(e){return e._aggregateColumnValue}function RM(e){if(!e._columnPrototype){e._columnPrototype={table:e};let t=Object.values(e._features);for(let i=0;i<t.length;i++)t[i].assignColumnPrototype?.(e._columnPrototype,e)}return e._columnPrototype}function gv(e,t,i,n){let r={...e.getDefaultColumnDef(),...t},s=r.accessorKey,o=s===void 0?void 0:String(s),a=r.id??o?.replaceAll(".","_")??(typeof r.header==="string"?r.header:void 0),l;if(r.accessorFn)l=r.accessorFn;else if(s!==void 0)if(typeof s==="string"&&s.includes(".")){let u=s.split(".");l=(f)=>{let m=f;for(let b=0;b<u.length;b++){let v=u[b];if(m=m?.[v],m===void 0)console.warn(`"${v}" in deeply nested key "${s}" returned undefined.`)}return m}}else l=(u)=>u[r.accessorKey];if(!a)throw Error(r.accessorFn?"coreColumnsFeature require an id when using an accessorFn":"coreColumnsFeature require an id when using a non-string header");let c=RM(e),h=Object.create(c);h.accessorFn=l,h.columnDef=r,h.columns=[],h.depth=i,h.id=`${String(a)}`,h.parent=n;let d=e._columnInstanceInitFns;for(let u=0;u<d.length;u++)d[u](h);return h}function mv(e){return[e,...e.columns.flatMap((t)=>t.getFlatColumns())]}function wv(e){if(e.columns.length){let t=e.columns.flatMap((i)=>i.getLeafColumns());return Fd(e.table,t)}return[e]}function bv(e){return{header:(t)=>{let i=t.header.column.columnDef;if(i.accessorKey)return i.accessorKey;if(i.accessorFn)return i.id;return null},cell:(t)=>t.renderValue()?.toString?.()??null,...Object.values(e._features).reduce((t,i)=>Object.assign(t,i.getDefaultColumnDef?.()),{}),...e.options.defaultColumn}}function vv(e,t,i,n=0){let r=Array(t.length);for(let s=0;s<t.length;s++){if(!(s in t))continue;let o=t[s],a=gv(e,o,n,i),l=o;a.columns=l.columns?vv(e,l.columns,a,n+1):[],r[s]=a}return r}function yv(e){return vv(e,e.options.columns)}function xv(e){return e.getAllColumns().flatMap((t)=>t.getFlatColumns())}function kv(e){let t=ge(),i=e.getAllFlatColumns();for(let n=0;n<i.length;n++){let r=i[n];t[r.id]=r}return t}function Sv(e){let t=e.getAllColumns().flatMap((i)=>i.getLeafColumns());return Fd(e,t)}function Cv(e){let t=ge(),i=e.getAllLeafColumns();for(let n=0;n<i.length;n++){let r=i[n];t[r.id]=r}return t}function hn(e,t){let i=e.getAllFlatColumnsById()[t];if(!i)console.warn(`[Table] Column with id '${t}' does not exist.`);return i}var Lv={assignColumnPrototype:(e,t)=>{qe("coreColumnsFeature",e,t,{column_getFlatColumns:{fn:(i)=>mv(i),memoDeps:(i)=>[i.table.options.columns]},column_getLeafColumns:{fn:(i)=>wv(i),memoDeps:(i)=>[i.table.atoms.columnOrder?.get(),i.table.atoms.grouping?.get(),i.table.options.columns,i.table.options.groupedColumnMode]}})},constructTableAPIs:(e)=>{Ve("coreColumnsFeature",e,{table_getDefaultColumnDef:{fn:()=>bv(e),memoDeps:()=>[e.options.defaultColumn]},table_getAllColumns:{fn:()=>yv(e),memoDeps:()=>[e.options.columns]},table_getAllFlatColumns:{fn:()=>xv(e),memoDeps:()=>[e.options.columns]},table_getAllFlatColumnsById:{fn:()=>kv(e),memoDeps:()=>[e.options.columns]},table_getAllLeafColumns:{fn:()=>Sv(e),memoDeps:()=>[e.atoms.columnOrder?.get(),e.atoms.grouping?.get(),e.options.columns,e.options.groupedColumnMode]},table_getAllLeafColumnsById:{fn:()=>Cv(e),memoDeps:()=>[e.getAllLeafColumns()]},table_getColumn:{fn:(t)=>hn(e,t)}})}};function FM(e){if(!e._headerPrototype){e._headerPrototype={table:e};let t=Object.values(e._features);for(let i=0;i<t.length;i++)t[i].assignHeaderPrototype?.(e._headerPrototype,e)}return e._headerPrototype}function Id(e,t,i){let n=FM(e),r=Object.create(n);r.colSpan=0,r.column=t,r.depth=i.depth,r.headerGroup=null,r.id=i.id??t.id,r.index=i.index,r.isPlaceholder=!!i.isPlaceholder,r.placeholderId=i.placeholderId,r.rowSpan=0,r.subHeaders=[];let s=e._headerInstanceInitFns;for(let o=0;o<s.length;o++)s[o](r);return r}function Mv(e,t=1){let i=t;for(let n=0;n<e.length;n++){let r=e[n];if(ga(r)&&r.columns.length)i=Math.max(i,Mv(r.columns,t+1))}return i}function IM(e,t){return e?`${e}_${t}`:String(t)}function _M(e,t,i,n){let r=e??"";if(t)r=r?`${r}_${t}`:String(t);if(i)r=r?`${r}_${i}`:i;if(n)r=r?`${r}_${n}`:n;return r}function zM(e,t){let i=0;for(let n=0;n<e.length;n++)if(e[n].column===t)i++;return i}function Av(e,t,i,n,r,s){let o={depth:t,id:IM(n,t),headers:[]},a=[];for(let l=0;l<e.length;l++){if(!(l in e))continue;let c=e[l],h=a[a.length-1],d=c.column.depth===o.depth,u,f=!1;if(d&&c.column.parent)u=c.column.parent;else u=c.column,f=!0;if(h&&h.column===u)h.subHeaders.push(c);else{let m=Id(i,u,{id:_M(n,t,u.id,c.id),isPlaceholder:f,placeholderId:f?String(zM(a,u)):void 0,depth:t,index:a.length});m.subHeaders.push(c),a.push(m)}o.headers.push(c),c.headerGroup=o}for(let l=0;l<s.length;l++)s[l](o);if(r.push(o),t>0)Av(a,t-1,i,n,r,s)}function Ev(e){for(let t=0;t<e.length;t++){let i=e[t];if(!ga(i.column))continue;let n=0;if(i.subHeaders.length){Ev(i.subHeaders);for(let r=0;r<i.subHeaders.length;r++){let s=i.subHeaders[r];if(!ga(s.column))continue;n+=s.colSpan}}else n=1;if(i.colSpan=n,i.isPlaceholder&&i.subHeaders.length===1&&i.subHeaders[0].column===i.column){let r=1,s=i.subHeaders[0];while(s)s.rowSpan=0,r++,s=s.subHeaders.length===1&&s.subHeaders[0].column===i.column?s.subHeaders[0]:void 0;i.rowSpan=r}else i.rowSpan=1}}function Tv(e,t,i,n){let r=Mv(e),s=[],o=i._headerGroupInstanceInitFns,a=Array(t.length);for(let l=0;l<t.length;l++){if(!(l in t))continue;a[l]=Id(i,t[l],{depth:r,index:l})}return Av(a,r-1,i,n,s,o),s.reverse(),Ev(s[0]?.headers??[]),s}function Ov(e,t){for(let i=0;i<e.subHeaders.length;i++)Ov(e.subHeaders[i],t);t.push(e)}function Rv(e){let t=[];return Ov(e,t),t}function Fv(e){return{column:e.column,header:e,table:e.column.table}}function Iv(e){return Tv(e.getAllColumns(),lv(e,av(e),(t)=>t.id),e)}function _v(e){return[...e.getHeaderGroups()].reverse()}function zv(e){let t=e.getHeaderGroups(),i=[];for(let n=0;n<t.length;n++){let r=t[n].headers;for(let s=0;s<r.length;s++)i.push(r[s])}return i}function Dv(e){let t=e.getHeaderGroups()[0]?.headers??[],i=[];for(let n=0;n<t.length;n++){let r=t[n].getLeafHeaders();for(let s=0;s<r.length;s++)i.push(r[s])}return i}var Pv={assignHeaderPrototype:(e,t)=>{qe("coreHeadersFeature",e,t,{header_getLeafHeaders:{fn:(i)=>Rv(i),memoDeps:(i)=>[i.column.table.options.columns]},header_getContext:{fn:(i)=>Fv(i),memoDeps:(i)=>[i.column.table.options.columns]}})},constructTableAPIs:(e)=>{Ve("coreHeadersFeature",e,{table_getHeaderGroups:{fn:()=>Iv(e),memoDeps:()=>[e.options.columns,e.atoms.columnOrder?.get(),e.atoms.grouping?.get(),e.atoms.columnPinning?.get(),e.atoms.columnVisibility?.get(),e.options.groupedColumnMode]},table_getFooterGroups:{fn:()=>_v(e),memoDeps:()=>[e.getHeaderGroups()]},table_getFlatHeaders:{fn:()=>zv(e),memoDeps:()=>[e.getHeaderGroups()]},table_getLeafHeaders:{fn:()=>Dv(e),memoDeps:()=>[e.getHeaderGroups()]}})}};function DM(e){if(!e._rowPrototype){e._rowPrototype={table:e};let t=Object.values(e._features);for(let i=0;i<t.length;i++)t[i].assignRowPrototype?.(e._rowPrototype,e)}return e._rowPrototype}var dn=(e,t,i,n,r,s,o)=>{let a=DM(e),l=Object.create(a);l._displayIndexCache=-1,l._uniqueValuesCache=ge(),l._valuesCache=ge(),l.depth=r,l.id=t,l.index=n,l.original=i,l.parentId=o,l.subRows=s??[];let c=e._rowInstanceInitFns;for(let h=0;h<c.length;h++)c[h](l);return l};function Bv(){return(e)=>Zt({feature:"coreRowModelsFeature",table:e,fnName:"table.getCoreRowModel",memoDeps:()=>[e.options.data],fn:()=>PM(e,e.options.data),onAfterUpdate:rr(()=>{ma(e),Bi(e),uv(e),fv(e)})})}function Hv(e,t,i,n=0,r){let s=[];for(let o=0;o<i.length;o++){let a=i[o],l=dn(e,e.getRowId(a,o,r),a,o,n,void 0,r?.id);if(t.flatRows.push(l),t.rowsById[l.id]=l,s.push(l),e.options.getSubRows){if(l.originalSubRows=e.options.getSubRows(a,o),l.originalSubRows?.length)l.subRows=Hv(e,t,l.originalSubRows,n+1,l)}}return s}function PM(e,t){let i={rows:[],flatRows:[],rowsById:ge()};return i.rows=Hv(e,i,t),i}function Nv(e){if(!e._rowModels.coreRowModel)e._rowModels.coreRowModel=e.options.features.coreRowModel?.(e)??Bv()(e);return e._rowModels.coreRowModel()}function Vv(e){return e.getCoreRowModel()}function qv(e){if(!e._rowModels.filteredRowModel)e._rowModels.filteredRowModel=e.options.features.filteredRowModel?.(e);if(e.options.manualFiltering||!e._rowModels.filteredRowModel)return e.getPreFilteredRowModel();return e._rowModels.filteredRowModel()}function Wv(e){return e.getFilteredRowModel()}function Gv(e){if(!e._rowModels.groupedRowModel)e._rowModels.groupedRowModel=e.options.features.groupedRowModel?.(e);if(e.options.manualGrouping||!e._rowModels.groupedRowModel)return e.getPreGroupedRowModel();return e._rowModels.groupedRowModel()}function jv(e){return e.getGroupedRowModel()}function $v(e){if(!e._rowModels.sortedRowModel)e._rowModels.sortedRowModel=e.options.features.sortedRowModel?.(e);if(e.options.manualSorting||!e._rowModels.sortedRowModel)return e.getPreSortedRowModel();return e._rowModels.sortedRowModel()}function Kv(e){return e.getSortedRowModel()}function Uv(e){if(!e._rowModels.expandedRowModel)e._rowModels.expandedRowModel=e.options.features.expandedRowModel?.(e);if(e.options.manualExpanding||!e._rowModels.expandedRowModel)return e.getPreExpandedRowModel();return e._rowModels.expandedRowModel()}function Yv(e){return e.getExpandedRowModel()}function Qv(e){if(!e._rowModels.paginatedRowModel)e._rowModels.paginatedRowModel=e.options.features.paginatedRowModel?.(e);if(e.options.manualPagination||!e._rowModels.paginatedRowModel)return e.getPrePaginatedRowModel();return e._rowModels.paginatedRowModel()}function Xv(e){return e.getPaginatedRowModel()}var Zv={constructTableAPIs:(e)=>{Ve("coreRowModelsFeature",e,{table_getCoreRowModel:{fn:()=>Nv(e)},table_getPreFilteredRowModel:{fn:()=>Vv(e)},table_getFilteredRowModel:{fn:()=>qv(e)},table_getPreGroupedRowModel:{fn:()=>Wv(e)},table_getGroupedRowModel:{fn:()=>Gv(e)},table_getPreSortedRowModel:{fn:()=>jv(e)},table_getSortedRowModel:{fn:()=>$v(e)},table_getPreExpandedRowModel:{fn:()=>Kv(e)},table_getExpandedRowModel:{fn:()=>Uv(e)},table_getPrePaginatedRowModel:{fn:()=>Yv(e)},table_getPaginatedRowModel:{fn:()=>Qv(e)},table_getRowModel:{fn:()=>Xv(e)}})}};function BM(e){if(!e._cellPrototype){e._cellPrototype={table:e};let t=Object.values(e._features);for(let i=0;i<t.length;i++)t[i].assignCellPrototype?.(e._cellPrototype,e)}return e._cellPrototype}function Jv(e,t,i){let n=BM(i),r=Object.create(n);r.column=e,r.id=`${t.id}_${e.id}`,r.row=t;let s=i._cellInstanceInitFns;for(let o=0;o<s.length;o++)s[o](r);return r}function e0(e){let t=e.table.getRowsInDisplayOrder(),i=e._displayIndexCache;return t[i]===e?i:-1}function t0(e){let t=e.getPrePaginatedRowModel(),i=e.options.paginateExpandedRows===!1?dv(e,t).rows:t.rows;for(let n=0;n<i.length;n++)i[n]._displayIndexCache=n;return i}function i0(e,t){if(Dt(e._valuesCache,t))return e._valuesCache[t];let i=e.table.getColumn(t);if(!i?.accessorFn)return;return e._valuesCache[t]=i.accessorFn(e.original,e.index),e._valuesCache[t]}function n0(e,t){if(Dt(e._uniqueValuesCache,t))return e._uniqueValuesCache[t];let i=e.table.getColumn(t);if(!i?.accessorFn)return;if(!i.columnDef.getUniqueValues)return e._uniqueValuesCache[t]=[e.getValue(t)],e._uniqueValuesCache[t];return e._uniqueValuesCache[t]=i.columnDef.getUniqueValues(e.original,e.index),e._uniqueValuesCache[t]}function r0(e,t){return e.getValue(t)??e.table.options.renderFallbackValue}function s0(e){return ev(e.subRows,(t)=>t.subRows)}function o0(e){let t=e.getCoreRowModel().flatRows,i=0;for(let n=0;n<t.length;n++)i=Math.max(i,t[n].depth);return i}function a0(e){if(!e.parentId)return;return e.table.getCoreRowModel().rowsById[e.parentId]??e.table.getRow(e.parentId,!0)}function l0(e){let t=[],i=e;while(!0){let n=i.getParentRow();if(!n)break;t.push(n),i=n}return t.reverse()}function c0(e){let t=e.table.getAllLeafColumns(),i=e._cellsCache;if(!i)i=e._cellsCache=new WeakMap;let n=Array(t.length);for(let r=0;r<t.length;r++){let s=t[r],o=i.get(s);if(!o)o=Jv(s,e,e.table),i.set(s,o);n[r]=o}return n}function h0(e){let t=ge(),i=e.getAllCells();for(let n=0;n<i.length;n++){let r=i[n];t[r.column.id]=r}return t}function d0(e,t,i,n){return t.options.getRowId?.(e,i,n)??(n?`${n.id}.${i}`:String(i))}function u0(e,t,i){let n=(i?e.getPrePaginatedRowModel():e.getRowModel()).rowsById[t];if(!n){if(n=e.getCoreRowModel().rowsById[t],!n)throw Error(`getRow could not find row with ID: ${t}`)}return n}var f0={assignRowPrototype:(e,t)=>{qe("coreRowsFeature",e,t,{row_getDisplayIndex:{fn:(i)=>e0(i)},row_getAllCellsByColumnId:{fn:(i)=>h0(i),memoDeps:(i)=>[i.getAllCells()]},row_getAllCells:{fn:(i)=>c0(i),memoDeps:(i)=>[i.table.getAllLeafColumns()]},row_getLeafRows:{fn:(i)=>s0(i),memoDeps:(i)=>[i.subRows]},row_getParentRow:{fn:(i)=>a0(i)},row_getParentRows:{fn:(i)=>l0(i)},row_getUniqueValues:{fn:(i,n)=>n0(i,n)},row_getValue:{fn:(i,n)=>i0(i,n)},row_renderValue:{fn:(i,n)=>r0(i,n)}})},constructTableAPIs:(e)=>{Ve("coreRowsFeature",e,{table_getRowsInDisplayOrder:{fn:()=>t0(e),memoDeps:()=>[e.getPrePaginatedRowModel().rows,e.options.paginateExpandedRows,e.options.paginateExpandedRows===!1?e.atoms.expanded?.get():void 0]},table_getRowId:{fn:(t,i,n)=>d0(t,e,i,n)},table_getRow:{fn:(t,i)=>u0(e,t,i)},table_getMaxSubRowDepth:{fn:()=>o0(e),memoDeps:()=>[e.getCoreRowModel()]}})}};var p0={constructTableAPIs:(e)=>{Ve("coreTablesFeature",e,{table_reset:{fn:()=>tv(e)},table_setOptions:{fn:(t)=>iv(e,t)}})}};var g0={coreCellsFeature:ov,coreColumnsFeature:Lv,coreHeadersFeature:Pv,coreRowModelsFeature:Zv,coreRowsFeature:f0,coreTablesFeature:p0};function m0(e){let t=e;if(Object.defineProperty(e,"state",{get(){return e.get()}}),"set"in e)t.setState=e.set.bind(e);return t}function w0({update:e,notify:t,unwatched:i}){return{link:n,unlink:r,propagate:s,checkDirty:o,shallowPropagate:a};function n(c,h,d){let u=h.depsTail;if(u!==void 0&&u.dep===c)return;let f=u!==void 0?u.nextDep:h.deps;if(f!==void 0&&f.dep===c){f.version=d,h.depsTail=f;return}let m=c.subsTail;if(m!==void 0&&m.version===d&&m.sub===h)return;let b=h.depsTail=c.subsTail={version:d,dep:c,sub:h,prevDep:u,nextDep:f,prevSub:m,nextSub:void 0};if(f!==void 0)f.prevDep=b;if(u!==void 0)u.nextDep=b;else h.deps=b;if(m!==void 0)m.nextSub=b;else c.subs=b}function r(c,h=c.sub){let{dep:d,prevDep:u,nextDep:f,nextSub:m,prevSub:b}=c;if(f!==void 0)f.prevDep=u;else h.depsTail=u;if(u!==void 0)u.nextDep=f;else h.deps=f;if(m!==void 0)m.prevSub=b;else d.subsTail=b;if(b!==void 0)b.nextSub=m;else if((d.subs=m)===void 0)i(d);return f}function s(c){let h=c.nextSub,d;e:do{let u=c.sub,f=u.flags;if(!(f&60))u.flags=f|32;else if(!(f&12))f=0;else if(!(f&4))u.flags=f&-9|32;else if(!(f&48)&&l(c,u))u.flags=f|40,f&=1;else f=0;if(f&2)t(u);if(f&1){let m=u.subs;if(m!==void 0){let b=(c=m).nextSub;if(b!==void 0)d={value:h,prev:d},h=b;continue}}if((c=h)!==void 0){h=c.nextSub;continue}while(d!==void 0)if(c=d.value,d=d.prev,c!==void 0){h=c.nextSub;continue e}break}while(!0)}function o(c,h){let d,u=0,f=!1;e:do{let m=c.dep,b=m.flags;if(h.flags&16)f=!0;else if((b&17)===17){if(e(m)){let v=m.subs;if(v.nextSub!==void 0)a(v);f=!0}}else if((b&33)===33){if(c.nextSub!==void 0||c.prevSub!==void 0)d={value:c,prev:d};c=m.deps,h=m,++u;continue}if(!f){let v=c.nextDep;if(v!==void 0){c=v;continue}}while(u--){let v=h.subs,y=v.nextSub!==void 0;if(y)c=d.value,d=d.prev;else c=v;if(f){if(e(h)){if(y)a(v);h=c.sub;continue}f=!1}else h.flags&=-33;h=c.sub;let x=c.nextDep;if(x!==void 0){c=x;continue e}}return f}while(!0)}function a(c){do{let h=c.sub,d=h.flags;if((d&48)===32){if(h.flags=d|16,(d&6)===2)t(h)}}while((c=c.nextSub)!==void 0)}function l(c,h){let d=h.depsTail;while(d!==void 0){if(d===c)return!0;d=d.prevDep}return!1}}function y0(e,t,i){let n=typeof e==="object",r=n?e:void 0;return{next:(n?e.next:e)?.bind(r),error:(n?e.error:t)?.bind(r),complete:(n?e.complete:i)?.bind(r)}}var _d=[],ba=0,{link:b0,unlink:HM,propagate:NM,checkDirty:x0,shallowPropagate:v0}=w0({update(e){return e._update()},notify(e){_d[zd++]=e,e.flags&=-3},unwatched(e){if(e.depsTail!==void 0)e.depsTail=void 0,e.flags=17,va(e)}}),wa=0,zd=0,Pt,Dd=0;function Pd(e){try{++Dd,e()}finally{if(!--Dd)Bd()}}function va(e){let t=e.depsTail,i=t!==void 0?t.nextDep:e.deps;while(i!==void 0)i=HM(i,e)}function Bd(){if(Dd>0)return;while(wa<zd){let e=_d[wa];_d[wa++]=void 0,e.notify()}wa=0,zd=0}function ya(e,t){let i=typeof e==="function",n=e,r={_snapshot:i?void 0:e,subs:void 0,subsTail:void 0,deps:void 0,depsTail:void 0,flags:i?0:1,get(){if(Pt!==void 0)b0(r,Pt,ba);return r._snapshot},subscribe(s){let o=y0(s),a={current:!1},l=VM(()=>{if(r.get(),!a.current)a.current=!0;else Pt=void 0,o.next?.(r._snapshot)});return{unsubscribe:()=>{l.stop()}}},_update(s){let o=Pt,a=t?.compare??Object.is;if(i)Pt=r,++ba,r.depsTail=void 0;else if(s===void 0)return!1;if(i)r.flags=5;try{let l=r._snapshot,c=typeof s==="function"?s(l):s===void 0&&i?n(l):s;if(l===void 0||!a(l,c))return r._snapshot=c,!0;return!1}finally{if(Pt=o,i)r.flags&=-5;va(r)}}};if(i)r.flags=17,r.get=function(){let s=r.flags;if(s&16||s&32&&x0(r.deps,r)){if(r._update()){let o=r.subs;if(o!==void 0)v0(o)}}else if(s&32)r.flags=s&-33;if(Pt!==void 0)b0(r,Pt,ba);return r._snapshot};else r.set=function(s){if(r._update(s)){let o=r.subs;if(o!==void 0)NM(o),v0(o),Bd()}};return r}function VM(e){let t=()=>{let n=Pt;Pt=i,++ba,i.depsTail=void 0,i.flags=6;try{return e()}finally{Pt=n,i.flags&=-5,va(i)}},i={deps:void 0,depsTail:void 0,subs:void 0,subsTail:void 0,flags:6,notify(){let n=this.flags;if(n&16||n&32&&x0(this.deps,this))t();else this.flags=2},stop(){this.flags=0,this.depsTail=void 0,va(this)}};return t(),i}function Hd(e,t){if(Object.is(e,t))return!0;if(typeof e!=="object"||e===null||typeof t!=="object"||t===null)return!1;if(e instanceof Map&&t instanceof Map){if(e.size!==t.size)return!1;for(let[n,r]of e)if(!t.has(n)||!Object.is(r,t.get(n)))return!1;return!0}if(e instanceof Set&&t instanceof Set){if(e.size!==t.size)return!1;for(let n of e)if(!t.has(n))return!1;return!0}if(e instanceof Date&&t instanceof Date){if(e.getTime()!==t.getTime())return!1;return!0}let i=k0(e);if(i.length!==k0(t).length)return!1;for(let n=0;n<i.length;n++)if(!Object.prototype.hasOwnProperty.call(t,i[n])||!Object.is(e[i[n]],t[i[n]]))return!1;return!0}function k0(e){return Object.keys(e).concat(Object.getOwnPropertySymbols(e))}function S0(e,t={}){return Object.values(e).forEach((i)=>{t=i.getInitialState?.(t)??t}),lt(t)}function Nd(e){let t=e.features.coreReactivityFeature,{aggregationFns:i,columnMeta:n,coreRowModel:r,expandedRowModel:s,facetedMinMaxValues:o,facetedRowModel:a,facetedUniqueValues:l,filterFns:c,filterMeta:h,filteredRowModel:d,groupedRowModel:u,paginatedRowModel:f,sortFns:m,sortedRowModel:b,tableMeta:v,...y}=e.features,x={_cellInstanceInitFns:[],_columnInstanceInitFns:[],_features:{...g0,...y},_headerGroupInstanceInitFns:[],_headerInstanceInitFns:[],_reactivity:t,_rowInstanceInitFns:[],_rowModelFns:{aggregationFns:i,filterFns:c,sortFns:m},_rowModels:{},atoms:{},baseAtoms:{}},S=Object.values(x._features),I={...S.reduce((L,A)=>Object.assign(L,A.getDefaultTableOptions?.(x)),{}),...e};if(t.wrapExternalAtoms&&I.atoms)for(let[L,A]of Object.entries(I.atoms)){let V=A,j=t.createWritableAtom(V.get(),{debugName:`externalAtom/${L}`});I.atoms[L]=j;let T=!1,U=V.subscribe((D)=>{if(T)return;j.set(D)}),B=j.subscribe((D)=>{T=!0,V.set(D),T=!1});t.addSubscription(U),t.addSubscription(B)}if(t.createOptionsStore)x.optionsStore=t.createWritableAtom(I,{debugName:"table/optionsStore"}),Object.defineProperty(x,"options",{configurable:!0,enumerable:!0,get(){return x.optionsStore.get()},set(L){x.optionsStore.set(()=>L)}});else x.options=I;x.initialState=S0(x._features,x.options.initialState);let R=Object.keys(x.initialState);for(let L=0;L<R.length;L++){let A=R[L];x.baseAtoms[A]=t.createWritableAtom(x.initialState[A],{debugName:`table/baseAtoms/${A}`}),x.atoms[A]=t.createReadonlyAtom(()=>{let V=x.options,j=V.atoms?.[A],T=j?j.get():x.baseAtoms[A].get();if(j)return T;let U=V.state;if(U&&Dt(U,A)){let B=U[A];return B===void 0?x.initialState[A]:B}return T},{debugName:`table/atoms/${A}`})}Rd(x),x.store=m0(t.createReadonlyAtom(()=>{let L={};for(let A=0;A<R.length;A++){let V=R[A];L[V]=x.atoms[V].get()}return L},{compare:Hd,debugName:"table/store"}));for(let L=0;L<S.length;L++){let A=S[L];if(A.initTableInstanceData?.(x),A.initCellInstanceData)x._cellInstanceInitFns.push(A.initCellInstanceData.bind(A));if(A.initColumnInstanceData)x._columnInstanceInitFns.push(A.initColumnInstanceData.bind(A));if(A.initHeaderGroupInstanceData)x._headerGroupInstanceInitFns.push(A.initHeaderGroupInstanceData.bind(A));if(A.initHeaderInstanceData)x._headerInstanceInitFns.push(A.initHeaderInstanceData.bind(A));if(A.initRowInstanceData)x._rowInstanceInitFns.push(A.initRowInstanceData.bind(A));A.constructTableAPIs?.(x)}if(e.debugAll||e.debugTable){let L=Object.keys(x._features),A=Object.entries({coreRowModel:r,filteredRowModel:d,groupedRowModel:u,sortedRowModel:b,expandedRowModel:s,paginatedRowModel:f,facetedRowModel:a,facetedMinMaxValues:o,facetedUniqueValues:l}).filter(([,j])=>j).map(([j])=>j),V=Object.keys(x.initialState);console.log(`Constructing Table Instance

  Features:   ${L.join(`
              `)}

  Row Models: ${A.length?A.join(`
              `):"(none)"}

  States:     ${V.join(`
              `)}
`,{table:x})}return x}function C0(){return[]}function Vd(e){let t=e.table._rowModelFns.filterFns,i=e.table.getCoreRowModel().flatRows,n;for(let o=0;o<i.length;o++){let a=i[o].getValue(e.id);if(a!==null&&a!==void 0){n=a;break}}let r;if(typeof n==="string")r="includesString";else if(typeof n==="number")r="inNumberRange";else if(typeof n==="boolean")r="equals";else if(Array.isArray(n))r="arrIncludes";else if(Object.prototype.toString.call(n)==="[object Date]")r="inDateRange";else if(n!==null&&typeof n==="object")r="equals";else r="weakEquals";let s=t?.[r];if(!s)console.warn(`filterFn '${r}' (auto) for column '${e.id}' is not registered`);return s}function sr(e){let t=null,i=e.table._rowModelFns.filterFns;if(t=nr(e.columnDef.filterFn)?e.columnDef.filterFn:e.columnDef.filterFn==="auto"?Vd(e):i?.[e.columnDef.filterFn],!t&&e.columnDef.filterFn!=="auto")console.warn(`filterFn '${String(e.columnDef.filterFn)}' for column '${e.id}' is not registered`);return t??void 0}function L0(e){return(e.columnDef.enableColumnFilter??!0)&&(e.table.options.enableColumnFilters??!0)&&(e.table.options.enableFilters??!0)&&!!e.accessorFn}function M0(e){return qd(e)>-1}function A0(e){return e.table.atoms.columnFilters?.get()?.find((t)=>t.id===e.id)?.value}function qd(e){return e.table.atoms.columnFilters?.get()?.findIndex((t)=>t.id===e.id)??-1}function E0(e,t){xa(e.table,(i)=>{let n=sr(e),r=i.find((a)=>a.id===e.id),s=cn(t,r?r.value:void 0);if(O0(n,s,e))return i.filter((a)=>a.id!==e.id);let o={id:e.id,value:s};if(r)return i.map((a)=>{if(a.id===e.id)return o;return a});if(i.length)return[...i,o];return[o]})}function xa(e,t){let i=e.getAllLeafColumnsById();ir(e,"columnFilters",(r)=>cn(t,r).filter((s)=>{let o=i[s.id];if(o){if(O0(sr(o),s.value,o))return!1}return!0}))}function T0(e,t){xa(e,t?[]:lt(e.initialState.columnFilters??[]))}function O0(e,t,i){if(typeof t>"u")return!0;if(e?.autoRemove)return!!e.autoRemove(t,i);return typeof t==="string"&&!t}var Wd={getInitialState:(e)=>({columnFilters:C0(),...e}),getDefaultColumnDef:()=>({filterFn:"auto"}),getDefaultTableOptions:(e)=>({onColumnFiltersChange:Pi("columnFilters",e),filterFromLeafRows:!1,maxLeafRowFilterDepth:100}),assignColumnPrototype:(e,t)=>{qe("columnFilteringFeature",e,t,{column_getAutoFilterFn:{fn:(i)=>Vd(i)},column_getFilterFn:{fn:(i)=>sr(i)},column_getCanFilter:{fn:(i)=>L0(i)},column_getIsFiltered:{fn:(i)=>M0(i)},column_getFilterValue:{fn:(i)=>A0(i)},column_getFilterIndex:{fn:(i)=>qd(i)},column_setFilterValue:{fn:(i,n)=>E0(i,n)}})},initRowInstanceData:(e)=>{e.columnFilters=ge(),e.columnFiltersMeta=ge()},constructTableAPIs:(e)=>{Ve("columnFilteringFeature",e,{table_setColumnFilters:{fn:(t)=>xa(e,t)},table_resetColumnFilters:{fn:(t)=>T0(e,t)}})}};function R0(e,t){let i=e.atoms.grouping?.get()??[],{groupedColumnMode:n}=e.options;if(!i.length||!n)return t;let r=t.filter((a)=>!i.includes(a.id));if(n==="remove")return r;let s=new Map;for(let a=0;a<t.length;a++){let l=t[a];s.set(l.id,l)}let o=[];for(let a=0;a<i.length;a++){let l=s.get(i[a]);if(l)o.push(l)}return[...o,...r]}function F0(){return[]}function Gd(e){Sa(e.table,(t)=>{if(t.includes(e.id))return t.filter((i)=>i!==e.id);return[...t,e.id]})}function jd(e){return(e.columnDef.enableGrouping??!0)&&(e.table.options.enableGrouping??!0)&&(!!e.accessorFn||!!e.columnDef.getGroupingValue)}function ka(e){return!!e.table.atoms.grouping?.get()?.includes(e.id)}function I0(e){return e.table.atoms.grouping?.get()?.indexOf(e.id)??-1}function _0(e){let t=jd(e);return()=>{if(!t)return;Gd(e)}}function Sa(e,t){ir(e,"grouping",t)}function z0(e,t){Sa(e,t?[]:lt(e.initialState.grouping??[]))}function D0(e){return!!e.groupingColumnId}function P0(e,t){if(e._groupingValuesCache&&Dt(e._groupingValuesCache,t))return e._groupingValuesCache[t];let i=e.table.getColumn(t);if(!i.columnDef.getGroupingValue)return e.getValue(t);if(e._groupingValuesCache)e._groupingValuesCache[t]=i.columnDef.getGroupingValue(e.original,e.index,e);return e._groupingValuesCache?.[t]}function $d(e){let t=e.row;return ka(e.column)&&e.column.id===t.groupingColumnId}function B0(e){return!$d(e)&&ka(e.column)}var Kd={getInitialState:(e)=>({grouping:F0(),...e}),getDefaultTableOptions:(e)=>({onGroupingChange:Pi("grouping",e),groupedColumnMode:"reorder"}),assignCellPrototype:(e,t)=>{qe("columnGroupingFeature",e,t,{cell_getIsGrouped:{fn:(i)=>$d(i)},cell_getIsPlaceholder:{fn:(i)=>B0(i)}})},assignColumnPrototype:(e,t)=>{qe("columnGroupingFeature",e,t,{column_toggleGrouping:{fn:(i)=>Gd(i)},column_getCanGroup:{fn:(i)=>jd(i)},column_getIsGrouped:{fn:(i)=>ka(i)},column_getGroupedIndex:{fn:(i)=>I0(i)},column_getToggleGroupingHandler:{fn:(i)=>_0(i)}})},assignRowPrototype:(e,t)=>{qe("columnGroupingFeature",e,t,{row_getIsGrouped:{fn:(i)=>D0(i)},row_getGroupingValue:{fn:(i,n)=>P0(i,n)}})},initRowInstanceData:(e)=>{e._groupingValuesCache=ge()},constructTableAPIs:(e)=>{Ve("columnGroupingFeature",e,{table_setGrouping:{fn:(t)=>Sa(e,t)},table_resetGrouping:{fn:(t)=>z0(e,t)},table__orderGroupedColumns:{fn:(t)=>R0(e,t)}})}};function H0(e){let t=Object.assign((i,n,r,s)=>{let o=i.getValue(n),a=t.resolveDataValue?t.resolveDataValue(o):o;return t.filter(a,r,i,n,s)},e);return t}var bs=H0({filter:(e,t)=>Boolean(e?.includes(t)),autoRemove:(e)=>qM(e),resolveFilterValue:(e)=>String(e).toLowerCase(),resolveDataValue:(e)=>e==null?void 0:String(e).toLowerCase()});function qM(e){return e===void 0||e===null||e===""}function N0(e){return(e.columnDef.enableGlobalFilter??!0)&&(e.table.options.enableGlobalFilter??!0)&&(e.table.options.enableFilters??!0)&&(e.table.options.getColumnCanGlobalFilter?.(e)??!0)&&!!e.accessorFn}function Ud(){return bs}function V0(e){let{globalFilterFn:t}=e.options,i=e._rowModelFns.filterFns,n=nr(t)?t:t==="auto"?Ud():i?.[t];if(!n&&t!=null)console.warn(`globalFilterFn '${String(t)}' is not registered`);return n}function Yd(e,t){e.options.onGlobalFilterChange?.(t)}function q0(e,t){Yd(e,t?void 0:lt(e.initialState.globalFilter))}var Qd={getInitialState:(e)=>({globalFilter:void 0,...e}),getDefaultTableOptions:(e)=>({onGlobalFilterChange:Pi("globalFilter",e),globalFilterFn:"auto",getColumnCanGlobalFilter:(t)=>{if("enableGlobalFilter"in t.columnDef&&t.columnDef.enableGlobalFilter===!0)return!0;let i=e.getCoreRowModel().flatRows.find((n)=>n.getAllCellsByColumnId()[t.id]?.getValue()!=null)?.getAllCellsByColumnId()[t.id]?.getValue();return typeof i==="string"||typeof i==="number"}}),assignColumnPrototype:(e,t)=>{qe("globalFilteringFeature",e,t,{column_getCanGlobalFilter:{fn:(i)=>N0(i)}})},constructTableAPIs:(e)=>{Ve("globalFilteringFeature",e,{table_getGlobalAutoFilterFn:{fn:()=>Ud()},table_getGlobalFilterFn:{fn:()=>V0(e)},table_setGlobalFilter:{fn:(t)=>Yd(e,t)},table_resetGlobalFilter:{fn:(t)=>q0(e,t)}})}};var Zd=/([0-9]+)/gm;function La(e){let t=Object.assign((i,n,r)=>{let s=i.getValue(r),o=n.getValue(r),a=t.resolveDataValue;if(a)s=a(s),o=a(o);return t.sort(s,o,i,n,r)},e);return t}var Jd=La({resolveDataValue:(e)=>$0(e).toLowerCase(),sort:(e,t)=>WM(e,t)});var eu=La({resolveDataValue:(e)=>$0(e).toLowerCase(),sort:(e,t)=>j0(e,t)});var or=La({sort:(e,t)=>j0(e,t)});function j0(e,t){return e===t?0:e>t?1:-1}function $0(e){if(typeof e==="number"){if(isNaN(e)||e===1/0||e===-1/0)return"";return String(e)}if(typeof e==="string")return e;return""}function WM(e,t){let i=0,n=0,r=e.length,s=t.length;while(i<r&&n<s){let o=Ca(e.charCodeAt(i)),a=Ca(t.charCodeAt(n)),l=Xd(e,i,o),c=Xd(t,n,a);if(!o&&!a){let d=GM(e,i,l,t,n,c);if(d)return d;i=l,n=c;continue}if(o!==a)return o?1:-1;let h=jM(e,i,l,t,n,c);if(h)return h;i=l,n=c}return G0(e,i)-G0(t,n)}function Ca(e){return e>=48&&e<=57}function Xd(e,t,i){let n=t+1;while(n<e.length&&Ca(e.charCodeAt(n))===i)n++;return n}function GM(e,t,i,n,r,s){let o=i-t,a=s-r,l=o<a?o:a;for(let c=0;c<l;c++){let h=e.charCodeAt(t+c),d=n.charCodeAt(r+c);if(h>d)return 1;if(d>h)return-1}if(o>a)return 1;if(a>o)return-1;return 0}function jM(e,t,i,n,r,s){let o=t;while(o<i&&e.charCodeAt(o)===48)o++;let a=r;while(a<s&&n.charCodeAt(a)===48)a++;let l=i-o,c=s-a;if(l===0&&c===0)return 0;if(l<=15&&c<=15){let u=W0(e,o,i),f=W0(n,a,s);if(u>f)return 1;if(f>u)return-1;return 0}let h=parseInt(e.slice(t,i),10),d=parseInt(n.slice(r,s),10);if(h>d)return 1;if(d>h)return-1;return 0}function W0(e,t,i){let n=0;for(let r=t;r<i;r++)n=n*10+e.charCodeAt(r)-48;return n}function G0(e,t){let i=0,n=t;while(n<e.length)i++,n=Xd(e,n,Ca(e.charCodeAt(n)));return i}function K0(){return[]}function ys(e,t){ir(e,"sorting",t)}function tu(e,t){ys(e,t?[]:lt(e.initialState.sorting??[]))}function U0(e){if(!e.atoms.sorting)return;if(e.options.autoResetAll??e.options.autoResetSorting??!1)tu(e)}function iu(e){let t=e.table._rowModelFns.sortFns,i=e.table.getFilteredRowModel().flatRows.slice(0,10),n,r=!1;for(let s=0;s<i.length;s++){let o=i[s].getValue(e.id);if(Object.prototype.toString.call(o)==="[object Date]"){n="datetime";break}if(typeof o==="string"){if(r=!0,o.split(Zd).length>1){n="alphanumeric";break}}}if(!n&&r)n="text";if(n){let s=t?.[n];if(!s){if(console.warn(`sortFn '${n}' (auto) for column '${e.id}' is not registered`),n==="alphanumeric")s=t?.text}if(s)return s}return or}function nu(e){let t=e.table.getFilteredRowModel().flatRows.slice(0,10);for(let i=0;i<t.length;i++){let n=t[i].getValue(e.id);if(n==null)continue;return typeof n==="string"?"asc":"desc"}return"desc"}function Ma(e){let t=e.table._rowModelFns.sortFns;if(nr(e.columnDef.sortFn))return e.columnDef.sortFn;if(e.columnDef.sortFn==="auto")return iu(e);let i=t?.[e.columnDef.sortFn];if(!i)console.warn(`sortFn '${String(e.columnDef.sortFn)}' for column '${e.id}' is not registered`);return i??or}function ru(e,t,i){let n=ou(e,i&&vs(e)),r=typeof t<"u";ys(e.table,(s)=>{let o=s.findIndex((u)=>u.id===e.id),a=o===-1?void 0:s[o],l=[],c,h=r?t:n==="desc",d=!!(s.length&&vs(e)&&i);if(d)if(a)c="toggle";else c="add";else if(a)c="toggle";else c="replace";if(c==="toggle"){if(!r){if(!n)c="remove"}}if(c==="add")l=[...s,{id:e.id,desc:h}],l.splice(0,l.length-(e.table.options.maxMultiSortColCount??Number.MAX_SAFE_INTEGER));else if(c==="toggle")l=d?s.map((u)=>{if(u.id===e.id)return{...u,desc:h};return u}):[{id:e.id,desc:h}];else if(c==="remove")l=d?s.filter((u)=>u.id!==e.id):[];else l=[{id:e.id,desc:h}];return l})}function su(e){return e.columnDef.sortDescFirst??e.table.options.sortDescFirst??nu(e)==="desc"?"desc":"asc"}function ou(e,t){let i=su(e),n=au(e);if(!n)return i;if(n!==i&&(e.table.options.enableSortingRemoval??!0)&&(t?e.table.options.enableMultiRemove??!0:!0))return!1;return n==="desc"?"asc":"desc"}function xs(e){return(e.columnDef.enableSorting??!0)&&(e.table.options.enableSorting??!0)&&!!e.accessorFn}function vs(e){return e.columnDef.enableMultiSort??e.table.options.enableMultiSort??!!e.accessorFn}function au(e){let t=e.table.atoms.sorting?.get()?.find((i)=>i.id===e.id);return!t?!1:t.desc?"desc":"asc"}function Y0(e){return e.table.atoms.sorting?.get()?.findIndex((t)=>t.id===e.id)??-1}function Q0(e){ys(e.table,(t)=>t.length?t.filter((i)=>i.id!==e.id):[])}function X0(e){let t=xs(e);return(i)=>{if(!t)return;ru(e,void 0,vs(e)?e.table.options.isMultiSortEvent?.(i):!1)}}var lu={getInitialState(e){return{sorting:K0(),...e}},getDefaultColumnDef(){return{sortFn:"auto",sortUndefined:1}},getDefaultTableOptions(e){return{autoResetSorting:!1,onSortingChange:Pi("sorting",e),isMultiSortEvent:(t)=>t.shiftKey}},assignColumnPrototype(e,t){qe("rowSortingFeature",e,t,{column_getAutoSortFn:{fn:(i)=>iu(i)},column_getAutoSortDir:{fn:(i)=>nu(i)},column_getSortFn:{fn:(i)=>Ma(i)},column_toggleSorting:{fn:(i,n,r)=>ru(i,n,r)},column_getFirstSortDir:{fn:(i)=>su(i)},column_getNextSortingOrder:{fn:(i,n)=>ou(i,n)},column_getCanSort:{fn:(i)=>xs(i)},column_getCanMultiSort:{fn:(i)=>vs(i)},column_getIsSorted:{fn:(i)=>au(i)},column_getSortIndex:{fn:(i)=>Y0(i)},column_clearSorting:{fn:(i)=>Q0(i)},column_getToggleSortingHandler:{fn:(i)=>X0(i)}})},constructTableAPIs(e){Ve("rowSortingFeature",e,{table_autoResetSorting:{fn:()=>U0(e)},table_setSorting:{fn:(t)=>ys(e,t)},table_resetSorting:{fn:(t)=>tu(e,t)}})}};function Z0(e,t,i){if(i.options.filterFromLeafRows)return $M(e,t,i);return KM(e,t,i)}function $M(e,t,i){let n=[],r=ge(),s=i.options.maxLeafRowFilterDepth??100,o=(l,c=0)=>{let h=[];for(let d of l){let u=dn(i,d.id,d.original,d.index,d.depth,void 0,d.parentId);if(u.columnFilters=d.columnFilters,u.columnFiltersMeta=d.columnFiltersMeta,d.subRows.length&&c<s){if(u.subRows=o(d.subRows,c+1),u.subRows.length||t(u))h.push(u)}else if(t(u))u.subRows=d.subRows,h.push(u)}return h},a=o(e);return cu(a,n,r),{rows:a,flatRows:n,rowsById:r}}function KM(e,t,i){let n=[],r=ge(),s=i.options.maxLeafRowFilterDepth??100,o=(a,l=0)=>{let c=[];for(let h of a)if(t(h)){if(h.subRows.length&&l<s){let d=dn(i,h.id,h.original,h.index,h.depth,void 0,h.parentId),u=h;d.columnFilters=u.columnFilters,d.columnFiltersMeta=u.columnFiltersMeta,c.push(d),n.push(d),r[d.id]=d,d.subRows=o(h.subRows,l+1)}else if(c.push(h),n.push(h),r[h.id]=h,h.subRows.length&&l>=s)cu(h.subRows,n,r)}return c};return{rows:o(e),flatRows:n,rowsById:r}}function cu(e,t,i){for(let n of e)if(t.push(n),i[n.id]=n,n.subRows.length)cu(n.subRows,t,i)}function hu(){return(e)=>{let t=e;return Zt({feature:"columnFilteringFeature",table:t,fnName:"table.getFilteredRowModel",memoDeps:()=>[t.getPreFilteredRowModel(),t.atoms.columnFilters?.get(),t.atoms.globalFilter?.get()],fn:()=>UM(t),onAfterUpdate:rr(()=>Bi(t))})}}function UM(e){let t=e.getPreFilteredRowModel(),i=e.atoms.columnFilters?.get(),n=e.atoms.globalFilter?.get(),r=n!==void 0&&n!==null&&n!=="";if(!t.rows.length||!i?.length&&!r){let h=t.flatRows;for(let d=0;d<h.length;d++){let u=h[d];u.columnFilters=ge(),u.columnFiltersMeta=ge()}return t}let s=[],o=[];i?.forEach((h)=>{let d=hn(e,h.id);if(!d)return;let u=sr(d);if(!u)return;s.push({id:h.id,filterFn:u,resolvedValue:u.resolveFilterValue?.(h.value)??h.value})});let a=i?.map((h)=>h.id)??[];if(r){let h=cv(e),d=h?e.getAllLeafColumns().filter(hv):[];if(h&&d.length)a.push("__global__"),d.forEach((u)=>{o.push({id:u.id,filterFn:h,resolvedValue:h.resolveFilterValue?.(n)??n})})}let l=t.flatRows;for(let h=0;h<l.length;h++){let d=l[h];if(d.columnFilters=ge(),d.columnFiltersMeta=ge(),s.length)for(let u=0;u<s.length;u++){let f=s[u],m=f.id;d.columnFilters[m]=f.filterFn(d,m,f.resolvedValue,(b)=>{if(!d.columnFiltersMeta)d.columnFiltersMeta=ge();d.columnFiltersMeta[m]=b})}if(o.length){for(let u=0;u<o.length;u++){let f=o[u],m=f.id;if(f.filterFn(d,m,f.resolvedValue,(b)=>{if(!d.columnFiltersMeta)d.columnFiltersMeta=ge();d.columnFiltersMeta[m]=b})){d.columnFilters.__global__=!0;break}}if(d.columnFilters.__global__!==!0)d.columnFilters.__global__=!1}}let c=(h)=>{for(let d=0;d<a.length;d++)if(h.columnFilters[a[d]]===!1)return!1;return!0};return Z0(t.rows,c,e)}function YM(e){return e===void 0||Number.isNaN(e)?0:Math.max(0,Math.floor(e))}function J0(e,t,i,n){if(e.subRows.length&&t<i){for(let r=0;r<e.subRows.length;r++)J0(e.subRows[r],t+1,i,n);return}n.push(e)}function ey(e,t=0){let i=YM(t),n=!1;if(i>0){for(let s=0;s<e.length;s++)if(e[s].subRows.length){n=!0;break}}if(!n)return e;let r=[];for(let s=0;s<e.length;s++)J0(e[s],0,i,r);return r}function du(){return(e)=>{let t=e,i=!1,n,r;return Zt({feature:"columnGroupingFeature",table:t,fnName:"table.getGroupedRowModel",memoDeps:()=>[t.atoms.grouping?.get(),t.getPreGroupedRowModel(),t.options.columns],fn:()=>QM(t),onAfterUpdate:()=>{let s=t.atoms.grouping?.get(),o=t.getPreGroupedRowModel(),a=i&&(s!==n||o!==r);if(n=s,r=o,i=!0,a)ma(t),Bi(t)}})}}function QM(e){let t=e.getPreGroupedRowModel(),i=e.atoms.grouping?.get();if(!t.rows.length||!i?.length)return ty(t.rows,0,void 0),t;let n=i.filter((a)=>hn(e,a)),r=[],s=ge(),o=(a,l=0,c)=>{if(l>=n.length)return a.map((u)=>{if(u.depth=l,r.push(u),s[u.id]=u,u.subRows.length)u.subRows=o(u.subRows,l+1,u.id);return u});let h=n[l],d=XM(e,a,h);return Array.from(d.entries()).map(([u,f],m)=>{let b=`${h}:${u}`;b=c?`${c}>${b}`:b;let v=r.length;r.push(void 0);let y=o(f,l+1,b);y.forEach((I)=>{I.parentId=b});let x=ey(f,1/0),S=dn(e,b,x[0].original,m,l,void 0,c);return Object.assign(S,{groupingColumnId:h,groupingValue:u,subRows:y,leafRows:x,getValue:(I)=>{let R=n.indexOf(I);if(R!==-1&&R<=l){if(Dt(S._valuesCache,I))return S._valuesCache[I];if(f[0])S._valuesCache[I]=f[0].getValue(I)??void 0;return S._valuesCache[I]}let L=S._aggregationValuesCache;if(L&&Dt(L,I))return L[I];let A=pv(e),V=e.getColumn(I);if(!A||typeof V.getAggregationFns!=="function")return;let j=S._aggregationValuesCache??=ge();return j[I]=A({subRows:y,column:V,groupingRow:S,rows:f,uniqueRows:!0}),j[I]}}),r[v]=S,s[b]=S,S})};return{rows:o(t.rows,0),flatRows:r,rowsById:s}}function ty(e,t,i){for(let n=0;n<e.length;n++){let r=e[n];if(r.depth=t,r.parentId=i,r.subRows.length)ty(r.subRows,t+1,r.id)}}function XM(e,t,i){let n=new Map,r=hn(e,i)?.columnDef.getGroupingValue;for(let s=0;s<t.length;s++){let o=t[s],a;if(r){let h=o._groupingValuesCache;if(h&&Dt(h,i))a=h[i];else if(h)a=h[i]=r(o.original,o.index,o)}else a=o.getValue(i);let l=`${a}`,c=n.get(l);if(!c)n.set(l,[o]);else c.push(o)}return n}function uu(){return(e)=>{let t=e;return Zt({feature:"rowSortingFeature",table:t,fnName:"table.getSortedRowModel",memoDeps:()=>[t.atoms.sorting?.get(),t.getPreSortedRowModel()],fn:()=>ZM(t),onAfterUpdate:rr(()=>Bi(t))})}}function ZM(e){let t=e.getPreSortedRowModel(),i=e.atoms.sorting?.get();if(!t.rows.length||!i?.length)return t;let n=[],r=i.filter((l)=>{let c=e.getColumn(l.id);return c?xs(c):!1});if(!r.length)return t;let s=[];for(let l=0;l<r.length;l++){let c=r[l],h=e.getColumn(c.id);if(!h)continue;s.push({id:c.id,desc:c.desc,sortUndefined:h.columnDef.sortUndefined,invertSorting:h.columnDef.invertSorting,sortFn:Ma(h)})}let o=(l,c)=>{for(let h=0;h<s.length;h++){let d=s[h],{sortUndefined:u,desc:f}=d,m=0;if(u){let b=l.getValue(d.id),v=c.getValue(d.id),y=b===void 0,x=v===void 0;if(y&&x)continue;if(y||x){if(u==="first")return y?-1:1;if(u==="last")return y?1:-1;m=y?u:-u}}if(m===0)m=d.sortFn(l,c,d.id);if(m!==0){if(f)m*=-1;if(d.invertSorting)m*=-1;return m}}return l.index-c.index},a=(l)=>{let c=l.slice();c.sort(o);let h=!1;for(let d=0;d<c.length;d++){let u=c[d];if(u!==l[d])h=!0;let f=n.length;if(n.push(u),u.subRows.length){let m=a(u.subRows);if(m.changed){let b=Object.create(Object.getPrototypeOf(u));Zb(b,u),b.subRows=m.rows,c[d]=b,n[f]=b,h=!0}}}return{rows:c,changed:h}};return{rows:a(t.rows).rows,flatRows:n,rowsById:t.rowsById}}function iy(){return{createOptionsStore:!0,wrapExternalAtoms:!1,addSubscription:()=>{throw Error("Feature not supported in current reactivity implementation")},unmount:()=>{throw Error("Feature not supported in current reactivity implementation")},batch:Pd,schedule:(e)=>queueMicrotask(e),untrack:(e)=>e(),createReadonlyAtom:(e,t)=>ya(()=>e(),{compare:t?.compare}),createWritableAtom:(e,t)=>ya(e,{compare:t?.compare})}}var fu=(e)=>[e.numeric?"numeric":"",e.wide?"wide":"",e.pinned?"pinned":""].filter(Boolean).join(" "),JM="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",ny="M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z",eA="M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z",tA="M9,11H15V8L19,12L15,16V13H9V16L5,12L9,8V11M2,20V4H4V20H2M20,20V4H22V20H20Z",iA="M13,20V4H15.03V20H13M10,20V4H12.03V20H10M5,8L9.03,12L5,16V13H2V11H5V8M20,16L16,12L20,8V11H23V13H20V16Z",nA="M5,8H19A2,2 0 0,1 21,10V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V10A2,2 0 0,1 5,8M5,12V15H11V12H5M13,12V15H19V12H13M5,17V20H11V17H5M13,17V20H19V17H13M11,2H21V6H19V4H13V6H11V2Z",rA="M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z",sA="M18 14.5C19.11 14.5 20.11 14.95 20.83 15.67L22 14.5V18.5H18L19.77 16.73C19.32 16.28 18.69 16 18 16C16.62 16 15.5 17.12 15.5 18.5C15.5 19.88 16.62 21 18 21C18.82 21 19.55 20.61 20 20H21.71C21.12 21.47 19.68 22.5 18 22.5C15.79 22.5 14 20.71 14 18.5C14 16.29 15.79 14.5 18 14.5M4 3H18C19.11 3 20 3.9 20 5V12.17C19.5 12.06 19 12 18.5 12C17.23 12 16.04 12.37 15.04 13H12V17H12.18C12.06 17.5 12 18 12 18.5L12 19H4C2.9 19 2 18.11 2 17V5C2 3.9 2.9 3 4 3M4 7V11H10V7H4M12 7V11H18V7H12M4 13V17H10V13H4Z",oA="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",aA=8,lA=16,cA=64,ry=32,sy=1200,hA=4,oy=(e)=>{let t=document.createRange();return t.selectNodeContents(e),t.getBoundingClientRect().width},dA=Td({coreReactivityFeature:iy(),rowSortingFeature:lu,sortedRowModel:uu(),sortFns:{alphanumeric:Jd,basic:or,text:eu},columnFilteringFeature:Wd,globalFilteringFeature:Qd,filteredRowModel:hu(),filterFns:{includesString:bs},columnGroupingFeature:Kd,groupedRowModel:du()});class pu extends F{static properties={label:{},sort:{reflect:!0},descending:{type:"boolean",reflect:!0},query:{},group:{reflect:!0},groupsCollapsed:{type:"boolean",attribute:"groups-collapsed"},toggledGroups:{type:"json",attribute:"toggled-groups"},contained:{type:"boolean",reflect:!0},storageKey:{attribute:"storage-key"},search:{},searchFrom:{type:"number",attribute:"search-from"},searchLabel:{attribute:"search-label"},rowKey:{attribute:"row-key"},emptyLabel:{attribute:"empty-label"},noMatchLabel:{attribute:"no-match-label"},columns:{type:"json"},rows:{type:"json"},more:{type:"boolean",reflect:!0},moreRows:{type:"number",attribute:"more-rows"},moreMargin:{type:"number",attribute:"more-margin"},resizable:{type:"boolean",reflect:!0},columnWidths:{type:"json",attribute:"column-widths"},scrollEdges:{type:"boolean",reflect:!0,attribute:"scroll-edges"},noScrollButtons:{type:"boolean",reflect:!0,attribute:"no-scroll-buttons"},scrollLeftLabel:{attribute:"scroll-left-label"},scrollRightLabel:{attribute:"scroll-right-label"},resizeLabel:{attribute:"resize-label"},widerLabel:{attribute:"wider-label"},narrowerLabel:{attribute:"narrower-label"},fitLabel:{attribute:"fit-label"},resetWidthLabel:{attribute:"reset-width-label"},resetAllLabel:{attribute:"reset-all-label"}};static styles=[_,O`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-3);
        min-width: 0;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .toolbar[hidden] {
        display: none;
      }

      /* The search is a gw-input, a little smaller than a form's fields to
         sit in a toolbar */
      .search {
        --gw-field-scale: var(--gw-table-search-scale, 0.9);
        flex: 1 1 var(--gw-table-search-width, 14rem);
        max-width: var(--gw-table-search-max-width, 24rem);
      }

      .search[hidden] {
        display: none;
      }

      .scroller {
        min-height: var(--gw-table-min-height, auto);
        overflow-x: auto;
        overscroll-behavior-x: contain;
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([contained]) .scroller {
        max-height: var(--gw-table-max-height, 70vh);
        overflow-y: auto;
      }

      /* A contained table draws its own scrollbar thumb over the rows, so
         the header and group headings run its whole width rather than
         stopping at a gutter. Its track starts under them, and it takes the
         same --gw-table-scrollbar-* hooks as the native one. Browsers
         without WebKit scrollbar styling keep their native thin one */
      .frame {
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      :host([contained]) .scroller::-webkit-scrollbar:vertical {
        width: 0;
      }

      .thumb {
        position: absolute;
        inset-inline-end: 2px;
        top: 0;
        z-index: 2;
        width: ${hr.size};
        touch-action: none;
        background: ${hr.thumb};
        border-radius: ${hr.radius};
        transition: background-color var(--gw-motion-normal)
          var(--gw-motion-easing);
      }

      .thumb:hover,
      .thumb.dragging {
        background: ${hr.thumbHovered};
      }

      .thumb[hidden] {
        display: none;
      }

      @supports not selector(::-webkit-scrollbar) {
        .thumb {
          display: none;
        }
      }

      @media (forced-colors: active) {
        .thumb {
          background: GrayText;
        }

        .thumb:hover,
        .thumb.dragging {
          background: CanvasText;
        }
      }

      /* The header stays in view as a contained table scrolls */
      :host([contained]) thead th {
        position: sticky;
        top: 0;
        z-index: 1;
      }

      :host([contained]) thead th,
      .pinning th.pinned {
        background:
          linear-gradient(
            var(--gw-color-surface-lower, transparent),
            var(--gw-color-surface-lower, transparent)
          ),
          var(--gw-color-surface-raised);
      }

      /* Whatever a cell raises with a z-index stays in its own row, under
         the header and the pinned group headings */
      tbody {
        isolation: isolate;
        /* Solid, so the rows read against one color, which contrast
           checkers can resolve */
        background: var(--gw-color-surface-raised);
      }

      tbody tr:not(.group) {
        isolation: isolate;
      }

      /* Keep each handle in its heading's stacking context, under the pinned
         headings. The body already isolates each row from the group headings. */
      .pinning th {
        isolation: isolate;
      }

      .pinning thead th.pinned,
      .pinning tbody td.pinned {
        position: sticky;
        inset-inline-start: var(--_gw-table-offset);
        z-index: 2;
      }

      .pinning tr:has(> td.pinned) {
        background: var(--gw-color-surface-raised);
      }

      .pinning td.pinned {
        background: inherit;
      }

      /* Fade only the cells that scroll past. A mask across the whole frame
         here would cut a stripe out of each group heading. */
      :host([scroll-edges]:state(more-start))
        .pinning
        .pinned:not(:has(+ .pinned))::after {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 100%;
        width: var(--gw-table-edge-fade, 2rem);
        content: "";
        pointer-events: none;
        background: inherit;
        mask-image: linear-gradient(to right, #000, transparent);
      }

      :host([scroll-edges]:state(more-start):dir(rtl))
        .pinning
        .pinned:not(:has(+ .pinned))::after {
        mask-image: linear-gradient(to left, #000, transparent);
      }

      :host(:state(more-start)) .pinning .pinned:not(:has(+ .pinned))::before {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        content: "";
        pointer-events: none;
        border-inline-end: var(--gw-border-width) solid
          var(--gw-table-pinned-divider, var(--gw-color-border-normal));
      }

      @media (forced-colors: active) {
        .pinning {
          --gw-table-pinned-divider: CanvasText;
        }
      }

      .pinning .scroller {
        --_gw-table-fade-start: 0px;
        scroll-padding-inline-start: var(--_gw-table-pinned);
      }

      /* A group spans the table. Keep its label and count in the viewport
         even when its cell is pinned vertically under the header. */
      .pinning .group-toggle {
        position: sticky;
        inset-inline-start: 0;
        max-width: var(--_gw-table-view);
        padding-inline-end: max(
          var(--gw-space-3),
          var(--_gw-table-fade-end, 0px)
        );
      }

      .pinning .group-toggle span {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* A group's heading stays pinned under the header while its rows
         scroll past, and the next group's heading takes its place */
      :host([contained]) tr.group td {
        position: sticky;
        top: var(
          --_gw-table-head,
          var(--gw-table-header-height, max(2.5rem, var(--gw-target-min, 0px)))
        );
        z-index: 1;
      }

      /* Separate borders belong to their cells, so a pinned header or group
         heading takes its border with it; collapsed ones stay put and let
         the rows show through */
      table {
        width: 100%;
        border-spacing: 0;
        border-collapse: separate;
        font-size: var(--gw-font-size-s);
      }

      th,
      td {
        padding: var(--gw-space-2) var(--gw-space-3);
        text-align: start;
        vertical-align: middle;
        white-space: nowrap;
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      td.wide {
        width: 100%;
        white-space: normal;
      }

      tbody tr:not(.spacer, .skeleton):hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      tr.spacer td {
        padding: 0;
        border: 0;
      }

      th {
        position: relative;
        height: var(
          --gw-table-header-height,
          max(2.5rem, var(--gw-target-min, 0px))
        );
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        background: var(--gw-color-surface-lower, transparent);
      }

      /* A narrow column's heading is still wide enough to press */
      th:has(> button) {
        min-width: var(--gw-target-min, 0px);
      }

      th button {
        display: inline-flex;
        gap: var(--gw-space-1);
        align-items: center;
        padding: 0;
        font: inherit;
        color: inherit;
        cursor: pointer;
        background: none;
        border: 0;
        --gw-icon-size: var(--gw-table-sort-icon-size, 0.875rem);
      }

      /* The whole heading cell is the sort button's hit area, which reaches
         --gw-target-min with the header's height without reaching into a
         neighbor or the first row */
      th button::after {
        position: absolute;
        inset: 0;
        content: "";
      }

      th button:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      th[aria-sort] button {
        color: var(--gw-color-text-primary);
      }

      .numeric {
        font-variant-numeric: tabular-nums;
        text-align: end;
      }

      th.numeric button {
        flex-direction: row-reverse;
      }

      /* A group's heading sits on the page's own surface, darker than the
         rows, so the groups read as sections */
      tr.group td {
        padding: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-default);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-normal);
      }

      tbody tr.group:hover {
        background: none;
      }

      .group-toggle {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        width: 100%;
        padding: var(--gw-space-3);
        font: inherit;
        color: inherit;
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
        --gw-icon-size: 1.35em;
      }

      .group-toggle:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .group-toggle:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .group-toggle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .group-toggle .icon {
        color: var(--gw-color-accent);
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .group-toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      .group-toggle gw-chip {
        --gw-chip-scale: var(--gw-table-count-scale, 0.8);
        margin-inline-start: auto;
      }

      tr.skeleton gw-skeleton-text {
        --gw-skeleton-width: 70%;
      }

      tr.skeleton td.wide gw-skeleton-text {
        --gw-skeleton-width: 50%;
      }

      tr.skeleton td.numeric gw-skeleton-text {
        --gw-skeleton-width: 2.5rem;
      }

      .none {
        padding: var(--gw-space-8) var(--gw-space-4);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .none[hidden] {
        display: none;
      }

      /* With resizable, a header's text sits in a span, measured for the
         narrowest its column goes */
      th .label {
        white-space: nowrap;
      }

      /* A heading ends before its handle starts, so even one aligned to the
         end, a number's, stays clear of it */
      th:has(> .resize-handle) {
        padding-inline-end: max(
          var(--gw-space-3, 0px),
          var(--gw-table-resize-handle-size, 1.5rem)
        );
      }

      /* A handle on each column's end edge, as wide as the least target
         WCAG 2.2 allows, over the heading's own sort hit area */
      .resize-handle {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        z-index: 1;
        width: var(--gw-table-resize-handle-size, 1.5rem);
        cursor: col-resize;
        touch-action: none;
        user-select: none;
      }

      /* Its line at the column's edge, growing into view as the pointer
         comes over the headings or the keyboard reaches them */
      .resize-handle::after {
        position: absolute;
        inset-block: var(--gw-space-3);
        inset-inline-end: 0;
        width: 2px;
        content: "";
        background: var(--gw-table-resize-line, var(--gw-color-border-loud));
        border-radius: var(--gw-radius-pill, 999px);
        opacity: 0;
        scale: 1 0.3;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing),
          inset-block var(--gw-motion-fast) var(--gw-motion-easing),
          width var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      thead tr:hover .resize-handle::after,
      thead tr:focus-within .resize-handle::after {
        opacity: 1;
        scale: 1 1;
      }

      .resize-handle:hover::after,
      .resize-handle:focus-visible::after,
      .resize-handle.resizing::after {
        inset-block: var(--gw-space-1);
        width: 3px;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        opacity: 1;
        scale: 1 1;
      }

      .resize-handle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* A touch screen has no hover to reveal the lines */
      @media (hover: none) {
        .resize-handle::after {
          opacity: 1;
          scale: 1 1;
        }
      }

      .frame.resizing,
      .frame.resizing * {
        cursor: col-resize;
      }

      /* A line down through the rows at the edge being moved, with the
         width on it */
      .guide {
        position: absolute;
        inset-block: 0;
        z-index: 3;
        width: 2px;
        pointer-events: none;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        translate: -1px 0;
      }

      .guide[hidden] {
        display: none;
      }

      .guide span {
        position: absolute;
        top: calc(
          var(
              --gw-table-header-height,
              max(2.5rem, var(--gw-target-min, 0px))
            ) +
            var(--gw-space-2)
        );
        left: 50%;
        padding: 0 var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-on-accent);
        white-space: nowrap;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        border-radius: var(--gw-radius-pill, 999px);
        translate: -50% 0;
      }

      .resize-menu-actions {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .resize-menu-group {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .resize-menu-actions gw-button {
        justify-content: start;
      }

      /* The quiet border all but disappears on the menu's raised surface in
         dark mode */
      .resize-menu-actions gw-divider {
        --gw-divider-color: var(--gw-color-border-normal);
      }

      @media (forced-colors: active) {
        .resize-handle::after {
          background: GrayText;
        }

        .resize-handle:hover::after,
        .resize-handle:focus-visible::after,
        .resize-handle.resizing::after,
        .guide,
        .guide span {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
        }
      }

      /* With scroll-edges, the frame draws the table's surface and border,
         so the scroller can fade its content at an edge without fading them */
      :host([scroll-edges]) .frame {
        background: var(--gw-color-surface-raised);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .frame::after {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        content: "";
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .scroller {
        border-color: transparent;
      }

      :host([scroll-edges]:state(more-start)) {
        --_gw-table-fade-start: var(--gw-table-edge-fade, 2rem);
      }

      :host([scroll-edges]:state(more-end)) {
        --_gw-table-fade-end: var(--gw-table-edge-fade, 2rem);
      }

      :host([scroll-edges]:state(overflowing)) .scroller {
        --_gw-table-mask:
          transparent 0, #000 var(--_gw-table-fade-start, 0px),
          #000 calc(100% - var(--_gw-table-fade-end, 0px)), transparent 100%;
        mask-image: linear-gradient(to right, var(--_gw-table-mask));
      }

      :host([scroll-edges]:state(overflowing):dir(rtl)) .scroller {
        mask-image: linear-gradient(to left, var(--_gw-table-mask));
      }

      :host(:state(dragging)) thead,
      :host(:state(dragging)) thead * {
        cursor: grabbing;
      }

      /* A ‹ or › button over each end of the heading row */
      .scroll-button {
        --gw-button-scale: var(--gw-table-scroll-button-scale, 0.8);
        position: absolute;
        z-index: 3;
        inset-block-start: calc(
          var(
              --_gw-table-head,
              var(
                --gw-table-header-height,
                max(2.5rem, var(--gw-target-min, 0px))
              )
            ) /
            2
        );
        translate: 0 -50%;
        opacity: 1;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete;
      }

      /* Keep the buttons in the Tab order when the pointer leaves. */
      .frame:not(:hover) .scroll-button:not(.keyboard-focus) {
        opacity: 0;
      }

      .scroll-button[hidden] {
        display: none;
        opacity: 0;
      }

      @starting-style {
        .scroll-button {
          opacity: 0;
        }
      }

      .scroll-start {
        inset-inline-start: calc(
          var(--_gw-table-pinned, 0px) + var(--gw-space-1)
        );
      }

      .scroll-end {
        inset-inline-end: var(--gw-space-1);
      }

      :host(:not([scroll-edges])) .scroll-button,
      :host([no-scroll-buttons]) .scroll-button {
        display: none;
      }

      @media not ((hover: hover) and (pointer: fine)) {
        .scroll-button {
          display: none;
        }
      }

      /* Where the buttons show, they and the fade stand in for the sideways
         scrollbar. A contained table keeps Firefox's own scrollbar, which
         also scrolls it down */
      @media (hover: hover) and (pointer: fine) {
        :host([scroll-edges]:not([no-scroll-buttons]))
          .scroller::-webkit-scrollbar:horizontal {
          height: 0;
        }

        @supports not selector(::-webkit-scrollbar) {
          :host([scroll-edges]:not([no-scroll-buttons], [contained]))
            .scroller {
            scrollbar-width: none;
          }
        }
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;#f;#g;#m;#b;#w;#y;#x;#v;#k;#C;#S;#T;#L;#R;#P;#V;#z;#B;#F;#q;#I;#A;#H;#N;#M;#E;#O(){if(!this.#c.length&&!this.#h)return;let e=this.#L.clientWidth,t=this.#c.map((n)=>n.getBoundingClientRect().width),i=0;for(let[n,r]of t.entries())this.#A.style.setProperty(`--_gw-table-pin-${n}`,`${i}px`),i+=r;this.#h=e-i>=96?i:0,this.#A.classList.toggle("pinning",this.#h>0),this.#A.style.setProperty("--_gw-table-view",`${e}px`),this.#A.style.setProperty("--_gw-table-pinned",`${this.#h}px`)}#W(){let e=this.#L,t=e.scrollHeight-e.clientHeight;if(!this.contained||t<1){this.#I.hidden=!0;return}let i=2,n=this.#i.getBoundingClientRect().height+(this.#P[0]===0?this.#z.group:0),r=e.clientHeight-n-i*2,s=Math.max(24,r*e.clientHeight/e.scrollHeight);this.#H=t/Math.max(1,r-s),this.#I.hidden=r<=s,this.#I.style.height=`${s}px`,this.#I.style.top=`${e.offsetTop+e.clientTop+n+i+e.scrollTop/t*(r-s)}px`}#_(e){e.preventDefault();let t=this.#I,i=e.clientY,n=this.#L.scrollTop,r=this.#H,s=(a)=>{this.#L.scrollTop=n+(a.clientY-i)*r},o=()=>{t.classList.remove("dragging"),t.removeEventListener("pointermove",s),t.removeEventListener("pointerup",o),t.removeEventListener("pointercancel",o)};t.setPointerCapture(e.pointerId),t.classList.add("dragging"),t.addEventListener("pointermove",s),t.addEventListener("pointerup",o),t.addEventListener("pointercancel",o)}#Y;#G;#Ae;#ee;#Ee;#te;#Te;#ue;#ie;#ne;#Q;#re;constructor(){super();this.#e=p("gw-input",{type:"search",class:"search",part:"search","label-hidden":!0,icon:oA});this.#t=p("div",{class:"toolbar",part:"toolbar"},this.#e,p("slot",{name:"toolbar"}));this.#i=p("thead");this.#n=p("tbody");this.#s=p("colgroup");this.#o=p("table",{part:"table"},this.#s,this.#i,this.#n);this.#r=this.attachInternals();this.#l=new CSSStyleSheet;this.#a=new Map;this.#c=[];this.#h=0;this.#f=p("span",{part:"resize-width"});this.#g=p("div",{class:"guide",part:"resize-guide",hidden:!0,"aria-hidden":"true"},this.#f);this.#m=this.#U("resize-wider",tA);this.#b=this.#U("resize-narrower",iA);this.#w=this.#U("resize-fit",nA);this.#y=this.#U("resize-reset",rA);this.#x=this.#U("resize-reset-all",sA);this.#v=p("gw-popover",{part:"resize-menu",fit:!0},p("div",{class:"resize-menu-actions"},p("div",{class:"resize-menu-group"},this.#m,this.#b,this.#w),p("gw-divider",{part:"resize-divider"}),p("div",{class:"resize-menu-group"},this.#y,this.#x)));this.#C=this.#pe("start");this.#S=this.#pe("end");this.#T=p("div",{class:"none",part:"none"});this.#L=p("div",{class:"scroller"},this.#o,this.#T);this.#R=[];this.#P=[];this.#V=0;this.#z={row:41,group:41};this.#B=[];this.#q=!1;this.#I=p("div",{class:"thumb",part:"scrollbar-thumb","aria-hidden":"true",hidden:!0});this.#A=p("div",{class:"frame"},this.#C,this.#L,this.#S,this.#I,this.#g);this.#H=1;this.#M=0;this.#E=new ResizeObserver(()=>{if(this.#O(),this.#A.style.setProperty("--_gw-table-head",`${this.#i.getBoundingClientRect().height}px`),this.#W(),this.resizable)this.#ye();if(!this.contained&&this.#R.length>0&&this.#M===0&&(this.#N===void 0||Math.abs(this.#Le()-this.#N)>1))this.#M=requestAnimationFrame(()=>{this.#M=0,this.requestUpdate("window")})});this.#Y=new WeakMap;this.#G=p("td");this.#Ae=p("tr",{class:"spacer","aria-hidden":"true"},this.#G);this.#ee=p("td");this.#Ee=p("tr",{class:"spacer","aria-hidden":"true"},this.#ee);this.#te=p("td");this.#Te=p("tr",{class:"spacer","aria-hidden":"true"},this.#te);this.#ue=0;this.#ie=new Ji({count:0,getScrollElement:()=>window,estimateSize:(e)=>this.#me(e),overscan:10,observeElementRect:Wo,observeElementOffset:jo,scrollToFn:$o,initialOffset:()=>window.scrollY,onChange:()=>this.requestUpdate("window")});this.#ne=new Ji({count:0,getScrollElement:()=>this.#L,estimateSize:(e)=>this.#me(e),overscan:10,observeElementRect:qo,observeElementOffset:Go,scrollToFn:Ko,initialOffset:()=>this.#L.scrollTop,onChange:()=>this.requestUpdate("window")});this.#Q=()=>{};this.#Se=(e)=>{let t=this.#u;if(e.key!=="Escape"||t===void 0)return;if(e.preventDefault(),this.#he(),t.handle.hasPointerCapture(t.pointer))t.handle.releasePointerCapture(t.pointer)};this.label="",this.sort="",this.descending=!1,this.query="",this.group="",this.groupsCollapsed=!1,this.toggledGroups=[],this.contained=!1,this.storageKey="",this.search="auto",this.searchFrom=aA,this.searchLabel="Search",this.rowKey="",this.emptyLabel="Nothing to show",this.noMatchLabel="No rows match the search",this.columns=[],this.rows=[],this.more=!1,this.moreRows=3,this.moreMargin=400,this.resizable=!1,this.columnWidths={},this.scrollEdges=!1,this.noScrollButtons=!1,this.scrollLeftLabel=void 0,this.scrollRightLabel=void 0,this.resizeLabel="Resize {column}",this.widerLabel="Wider",this.narrowerLabel="Narrower",this.fitLabel="Fit to content",this.resetWidthLabel="Reset width",this.resetAllLabel="Reset all widths"}connectedCallback(){super.connectedCallback(),this.#be(),this.#E.observe(this.#i),this.#E.observe(this.#L),this.#E.observe(this.#o);for(let e of this.#c)this.#E.observe(e);this.#we(),this.#fe()}disconnectedCallback(){cancelAnimationFrame(this.#M),this.#M=0,this.#ve(),this.#E.disconnect(),this.#F?.disconnect(),this.#F=void 0,this.#ge(),super.disconnectedCallback()}#j(e,t){if(t)this.#r.states.add(e);else this.#r.states.delete(e)}#fe(){if(this.#ge(),!this.scrollEdges&&!this.#c.length||!this.isConnected)return;this.#se(),this.#k=Bo(this.#L,{start:this.#C,end:this.#S,items:()=>[this.#o],step:(e)=>(e.clientWidth-this.#h)*0.85,onChange:(e)=>{this.#se(),this.#j("overflowing",e.overflowing),this.#j("more-start",e.moreStart),this.#j("more-end",e.moreEnd)}})}#pe(e){let t=p("gw-button",{class:`scroll-button scroll-${e}`,part:`scroll-button scroll-${e}`,variant:"neutral",appearance:"filled",labels:"hide",hidden:!0});return t.addEventListener("focusin",(i)=>{let n=i.composedPath()[0];t.classList.toggle("keyboard-focus",n instanceof Element&&n.matches(":focus-visible"))}),t.addEventListener("focusout",()=>t.classList.remove("keyboard-focus")),t}#se(){Po(this,this.#C,this.#S,{left:this.scrollLeftLabel,right:this.scrollRightLabel})}#ge(){this.#k?.stop(),this.#k=void 0,this.#C.hidden=!0,this.#S.hidden=!0;for(let e of["overflowing","more-start","more-end"])this.#j(e,!1)}#me(e){return this.#R[e]?.kind==="group"?this.#z.group:this.#z.row}#Oe(e){let t=Ch(e),i=this.#P[e.startIndex]??-1;if(!this.contained||i===-1||t.includes(i))return t;return[i,...t]}#we(){this.#F?.disconnect(),this.#F=void 0;let[e]=this.#B;if(!this.isConnected||!this.more||e===void 0)return;this.#F=new IntersectionObserver((t)=>{if(!t.some((i)=>i.isIntersecting))return;if(!this.more||this.#q)return;this.#q=!0,E(this.#o,"aria-busy","true"),this.dispatchEvent(new Event("more",{bubbles:!0,composed:!0}))},{root:this.contained?this.#L:null,rootMargin:`0px 0px ${Math.max(0,this.moreMargin)}px 0px`}),this.#F.observe(e)}#Re(){let e=this.#D();this.#B=this.more?Array.from({length:Math.max(1,this.moreRows||1)},()=>p("tr",{class:"skeleton",part:"skeleton-row","aria-hidden":"true"},...e.map((t)=>p("td",{class:fu(t)},p("gw-skeleton-text",{part:"skeleton"}))))):[]}#be(){if(this.#re===this.contained)return;if(this.#ve(),this.contained)this.#Q=this.#ne._didMount(),this.#ne._willUpdate();else this.#Q=this.#ie._didMount(),this.#ie._willUpdate();this.#re=this.contained}#ve(){this.#Q(),this.#Q=()=>{},this.#re=void 0}#$(e){if(this.storageKey!=="")Yo(this.storageKey,e);this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#Fe(){let e=as(this.storageKey);if(e===void 0)return;let{sort:t,descending:i,query:n,toggledGroups:r,columnWidths:s}=e;if(Qn(t))this.sort=t;if(i===!0||i===!1)this.descending=i;if(Qn(n))this.query=n;this.toggledGroups=Uo(r)??this.toggledGroups,this.columnWidths=Bw(s)??this.columnWidths}#oe(e,t){return e.value===void 0?t[e.id]:e.value(t)}#Ie(e,t){return this.rowKey===""?String(t):String(e[this.rowKey])}#_e(){for(let[e,t]of this.columns.entries())if(!(t instanceof Object)||!Qn(t.id)||t.id===""||!Qn(t.header)){let i=t instanceof Object?Object.keys(t).join(", ")||"none":"not an object",n=this.label===""?"<gw-table>":`<gw-table label="${this.label}">`;console.warn(`${n}: column ${e} needs a non-empty string "id" and a string "header" (got keys: ${i}).`);return}}#ze(){let e=this.columns.find((s)=>s.id===this.group),t=Ed(),i=t.columns(this.columns.map((s)=>t.accessor((o)=>this.#oe(s,o)??"",{id:s.id,header:s.header,enableSorting:s.sortable!==!1,enableGlobalFilter:s.searchable!==!1,sortFn:s.numeric?"basic":"alphanumeric"}))),n=Nd({features:dA,columns:i,data:[...this.rows],getRowId:(s,o)=>this.#Ie(s,o),globalFilterFn:"includesString",getColumnCanGlobalFilter:(s)=>this.columns.find((o)=>o.id===s.id)?.searchable!==!1,enableSortingRemoval:!1,groupedColumnMode:!1,initialState:{sorting:this.sort===""?[]:[{id:this.sort,desc:this.descending}],globalFilter:this.query,grouping:e===void 0?[]:[e.id]}});this.#V=n.getFilteredRowModel().rows.length,this.#R=n.getRowModel().rows.flatMap((s)=>{if(!s.getIsGrouped())return[{kind:"row",key:s.id,row:s.original}];let o=e===void 0?void 0:this.#oe(e,s.original),a=String(o??""),l=this.toggledGroups.includes(a)===this.groupsCollapsed,c={kind:"group",key:s.id,value:a,label:e?.groupLabel?.(o)??a,count:s.subRows.length,expanded:l};if(!l)return[c];return[c,...s.subRows.map((h)=>({kind:"row",key:h.id,row:h.original}))]});let r=-1;this.#P=this.#R.map((s,o)=>{if(s.kind==="group")r=o;return r})}#De(e){this.toggledGroups=this.toggledGroups.includes(e)?this.toggledGroups.filter((t)=>t!==e):[...this.toggledGroups,e],this.#$({toggledGroups:this.toggledGroups})}#Pe(e){if(this.sort===e.id)this.descending=!this.descending;else this.sort=e.id,this.descending=Boolean(e.numeric);this.#$({sort:this.sort,descending:this.descending})}#D(){let e=this.columns.filter((t)=>t.id!==this.group);if(!e.some((t)=>t.pinned))return e;return[...e.filter((t)=>t.pinned),...e.filter((t)=>!t.pinned)]}#Be(){let e=this.#D();for(let t of this.#c)this.#E.unobserve(t);this.#c=[],this.#a=new Map,this.#s.replaceChildren(...e.map(()=>p("col"))),this.#i.replaceChildren(p("tr",{},...e.map((t)=>{let i=this.sort===t.id,n=p("th",{class:fu(t),part:"header","aria-sort":i?this.descending?"descending":"ascending":null}),r=p("span",{class:"label"},t.header);if(this.#a.set(t.id,n),t.pinned)this.#c.push(n),this.#E.observe(n);if(t.sortable===!1)n.append(r);else{let s=p("button",{type:"button",part:"sort"},r);if(i)s.append(Q(this.descending?eA:ny,{part:"sort-icon"}));s.addEventListener("click",()=>this.#Pe(t)),n.append(s)}if(this.resizable&&t.resizable!==!1)n.append(this.#He(t));return n})))}#He(e){let t=p("div",{class:"resize-handle",part:"resize-handle",role:"separator",tabindex:0,"aria-orientation":"vertical","aria-label":this.resizeLabel.replaceAll("{column}",e.header),"aria-valuemax":sy});return t.addEventListener("pointerdown",(i)=>this.#We(i,e,t)),t.addEventListener("pointermove",(i)=>this.#Ge(i)),t.addEventListener("pointerup",(i)=>this.#je(i)),t.addEventListener("pointercancel",()=>this.#he()),t.addEventListener("click",()=>this.#$e()),t.addEventListener("dblclick",()=>{clearTimeout(this.#ce),this.#K(e,this.#ke(e))}),t.addEventListener("keydown",(i)=>this.#Ke(i,e,t)),t.addEventListener("blur",()=>{if(this.#u===void 0)this.#g.hidden=!0}),t}#Ne(){let e=this.#d;return e===void 0?this.columnWidths:{...this.columnWidths,[e.id]:e.width}}#X(){let e=this.resizable?this.#Ne():{},t=[];for(let[i,n]of this.#D().entries()){let r=this.#s.children[i],s=e[n.id],o=`:nth-child(${i+1})`;if(n.pinned)t.push(`.pinned${o} { --_gw-table-offset: var(--_gw-table-pin-${i}); }`);if(this.resizable&&n.numeric&&n.resizable!==!1)t.push(`tbody tr:not(.group, .spacer) > td${o} { padding-inline-end: max(var(--gw-space-3, 0px), var(--gw-table-resize-handle-size, 1.5rem)); }`);let a=s===void 0?void 0:Math.max(s,this.#le(n));if(r instanceof HTMLElement)r.style.width=a===void 0?"":`${a}px`;if(a===void 0)continue;let l=`tbody tr:not(.group, .spacer) > td${o}`;t.push(`thead th${o} { max-width: 0; min-width: ${a}px; }`,`${l} { width: auto; max-width: 0; }`,`${l}${n.pinned?" > .pinned-content":""} { overflow: hidden; text-overflow: ellipsis; }`)}this.#l.replaceSync(`@layer ${dr} {
${t.join(`
`)}
}`),this.#O(),this.#ye()}#ye(){for(let e of this.#D()){let t=this.#a.get(e.id)?.querySelector(".resize-handle");if(!(t instanceof HTMLElement))continue;E(t,"aria-valuenow",Math.round(this.#Z(e))),E(t,"aria-valuemin",this.#le(e))}}#Z(e){return this.#a.get(e.id)?.getBoundingClientRect().width??0}#ae;#Ve(e){let t=e.querySelector("button");if(t===null)return 0;if(this.#ae===void 0){let i=Q(ny,{});t.append(i);let n=i.getBoundingClientRect().width,r=Number.parseFloat(getComputedStyle(t).columnGap)||0;if(i.remove(),n>0)this.#ae=n+r;return n+r}return this.#ae}#le(e){let t=this.#a.get(e.id),i=t?.querySelector(".label");if(t===void 0||i===null||i===void 0)return 0;let n=getComputedStyle(t),r=t.querySelector(".resize-handle"),s=Math.max(Number.parseFloat(n.paddingInlineEnd)||0,r instanceof HTMLElement?r.getBoundingClientRect().width:0);return Math.ceil((Number.parseFloat(n.paddingInlineStart)||0)+oy(i)+this.#Ve(t)+s)}#xe(e,t){return Math.round(Math.min(sy,Math.max(this.#le(e),t)))}#ke(e){let t=this.#D().indexOf(e),i=0;for(let n of this.#n.querySelectorAll("tr[part=row]")){let r=n.children[t];if(!(r instanceof HTMLElement))continue;let s=getComputedStyle(r);i=Math.max(i,oy(r)+(Number.parseFloat(s.paddingInlineStart)||0)+(Number.parseFloat(s.paddingInlineEnd)||0))}return Math.ceil(i)}#K(e,t){let i=Object.fromEntries(Object.entries(this.columnWidths).filter(([n])=>n!==e.id));this.columnWidths=t===void 0?i:{...i,[e.id]:this.#xe(e,t)},this.#$({columnWidths:this.columnWidths})}#qe(){this.columnWidths={},this.#$({columnWidths:this.columnWidths})}#We(e,t,i){if(e.pointerType==="mouse"&&e.button!==0)return;e.preventDefault(),e.stopPropagation(),this.#J=void 0,i.setPointerCapture(e.pointerId),window.addEventListener("keydown",this.#Se),this.#u={column:t,handle:i,pointer:e.pointerId,x:e.clientX,width:this.#Z(t),rtl:getComputedStyle(i).direction==="rtl",moved:!1}}#Ge(e){let t=this.#u;if(t===void 0||e.pointerId!==t.pointer)return;let i=(e.clientX-t.x)*(t.rtl?-1:1);if(!t.moved){if(Math.abs(i)<hA)return;t.moved=!0,t.handle.classList.add("resizing"),this.#A.classList.add("resizing")}this.#d={id:t.column.id,width:this.#xe(t.column,t.width+i)},this.#X(),this.#Ce(t.column)}#je(e){let t=this.#u;if(t===void 0||e.pointerId!==t.pointer)return;let i=this.#d?.width;if(this.#he(),t.moved){if(i!==void 0)this.#K(t.column,i);return}this.#J={...t,mouse:e.pointerType==="mouse"}}#J;#$e(){let e=this.#J;if(this.#J=void 0,e===void 0)return;let{column:t,handle:i}=e;if(e.mouse)clearTimeout(this.#ce),this.#ce=setTimeout(()=>this.#de(t,i),250);else this.#de(t,i)}#ce;#he(){window.removeEventListener("keydown",this.#Se),this.#u?.handle.classList.remove("resizing"),this.#A.classList.remove("resizing"),this.#u=void 0,this.#d=void 0,this.#g.hidden=!0,this.#X()}#Se;#Ke(e,t,i){if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();let n=getComputedStyle(i).direction==="rtl",r=e.key==="ArrowRight"!==n,s=e.shiftKey?cA:lA;this.#K(t,this.#Z(t)+(r?s:-s)),this.updateComplete.then(()=>this.#Ce(t))}else if(e.key==="Enter"||e.key===" ")e.preventDefault(),this.#de(t,i);else if(e.key==="Escape")this.#g.hidden=!0}#Ce(e){let t=this.#a.get(e.id);if(t===void 0)return;let i=t.getBoundingClientRect(),n=this.#A.getBoundingClientRect(),r=getComputedStyle(t).direction==="rtl"?i.left:i.right;this.#g.style.left=`${Math.min(n.width,Math.max(0,r-n.left))}px`,this.#f.textContent=String(Math.round(i.width)),this.#g.hidden=!1}#U(e,t){let i=p("gw-button",{part:e,icon:t,appearance:"plain",variant:"neutral"});return i.addEventListener("click",()=>this.#Ue(e)),i}#de(e,t){this.#p=e,E(this.#v,"heading",e.header),this.#m.textContent=this.widerLabel,this.#b.textContent=this.narrowerLabel,this.#w.textContent=this.fitLabel,this.#y.textContent=this.resetWidthLabel,this.#x.textContent=this.resetAllLabel,this.#v.show(t)}#Ue(e){if(e==="resize-reset-all"){this.#qe(),this.#v.close();return}let t=this.#p;if(t===void 0)return;if(e==="resize-wider"||e==="resize-narrower"){let i=e==="resize-wider"?ry:-ry;this.#K(t,this.#Z(t)+i);return}this.#K(t,e==="resize-fit"?this.#ke(t):void 0),this.#v.close()}#Ye(e,t){let i=p("gw-chip",{part:"group-count"},String(e.count)),n=p("button",{type:"button",class:"group-toggle",part:"group-toggle","aria-expanded":String(e.expanded)},Q(JM,{part:"group-chevron"}),p("span",{part:"group-label"},e.label),i);return n.addEventListener("click",()=>this.#De(e.value)),p("tr",{class:"group",part:"group","data-index":t},p("td",{colspan:this.#D().length},n))}#Le(){let e=this.#n.getBoundingClientRect().top;return this.contained?e-this.#L.getBoundingClientRect().top+this.#L.scrollTop:e+window.scrollY}#Qe(){if(this.contained)this.#Me(this.#ne);else this.#Me(this.#ie)}#Me(e){e.setOptions({...e.options,count:this.#R.length,getItemKey:(v)=>this.#R[v]?.key??v,rangeExtractor:(v)=>this.#Oe(v),scrollMargin:this.#Le()});let t=e.getVirtualItems(),i=t[0]?.start??e.options.scrollMargin,n=t.at(-1)?.end??i,r=this.#D(),[s,o]=t,a=s&&o?Math.max(0,o.start-s.end):0,l=t.flatMap((v)=>{let y=this.#R[v.index];if(y===void 0)return[];let x=this.#Y.get(y);if(x!==void 0)return[x];let S=y.kind==="group"?this.#Ye(y,v.index):this.#Xe(y.row,v.index,r);return S.style.height=`${v.size}px`,S.dataset.key=`${y.kind}:${y.key}`,this.#Y.set(y,S),[S]}),c=e.options.scrollMargin;if(!this.contained)this.#N=c;this.#G.colSpan=r.length,this.#G.style.height=`${Math.max(0,i-c)}px`,this.#ee.colSpan=r.length,this.#ee.style.height=`${a}px`,this.#te.colSpan=r.length,this.#te.style.height=`${Math.max(0,e.getTotalSize()-(n-c))}px`;let[h,...d]=l,u=[this.#Ae,...a>0&&h!==void 0?[h,this.#Ee,...d]:l,this.#Te,...this.#B],f=new Set(u),m=[...this.#n.children].filter((v)=>!f.has(v));for(let v of m)v.remove();let b=this.#n.firstElementChild;for(let v of u)if(b===v)b=v.nextElementSibling;else this.#n.insertBefore(v,b);cancelAnimationFrame(this.#ue),this.#ue=requestAnimationFrame(()=>{for(let y of l)y.style.removeProperty("height");let v=l.filter((y)=>y.isConnected);for(let y of["row","group"]){let x=v.filter((S)=>S.classList.contains("group")===(y==="group")).map((S)=>S.getBoundingClientRect().height).filter((S)=>S>0);if(x.length>0)this.#z[y]=x.reduce((S,I)=>S+I,0)/x.length}for(let y of v)e.measureElement(y);this.#W()}),e._willUpdate()}#Xe(e,t,i){let n=p("tr",{part:"row","data-index":t});for(let r of i){let s=r.cell===void 0?String(this.#oe(r,e)??""):r.cell(e);n.append(p("td",{class:fu(r),part:"cell"},r.pinned?p("div",{class:"pinned-content",part:"pinned-content"},s):s))}return n}create(e){this.#e.addEventListener("input",()=>{this.query=this.#e.value,this.#$({query:this.query})}),this.#L.addEventListener("scroll",()=>this.#W(),{passive:!0}),this.#I.addEventListener("pointerdown",(t)=>this.#_(t)),this.#v.addEventListener("close",()=>{this.#p=void 0}),Do(this.#i,this.#L,{canStart:(t)=>this.scrollEdges&&this.#r.states.has("overflowing")&&!t.composedPath().some((i)=>i instanceof Element&&i.classList.contains("resize-handle")),onDragging:(t)=>this.#j("dragging",t)}),e.adoptedStyleSheets=[...e.adoptedStyleSheets,this.#l],e.append(this.#t,this.#A,this.#v)}update(e){let i=["rows","sort","descending","query","toggledGroups"].some((s)=>e.has(s))?Lt(this.#n,{key:(s)=>s.getAttribute("data-key")}):void 0,n=["columns","rows","sort","descending","query","group","groupsCollapsed","toggledGroups","rowKey"];if(e.has("groupsCollapsed")&&!e.has("toggledGroups"))this.toggledGroups=[];if(e.has("storageKey")&&this.storageKey!=="")this.#Fe();if(e.has("contained")&&this.isConnected)this.#be();if(e.has("columns"))this.#_e();if(n.some((s)=>e.has(s)))this.#ze();if(e.has("columns")||e.has("sort")||e.has("descending")||e.has("group")||e.has("resizable")||e.has("resizeLabel"))this.#Be(),this.#X();else if(e.has("columnWidths"))this.#X();if(e.has("scrollEdges")||e.has("columns")||e.has("group"))this.#fe();else if(e.has("scrollLeftLabel")||e.has("scrollRightLabel"))this.#se();if(E(this.#o,"aria-label",this.label||null),this.#e.value!==this.query)this.#e.value=this.query;this.#e.label=this.searchLabel,this.#e.placeholder=this.searchLabel,this.#e.hidden=this.search==="never"||this.search!=="always"&&this.rows.length<this.searchFrom,this.#T.hidden=this.#V>0||this.more,this.#T.textContent=this.rows.length===0?this.emptyLabel:this.noMatchLabel;let r=["more","moreRows","columns","group","rows"].some((s)=>e.has(s));if(r)this.#Re();if(e.has("rows")||e.has("more"))this.#q=!1,E(this.#o,"aria-busy",null);if(this.#Qe(),i?.(),r||e.has("rows")||e.has("contained")||e.has("moreMargin"))this.#we()}}pu.define("gw-table");var uA="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",fA={"--p-bg":"--gw-color-surface-lower","--p-surface":"--gw-color-surface-raised","--p-border":"--gw-color-border-normal","--p-text":"--gw-color-text-primary","--p-muted":"--gw-color-text-secondary","--p-accent":"--gw-color-accent","--p-info":"--gw-color-info","--p-success":"--gw-color-success","--p-warning":"--gw-color-warning","--p-danger":"--gw-color-danger","--p-important":"--gw-color-important","--p-radius":"--gw-radius-panel"},pA=["info","success","warning","danger","important"],gA=(e,t)=>{let i=p("div",{"data-gw-theme":e,"data-gw-mode":t==="auto"?null:t,hidden:!0});document.body.append(i);let n=getComputedStyle(i),r=Object.entries(fA).map(([s,o])=>[s,n.getPropertyValue(o).trim()]);return i.remove(),r},ay=(e,t)=>{let i=e;while(i!==null){if(i instanceof Element&&i.hasAttribute(t))return i;i=i instanceof ShadowRoot?i.host:i.parentNode}return document.documentElement},mA=(e,t)=>{let i=new Map;for(let n of e){let r=n.group??"";i.set(r,[...i.get(r)??[],n])}return[...i].map(([n,r],s)=>[n===""&&s>0?t:n,r])};class gu extends F{static properties={label:{},theme:{reflect:!0},themes:{type:"json"},mode:{reflect:!0},otherLabel:{attribute:"other-label"}};static styles=[_,O`
      :host {
        display: block;
      }

      fieldset {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-4);
        min-width: 0;
        padding: 0;
        margin: 0;
        border: 0;
      }

      legend {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .group {
        display: grid;
        grid-template-columns: repeat(
          auto-fill,
          minmax(var(--gw-theme-gallery-min, 9rem), 1fr)
        );
        gap: var(--gw-space-3);
      }

      .group-name {
        grid-column: 1 / -1;
        margin: 0;
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        text-transform: var(--gw-label-transform);
        letter-spacing: var(--gw-label-tracking);
      }

      label {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        padding: var(--gw-space-2);
        cursor: pointer;
        background: var(--gw-color-surface-raised);
        border: 2px solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
        transition:
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      label:hover,
      label:active {
        border-color: var(--gw-color-border-accent);
      }

      label:active {
        transition-duration: var(--gw-motion-instant);
      }

      label:has(input:checked) {
        background: var(--gw-color-fill-accent-quiet);
        border-color: var(--gw-color-accent);
      }

      label:has(input:focus-visible) {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      input {
        position: absolute;
        inset: 0;
        margin: 0;
        cursor: pointer;
        opacity: 0;
      }

      /* A small app in the theme's own colors. It's a picture of the theme,
         so forced colors leave its colors alone */
      .preview {
        display: grid;
        grid-template-columns: 22% 1fr;
        gap: 6px;
        height: var(--gw-theme-gallery-preview-height, 5.5rem);
        padding: 6px;
        background: var(--p-bg);
        border-radius: calc(var(--gw-radius-panel) - 2px);
        forced-color-adjust: none;
      }

      .rail {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 4px;
      }

      .rail i {
        height: 5px;
        background: var(--p-muted);
        border-radius: 3px;
        opacity: 0.5;
      }

      .rail i:first-child {
        background: var(--p-accent);
        opacity: 1;
      }

      .panel {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        padding: 6px;
        background: var(--p-surface);
        border: 1px solid var(--p-border);
        border-radius: min(var(--p-radius), 6px);
      }

      .line {
        width: 60%;
        height: 5px;
        background: var(--p-text);
        border-radius: 3px;
      }

      .line.short {
        width: 40%;
        background: var(--p-muted);
      }

      .bars {
        display: flex;
        flex: 1;
        gap: 3px;
        align-items: flex-end;
      }

      .bars i {
        flex: 1;
        border-radius: 2px 2px 0 0;
      }

      .name {
        display: flex;
        flex-direction: column;
        padding: 0 var(--gw-space-1) var(--gw-space-1);
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      label:has(input:checked) .name {
        color: var(--gw-color-accent);
      }

      .check {
        position: absolute;
        inset-block-start: var(--gw-space-3);
        inset-inline-end: var(--gw-space-3);
        display: none;
        place-items: center;
        width: var(--gw-theme-gallery-check-size, 1.5rem);
        height: var(--gw-theme-gallery-check-size, 1.5rem);
        color: var(--gw-color-on-accent);
        background: var(--gw-color-fill-accent-resting);
        border-radius: 50%;
        --gw-icon-size: 1rem;
      }

      label:has(input:checked) .check {
        display: grid;
      }
    `];#e;#t;#i;#n;#s;#o;#r;constructor(){super();this.#e=p("legend");this.#t=p("fieldset",{},this.#e);this.#i=`gw-theme-gallery-${Math.random().toString(36).slice(2)}`;this.#n=[];this.#s=matchMedia("(prefers-color-scheme: dark)");this.#o=()=>{if(this.#l()==="auto")this.refresh()};this.#r=new MutationObserver(()=>{if(!this.mode)this.refresh()});this.label="Theme",this.theme="",this.themes=[],this.mode="",this.otherLabel="Other"}#l(){if(this.mode)return this.mode;return ay(this,"data-gw-mode").getAttribute("data-gw-mode")??"auto"}refresh(){let e=this.#l();for(let{preview:t,id:i}of this.#n)for(let[n,r]of gA(i,e))t.style.setProperty(n,r)}connectedCallback(){super.connectedCallback(),this.#s.addEventListener("change",this.#o),this.#r.observe(ay(this,"data-gw-theme"),{attributeFilter:["data-gw-mode"]}),this.refresh()}disconnectedCallback(){super.disconnectedCallback(),this.#s.removeEventListener("change",this.#o),this.#r.disconnect()}#a(e){let t=p("input",{type:"radio",name:this.#i,value:e.value});t.addEventListener("change",()=>{this.theme=e.value,this.dispatchEvent(new CustomEvent("theme",{detail:{id:e.value},bubbles:!0,composed:!0}))});let i=p("span",{class:"preview",part:"preview","aria-hidden":"true"},p("span",{class:"rail"},p("i"),p("i"),p("i"),p("i")),p("span",{class:"panel"},p("span",{class:"line"}),p("span",{class:"line short"}),p("span",{class:"bars"})));i.querySelector(".bars")?.append(...pA.map((r,s)=>{let o=p("i");return o.style.height=`${35+s*37%65}%`,o.style.background=`var(--p-${r})`,o}));let n=p("label",{part:"card"},t,i,p("span",{class:"name",part:"name"},e.label),p("span",{class:"check",part:"check"},Q(uA)));return this.#n.push({input:t,preview:i,id:e.value}),n}create(e){e.append(this.#t)}update(e){if(this.#e.textContent=this.label,e.has("themes")||e.has("otherLabel")){let t=Array.isArray(this.themes)?this.themes:[];this.#n=[],this.#t.replaceChildren(this.#e,...mA(t,this.otherLabel).map(([i,n])=>p("div",{class:"group"},i?p("h3",{class:"group-name",part:"group"},i):null,...n.map((r)=>this.#a(r)))))}for(let{input:t,id:i}of this.#n)t.checked=i===this.theme;if(e.has("themes")||e.has("mode"))this.refresh()}}gu.define("gw-theme-gallery");var ly="M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z",Aa={auto:"M7.5,2C5.71,3.15 4.5,5.18 4.5,7.5C4.5,9.82 5.71,11.85 7.53,13C4.46,13 2,10.54 2,7.5A5.5,5.5 0 0,1 7.5,2M19.07,3.5L20.5,4.93L4.93,20.5L3.5,19.07L19.07,3.5M12.89,5.93L11.41,5L9.97,6L10.39,4.3L9,3.24L10.75,3.12L11.33,1.47L12,3.1L13.73,3.13L12.38,4.26L12.89,5.93M9.59,9.54L8.43,8.81L7.31,9.59L7.65,8.27L6.56,7.44L7.92,7.35L8.37,6.06L8.88,7.33L10.24,7.36L9.19,8.23L9.59,9.54M19,13.5A5.5,5.5 0 0,1 13.5,19C12.28,19 11.15,18.6 10.24,17.93L17.93,10.24C18.6,11.15 19,12.28 19,13.5M14.6,20.08L17.37,18.93L17.13,22.28L14.6,20.08M18.93,17.38L20.08,14.61L22.28,17.15L18.93,17.38M20.08,12.42L18.94,9.64L22.28,9.88L20.08,12.42M9.63,18.93L12.4,20.08L9.87,22.27L9.63,18.93Z",light:"M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z",dark:"M2 12A10 10 0 0 0 15 21.54A10 10 0 0 1 15 2.46A10 10 0 0 0 2 12Z",darker:"M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z"},cy=[{value:"auto",label:"Auto",icon:Aa.auto},{value:"light",label:"Light",icon:Aa.light,scheme:"light"},{value:"dark",label:"Dark",icon:Aa.dark,scheme:"dark"},{value:"darker",label:"Darker",icon:Aa.darker,scheme:"dark"}],hy="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z";class mu extends F{static properties={mode:{reflect:!0},theme:{reflect:!0},themes:{type:"json"},gallery:{type:"boolean",reflect:!0},status:{},label:{},layout:{reflect:!0},modes:{},extraModes:{attribute:"extra-modes",type:"json"},accept:{},icon:{},scheme:{reflect:!0},noImport:{attribute:"no-import",type:"boolean",reflect:!0},noReset:{attribute:"no-reset",type:"boolean",reflect:!0},modeLabel:{attribute:"mode-label"},modeLabels:{attribute:"mode-labels",type:"json"},unavailableHint:{attribute:"unavailable-hint"},resetLabel:{attribute:"reset-label"},importLabel:{attribute:"import-label"},importFileLabel:{attribute:"import-file-label"},otherLabel:{attribute:"other-label"},searchLabel:{attribute:"search-label"},noMatchLabel:{attribute:"no-match-label"}};static styles=[_,O`
      :host {
        display: inline-block;
      }

      :host([gallery]) gw-popover {
        --gw-popover-width: var(--gw-theme-picker-gallery-width, 34rem);
      }

      .gallery {
        max-height: var(--gw-theme-picker-gallery-height, min(24rem, 50vh));
        overflow: auto;
        /* Room for the cards' focus rings */
        padding: var(--gw-space-1);
        margin: calc(var(--gw-space-1) * -1);
      }

      .controls {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-4);
        margin-block-start: var(--gw-space-2);
      }

      .status {
        margin: 0;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
      }

      /* One wrapping row: the controls, then Reset and Import. The host is
         the flex container, so a page can set its justify-content */
      :host([layout="inline"]) {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-4);
        align-items: center;
      }

      :host([layout="inline"]) .controls {
        flex-flow: row wrap;
        align-items: center;
        margin-block-start: 0;
      }

      /* The cards get a row of their own under the mode, Reset and Import */
      :host([layout="inline"][gallery]) .controls {
        display: contents;
      }

      :host([layout="inline"]) .gallery {
        flex: 1 0 100%;
        order: 1;
        max-height: none;
        overflow: visible;
      }

      :host([layout="inline"][gallery]) .status {
        flex: 1 0 100%;
        order: 2;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      /* Asks for the room to have all of it in place, but gives it up down
         to the button before a flex row's other items shrink. What it keeps
         in place packs to the end, by the button, and a page can set
         justify-content to pack it elsewhere */
      :host([layout="auto"]) {
        display: flex;
        flex: 0 1000 var(--gw-theme-picker-fit, auto);
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: flex-end;
        min-width: 2.5rem;
        contain: inline-size;
      }

      :host([layout="auto"]) > * {
        flex: none;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;constructor(){super();this.#e=p("gw-button",{variant:"neutral",appearance:"plain",icon:ly,labels:"hide",part:"button"});this.#t=p("gw-segmented",{part:"mode"});this.#i=p("gw-select",{part:"theme"});this.#n=p("gw-theme-gallery",{class:"gallery",part:"gallery"});this.#s=p("p",{class:"status",part:"status",role:"status"});this.#o=p("input",{type:"file",accept:".json,.toml,application/json",hidden:!0});this.#r=p("div",{class:"controls",part:"controls"},this.#i,this.#t,this.#n,this.#s);this.#l=p("gw-button",{variant:"neutral",appearance:"plain",part:"reset"});this.#a=p("gw-button",{appearance:"outlined",part:"import"});this.#c=p("gw-popover",{part:"popover"});this.#h=p("gw-menu-button",{appearance:"plain",icon:hy,labels:"hide",hidden:!0,part:"menu"});this.#d=p("div",{class:"actions",part:"actions"});this.#w={mode:!1,theme:!1};this.#y=0;this.#x=!1;this.#v=new ResizeObserver(()=>{this.#b()});this.mode="auto",this.theme="",this.themes=[],this.gallery=!1,this.status="",this.label="Theme",this.layout="auto",this.modes="auto light dark darker",this.extraModes=[],this.accept=".json,.toml,application/json",this.icon=ly,this.scheme="",this.noImport=!1,this.noReset=!1,this.modeLabel="Mode",this.modeLabels={},this.unavailableHint="{mode} isn't available: this theme is {scheme} only",this.resetLabel="Reset",this.importLabel="Import",this.importFileLabel="Import a theme file",this.otherLabel="Other",this.searchLabel="Search",this.noMatchLabel="No matches"}#u(){let e=String(this.modes).split(/\s+/),t=[...cy,...Array.isArray(this.extraModes)?this.extraModes:[]],i=e.flatMap((r)=>{let s=t.find((o)=>o.value===r);return s===void 0?[]:[s]}),n=this.modeLabels??{};return(i.length>0?i:cy).map((r)=>({...r,label:n[r.value]??r.label}))}#p(e){if(this.scheme==="")return!0;return this.#u().some((t)=>t.value===e&&t.scheme===this.scheme)}show(){if(this.layout==="inline")return;if(this.layout==="cycle"){let e=this.#u(),t=e.findIndex(({value:n})=>n===this.mode),i=e.map((n,r)=>e[(t+1+r)%e.length]).find((n)=>n!==void 0&&this.#p(n.value));if(i!==void 0&&i.value!==this.mode)this.mode=i.value,this.dispatchEvent(this.#k("mode",{mode:this.mode}));return}if(this.#c.show(this.#e),this.gallery)this.#n.refresh()}#f(e){let t=this.layout==="inline";if(this.#l.slot=t?"":"actions",this.#a.slot=t?"":"actions",t)this.#r.replaceChildren(this.#i,this.#t,this.#n,this.#s),this.#d.append(this.#l,this.#a),e.append(this.#r,this.#d),this.#e.remove(),this.#h.remove(),this.#c.remove();else{if(this.#r.parentNode!==this.#c)this.#c.append(this.#r,this.#l,this.#a);if(this.#e.parentNode!==e)e.prepend(this.#e,this.#h,this.#c);this.#d.remove()}this.#g(e)}#g(e){if(this.#x)return;let i=this.layout==="auto"&&this.#w.mode,n=i&&this.#w.theme;if(i&&this.#t.parentNode!==e)e.insertBefore(this.#t,this.#e);else if(!i&&this.#t.parentNode!==this.#r)this.#r.insertBefore(this.#t,this.#n);if(n&&this.#i.parentNode!==e)e.insertBefore(this.#i,this.#t);else if(!n&&this.#i.parentNode!==this.#r)this.#r.prepend(this.#i);this.#t.labels=i?"hide":"show",this.#i.inlineLabel=n,this.#i.labelHidden=this.layout!=="inline"&&!n;let r=n||i&&this.#i.hidden&&!this.gallery,s=r&&!this.status;if(this.#e.icon=this.layout==="cycle"?this.#e.icon:r?hy:this.icon,s&&this.#h.hidden)this.#c.close();this.#e.hidden=s,this.#h.hidden=!s||this.#m()}#m(){return this.noReset&&this.noImport&&!this.gallery}async#b(){let e=this.shadowRoot;if(this.layout!=="auto"||e===null||!this.isConnected)return;let t=++this.#y,i=!this.#i.hidden;if(this.#x=!0,this.#t.parentNode!==e)this.#t.labels="hide",e.insertBefore(this.#t,this.#e);if(i&&this.#i.parentNode!==e)this.#i.inlineLabel=!0,this.#i.labelHidden=!1,e.insertBefore(this.#i,this.#t);if(await Promise.all([this.#t.updateComplete,this.#i.updateComplete]),t!==this.#y)return;if(this.#x=!1,this.layout!=="auto"){this.#g(e);return}let n=Number.parseFloat(getComputedStyle(this).columnGap)||0,r=Math.max(this.#e.getBoundingClientRect().width,this.#h.getBoundingClientRect().width),s=this.#t.getBoundingClientRect().width+n,o=i?this.#i.getBoundingClientRect().width+n:0,a=this.#m()?0:r;this.style.setProperty("--gw-theme-picker-fit",`${Math.ceil(a+s+o)}px`);let l=this.getBoundingClientRect().width+0.5;this.#w={mode:l>=(i?r:a)+s,theme:i&&l>=a+s+o},this.#g(e)}#w;#y;#x;#v;connectedCallback(){super.connectedCallback(),this.#v.observe(this),document.fonts.ready.then(()=>this.#b())}disconnectedCallback(){super.disconnectedCallback(),this.#v.disconnect()}#k(e,t){return new CustomEvent(e,{detail:t,bubbles:!0,composed:!0})}create(e){this.#e.addEventListener("click",()=>{this.show()});for(let t of["input","change"])this.#r.addEventListener(t,(i)=>{if(i.target!==this.#r)i.stopPropagation()});this.#t.addEventListener("change",(t)=>{t.stopPropagation(),this.mode=this.#t.value,this.dispatchEvent(this.#k("mode",{mode:this.mode}))}),this.#i.addEventListener("change",(t)=>{t.stopPropagation(),this.theme=this.#i.value,this.dispatchEvent(this.#k("theme",{id:this.theme}))}),this.#n.addEventListener("theme",(t)=>{t.stopPropagation(),this.theme=this.#n.theme,this.dispatchEvent(this.#k("theme",{id:this.theme}))}),this.#a.addEventListener("click",()=>{this.#o.click()}),this.#l.addEventListener("click",()=>{this.dispatchEvent(new Event("reset",{bubbles:!0,composed:!0}))}),this.#h.addEventListener("select",(t)=>{if(t.stopPropagation(),t instanceof CustomEvent&&t.detail.value==="import")this.#o.click();else this.dispatchEvent(new Event("reset",{bubbles:!0,composed:!0}))}),this.#o.addEventListener("change",async()=>{let t=this.#o.files?.[0];if(this.#o.value="",t===void 0)return;let i=await t.text();this.dispatchEvent(this.#k("import",{text:i,name:t.name}))}),e.append(this.#o),this.#f(e)}update(e){let t=this.shadowRoot;if(e.has("layout")&&t!==null)this.#f(t);let i=this.#u(),n=i.find(({value:r})=>r===this.mode);if(this.layout==="cycle"){let r=`${this.label}: ${n?.label??this.mode}`;this.#e.label=r,this.#e.textContent=r,this.#e.icon=n===void 0||n.value==="auto"?this.icon:n.icon}else this.#e.label=this.label,this.#e.textContent=this.label;if(this.#c.heading=this.label,this.#c.fit=!this.gallery,this.#h.label=this.label,this.#i.label=this.label,this.#t.label=this.modeLabel,this.#t.options=i.map(({value:r,label:s,icon:o})=>this.#p(r)?{value:r,label:s,icon:o}:{value:r,label:s,icon:o,disabled:!0,hint:this.unavailableHint.replaceAll("{mode}",s).replaceAll("{scheme}",this.scheme)}),this.#t.value=this.mode,this.#i.options=Array.isArray(this.themes)?this.themes:[],this.#i.value=this.theme,this.#i.searchLabel=this.searchLabel,this.#i.noMatchLabel=this.noMatchLabel,this.#i.hidden=this.gallery||this.#i.options.length<2,this.#n.hidden=!this.gallery,this.#n.otherLabel=this.otherLabel,this.#n.themes=Array.isArray(this.themes)?this.themes:[],this.#n.theme=this.theme,this.#n.mode=this.mode==="auto"?"":this.mode,this.#s.textContent=this.status,this.#s.hidden=!this.status,this.#a.hidden=this.noImport,this.#l.hidden=this.noReset,this.#l.textContent=this.resetLabel,this.#a.textContent=this.importLabel,this.#o.accept=this.accept,["noImport","noReset","resetLabel","importFileLabel"].some((r)=>e.has(r)))this.#h.setAttribute("items",JSON.stringify([...this.noReset?[]:[{value:"reset",label:this.resetLabel}],...this.noImport?[]:[{value:"import",label:this.importFileLabel}]]));if(t===null)return;if(this.#g(t),["layout","modes","modeLabels","scheme","theme","themes","gallery","noImport","noReset"].some((r)=>e.has(r)))this.#b()}}mu.define("gw-theme-picker");class wu extends F{static properties={duration:{type:"number"}};static styles=[_,O`
      :host {
        position: fixed;
        inset: auto var(--gw-space-4) var(--gw-space-4) auto;
        width: min(
          var(--gw-toaster-width, 22rem),
          calc(100vw - 2 * var(--gw-space-4))
        );
        padding: 0;
        margin: 0;
        overflow: visible;
        color: inherit;
        pointer-events: none;
        user-select: none;
        background: none;
        border: 0;
      }

      :host(:dir(rtl)) {
        inset: auto auto var(--gw-space-4) var(--gw-space-4);
      }

      :host(:not(:popover-open)) {
        display: none;
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        align-items: flex-end;
      }

      .toast {
        max-width: 100%;
        padding: var(--gw-space-2) var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-overlay);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-inline-start: calc(var(--gw-border-width) * 4) solid
          var(--gw-toast-tone);
        border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
        box-shadow: var(--gw-shadow-m);
      }
    `];#e;constructor(){super();this.#e=p("div",{class:"list",role:"status","aria-live":"polite"});this.#t=()=>{if(this.#e.childElementCount>0)this.#i()};this.duration=5000}connectedCallback(){this.setAttribute("popover","manual"),super.connectedCallback(),document.addEventListener("gw-dialog-open",this.#t),this.#i()}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("gw-dialog-open",this.#t)}#t;create(e){e.append(this.#e)}show(e,t="neutral"){let i=p("div",{class:"toast",part:"toast"},e);i.style.setProperty("--gw-toast-tone",t==="neutral"?"var(--gw-color-border-loud)":`var(--gw-color-${t})`),this.#i();let n=Lt(this.#e,{key:(o)=>o===i?void 0:o});this.#e.append(i),n();let r=ht(),s=wt(this,"--gw-motion-slow",350);i.animate([{opacity:0,translate:"0 0.5rem"},{opacity:1,translate:"0 0"}],{duration:r?0:s,easing:Ct}),setTimeout(()=>{let o=i.animate([{opacity:1},{opacity:0}],{duration:r?0:s,easing:Ct,fill:"forwards"}),a=()=>{let l=Lt(this.#e);i.remove(),l()};o.addEventListener("finish",a),o.addEventListener("cancel",a)},this.duration)}#i(){if(!this.isConnected)return;if(this.matches(":popover-open"))this.hidePopover();this.showPopover()}}wu.define("gw-toaster");var bu={off:"M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z",low:"M5,9V15H9L14,20V4L9,9M18.5,12C18.5,10.23 17.5,8.71 16,7.97V16C17.5,15.29 18.5,13.76 18.5,12Z",high:"M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z"},wA=["inline","expand","popover","mute"],bA=(e)=>wA.includes(e),vu,dy=()=>{if(vu===void 0){let e=document.createElement("audio");e.volume=0.5,vu=e.volume===0.5}return vu};class yu extends F{static properties={value:{type:"number"},muted:{type:"boolean",reflect:!0},step:{type:"number"},disabled:{type:"boolean",reflect:!0},label:{},mode:{reflect:!0},size:{reflect:!0},muteLabel:{attribute:"mute-label"},unmuteLabel:{attribute:"unmute-label"},muteKey:{attribute:"mute-key"},closeLabel:{attribute:"close-label"}};static styles=[_,Pe("volume"),O`
      :host {
        --_gw-volume-panel: calc(
          var(--gw-volume-slider-width, 6rem) + 2 *
            var(--gw-volume-gap, var(--gw-space-2))
        );

        display: inline-flex;
        align-items: center;
        min-inline-size: calc(
          2.5rem * var(--gw-volume-scale, 1) * var(--gw-control-scale, 1)
        );
        max-inline-size: 100%;
        vertical-align: middle;
      }

      .button,
      .popover-mute {
        --gw-button-scale: var(--gw-volume-scale, 1);

        flex: none;
      }

      /* The slider beside the button, which gives up its width first when
         the room runs out. Its max is the width inline, which inlineWidth
         reads */
      .panel {
        display: flex;
        flex: 0 1 auto;
        align-items: center;
        min-inline-size: 0;
        inline-size: var(--_gw-volume-panel);
        max-inline-size: var(--_gw-volume-panel);
      }

      .slider {
        flex: 1;
        min-inline-size: 0;
        margin-inline: var(--gw-volume-gap, var(--gw-space-2));
      }

      /* Slides out beside the button on hover or focus, clipped at its
         side while it travels but not above, where the value shows while
         it's held */
      :host(:state(expand)) .panel {
        flex: none;
        inline-size: 0;
        clip-path: inset(-4rem 0);
        opacity: 0;
        transition:
          inline-size var(--gw-motion-normal) var(--gw-motion-easing),
          opacity var(--gw-motion-fast) var(--gw-motion-easing);
      }

      :host(:state(expand):is(:hover, :focus-within)) .panel {
        inline-size: var(--_gw-volume-panel);
        opacity: 1;
      }

      :host(:state(expand)) .slider {
        flex: none;
        inline-size: var(--gw-volume-slider-width, 6rem);
      }

      :host(:is(:state(popover), :state(mute))) .panel {
        display: none;
      }

      .popover {
        --gw-popover-width: var(--gw-volume-popover-width, 16rem);
      }

      .popover-row {
        display: flex;
        align-items: center;
      }
    `];#e;#t;#i;#n;#s;#o;#r;#l;#a;#c;#h;#d;#u;#p;constructor(){super();this.#e=this.attachInternals();this.#t=p("gw-button",{class:"button",part:"button",variant:"neutral",appearance:"plain",labels:"hide"});this.#i=p("gw-range",{class:"slider",part:"slider","label-hidden":"",unit:"%"});this.#n=p("div",{class:"panel",part:"panel"},this.#i);this.#s=p("gw-button",{class:"popover-mute",part:"popover-mute",variant:"neutral",appearance:"plain",labels:"hide"});this.#o=p("div",{class:"popover-row"},this.#s);this.#r=p("gw-popover",{class:"popover",part:"popover",live:""},this.#o);this.#l=new ResizeObserver(()=>{this.#v()});this.#a=matchMedia("(hover: hover) and (pointer: fine)");this.#c="inline";this.#h=50;this.#d=!1;this.#u=0;this.#b=()=>{let e=this.#i.value;if(this.muted&&e>0)this.#g(!1);if(!this.muted)this.value=e};this.#w=(e)=>{e.stopPropagation(),this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))};this.#x=(e)=>{e.stopPropagation(),this.#d=!1,this.#i.querySelector("input")?.removeAttribute("autofocus"),this.#v()};this.#v=()=>{if(this.#u!==0)return;this.#u=requestAnimationFrame(()=>{this.#u=0,this.#C()})};this.value=100,this.muted=!1,this.step=5,this.disabled=!1,this.label="Volume",this.mode="auto",this.size="medium",this.muteLabel="Mute",this.unmuteLabel="Unmute",this.muteKey="",this.closeLabel="Close",this.#e.role="group"}get currentMode(){return this.#c}get inlineWidth(){let e=Number.parseFloat(getComputedStyle(this.#n).maxInlineSize);return this.#t.getBoundingClientRect().width+(Number.isFinite(e)?e:0)}get minInlineWidth(){return this.#t.getBoundingClientRect().width}connectedCallback(){super.connectedCallback(),this.#a.addEventListener("change",this.#v),this.#l.observe(this);let e=this.#f();if(e!==null)this.#l.observe(e)}disconnectedCallback(){this.#a.removeEventListener("change",this.#v),this.#l.disconnect(),cancelAnimationFrame(this.#u),this.#u=0,super.disconnectedCallback()}#f(){let e=this.getRootNode();return this.parentElement??(e instanceof ShadowRoot?e.host:null)}#g(e){if(this.muted===e)return;this.muted=e,this.dispatchEvent(new CustomEvent("mute",{bubbles:!0,composed:!0,detail:{muted:e}}))}#m(){if(!this.muted&&this.value>0){this.#g(!0);return}let e=this.value<=0;if(e)this.value=this.#h;if(this.#g(!1),e)this.dispatchEvent(new Event("input",{bubbles:!0,composed:!0})),this.dispatchEvent(new Event("change",{bubbles:!0,composed:!0}))}#b;#w;#y(){this.#i.querySelector("input")?.setAttribute("autofocus",""),this.#d=!0,this.#r.show(this.#t)}#x;#v;#k(){if(this.mode!=="auto")return bA(this.mode)?this.mode:"inline";if(!dy())return"mute";return this.#p===void 0?"inline":this.#c}#C(){if(this.mode!=="auto"||this.#d||!this.isConnected)return;if(!dy()){this.#S("mute");return}let e=this.#a.matches?"expand":"popover",t=this.#f()?.getBoundingClientRect().width??0,i=this.inlineWidth;if(this.#c==="inline"){let s=this.getBoundingClientRect().width;if(s>=i-0.5)return;this.#p={container:t,room:s},this.#S(e);return}let n=this.#p,r=n===void 0||t-n.container>=i-n.room-0.5;this.#S(r?"inline":e)}#S(e){if(e!=="popover"&&this.#d)this.#r.close();let t=e==="popover"?this.#o:this.#n;if(this.#i.parentElement!==t)t.append(this.#i);if(e===this.#c&&this.#e.states.has(e))return;this.#e.states.delete(this.#c),this.#e.states.add(e),this.#c=e,this.requestUpdate("currentMode")}create(e){this.#t.addEventListener("click",()=>{if(this.#c==="popover")this.#y();else this.#m()}),this.#s.addEventListener("click",()=>{this.#m()}),this.#i.addEventListener("input",this.#b),this.#i.addEventListener("change",this.#w),this.#r.addEventListener("close",this.#x),e.append(this.#t,this.#n,this.#r)}update(e){if(e.has("mode"))this.#p=void 0,this.#S(this.#k()),this.#v();if(this.value>0)this.#h=this.value;let t=this.muted||this.value<=0,i=this.muteKey?` (${this.muteKey})`:"",n=`${t?this.unmuteLabel:this.muteLabel}${i}`,r=t?bu.off:this.value<50?bu.low:bu.high;this.#e.ariaLabel=this.label||null;let s=[[this.#t,this.#c==="popover"?this.label:n],[this.#s,n]];for(let[a,l]of s)if(a.icon=r,a.disabled=this.disabled,a.textContent!==l)a.textContent=l;let o=this.#i;if(o.label=this.label,o.step=this.step,o.value=this.muted?0:this.value,o.disabled=this.disabled,this.#r.heading=this.label,this.#r.closeLabel=this.closeLabel,this.disabled&&this.#d)this.#r.close()}}yu.define("gw-volume");
