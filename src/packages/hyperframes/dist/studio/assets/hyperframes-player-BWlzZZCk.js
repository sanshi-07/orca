const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/runtimeScriptFromStudio-CEI9AADm.js","assets/index-OVAc-ZMM.js","assets/index-BpI2R8xc.css"])))=>i.map(i=>d[i]);
var ht=Object.defineProperty;var ut=(s,i,e)=>i in s?ht(s,i,{enumerable:!0,configurable:!0,writable:!0,value:e}):s[i]=e;var d=(s,i,e)=>ut(s,typeof i!="symbol"?i+"":i,e);import{S as ct,r as pt,a as ft,P as mt,b as _t,i as gt,c as yt,d as vt,e as bt,m as tt,s as wt,f as S,p as At,g as Me,h as Ie,j as St,k as Et,l as Rt,n as Tt,o as Ct,R as Lt,_ as kt,q as Pt,t as Dt,u as Mt,v as It,w as Oe,F as xe}from"./index-OVAc-ZMM.js";function Ot(s){return s.hasRuntime||s.runtimeInjected?!1:!!(s.hasNestedCompositions||s.hasTimelines&&s.attempts>=5)}function $(s){return typeof s=="object"&&s!==null}function xt(s){return $(s)&&typeof s.getDuration=="function"}function Ft(s){return $(s)&&typeof s.duration=="function"&&typeof s.time=="function"&&typeof s.seek=="function"&&typeof s.play=="function"&&typeof s.pause=="function"}function Nt(s){if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(s))throw new Error(`Invalid HyperFrames runtime version: ${s}`);return`https://cdn.jsdelivr.net/npm/@hyperframes/core@${s}/dist/hyperframe.runtime.iife.js`}const z=typeof __HYPERFRAMES_RUNTIME_CDN_URL__=="string"?__HYPERFRAMES_RUNTIME_CDN_URL__:Nt("0.0.0-dev"),Ut="A player can't add the HyperFrames runtime to a composition from another site: include the runtime script in it.";function Fe(s,i=!1){const e=`Composition timeline not found after ${s/1e3}s`;return i?`${e}. ${Ut}`:e}function Ne(s){if(s===null)return null;const i=Number.parseInt(s,10);return Number.isFinite(i)&&i>0?i:null}const Ht=200,Vt=1e3;function re(s=navigator){var e;const i=((e=s.userAgentData)==null?void 0:e.platform)||s.userAgent;return/Android|CrOS|Chrome OS/i.test(i)?12e4:/Win/.test(i)?9e4:/Linux|X11/i.test(i)?3e4:12e4}const Bt=1e3;function Ue(s){if(!Array.isArray(s))return null;const i=s.find(e=>typeof e=="string"&&e.trim()!==""&&e!=="[object Event]");return i===void 0?null:i.slice(0,Bt)}class Wt{constructor(i,e){d(this,"_interval",null);d(this,"_runtimeInjected",!1);d(this,"_runtimeScript",null);d(this,"_failure",null);d(this,"_startedAt",performance.now());d(this,"_limitMs",re());d(this,"_navigationPending",!1);d(this,"_timedFromNavigation",!1);d(this,"_preparationTimer",null);d(this,"_limitReportedBeforeLoad",!1);d(this,"_preparedDocumentUnwritten",!1);d(this,"_frameError",null);this._iframe=i,this._callbacks=e}get failed(){return this._failure===null||this._failure.deadline?!1:this._failure.document===this._iframe.contentDocument}elapsedMs(){return this._timedFromNavigation?performance.now()-this._startedAt:null}markNavigation(){this._startedAt=performance.now(),this._limitMs=re(),this._navigationPending=!0,this._timedFromNavigation=!0,this._frameError=null,this._endPreparation()}reportFrameError(i){this._frameError!==null||!this._navigationPending&&this._interval===null||(this._frameError=Ue([i]),this._frameError!==null&&this._interval!==null&&this._settle({kind:"error",message:this._frameError}))}markPreparation(){this.markNavigation(),this._preparedDocumentUnwritten=!0,this._preparationTimer=setTimeout(()=>this._reportLimitBeforeLoad(),this._limitMs)}frameWritten(){this._preparedDocumentUnwritten=!1}endNavigation(){this._navigationPending=!1,this._endPreparation()}_endPreparation(){this._preparationTimer!==null&&clearTimeout(this._preparationTimer),this._preparationTimer=null,this._limitReportedBeforeLoad=!1,this._preparedDocumentUnwritten=!1}_reportLimitBeforeLoad(){var i,e,t,r;this._preparationTimer=null,!(!this._navigationPending||(e=(i=this._callbacks).hostOwnsDeadline)!=null&&e.call(i))&&(this._limitReportedBeforeLoad=!0,this._callbacks.onError(Fe(this._limitMs,((r=(t=this._callbacks).runtimeOutOfReach)==null?void 0:r.call(t))===!0)))}get limitMs(){return this._limitMs}get runtimeInjected(){return this._runtimeInjected}start(){if(this.stop(),this._failure=null,this._runtimeInjected=!1,this._preparedDocumentUnwritten)return;this._navigationPending||(this._startedAt=performance.now(),this._limitMs=re(),this._timedFromNavigation=!1),this._navigationPending=!1;let i=0,e=this._limitReportedBeforeLoad;this._endPreparation();const t=()=>{var n,o;i++;const r=this._readOutcomeAcrossOrigins(i);if(r)return this._settle(r);e||performance.now()-this._startedAt<this._limitMs||(e=!0,(o=(n=this._callbacks).hostOwnsDeadline)!=null&&o.call(n)||this._failAtLimit(t))};this._interval=setInterval(t,Ht)}_readOutcomeAcrossOrigins(i){if(this._frameError!==null)return{kind:"error",message:this._frameError};try{return this._poll(i)}catch(e){return e instanceof DOMException&&e.name==="SecurityError"?null:{kind:"error",message:e instanceof Error?e.message:String(e)}}}_settle(i){if(this.stop(),this._frameError=null,i.kind==="ready"){this._callbacks.onReady(i.result);return}this._failure={document:this._iframe.contentDocument,deadline:!1},this._callbacks.onError(i.message)}_failAtLimit(i){var e,t;this._interval&&clearInterval(this._interval),this._interval=setInterval(i,Vt),this._failure={document:this._iframe.contentDocument,deadline:!0},this._callbacks.onError(Fe(this._limitMs,((t=(e=this._callbacks).runtimeOutOfReach)==null?void 0:t.call(e))===!0))}_poll(i){const e=this._iframe.contentWindow;if(!e)return null;const t=Ue(Reflect.get(e,ct));if(t!==null)return{kind:"error",message:t};const r=this._iframe.contentDocument,n=Reflect.get(e,"__timelines"),o=this.hasRuntimeBridge(e);if(Ot({hasRuntime:o,hasTimelines:$(n)&&Object.keys(n).length>0,hasNestedCompositions:!!(r!=null&&r.querySelector("[data-composition-src]")),runtimeInjected:this._runtimeInjected,attempts:i}))return this._injectRuntime(),null;if(this._runtimeInjected&&!o)return null;const a=this._resolveReadyResult(e,r);return a?{kind:"ready",result:a}:null}_resolveReadyResult(i,e){var n;const t=this._resolvePlaybackDurationAdapter(i)??{kind:"document",getDuration:()=>0};let r=t.getDuration();if(!Number.isFinite(r)||r<=0){if(t.kind==="direct-timeline")return null;r=e?((n=pt(e))==null?void 0:n.durationSeconds)??0:0}return r<=0?null:{duration:r,adapter:{...t,getDuration:()=>r},compositionSize:ft(e)}}latchUntilNextLoad(){this._failure&&(this._failure.deadline=!1)}stop(){this._runtimeScript&&(this._runtimeScript.onerror=null,this._runtimeScript=null),this.failed||(this._failure=null),this._interval!==null&&(clearInterval(this._interval),this._interval=null)}resolveDirectTimelineAdapter(){try{const i=this._iframe.contentWindow;return i?this._resolveDirectTimelineAdapterFromWindow(i):null}catch{return null}}resolveDirectTimelineAdapterFromWindow(i){return this._resolveDirectTimelineAdapterFromWindow(i)}hasRuntimeBridge(i){return $(Reflect.get(i,"__player"))}_injectRuntime(){var i,e,t,r;this._runtimeInjected=!0;try{const n=this._iframe.contentDocument;if(!n)return;const o=n.createElement("script");o.src=((e=(i=this._callbacks).resolveRuntimeUrl)==null?void 0:e.call(i))??z,this._runtimeScript=o,o.onerror=()=>{this._runtimeScript!==o||this._iframe.contentDocument!==n||(this.stop(),this._failure={document:n,deadline:!1},this._callbacks.onError("HyperFrames runtime failed to load from "+o.src))},(n.head||n.documentElement).appendChild(o),(r=(t=this._callbacks).onRuntimeInjected)==null||r.call(t)}catch{}}_resolveDirectTimelineAdapterFromWindow(i){var a,u;if(this.hasRuntimeBridge(i))return null;const e=Reflect.get(i,"__timelines");if(!$(e))return null;const t=Object.keys(e);if(t.length===0)return null;const r=(u=(a=this._iframe.contentDocument)==null?void 0:a.querySelector("[data-composition-id]"))==null?void 0:u.getAttribute("data-composition-id"),n=r&&r in e?r:t[t.length-1],o=e[n];return Ft(o)?o:null}_resolvePlaybackDurationAdapter(i){const e=Reflect.get(i,"__player");if(xt(e))return{kind:"runtime",getDuration:()=>e.getDuration()};const t=this._resolveDirectTimelineAdapterFromWindow(i);return t?{kind:"direct-timeline",timeline:t,getDuration:()=>t.duration()}:null}}const $t=`
  :host {
    display: block;
    position: relative;
    overflow: hidden;
    background: #000;
    contain: layout style;
  }

  /* The only in-flow child: with no height set, the player takes the composition's shape. */
  .hfp-sizer {
    aspect-ratio: 16 / 9;
  }

  .hfp-container {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }


  .hfp-iframe {
    position: absolute;
    top: 50%;
    left: 50%;
    border: none;
    pointer-events: none;
  }

  /* Opt-in: an interactive composition (e.g. a live slideshow/app with playable
     media or controls): let pointer events reach the iframe content. */
  :host([interactive]) .hfp-container,
  :host([interactive]) .hfp-iframe {
    pointer-events: auto;
  }

  .hfp-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
  }

  .hfp-poster {
    position: absolute;
    inset: 0;
    object-fit: contain;
    z-index: 1;
    pointer-events: none;
  }

  .hfp-shader-loader {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    background: #030504;
    color: #f4f7fb;
    cursor: default;
    user-select: none;
    -webkit-user-select: none;
    transition: opacity 420ms ease-out, visibility 420ms ease-out;
  }

  .hfp-shader-loader.hfp-visible,
  .hfp-shader-loader.hfp-hiding {
    visibility: visible;
  }

  .hfp-shader-loader.hfp-visible {
    opacity: 1;
    pointer-events: auto;
  }

  .hfp-shader-loader.hfp-hiding {
    opacity: 0;
    pointer-events: none;
  }

  .hfp-shader-loader-panel {
    display: grid;
    grid-template-rows: 86px 40px 26px 12px 44px;
    justify-items: center;
    align-items: center;
    gap: 8px;
    width: min(620px, 82%);
    text-align: center;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .hfp-shader-loader-mark {
    width: 86px;
    height: 86px;
    display: grid;
    place-items: center;
    overflow: visible;
  }

  .hfp-shader-loader-mark svg {
    display: block;
    overflow: visible;
    filter: drop-shadow(0 0 5px rgba(79, 219, 94, 0.16));
    pointer-events: none;
  }

  .hfp-shader-loader-title {
    width: 100%;
    height: 40px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 26px;
    line-height: 40px;
    font-weight: 700;
    letter-spacing: 0;
  }

  .hfp-shader-loader-title-text {
    color: transparent;
    background: linear-gradient(
      90deg,
      rgba(244, 247, 251, 0.84) 0%,
      #ffffff 42%,
      #80efe4 52%,
      #ffffff 62%,
      rgba(244, 247, 251, 0.84) 100%
    );
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    animation: hfp-shader-loader-sheen 1.9s linear infinite;
  }

  .hfp-shader-loader:not(.hfp-visible):not(.hfp-hiding) .hfp-shader-loader-title-text {
    animation-play-state: paused;
  }

  .hfp-shader-loader-detail {
    width: 100%;
    height: 26px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: rgba(244, 247, 251, 0.62);
    font-size: 15px;
    line-height: 26px;
    font-weight: 500;
  }

  .hfp-shader-loader-track {
    width: min(360px, 100%);
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
  }

  .hfp-shader-loader-fill {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #06e3fa, #4fdb5e);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform 160ms ease;
  }

  .hfp-shader-loader-progress {
    width: min(420px, 100%);
    height: 44px;
    display: grid;
    grid-template-rows: repeat(2, 22px);
    color: rgba(244, 247, 251, 0.48);
    font: 600 13px/22px "IBM Plex Mono", "SF Mono", "Fira Code", "Courier New", monospace;
    font-variant-numeric: tabular-nums;
  }

  .hfp-shader-loader-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 74px;
    align-items: center;
    column-gap: 20px;
    width: 100%;
    white-space: nowrap;
  }

  .hfp-shader-loader-label {
    min-width: 0;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
  }

  .hfp-shader-loader-value {
    text-align: right;
  }

  /* Loading assets and Buffering: the frame softly blurred, the mark alone over it with a light
     passing over. filter, transform and opacity only, no backdrop-filter, which drops frames on
     Safari; the frame is still while it waits, so the blur is painted once. */
  .hfp-iframe,
  .hfp-poster {
    transition: filter 400ms ease-out;
  }

  :host([assets-loading]:not([assets-loading-ui="none"])) .hfp-iframe,
  :host([assets-loading]:not([assets-loading-ui="none"])) .hfp-poster,
  :host([buffering]:not([assets-loading-ui="none"])) .hfp-iframe,
  :host([buffering]:not([assets-loading-ui="none"])) .hfp-poster {
    filter: blur(6px) saturate(0.85);
    transition-duration: 180ms;
  }

  .hfp-shader-loader.hfp-assets {
    background: transparent;
  }

  .hfp-shader-loader.hfp-assets .hfp-shader-loader-panel {
    grid-template-rows: auto;
    width: auto;
  }

  .hfp-shader-loader.hfp-assets .hfp-shader-loader-title,
  .hfp-shader-loader.hfp-assets .hfp-shader-loader-detail,
  .hfp-shader-loader.hfp-assets .hfp-shader-loader-track,
  .hfp-shader-loader.hfp-assets .hfp-shader-loader-progress {
    display: none;
  }

  .hfp-shader-loader-mark {
    position: relative;
  }

  .hfp-shader-loader-sheen {
    display: none;
    position: absolute;
    inset: 0;
    overflow: hidden;
    mask-size: contain;
    mask-repeat: no-repeat;
    mask-position: center;
    -webkit-mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-position: center;
  }

  .hfp-shader-loader.hfp-assets .hfp-shader-loader-sheen {
    display: block;
  }

  .hfp-shader-loader-sheen::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 -60%;
    width: 60%;
    background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.85), transparent);
    animation: hfp-shader-loader-sweep 1700ms cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }

  .hfp-shader-loader:not(.hfp-visible):not(.hfp-hiding) .hfp-shader-loader-sheen::before {
    animation-play-state: paused;
  }

  @keyframes hfp-shader-loader-sweep {
    0% {
      transform: translateX(0);
    }
    55%,
    100% {
      transform: translateX(280%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hfp-iframe,
    .hfp-poster {
      transition: none;
    }

    .hfp-shader-loader-sheen::before {
      animation: none;
    }
  }

  @keyframes hfp-shader-loader-sheen {
    from {
      background-position: 140% 0;
    }
    to {
      background-position: -140% 0;
    }
  }

  /* ── Theming via CSS custom properties ──
   *
   * Override from outside the shadow DOM:
   *   hyperframes-player {
   *     --hfp-controls-bg: linear-gradient(transparent, rgba(0,0,0,0.9));
   *     --hfp-accent: #ff6b6b;
   *     --hfp-font: "Inter", sans-serif;
   *   }
   */

  .hfp-controls {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    gap: var(--hfp-controls-gap, 12px);
    padding: var(--hfp-controls-padding, 8px 16px);
    background: var(--hfp-controls-bg, linear-gradient(transparent, rgba(0, 0, 0, 0.7)));
    color: var(--hfp-color, #fff);
    font-family: var(--hfp-font, system-ui, -apple-system, sans-serif);
    font-size: var(--hfp-font-size, 13px);
    z-index: 10;
    pointer-events: auto;
    opacity: 1;
    transition: opacity 0.3s ease;
    user-select: none;
  }

  .hfp-controls.hfp-hidden {
    opacity: 0;
    pointer-events: none;
  }

  .hfp-play-btn {
    position: relative;
    background: none;
    border: none;
    color: var(--hfp-color, #fff);
    cursor: pointer;
    padding: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    z-index: 10;
  }

  .hfp-play-btn:hover {
    opacity: 0.8;
  }

  /* Stacked play/pause glyphs that crossfade-morph on toggle (rotate + scale). */
  .hfp-play-btn .hfp-ico {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      opacity 200ms ease,
      transform 220ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  .hfp-play-btn .hfp-ico-play {
    opacity: 1;
    transform: rotate(0) scale(1);
  }
  .hfp-play-btn .hfp-ico-pause {
    opacity: 0;
    transform: rotate(-90deg) scale(0.4);
  }
  .hfp-play-btn.hfp-playing .hfp-ico-play {
    opacity: 0;
    transform: rotate(90deg) scale(0.4);
  }
  .hfp-play-btn.hfp-playing .hfp-ico-pause {
    opacity: 1;
    transform: rotate(0) scale(1);
  }
  @media (prefers-reduced-motion: reduce) {
    .hfp-play-btn .hfp-ico {
      transition-duration: 0ms;
      transform: none;
    }
  }

  .hfp-play-btn svg,
  .hfp-play-btn svg * {
    pointer-events: none;
  }

  .hfp-scrubber {
    flex: 1;
    min-width: 0;
    height: var(--hfp-scrubber-height, 4px);
    background: var(--hfp-scrubber-bg, rgba(255, 255, 255, 0.3));
    border-radius: var(--hfp-scrubber-radius, 2px);
    cursor: pointer;
    position: relative;
    overflow: hidden;
  }

  .hfp-scrubber:hover {
    height: var(--hfp-scrubber-height-hover, 6px);
  }

  .hfp-progress {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    background: var(--hfp-accent, #fff);
    pointer-events: none;
  }

  .hfp-time {
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
    opacity: 0.9;
  }

  .hfp-speed-wrap {
    position: relative;
    flex-shrink: 0;
  }

  .hfp-speed-btn {
    background: var(--hfp-speed-btn-bg, rgba(255, 255, 255, 0.15));
    border: none;
    border-radius: var(--hfp-speed-btn-radius, 4px);
    color: var(--hfp-color, #fff);
    cursor: pointer;
    font-family: var(--hfp-font, system-ui, -apple-system, sans-serif);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    padding: 4px 8px;
    min-width: 40px;
    text-align: center;
    transition: background 0.15s ease;
  }

  .hfp-speed-btn:hover {
    background: var(--hfp-speed-btn-bg-hover, rgba(255, 255, 255, 0.3));
  }

  .hfp-speed-menu {
    position: absolute;
    bottom: calc(100% + 8px);
    right: 0;
    background: var(--hfp-menu-bg, rgba(20, 20, 20, 0.95));
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--hfp-menu-border, rgba(255, 255, 255, 0.1));
    border-radius: var(--hfp-menu-radius, 8px);
    padding: 4px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 80px;
    opacity: 0;
    visibility: hidden;
    transform: translateY(4px);
    transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s;
    box-shadow: var(--hfp-menu-shadow, 0 8px 24px rgba(0, 0, 0, 0.4));
  }

  .hfp-speed-menu.hfp-open {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }

  .hfp-speed-option {
    background: none;
    border: none;
    border-radius: 4px;
    color: var(--hfp-menu-color, rgba(255, 255, 255, 0.7));
    cursor: pointer;
    font-family: var(--hfp-font, system-ui, -apple-system, sans-serif);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    padding: 6px 12px;
    text-align: left;
    transition: background 0.1s ease, color 0.1s ease;
    white-space: nowrap;
  }

  .hfp-speed-option:hover {
    background: var(--hfp-menu-hover-bg, rgba(255, 255, 255, 0.1));
    color: var(--hfp-color, #fff);
  }

  .hfp-speed-option.hfp-active {
    color: var(--hfp-accent, #fff);
    font-weight: 600;
  }

  .hfp-volume-wrap {
    position: relative;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 0;
  }

  .hfp-mute-btn,
  .hfp-fullscreen-btn {
    background: none;
    border: none;
    color: var(--hfp-color, #fff);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
  }

  .hfp-mute-btn:hover,
  .hfp-fullscreen-btn:hover {
    opacity: 0.8;
  }

  .hfp-mute-btn svg,
  .hfp-mute-btn svg *,
  .hfp-fullscreen-btn svg,
  .hfp-fullscreen-btn svg * {
    pointer-events: none;
  }

  :host([disable-fullscreen]) .hfp-fullscreen-btn {
    display: none;
  }

  .hfp-volume-slider-wrap {
    width: 0;
    overflow: hidden;
    transition: width 0.2s ease;
    display: flex;
    align-items: center;
  }

  .hfp-volume-wrap:hover .hfp-volume-slider-wrap {
    width: 64px;
  }

  .hfp-volume-slider {
    width: 56px;
    height: var(--hfp-scrubber-height, 4px);
    background: var(--hfp-scrubber-bg, rgba(255, 255, 255, 0.3));
    border-radius: var(--hfp-scrubber-radius, 2px);
    cursor: pointer;
    position: relative;
    overflow: hidden;
    margin-left: 4px;
    margin-right: 4px;
  }

  .hfp-volume-fill {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    background: var(--hfp-accent, #fff);
    pointer-events: none;
  }
`,zt='<svg width="24" height="24" viewBox="46 21 54 56" fill="currentColor"><path d="M87.5129 57.5141L56.9696 73.5433C52.8371 75.7098 48.7046 73.2553 49.6688 69.2104L58.9483 30.1391C59.9125 26.0942 65.2097 23.6397 68.3154 25.8062L91.2447 41.8354C96.4668 45.4796 94.4631 53.8699 87.5129 57.5141Z"/></svg>',jt='<svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor"><rect x="3" y="2" width="4" height="14"/><rect x="11" y="2" width="4" height="14"/></svg>',Gt='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/><path d="M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',qt='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>',Xt='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" opacity="0.3"/><line x1="18" y1="7" x2="14" y2="17" stroke="currentColor" stroke-width="2"/></svg>',Yt='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',Kt='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>',Zt=[.25,.5,1,1.5,2,4];function U(s){return Number.isInteger(s)?`${s}x`:`${s}x`}function He(s){if(!Number.isFinite(s)||s<0)return"0:00";const i=Math.floor(s),e=Math.floor(i/60),t=i%60;return`${e}:${t.toString().padStart(2,"0")}`}function ne(s,i){const e=document.createElement("slot");return e.name=s,e.innerHTML=i,e}function Jt(s){if(!document.fullscreenEnabled)return null;const i=document.createElement("button");i.className="hfp-fullscreen-btn",i.type="button";const e=()=>{const t=s.matches(":fullscreen");i.innerHTML=t?Kt:Yt,i.setAttribute("aria-label",t?"Exit full screen":"Full screen")};return i.addEventListener("click",t=>{t.stopPropagation(),(s.matches(":fullscreen")?document.exitFullscreen():s.requestFullscreen()).catch(()=>{})}),document.addEventListener("fullscreenchange",e),e(),{button:i,destroy:()=>document.removeEventListener("fullscreenchange",e)}}function Qt(s,i,e={}){const t=e.speedPresets??Zt,r=document.createElement("div");r.className="hfp-controls",r.addEventListener("click",l=>{l.stopPropagation()});const n=document.createElement("button");n.className="hfp-play-btn",n.type="button",n.innerHTML=`<span class="hfp-ico hfp-ico-play"><slot name="play-icon">${zt}</slot></span><span class="hfp-ico hfp-ico-pause"><slot name="pause-icon">${jt}</slot></span>`,n.setAttribute("aria-label","Play");const o=document.createElement("div");o.className="hfp-scrubber";const a=document.createElement("div");a.className="hfp-progress",a.style.width="0%",o.appendChild(a);const u=document.createElement("span");u.className="hfp-time",u.textContent="0:00 / 0:00";const p=document.createElement("div");p.className="hfp-speed-wrap";const h=document.createElement("button");h.className="hfp-speed-btn",h.type="button",h.textContent="1x",h.setAttribute("aria-label","Playback speed: 1x");const y=document.createElement("div");y.className="hfp-speed-menu",y.setAttribute("role","menu");for(const l of t){const c=document.createElement("button");c.className="hfp-speed-option",c.type="button",c.setAttribute("role","menuitem"),c.dataset.speed=String(l),c.textContent=U(l),l===1&&c.classList.add("hfp-active"),y.appendChild(c)}p.appendChild(y),p.appendChild(h);const f=document.createElement("div");f.className="hfp-volume-wrap";const g=document.createElement("button");g.className="hfp-mute-btn",g.type="button",g.setAttribute("aria-label","Mute");const A={high:ne("volume-high-icon",Gt),low:ne("volume-low-icon",qt),muted:ne("volume-muted-icon",Xt)},v=(l,c)=>{const w=l?A.muted:c<.5?A.low:A.high;g.firstChild!==w&&g.replaceChildren(w)};v(!1,1);const _=document.createElement("div");_.className="hfp-volume-slider-wrap";const m=document.createElement("div");m.className="hfp-volume-slider",m.setAttribute("role","slider"),m.setAttribute("aria-label","Volume"),m.setAttribute("aria-valuemin","0"),m.setAttribute("aria-valuemax","100"),m.setAttribute("aria-valuenow","100"),m.tabIndex=0;const b=document.createElement("div");b.className="hfp-volume-fill",b.style.width="100%",m.appendChild(b),_.appendChild(m),f.appendChild(_),f.appendChild(g),e.audioLocked&&(f.style.display="none"),r.appendChild(n),r.appendChild(o),r.appendChild(u),r.appendChild(f),r.appendChild(p),s.appendChild(r);let R=!1,M=!1,C=1,L=null;t.indexOf(1),n.addEventListener("click",l=>{l.stopPropagation(),R?i.onPause():i.onPlay()}),g.addEventListener("click",l=>{l.stopPropagation(),i.onMuteToggle()});let k=!1;const G=l=>{const c=m.getBoundingClientRect(),w=Math.max(0,Math.min(1,(l-c.left)/c.width));C=w,b.style.width=`${w*100}%`,m.setAttribute("aria-valuenow",String(Math.round(w*100))),M&&w>0&&i.onMuteToggle(),v(M,w),i.onVolumeChange(w)};m.addEventListener("mousedown",l=>{l.stopPropagation(),k=!0,G(l.clientX)});const _e=l=>{k&&G(l.clientX)},ge=()=>{k=!1};document.addEventListener("mousemove",_e),document.addEventListener("mouseup",ge),m.addEventListener("touchstart",l=>{k=!0;const c=l.touches[0];c&&G(c.clientX)},{passive:!0});const ye=l=>{if(k){const c=l.touches[0];c&&G(c.clientX)}},ve=()=>{k=!1};document.addEventListener("touchmove",ye,{passive:!0}),document.addEventListener("touchend",ve);const be=.05;m.addEventListener("keydown",l=>{let c=C;if(l.key==="ArrowRight"||l.key==="ArrowUp")c=Math.min(1,C+be);else if(l.key==="ArrowLeft"||l.key==="ArrowDown")c=Math.max(0,C-be);else return;l.preventDefault(),l.stopPropagation(),C=c,b.style.width=`${c*100}%`,m.setAttribute("aria-valuenow",String(Math.round(c*100))),M&&c>0&&i.onMuteToggle(),v(M,c),i.onVolumeChange(c)});const we=l=>{for(const c of y.querySelectorAll(".hfp-speed-option"))c.classList.toggle("hfp-active",c.dataset.speed===String(l))};h.addEventListener("click",l=>{l.stopPropagation();const c=y.classList.toggle("hfp-open");h.setAttribute("aria-expanded",String(c))}),y.addEventListener("click",l=>{l.stopPropagation();const c=l.target.closest(".hfp-speed-option");if(!c)return;const w=parseFloat(c.dataset.speed);t.indexOf(w),h.textContent=U(w),h.setAttribute("aria-label",`Playback speed: ${U(w)}`),we(w),y.classList.remove("hfp-open"),h.setAttribute("aria-expanded","false"),i.onSpeedChange(w)});const Ae=()=>{y.classList.remove("hfp-open"),h.setAttribute("aria-expanded","false")};document.addEventListener("click",Ae);const q=l=>{const c=o.getBoundingClientRect(),w=Math.max(0,Math.min(1,(l-c.left)/c.width));i.onSeek(w)};let T=!1,X=!1;const Se=()=>{var l;T=!0,X=R,X&&i.onPause(),(l=i.onScrubStart)==null||l.call(i)},Ee=()=>{var l;T=!1,(l=i.onScrubEnd)==null||l.call(i),X&&i.onPlay()};o.addEventListener("mousedown",l=>{l.stopPropagation(),Se(),q(l.clientX)});const Re=l=>{T&&q(l.clientX)},Te=()=>{T&&Ee()};document.addEventListener("mousemove",Re),document.addEventListener("mouseup",Te),o.addEventListener("touchstart",l=>{Se();const c=l.touches[0];c&&q(c.clientX)},{passive:!0});const Ce=l=>{if(T){const c=l.touches[0];c&&q(c.clientX)}},Le=l=>{T&&(l.cancelable&&l.preventDefault(),Ee())};document.addEventListener("touchmove",Ce,{passive:!0}),document.addEventListener("touchend",Le);const ke=()=>R&&!T&&!k&&!r.querySelector(":focus-visible"),Pe=()=>{r.classList.remove("hfp-hidden"),L&&clearTimeout(L),L=setTimeout(()=>{ke()&&r.classList.add("hfp-hidden")},3e3)},E=s instanceof ShadowRoot?s.host:s,N=Jt(E);N&&r.appendChild(N.button);const I=()=>Pe(),De=()=>{ke()&&r.classList.add("hfp-hidden")};return E.addEventListener("mousemove",I),E.addEventListener("keydown",I),E.addEventListener("focusin",I),E.addEventListener("mouseleave",De),{updateTime(l,c){const w=c>0?Math.min(l,c):l,lt=c>0?w/c*100:0;a.style.width=`${lt}%`,u.textContent=`${He(w)} / ${He(c)}`},updatePlaying(l){if(T&&X)return;const c=l!==R;R=l,n.classList.toggle("hfp-playing",l),n.setAttribute("aria-label",l?"Pause":"Play"),l?c&&Pe():(L&&clearTimeout(L),r.classList.remove("hfp-hidden"))},updateSpeed(l){t.indexOf(l),h.textContent=U(l),h.setAttribute("aria-label",`Playback speed: ${U(l)}`),we(l)},updateMuted(l){M=l,v(l,C),g.setAttribute("aria-label",l?"Unmute":"Mute")},updateVolume(l){C=l,b.style.width=`${l*100}%`,m.setAttribute("aria-valuenow",String(Math.round(l*100))),v(M,l)},setVolumeControlsHidden(l){f.style.display=l?"none":""},show(){r.style.display=""},hide(){r.style.display="none"},destroy(){document.removeEventListener("mousemove",Re),document.removeEventListener("mouseup",Te),document.removeEventListener("touchmove",Ce),document.removeEventListener("touchend",Le),document.removeEventListener("mousemove",_e),document.removeEventListener("mouseup",ge),document.removeEventListener("touchmove",ye),document.removeEventListener("touchend",ve),document.removeEventListener("click",Ae),E.removeEventListener("mousemove",I),E.removeEventListener("keydown",I),E.removeEventListener("focusin",I),E.removeEventListener("mouseleave",De),L&&clearTimeout(L),N==null||N.destroy(),r.remove()}}}function ei(s,i,e,t,r,n=!1){const o=t?t.split(",").map(Number).filter(p=>!isNaN(p)&&p>0):void 0,a={...o?{speedPresets:o}:{},audioLocked:n},u=Qt(s,r,a);return u.updateMuted(i),u.updateVolume(e),u}function Ve(s,i,e){return i?(e||(e=document.createElement("img"),e.className="hfp-poster",s.appendChild(e)),e.src=i,e):(e==null||e.remove(),null)}function ti(s){return s.composedPath().some(i=>i instanceof HTMLElement&&i.classList.contains("hfp-controls"))}let Y=null;function ii(s,i){if(typeof CSSStyleSheet<"u")try{Y||(Y=new CSSStyleSheet,Y.replaceSync(i)),s.adoptedStyleSheets=[Y];return}catch{}const e=document.createElement("style");e.textContent=i,s.appendChild(e)}function si(){const s=document.createElement("div");s.className="hfp-container";const i=document.createElement("iframe");return i.className="hfp-iframe",i.sandbox.add("allow-scripts","allow-same-origin"),i.allow="autoplay; fullscreen",i.referrerPolicy="same-origin",i.title="HyperFrames Composition",i.setAttribute(mt,""),i.name=_t,s.appendChild(i),{container:s,iframe:i}}function ri(s,i,e,t){const r=s.offsetWidth,n=s.offsetHeight;if(r===0||n===0)return!1;const o=Math.min(r/e,n/t);return i.style.width=`${e}px`,i.style.height=`${t}px`,i.style.transform=`translate(-50%, -50%) scale(${o})`,!0}const ni=100,oi=.001;function ai(s,i,e){if(e.end<=0)return!1;const t=e.shown<e.end&&i>0?i+oi:0;return s+t>=e.end}class di{constructor(i){d(this,"_raf",null);d(this,"_lastUpdateMs",0);d(this,"_tick",null);this._callbacks=i}start(i,e,t,r,n){this.stop();let o=null,a=0,u=0;const p=()=>{if(r()){this._raf=null;return}let h;try{h=i.time()}catch{this._raf=null;return}const y=t(),f=n();f.end>0&&(h=Math.min(h,f.end));const g=o===null?0:h-o;g!==0&&(u=Math.min(g,a),a=g),o=h;const A=ai(h,u,f);A&&(h=f.shown);const v=performance.now();if((v-this._lastUpdateMs>ni||A)&&(this._lastUpdateMs=v,this._callbacks.onTimeUpdate(h,y)),A){if(this._callbacks.getLoop()){this._callbacks.restart();return}try{i.pause(),f.shown<f.end&&i.seek(f.shown,!1)}catch{}this._callbacks.onPaused(),this._raf=null;return}this._raf=requestAnimationFrame(p)};this._tick=p,this._raf=requestAnimationFrame(p)}poll(){this._raf===null||!this._tick||(cancelAnimationFrame(this._raf),this._tick())}stop(){this._raf!==null&&(cancelAnimationFrame(this._raf),this._raf=null)}get isRunning(){return this._raf!==null}}function li(s){const i=Array.from(s.querySelectorAll("[data-composition-id]"));if(i.length===0)return s.body?[s.body]:[];const e=[];for(const t of i)ui(t)||e.push(t);return hi(s),e}function hi(s){const i=s.body;if(!i||typeof console>"u"||typeof console.warn!="function")return;const e=i.querySelectorAll("audio[data-start], video[data-start]");if(e.length===0)return;const t=[];for(const r of e)r.closest("[data-composition-id]")||t.push(r);t.length!==0&&console.warn(`[hyperframes-player] selectMediaObserverTargets: composition hosts are present, but ${t.length} body-level timed media element(s) sit outside every [data-composition-id] subtree and will not be observed. Move them inside a composition host or the parent-frame proxy will never adopt them.`,t)}function ui(s){let i=s.parentElement;for(;i;){if(i.hasAttribute("data-composition-id"))return!0;i=i.parentElement}return!1}const te=.04,ci=.5,pi=.03,fi=[[.3,.25],[.1,.1]],mi=.01,_i=.1,gi=.1,yi=.65,x=new WeakMap,Q=new WeakSet;function vi(s,i,e,t,r=s.tagName==="AUDIO"){var y;const n=Math.abs(i);if(r&&gt())return x.delete(s),{rate:e,seek:t&&n>yi};t&&n<=te&&Q.delete(s);const o=!Q.has(s)||n>ci;if(r&&t&&n>gi&&o)return x.delete(s),Q.add(s),{rate:e,seek:!0};const a=Math.sign(i),u=x.get(s);if(n>te)x.set(s,a);else if(u!==a||n<=mi)return x.delete(s),{rate:e,seek:!1};const p=((y=fi.find(([f])=>n>f))==null?void 0:y[1])??pi,h=r?Math.min(p,_i):p;return{rate:e*(1+a*h),seek:!1}}function bi(s){x.delete(s),Q.delete(s)}const wi=.004,Ai=1.5,Si=3;class Ei{constructor(i){d(this,"_entries",[]);d(this,"_mediaObserver");d(this,"_playbackErrorPosted",!1);d(this,"_audioOwner","runtime");d(this,"_urlAudioEntry",null);d(this,"_urlAudioSrc",null);d(this,"_listed",new Map);d(this,"_filmSilenced",!1);d(this,"_dispatchEvent");d(this,"_getMuted");d(this,"_getVolume");d(this,"_getPlaybackRate");d(this,"_getCurrentTime");d(this,"_isPaused");d(this,"_setFrameMuted");this._dispatchEvent=i.dispatchEvent,this._getMuted=i.getMuted,this._getVolume=i.getVolume,this._getPlaybackRate=i.getPlaybackRate,this._getCurrentTime=i.getCurrentTime,this._isPaused=i.isPaused,this._setFrameMuted=i.setFrameMuted}get audioOwner(){return this._audioOwner}get entries(){return this._entries}resetForIframeLoad(){this._playbackErrorPosted=!1;const i=this._audioOwner==="parent";this._audioOwner="runtime",this.pauseAll();for(const e of this._entries)e!==this._urlAudioEntry&&(e.el.src="");this._entries=this._urlAudioEntry?[this._urlAudioEntry]:[],this._listed.clear(),this._filmSilenced=!1,this._urlAudioSrc&&!this._urlAudioEntry&&(this._urlAudioEntry=this._createEntry(Be(this._urlAudioSrc))),this.teardownObserver(),i&&this._dispatchEvent(new CustomEvent("audioownershipchange",{detail:{owner:"runtime",reason:"iframe-reload"}}))}destroy(){this.teardownObserver();for(const i of this._entries)i.el.pause(),i.el.src="";this._entries=[],this._listed.clear(),this._filmSilenced=!1,this._urlAudioEntry=null,this._urlAudioSrc=null,this._audioOwner="runtime",this._playbackErrorPosted=!1}updateMuted(i){for(const e of this._entries)e.el.muted=i}updateVolume(i){for(const e of this._entries)e.el.volume=i}updatePlaybackRate(i){for(const e of this._entries)e.el.playbackRate=i}_playEntry(i){i.el.src&&i.el.play().catch(e=>{this._syncFrameMute(),this._reportPlaybackError(e)})}_playEntryIfActive(i){this._refreshEntryBounds(i),this._inWindow(i,this._getCurrentTime())&&this._playEntry(i)}_refreshEntryBounds(i){var t;if(!((t=i.source)!=null&&t.isConnected))return;const e=yt(i.source);i.start=e.start??0,i.mediaStart=vt(i.source).mediaStart,i.duration=e.duration!=null&&e.duration>0?e.duration:Number.POSITIVE_INFINITY}_inWindow(i,e){return bt(e,i.start,i.start+i.duration)}_preseekUpcoming(i,e){const t=i.start-e;t<=0||t>Ai||!i.el.paused||Math.abs(i.el.currentTime-i.mediaStart)>te&&this._seekTo(i,i.mediaStart)}_seekTo(i,e,t=!1){const r=t?(i.seekLatency??0)*this._getPlaybackRate():0;i.seekIssuedAt=t?performance.now():void 0,i.el.currentTime=tt(e+r)}_noteSeekLanded(i){if(i.seekIssuedAt===void 0)return;const e=(performance.now()-i.seekIssuedAt)/1e3;i.seekLatency=i.seekLatency===void 0?e:(i.seekLatency+e)/2,i.seekIssuedAt=void 0}_releaseSteering(i){bi(i.el),i.lastOffset=void 0;const e=this._getPlaybackRate();i.el.playbackRate!==e&&(i.el.playbackRate=e)}_mediaTime(i,e){return e-i.start+i.mediaStart}_gateEntryPlayback(i,e){return this._inWindow(i,e)?(this._audioOwner==="parent"&&!this._isPaused()&&i.el.paused&&this._playEntry(i),!0):(i.el.paused||i.el.pause(),this._releaseSteering(i),!1)}playAll(){for(const i of this._entries)this._playEntryIfActive(i)}primeAll(){if(wt())for(const i of this._entries)i.el.paused&&(i.el.play().catch(()=>{}),i.el.pause())}pauseAll(){for(const i of this._entries)i.el.pause()}stopAdoptedMedia(){for(const i of this._filmCopies())i.el.pause()}seekAll(i){for(const e of this._entries)this._refreshEntryBounds(e),this._inWindow(e,i)&&this._jumpTo(e,this._mediaTime(e,i))}scrubAll(i){for(const e of this._entries)this._refreshEntryBounds(e),this._inWindow(e,i)?(this._jumpTo(e,this._mediaTime(e,i)),this._playEntry(e)):e.el.paused||e.el.pause()}mirrorTime(i,e){const t=(e==null?void 0:e.force)===!0;for(const r of this._entries){this._refreshEntryBounds(r),this._preseekUpcoming(r,i);const n=r.el.paused;if(!this._gateEntryPlayback(r,i))continue;const o=this._mediaTime(r,i),a=o-r.el.currentTime;if(t||n){Math.abs(a)>te&&this._jumpTo(r,o);continue}this._steer(r,o,a)}}_steer(i,e,t){const r=i.lastOffset!==void 0&&Math.abs(t-i.lastOffset)<wi;i.lastOffset=t;const{rate:n,seek:o}=vi(i.el,t,this._getPlaybackRate(),r,!0);o?this._jumpTo(i,e,!0):Math.abs(i.el.playbackRate-n)>1e-6&&(i.el.playbackRate=n)}_jumpTo(i,e,t=!1){this._seekTo(i,e,t),this._releaseSteering(i)}promoteToParentProxy(i){if(this._audioOwner==="parent")return;this._audioOwner="parent";for(const t of[...this._entries])this._repointToSource(t);const e=this._getCurrentTime();i?i(e,{force:!0}):this.mirrorTime(e,{force:!0}),this._isPaused()||this.playAll(),this._dispatchEvent(new CustomEvent("audioownershipchange",{detail:{owner:"parent",reason:"autoplay-blocked"}}))}setupFromIframe(i){const e=i.querySelectorAll("audio[data-start], video[data-start]");for(const t of e)S(t)&&this._adoptIframeMedia(t);this._observeDynamicMedia(i)}setupFromUrl(i){if(this._urlAudioSrc===i&&this._urlAudioEntry)return;this.teardownUrlAudio();const e=this._urlTaken(i)?null:this._createEntry(Be(i));this._urlAudioEntry=e,this._urlAudioSrc=i,e&&this._audioOwner==="parent"&&!this._isPaused()&&(this.mirrorTime(this._getCurrentTime(),{force:!0}),this.playAll())}teardownUrlAudio(){const i=this._urlAudioEntry;if(this._urlAudioEntry=null,this._urlAudioSrc=null,!i)return;i.el.pause(),i.el.src="";const e=this._entries.indexOf(i);e!==-1&&this._entries.splice(e,1)}teardownObserver(){var i;(i=this._mediaObserver)==null||i.disconnect(),this._mediaObserver=void 0}_reportPlaybackError(i){this._playbackErrorPosted||(this._playbackErrorPosted=!0,this._dispatchEvent(new CustomEvent("playbackerror",{detail:{source:"parent-proxy",error:i}})))}setupFromList(i,e){const t=new Map,r=[];for(const o of Ri(i)){const a=Ti(o.src,e);a?t.set(JSON.stringify(o),{...o,src:a}):r.push(o.src)}for(const[o,a]of this._listed)t.has(o)||(this._removeEntry(a),this._listed.delete(o));for(const[o,a]of t){if(this._listed.has(o))continue;const u=this._createEntry(a,null,"anonymous");this._listed.set(o,u),this._copyAdded(u)}if(r.length===0)return;const n=new Error("a sealed film's media outside the composition's folder is not copied");this._dispatchEvent(new CustomEvent("playbackerror",{detail:{source:"parent-proxy",error:n,refused:r}}))}_createEntry(i,e,t=(e==null?void 0:e.getAttribute("crossorigin"))??null){const r=i.kind==="video"?document.createElement("video"):new Audio;r.preload="auto",t!=null&&r.setAttribute("crossorigin",t),r.src=i.src,r.load(),r.muted=this._getMuted(),r.volume=this._getVolume();const n=this._getPlaybackRate();n!==1&&(r.playbackRate=n);const o={el:r,start:i.start,duration:i.duration,mediaStart:i.mediaStart,source:e};r.addEventListener("seeked",()=>this._noteSeekLanded(o));for(const a of["playing","waiting","pause","ended","error"])r.addEventListener(a,()=>this._syncFrameMute());return this._entries.push(o),o}_filmCopies(){return this._entries.filter(i=>i!==this._urlAudioEntry)}_syncFrameMute(){var t,r;const i=this._audioOwner==="parent"&&this._filmCopies().some(({el:n})=>!n.paused&&!n.ended&&!n.error&&n.readyState>=Si);if(i===this._filmSilenced)return;this._filmSilenced=i;const e=(r=(t=this._entries.find(n=>n.source))==null?void 0:t.source)==null?void 0:r.ownerDocument;if(i)for(const n of(e==null?void 0:e.querySelectorAll("video, audio"))??[])S(n)&&(n.muted=!0);this._setFrameMuted(i)}_copyAdded(i){this._audioOwner==="parent"&&(this.mirrorTime(this._getCurrentTime(),{force:!0}),this._isPaused()||this._playEntryIfActive(i))}_adoptIframeMedia(i){if(this._entries.some(t=>t.source===i))return;const e=At(i);e&&this._copyAdded(this._createEntry(e,i))}_followIframeMediaSrc(i){const e=this._entries.find(t=>t.source===i);if(!e)return this._adoptIframeMedia(i);this._audioOwner!=="parent"||!this._repointToSource(e)||(this.mirrorTime(this._getCurrentTime(),{force:!0}),this._isPaused()||this._playEntryIfActive(e))}_urlTaken(i){return this._entries.some(e=>e.source&&!e.source.isConnected?!1:(e.source&&Me(e.source)||e.el.src)===i)}_repointToSource(i){const e=i.source?Me(i.source):null;return!e||i.el.src===e?!1:(i.el.src=e,i.el.load(),!0)}_detachIframeMedia(i){const e=this._entries.find(t=>t.source===i);e&&this._removeEntry(e)}_removeEntry(i){i.el.pause(),i.el.src="",this._entries.splice(this._entries.indexOf(i),1),this._syncFrameMute()}_observeDynamicMedia(i){if(this.teardownObserver(),typeof MutationObserver>"u"||!i.body)return;const e=new MutationObserver(n=>{for(const o of n){if(o.type==="attributes"&&o.attributeName==="src"){const a=o.target;S(a)&&a.matches("audio[data-start], video[data-start]")&&this._followIframeMediaSrc(a);continue}if(o.type==="attributes"&&o.attributeName==="preload"){const a=o.target;S(a)&&a.matches("audio[data-start], video[data-start]")&&(a.preload==="auto"?this._adoptIframeMedia(a):this._detachIframeMedia(a));continue}for(const a of o.addedNodes){if(!Ie(a))continue;const u=[];S(a)&&a.matches("audio[data-start], video[data-start]")&&u.push(a);const p=a.querySelectorAll("audio[data-start], video[data-start]");for(const h of p)S(h)&&u.push(h);for(const h of u)this._adoptIframeMedia(h)}for(const a of o.removedNodes){if(!Ie(a))continue;const u=[];S(a)&&a.matches("audio[data-start], video[data-start]")&&u.push(a);const p=a.querySelectorAll("audio[data-start], video[data-start]");for(const h of p)S(h)&&u.push(h);for(const h of u)this._detachIframeMedia(h)}}}),t={childList:!0,subtree:!0,attributes:!0,attributeFilter:["preload","src"]},r=li(i);for(const n of r)e.observe(n,t);this._mediaObserver=e}}function Be(s){return{kind:"audio",src:s,start:0,duration:Number.POSITIVE_INFINITY,mediaStart:0}}function Ri(s){return Array.isArray(s)?s.filter(i=>{if(typeof i!="object"||i===null)return!1;const e=i;return(e.kind==="audio"||e.kind==="video")&&typeof e.src=="string"&&Number.isFinite(e.start)&&typeof e.duration=="number"&&e.duration>=0&&Number.isFinite(e.mediaStart)}):[]}function Ti(s,i){if(!i)return null;try{const e=new URL(s),t=new URL(i),r=/^https?:$/;if(!r.test(e.protocol)||!r.test(t.protocol))return null;const n=t.pathname.slice(0,t.pathname.lastIndexOf("/")+1);if(e.origin!==t.origin||!e.pathname.startsWith(n))return null;const o=e.pathname.slice(n.length).split("/").map(decodeURIComponent);if(o.some(p=>/[/\\]/.test(p)||p==="."||p===".."))return null;const a=o.map(encodeURIComponent).join("/"),u=e.search?"?"+e.search.slice(1):"";return t.origin+n+a+u}catch{return null}}function We(s,i,e){if(s===null&&i===null)return{range:null,clamped:!1};const t=s??0,r=i!==null&&e>0&&i>e,n=r?e:i,o=n??(e>0?e:1/0);return!(t>=0)||!(o>t)?{range:null,clamped:!0}:{range:{start:t,end:n},clamped:r}}function ce(s,i,e){const t=s.end??i;return t<i?St(s.start,t,e):t}function $e(s,i,e,t){return s<i.start||s>=ce(i,e,t)}const Ci=100;function Li(s,i){return typeof s.currentTime=="number"&&Number.isFinite(s.currentTime)?s.currentTime:(s.frame??0)/i}function it(s,i,e){return e<=0?!1:s.ended===!0?!0:s.ended===!1&&!s.isPlaying?!1:i>=e}function ki(s,i,e,t,r,n){const{duration:o}=e;if(!r){const a=it(s,i,o);return{start:0,shownAtEnd:o,atEnd:a,stopRuntime:!1,entering:!1}}if(s.ownsRange){const a=t&&s.ended===!0&&!s.isPlaying;return{start:r.start,shownAtEnd:i,atEnd:a,stopRuntime:!1,entering:!1}}return Pi(s,i,e,t,r,n)}function Pi(s,i,e,t,r,n){const o=r.end??e.duration,a=e.enteringRange===!0&&(i<r.start||i>=o);return{start:r.start,shownAtEnd:ce(r,e.duration,n),atEnd:t&&!a&&it(s,i,o),stopRuntime:s.isPlaying,entering:a}}function Di(s,i,e,t){var b;const r=Li(s,i),n=!e.paused,o=n||s.isPlaying,a=(b=t.getPlayRange)==null?void 0:b.call(t),u=ki(s,r,e,o,a,i),{atEnd:p,start:h}=u,y=e.duration>0?Math.min(r,e.duration):r,f=p?u.shownAtEnd:y,g=!s.isPlaying,A=p&&o;if(A&&t.getLoop())return t.media.audioOwner==="parent"&&t.media.pauseAll(),t.seek(h),t.play(),{...e,currentTime:h,paused:!1,enteringRange:!0};const v={...e,currentTime:f,paused:g,enteringRange:u.entering};t.media.audioOwner==="parent"&&(n&&g?t.media.pauseAll():!n&&!g&&t.media.playAll(),t.media.mirrorTime(f));const _=performance.now(),m=g!==e.paused;return(_-e.lastUpdateMs>Ci||m)&&(v.lastUpdateMs=_,t.updateControlsTime(f,e.duration),t.updateControlsPlaying(!g),t.dispatchEvent(new CustomEvent("timeupdate",{detail:{currentTime:f}}))),A&&(u.stopRuntime&&t.seek(f),t.media.audioOwner==="parent"&&t.media.pauseAll(),v.paused=!0,t.updateControlsPlaying(!1),t.dispatchEvent(new Event("ended"))),v}function Mi(s){return Array.isArray(s)?s.filter(i=>typeof i=="object"&&i!==null&&typeof i.id=="string"&&typeof i.start=="number"&&typeof i.duration=="number"):[]}function Ii(s,i,e){var o,a,u,p,h,y,f,g,A,v;if(s.source!==i)return;const t=s.data;if(!t||t.source!=="hf-preview")return;if(t.type===Et){(o=e.onFrameError)==null||o.call(e,t.message);return}const r=Rt(t);if(r.status==="unsupported"){e.dispatchEvent(new CustomEvent("runtimeprotocolerror",{detail:{code:r.code,receivedVersion:r.receivedVersion}}));return}(a=e.setRuntimeFps)==null||a.call(e,r.fps);const n=r.status==="supported"&&r.metadata.capabilities.includes("play-range");if((u=e.setRuntimeOwnsPlayRange)==null||u.call(e,n),(p=e.setRuntimeAnnounces)==null||p.call(e,r.status==="supported"&&r.metadata.capabilities.includes("announce-timeline")),t.type==="shader-transition-state"){const _=t.state&&typeof t.state=="object"?t.state:{};e.shaderLoader.update(_,e.getShaderLoadingMode()),e.dispatchEvent(new CustomEvent("shadertransitionstate",{detail:{compositionId:t.compositionId,state:_}}));return}if(t.type===Tt){const _=Ct(t);_&&((h=e.onStaticComposition)==null||h.call(e,_));return}if(t.type==="ready"){e.onRuntimeReady();return}if(t.type==="assets-ready"){(y=e.onRuntimeAssetsReady)==null||y.call(e,t.timedOut===!0);return}if(t.type==="runtime-data-error"){(f=e.onRuntimeDataError)==null||f.call(e,t.channel,t.requestId,t.message);return}if(t.type==="runtime-data-applied"){(g=e.onRuntimeDataApplied)==null||g.call(e,t.channel,t.requestId);return}if(t.type==="state"){e.setPlaybackState(Di({frame:t.frame??0,currentTime:t.currentTime,ended:typeof t.ended=="boolean"?t.ended:void 0,isPlaying:!!t.isPlaying,ownsRange:n},r.fps,e.getPlaybackState(),e)),(A=e.setBuffering)==null||A.call(e,t.buffering===!0);return}if(t.type==="media-autoplay-blocked"){if(((v=e.shouldPromoteMediaAutoplayFallback)==null?void 0:v.call(e))===!1)return;let _=null;try{_=e.getIframeDoc()}catch{}_||e.media.setupFromList(t.media,e.getCompositionUrl()),e.media.promoteToParentProxy((m,b)=>e.media.mirrorTime(m,b));return}if(t.type==="timeline"&&t.durationInFrames>0){const _=Number(t.durationSeconds),m=Number(t.durationInFrames),b=Number.isFinite(_)&&_>0?_:m/r.fps;if(Number.isFinite(t.compositionWidth)&&t.compositionWidth>0&&Number.isFinite(t.compositionHeight)&&t.compositionHeight>0&&e.setCompositionSize(t.compositionWidth,t.compositionHeight),Number.isFinite(b)&&b>0){const R=e.getPlaybackState();e.setPlaybackState({...R,duration:b}),e.updateControlsTime(R.currentTime,b),e.onRuntimeTimelineReady(b,typeof t.assetsReady=="boolean"?t.assetsReady:void 0)}e.setScenes(Mi(t.scenes));return}t.type==="stage-size"&&Number.isFinite(t.width)&&t.width>0&&Number.isFinite(t.height)&&t.height>0&&e.setCompositionSize(t.width,t.height)}function pe(s,i){return i&&s.includes(i)?!0:/__hyperframes\s*=(?!=)/.test(s)||Oi(s)}const st=s=>pe(s,null);function Oi(s){var i;for(let e=P(s,"script");e;e=P(s,"script",xi(s,e.end))){const t=Hi(s.slice(e.index+7,e.end-1));if(t.has(Lt)||(i=t.get("src"))!=null&&i.includes("hyperframe.runtime.iife.js"))return!0}return!1}function xi(s,i){const e=s.toLowerCase();for(let t=e.indexOf("<\/script",i);t>=0;t=e.indexOf("<\/script",t+1))if(Vi.has(e[t+8]))return t;return s.length}const ie=s=>s===" "||s==="	"||s===`
`||s==="\r"||s==="\f",he=s=>ie(s)||s==="/",Fi=s=>!he(s)&&s!=="=",Ni=s=>!ie(s);function F(s,i,e){let t=i;for(;t<s.length&&e(s.charAt(t));)t++;return t}function Ui(s,i){const e=s.charAt(i);if(e!=='"'&&e!=="'"){const n=F(s,i,Ni);return{value:s.slice(i,n),end:n}}const t=s.indexOf(e,i+1),r=t<0?s.length:t;return{value:s.slice(i+1,r),end:r+1}}function Hi(s){const i=new Map;for(let e=F(s,0,he);e<s.length;e=F(s,e,he)){const t=e;if(e=F(s,e,Fi),e===t)break;const r=s.slice(t,e).toLowerCase();e=F(s,e,ie);let n="";s.charAt(e)==="="&&({value:n,end:e}=Ui(s,F(s,e+1,ie))),i.set(r,n)}return i}const rt=new Set([">"," ","	",`
`,"\r","\f"]),Vi=new Set([...rt,"/"]);function P(s,i,e=0){const t=s.toLowerCase(),r=`<${i}`;let n=e;for(;n<t.length;){const o=t.indexOf(r,n);if(o<0)return null;const a=t.indexOf("<!--",n);if(a>=0&&a<o){const p=t.indexOf("-->",a+4);if(p<0)return null;n=p+3;continue}const u=t[o+r.length];if(rt.has(u)){const p=t.indexOf(">",o+r.length);return p<0?null:{index:o,end:p+1}}n=o+r.length}return null}function Bi(s,i){return!s||pe(s,i)?s:fe(s,`<script src="${i}"><\/script>`)}function Wi(s,i){return!s||pe(s,null)?s:fe(s,`<script>${i}<\/script>`)}function $i(s,i){return fe(s,`<base href="${Gi(zi(s,i))}">`)}function zi(s,i){for(let e=P(s,"base");e;e=P(s,"base",e.end)){const t=/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(s.slice(e.index,e.end));if(t)try{return new URL(t[1]??t[2]??t[3]??"",i).href}catch{return i}}return i}function ji(s,i){var t,r;const e=((t=/charset=["']?([\w-]+)/i.exec(i??""))==null?void 0:t[1])??((r=/<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(new TextDecoder("latin1").decode(s.slice(0,1024))))==null?void 0:r[1]);try{return new TextDecoder(e??"utf-8").decode(s)}catch{return new TextDecoder().decode(s)}}const Gi=s=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");function fe(s,i){const e=P(s,"head");if(e)return s.slice(0,e.end)+i+s.slice(e.end);const t=P(s,"body");if(t)return s.slice(0,t.index)+i+s.slice(t.index);const r=P(s,"html");return r?s.slice(0,r.end)+i+s.slice(r.end):i+s}typeof document<"u"&&document.currentScript instanceof HTMLScriptElement&&document.currentScript.src;async function qi(s){if(!s)throw new Error("The player's script URL is unknown");const i=await fetch(new URL("hyperframe.runtime.iife.js",s));if(!i.ok)throw new Error(`HTTP ${i.status}`);return i.text()}let K;function Xi(){return K??(K=kt(()=>import("./runtimeScriptFromStudio-CEI9AADm.js"),__vite__mapDeps([0,1,2])).then(s=>s.getHyperframeRuntimeScript(),s=>import.meta.url?qi(import.meta.url):Promise.reject(s)).then(Pt)),K.catch(()=>K=void 0),K}const D="shader-capture-scale",W="shader-loading",ue="runtime-src",ze="__hf_shader_capture_scale",je="__hf_shader_loading",ee=["Preparing scene transitions","Sampling outgoing scene motion","Sampling incoming scene motion","Caching transition frames","Finalizing transition preview"];function se(s){if(s===null)return null;const i=Number(s);return!Number.isFinite(i)||i<=0?null:String(Math.min(1,Math.max(.25,i)))}const Yi=new Map([["none","none"],["false","none"],["0","none"],["off","none"],["player","player"],["true","player"],["1","player"],["on","player"]]);function Ki(s){return Yi.get((s==null?void 0:s.trim().toLowerCase())??"")??"composition"}function Ge(s,i){return s.filter(e=>e!==""&&e.split("=")[0]!==i)}function Zi(s,i,e){const t=s.indexOf("#"),r=t>=0?s.slice(0,t):s,n=t>=0?s.slice(t):"",o=r.indexOf("?"),a=o>=0?r.slice(0,o):r,u=o>=0?r.slice(o+1):"";let p=Ge(u.split("&"),ze);p=Ge(p,je),i!==null&&p.push(`${ze}=${encodeURIComponent(i)}`),e!=="composition"&&p.push(`${je}=${encodeURIComponent(e)}`);const h=p.join("&");return`${a}${h?`?${h}`:""}${n}`}function nt(s,i,e){if(i===null&&e==="composition")return s;const t=[];i!==null&&t.push(`window.__HF_SHADER_CAPTURE_SCALE=${JSON.stringify(i)};`),e!=="composition"&&t.push(`window.__HF_SHADER_LOADING=${JSON.stringify(e)};`);const r=`<script data-hyperframes-player-shader-options>${t.join("")}<\/script>`;return/<head\b[^>]*>/i.test(s)?s.replace(/<head\b[^>]*>/i,n=>`${n}${r}`):/<html\b[^>]*>/i.test(s)?s.replace(/<html\b[^>]*>/i,n=>`${n}${r}`):`${r}${s}`}function j(s){return Ki(s.getAttribute(W))}function Ji(s){return Number(se(s.getAttribute(D))??"1")}function qe(s,i){return Zi(i,se(s.getAttribute(D)),j(s))}function ot(s,i){return Bi(nt(i,se(s.getAttribute(D)),j(s)),me(s))}async function Qi(s,i,e){const t=me(s)!==z?ot(s,i):await es(nt(i,se(s.getAttribute(D)),j(s)));return e?$i(t,e):t}async function es(s){return st(s)?s:Wi(s,await Xi())}function me(s){var e;const i=(e=s.getAttribute(ue))==null?void 0:e.trim();if(!i)return z;try{const t=new URL(i,document.baseURI),r=t.protocol==="http:"||t.protocol==="https:",n=t.hostname==="127.0.0.1"||t.hostname==="localhost"||t.hostname==="[::1]";return r&&(n||t.origin===location.origin)?t.href:z}catch{return z}}const at="M10.1851 57.8021L33.1145 73.8313C36.2202 75.9978 41.5173 73.5433 42.4816 69.4984L51.7611 30.4271C52.7253 26.3822 48.5802 23.9277 44.4602 26.0942L13.917 42.1235C6.96677 45.7676 4.97564 54.1579 10.1851 57.8021Z",dt="M87.5129 57.5141L56.9696 73.5433C52.8371 75.7098 48.7046 73.2553 49.6688 69.2104L58.9483 30.1391C59.9125 26.0942 65.2097 23.6397 68.3154 25.8062L91.2447 41.8354C96.4668 45.4796 94.4631 53.8699 87.5129 57.5141Z",Xe=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${at}"/><path d="${dt}"/></svg>`)}")`;function ts(){const s=document.createElement("div");s.className="hfp-shader-loader",s.setAttribute("role","status"),s.setAttribute("aria-live","polite"),s.setAttribute("aria-label","Preparing scene transitions"),s.setAttribute("data-hyperframes-ignore",""),s.draggable=!1;const i=v=>{v.preventDefault(),v.stopPropagation()};for(const v of["selectstart","dragstart","pointerdown","mousedown","click","dblclick","contextmenu","touchstart"])s.addEventListener(v,i,{capture:!0});const e=document.createElement("div");e.className="hfp-shader-loader-panel",e.draggable=!1;const t=document.createElement("div");t.className="hfp-shader-loader-mark",t.draggable=!1;const r=document.createElement("slot");r.name="loading-mark",r.innerHTML=['<svg width="78" height="78" viewBox="0 0 100 100" fill="none" aria-hidden="true" draggable="false">',`<path d="${at}" fill="url(#hfp-shader-loader-grad-left)"/>`,`<path d="${dt}" fill="url(#hfp-shader-loader-grad-right)"/>`,"<defs>",'<linearGradient id="hfp-shader-loader-grad-left" x1="48.5676" y1="25" x2="44.7804" y2="71.9384" gradientUnits="userSpaceOnUse">','<stop stop-color="#06E3FA"/>','<stop offset="1" stop-color="#4FDB5E"/>',"</linearGradient>",'<linearGradient id="hfp-shader-loader-grad-right" x1="54.8282" y1="73.8392" x2="72.0989" y2="32.8932" gradientUnits="userSpaceOnUse">','<stop stop-color="#06E3FA"/>','<stop offset="1" stop-color="#4FDB5E"/>',"</linearGradient>","</defs>","</svg>"].join("");const n=document.createElement("div");n.className="hfp-shader-loader-sheen",n.style.setProperty("mask-image",Xe),n.style.setProperty("-webkit-mask-image",Xe),r.appendChild(n),t.appendChild(r);const o=document.createElement("div");o.className="hfp-shader-loader-title";const a=document.createElement("span");a.className="hfp-shader-loader-title-text",a.textContent=ee[0],o.appendChild(a);const u=document.createElement("div");u.className="hfp-shader-loader-detail",u.textContent="Rendering animated scene samples for shader transitions.";const p=document.createElement("div");p.className="hfp-shader-loader-track",p.setAttribute("aria-hidden","true");const h=document.createElement("div");h.className="hfp-shader-loader-fill",p.appendChild(h);const y=document.createElement("div");y.className="hfp-shader-loader-progress";const f=v=>{const _=document.createElement("div");_.className="hfp-shader-loader-row";const m=document.createElement("span");m.className="hfp-shader-loader-label",m.textContent=v;const b=document.createElement("span");return b.className="hfp-shader-loader-value",_.appendChild(m),_.appendChild(b),y.appendChild(_),{row:_,label:m,value:b}},g=f("transition"),A=f("transition frame");return e.appendChild(t),e.appendChild(o),e.appendChild(u),e.appendChild(p),e.appendChild(y),s.appendChild(e),{root:s,fill:h,title:a,detail:u,transitionValue:g.value,transitionRow:g.row,frameLabel:A.label,frameValue:A.value,frameRow:A.row}}const is=420;function Z(s,i,e){i.textContent=e,s.style.visibility=e?"visible":"hidden"}class ss{constructor(i){d(this,"_el");d(this,"_hideTimeout",null);d(this,"_hiddenCallbacks",[]);d(this,"_drawingAssets",!1);this._el=i}show(){this._hideTimeout&&(clearTimeout(this._hideTimeout),this._hideTimeout=null),this._el.root.classList.remove("hfp-hiding"),this._el.root.classList.add("hfp-visible")}hide(){if(this._el.root.classList.contains("hfp-hiding")){this._hideTimeout||this._scheduleCleanup();return}this._el.root.classList.contains("hfp-visible")&&(this._el.root.classList.add("hfp-hiding"),this._el.root.classList.remove("hfp-visible"),this._scheduleCleanup())}whenHidden(i){const e=this._el.root.classList;e.contains("hfp-visible")||e.contains("hfp-hiding")?this._hiddenCallbacks.push(i):i()}_flushHidden(){const i=this._hiddenCallbacks;this._hiddenCallbacks=[];for(const e of i)e()}reset(){this._hideTimeout&&(clearTimeout(this._hideTimeout),this._hideTimeout=null),this._el.root.classList.remove("hfp-visible","hfp-hiding"),this._drawingAssets=!1,this._el.root.classList.remove("hfp-assets"),this._flushHidden(),this._el.fill.style.transform="scaleX(0)",Z(this._el.transitionRow,this._el.transitionValue,""),Z(this._el.frameRow,this._el.frameValue,"")}update(i,e){const t=e==="player"&&i.loading&&!i.ready;if(this._drawingAssets&&!t)return;if(e!=="player"){this.reset();return}if(i.ready||!i.loading){this.hide();return}this._el.root.setAttribute("aria-label","Preparing scene transitions"),this._drawingAssets=!1,this._el.root.classList.remove("hfp-assets");const r=typeof i.progress=="number"&&Number.isFinite(i.progress)?i.progress:0,n=typeof i.total=="number"&&Number.isFinite(i.total)?i.total:0,o=n>0?Math.min(1,Math.max(0,r/n)):0,a=Math.min(ee.length-1,Math.floor(o*ee.length));this._el.title.textContent=ee[a]||"Preparing scene transitions",this._el.detail.textContent=i.phase==="cached"?"Loading cached transition frames before playback.":i.phase==="finalizing"?"Uploading transition textures for smooth playback.":"Rendering animated scene samples for shader transitions.",this._el.fill.style.transform=`scaleX(${o})`;const u=i.currentTransition!==void 0&&i.transitionTotal!==void 0?`${i.currentTransition}/${i.transitionTotal}`:n>0?`${r}/${n}`:"",p=i.transitionFrame!==void 0&&i.transitionFrames!==void 0?`${i.transitionFrame}/${i.transitionFrames}`:"";this._el.frameLabel.textContent=i.phase==="cached"?"cached transition frames":i.phase==="finalizing"?"finalizing transition frames":"rendering transition frames",Z(this._el.transitionRow,this._el.transitionValue,u),Z(this._el.frameRow,this._el.frameValue,p),this._el.root.setAttribute("aria-valuenow",String(Math.round(o*100))),this.show()}showAssetsLoading(i="Loading assets",e="Waiting for images, video and fonts to finish loading."){this.reset(),this._el.title.textContent=i,this._el.detail.textContent=e,this._el.root.setAttribute("aria-label",i),this._drawingAssets=!0,this._el.root.classList.add("hfp-assets"),this.show()}hideAssetsLoading(){this._drawingAssets&&this.hide()}get hideTimeout(){return this._hideTimeout}destroy(){this._hideTimeout&&(clearTimeout(this._hideTimeout),this._hideTimeout=null),this._hiddenCallbacks=[]}_scheduleCleanup(){this._hideTimeout&&clearTimeout(this._hideTimeout),this._hideTimeout=setTimeout(()=>{this._el.root.classList.remove("hfp-hiding"),this._hideTimeout=null,this._flushHidden()},is)}}function rs(s){return(s==null?void 0:s.trim().toLowerCase().startsWith("video/"))??!1}function ns(s){const i=document.createElement("video");i.className="hfp-video",i.playsInline=!0,i.preload="metadata";const e=new AbortController,{signal:t}=e;return i.addEventListener("loadedmetadata",()=>s.onMetadata(i),{signal:t}),i.addEventListener("durationchange",()=>s.onDurationChange(i),{signal:t}),i.addEventListener("resize",()=>s.onResize(i),{signal:t}),i.addEventListener("play",()=>s.onPlay(i),{signal:t}),i.addEventListener("pause",()=>s.onPause(i),{signal:t}),i.addEventListener("timeupdate",()=>s.onTimeUpdate(),{signal:t}),i.addEventListener("error",()=>{var n,o;return s.onError(((n=i.error)==null?void 0:n.message)||"Video failed to load",((o=i.error)==null?void 0:o.code)??null)},{signal:t}),{video:i,adapter:{duration:()=>i.duration,time:()=>i.currentTime,seek:n=>{i.currentTime=tt(n)},play:()=>i.play().catch(n=>{t.aborted||s.onPlayRejected(n)}),pause:()=>i.pause(),timeScale:n=>{i.defaultPlaybackRate=n,i.playbackRate=n}},destroy:()=>{e.abort(),i.pause(),i.removeAttribute("src"),i.load(),i.remove()}}}const Ye=s=>typeof s=="boolean"?s:(s==null?void 0:s.capture)===!0;function Ke(s){try{return new URL(s,document.baseURI)}catch{return null}}const os=.1,as=5,O="sandbox-origin",ds="The HyperFrames runtime this player ships with failed to load",ls=["content-security-policy","x-frame-options"],hs=s=>s.type!=="basic"||ls.some(i=>s.headers.has(i)),Ze=1e4,oe=8e3,ae="assets-loading",H="assets-loading-ui",J="buffering",de="low-power-idle",Je="disable-click-to-play",Qe="disable-fullscreen",V="range-start",B="range-end",et=150,us=s=>s===null?null:Math.round(s);function le(s){return!Number.isFinite(s)||s<=0?1:Math.max(os,Math.min(as,s))}class cs extends HTMLElement{constructor(){super();d(this,"shadow");d(this,"container");d(this,"sizer",document.createElement("div"));d(this,"iframe");d(this,"posterEl",null);d(this,"controlsApi",null);d(this,"resizeObserver");d(this,"shaderLoader");d(this,"probe");d(this,"_ready",!1);d(this,"_documentLoad",0);d(this,"_srcdocUrl",null);d(this,"_pageRead",!1);d(this,"_pageUnreadable",!1);d(this,"_readyBeforeRuntime",!1);d(this,"_readyDocument",null);d(this,"_awaitingLoad",!1);d(this,"_documentId",null);d(this,"_leftDocumentId",null);d(this,"_leftDocumentUnknown",!1);d(this,"_runtimeAnnounces",!1);d(this,"_timelineHeldForLoad",!1);d(this,"_connected",!1);d(this,"_assetsReady",!1);d(this,"_painted",!1);d(this,"_pendingPlay",!1);d(this,"_assetsGeneration",0);d(this,"_assetsLoadingShowTimer",null);d(this,"_bufferingShowTimer",null);d(this,"_currentTime",0);d(this,"_duration",0);d(this,"_paused",!0);d(this,"_scrubbing",!1);d(this,"_lastUpdateMs",0);d(this,"_volume",1);d(this,"_compositionWidth",1920);d(this,"_compositionHeight",1080);d(this,"_rescaleWarned",!1);d(this,"_errorHeard",!1);d(this,"_errorStandIns",new WeakMap);d(this,"_errorStandInSet",new WeakSet);d(this,"_directTimelineAdapter",null);d(this,"_directTimelineClock");d(this,"_parentTickRaf",null);d(this,"_media");d(this,"_scenes",[]);d(this,"_runtimeFps",30);d(this,"_runtimeBridgeReady",!1);d(this,"_runtimeAssetsReadyGeneration",-1);d(this,"_runtimeData",new Map);d(this,"_runtimeDataRequestId",0);d(this,"_pendingRuntimeData",new Map);d(this,"_afterUpdate",null);d(this,"_videoSource",null);d(this,"_runtimeOwnsPlayRange",!1);d(this,"_enteringRange",!1);d(this,"_rangeClampReported","");this.shadow=this.attachShadow({mode:"open"}),ii(this.shadow,$t),{container:this.container,iframe:this.iframe}=si(),this.sizer.className="hfp-sizer",this.shadow.appendChild(this.sizer),this.shadow.appendChild(this.container);const e=ts();this.shadow.appendChild(e.root),this.shaderLoader=new ss(e),this._media=new Ei({dispatchEvent:t=>this._emit(t),getMuted:()=>this.muted,getVolume:()=>this._volume,getPlaybackRate:()=>this.playbackRate,getCurrentTime:()=>this._currentTime,isPaused:()=>this._paused,setFrameMuted:t=>this._sendControl("set-media-output-muted",{muted:t})}),this._directTimelineClock=new di({onTimeUpdate:(t,r)=>{var n;this._currentTime=t,(n=this.controlsApi)==null||n.updateTime(t,r),this._emit(new CustomEvent("timeupdate",{detail:{currentTime:t}}))},getLoop:()=>this.loop,restart:()=>{var t;this.seek(((t=this._playRange())==null?void 0:t.start)??0),this.play()},onPaused:()=>{var t;this._media.audioOwner==="parent"&&this._media.pauseAll(),this._paused=!0,(t=this.controlsApi)==null||t.updatePlaying(!1),this._emit(new Event("ended"))},onEnded:()=>this.loop}),this.probe=new Wt(this.iframe,{resolveRuntimeUrl:()=>me(this),hostOwnsDeadline:()=>this.hasAttribute("no-load-timeout"),runtimeOutOfReach:()=>!this._pageRead&&(this._filmFromAnotherSite()||this._pageUnreadable),onReady:t=>this._onProbeReady(t),onError:t=>this._emitError({message:t})}),this.addEventListener("click",t=>{this.disableClickToPlay||ti(t)||(this._paused?this.play():this.pause())}),this.resizeObserver=new ResizeObserver(()=>this._rescale()),this._onMessage=this._onMessage.bind(this),this._onIframeLoad=this._onIframeLoad.bind(this),this.iframe.addEventListener("load",this._onIframeLoad)}static get observedAttributes(){return["src","srcdoc","width","height","controls","muted","audio-locked","volume","poster","playback-rate","audio-src","type",O,ue,D,W,H,de,V,B]}connectedCallback(){this._connected=!0,this._applySandboxOriginPolicy(),this.resizeObserver.observe(this),window.addEventListener("message",this._onMessage),this.hasAttribute("controls")&&this._setupControls(),this.hasAttribute("poster")&&(this.posterEl=Ve(this.shadow,this.getAttribute("poster"),this.posterEl)),this.hasAttribute("audio-src")&&this._media.setupFromUrl(this.getAttribute("audio-src")),this.hasAttribute("srcdoc")&&this._showDocument(this.getAttribute("srcdoc")),this.hasAttribute("src")&&this._loadSrc(this.getAttribute("src")),!this.hasAttribute("audio-locked")&&this._isLockedHostEnvironment()&&this._applyAudioLock(!0)}disconnectedCallback(){var e;this._connected=!1,this._teardownVideo(),this._sendControl("pause"),this._stopIframeMedia(),this.resizeObserver.disconnect(),window.removeEventListener("message",this._onMessage),this.probe.endNavigation(),this.probe.stop(),this._directTimelineClock.stop(),this._stopParentTickClock(),this._directTimelineAdapter=null,this.shaderLoader.destroy(),this._media.destroy(),(e=this.controlsApi)==null||e.destroy(),this.controlsApi=null,this._paused=!0,this._pendingPlay=!1,this._abandonComposition("Player disconnected before runtime data was applied")}attributeChangedCallback(e,t,r){var n,o,a,u,p;switch(e){case"src":if(!this.isConnected)break;(r||this._videoSource)&&this._navigateSrc(r??"");break;case"type":{const h=this.getAttribute("src");if(!this.isConnected||h===null||!!this._videoSource===this._wantsVideo())break;this._navigateSrc(h);break}case"srcdoc":if(!this.isConnected)break;if(this._pendingPlay=!1,this._abandonComposition("Composition navigated before runtime data was applied"),r!==null)this._pauseForVideoSwitch(),this._teardownVideo(),this._showDocument(r);else{this._documentLoad++,this._navigateFrame({srcdoc:null});const h=this.getAttribute("src");h!==null&&(this._wantsVideo()||this.hasAttribute(O))&&this._navigateSrc(h)}break;case O:this._applySandboxOriginPolicy(this.isConnected&&t!==r);break;case"width":this._setCompositionSize(Ne(r)??1920,this._compositionHeight);break;case"height":this._setCompositionSize(this._compositionWidth,Ne(r)??1080);break;case"controls":r!==null?this._setupControls():((n=this.controlsApi)==null||n.destroy(),this.controlsApi=null);break;case"poster":this.posterEl=Ve(this.shadow,r,this.posterEl);break;case"playback-rate":{const h=le(parseFloat(r||"1"));this._media.updatePlaybackRate(h),this._sendControl("set-playback-rate",{playbackRate:h}),(a=(o=this._directTimelineAdapter)==null?void 0:o.timeScale)==null||a.call(o,h),(u=this.controlsApi)==null||u.updateSpeed(h),this._emit(new Event("ratechange"));break}case"muted":this._handleMutedChange(r);break;case"audio-locked":this._applyAudioLock(r!==null);break;case"volume":{const h=Math.max(0,Math.min(1,parseFloat(r||"1")));this._volume=h,this._syncVideoAudio(),this._media.updateVolume(h),this._sendControl("set-volume",{volume:h}),(p=this.controlsApi)==null||p.updateVolume(h),this._emit(new Event("volumechange"));break}case"audio-src":r?this._media.setupFromUrl(r):this._media.teardownUrlAudio();break;case H:r==="none"&&this.shaderLoader.hideAssetsLoading();break;case de:this._sendControl("set-idle-heartbeat",{slow:r!==null});break;case V:case B:this._applyPlayRange(!0);break;case D:case W:case ue:if(!this.isConnected)break;this._reloadShaderOptions();break}}_applySandboxOriginPolicy(e=!1){this.hasAttribute(O)?this.iframe.sandbox.remove("allow-same-origin"):this.iframe.sandbox.add("allow-same-origin"),e&&this._reloadForSandboxOriginPolicy()}_reloadForSandboxOriginPolicy(){if(this._videoSource)return;this._abandonComposition("Sandbox policy changed before runtime data was applied");const e=this.getAttribute("srcdoc");if(e!==null){this._showDocument(e);return}const t=this.getAttribute("src");t===null?this._navigateFrame({src:"about:blank"}):this._loadSrc(t)}get iframeElement(){return this.iframe}get scenes(){return this._scenes}play(){this._play(!0)}_play(e){var o,a;if(this._ready&&!this._assetsReady){this._pendingPlay=!0;return}this._pendingPlay=!1,(o=this.posterEl)==null||o.remove(),this.posterEl=null;const t=this._ready?this._playRange():null;t?$e(this._currentTime,t,this._duration,this._runtimeFps)&&(this.seek(t.start),this._enteringRange=!0):this._duration>0&&this._currentTime>=this._duration&&this.seek(0),this._paused=!1;const r=this._tryDirectTimelinePlay();let n=!1;this._sendDisplayScale(),r||(this._sendControl("play"),this._ready&&!this._directTimelineAdapter?this._startParentTickClock():this._ready||(this._pendingPlay=!0,n=!0)),this._media.audioOwner==="parent"?this._media.playAll():this._media.primeAll(),(a=this.controlsApi)==null||a.updatePlaying(!0),!n&&e&&this._emit(new Event("play")),r&&this._directTimelineAdapter&&this._directTimelineClock.start(this._directTimelineAdapter,()=>this._currentTime,()=>this._duration,()=>this._paused,()=>this._clockStop())}pause(){var e;this._pendingPlay=!1,this._tryDirectTimelinePause()?this._showPausedVideoTime():this._sendControl("pause"),this._directTimelineClock.stop(),this._stopParentTickClock(),this._media.audioOwner==="parent"&&this._media.pauseAll(),this._paused=!0,(e=this.controlsApi)==null||e.updatePlaying(!1),this._emit(new Event("pause"))}stopMedia(){this._sendControl("stop-media"),this._stopIframeMedia(),this._media.stopAdoptedMedia()}seek(e,t){var n,o;const r=(t==null?void 0:t.keepPlaying)===!0&&(!this._paused||this._pendingPlay);this._pendingPlay=!1,!this._trySyncSeek(e)&&!this._tryDirectTimelineSeek(e)&&this._sendControl("seek",{timeSeconds:e,frame:Math.round(e*this._runtimeFps)}),this._directTimelineClock.stop(),this._stopParentTickClock(),this._currentTime=e,this._media.audioOwner==="parent"&&(this._scrubbing?this._media.scrubAll(e):(this._media.pauseAll(),this._media.seekAll(e))),this._paused=!0,(n=this.controlsApi)==null||n.updatePlaying(!1),(o=this.controlsApi)==null||o.updateTime(this._currentTime,this._duration),r&&this._play(!1)}setColorGrading(e,t){this._sendControl("set-color-grading",{target:e,grading:t})}clearColorGrading(e){this._sendControl("set-color-grading",{target:e,grading:null})}setColorGradingCompare(e,t){this._sendControl("set-color-grading-compare",{target:e,compare:t})}clearColorGradingCompare(e){this._sendControl("set-color-grading-compare",{target:e,compare:{enabled:!1}})}setRuntimeData(e,t){if(!/^[a-z][a-z0-9-]{0,63}$/.test(e))throw new Error(`Invalid HyperFrames runtime-data channel: ${e}`);if(typeof structuredClone!="function")throw new Error("HyperFrames runtime data requires structuredClone support; refusing an unverified payload");const r=structuredClone(t);this._runtimeData.set(e,r),this._deliverRuntimeData(e,r)}clearRuntimeData(e){if(!/^[a-z][a-z0-9-]{0,63}$/.test(e))throw new Error(`Invalid HyperFrames runtime-data channel: ${e}`);this._runtimeData.delete(e),this._deliverRuntimeDataClear(e)}get currentTime(){return this._currentTime}set currentTime(e){this.seek(e)}get duration(){return this._duration}get compositionWidth(){return this._compositionWidth}get compositionHeight(){return this._compositionHeight}get paused(){return this._paused}get ready(){return this._ready}get assetsReady(){return this._assetsReady}get painted(){return this._painted}get playbackRate(){return le(parseFloat(this.getAttribute("playback-rate")||"1"))}set playbackRate(e){this.setAttribute("playback-rate",String(le(e)))}get shaderCaptureScale(){return Ji(this)}set shaderCaptureScale(e){this.setAttribute(D,String(e))}get shaderLoading(){return j(this)}set shaderLoading(e){e==="composition"?this.removeAttribute(W):this.setAttribute(W,e)}get assetsLoadingUi(){return this.getAttribute(H)==="none"?"none":"player"}set assetsLoadingUi(e){e==="none"?this.setAttribute(H,"none"):this.removeAttribute(H)}get muted(){return this.hasAttribute("muted")}set muted(e){e?this.setAttribute("muted",""):this.removeAttribute("muted")}get audioLocked(){return this.hasAttribute("audio-locked")}set audioLocked(e){e?this.setAttribute("audio-locked",""):this.removeAttribute("audio-locked")}_isLockedHostEnvironment(){if(typeof navigator>"u")return!1;const e=navigator.userAgent||"";return/\bClaude\/\d/.test(e)&&/\bElectron\b/.test(e)}_isAudioLocked(){return this.hasAttribute("audio-locked")||this._isLockedHostEnvironment()}_isSlideshowPlayer(){return this.closest("hyperframes-slideshow")!==null}_handleMutedChange(e){var t;if(e===null&&this._isAudioLocked()){this.setAttribute("muted","");return}this._media.updateMuted(e!==null),this._syncVideoAudio(),this._setIframeMediaMuted(e!==null),this._sendControl("set-muted",{muted:e!==null}),(t=this.controlsApi)==null||t.updateMuted(e!==null),this._emit(new Event("volumechange"))}_applyAudioLock(e){var t;e&&(this.muted=!0),(t=this.controlsApi)==null||t.setVolumeControlsHidden(e)}get volume(){return this._volume}set volume(e){this.setAttribute("volume",String(Math.max(0,Math.min(1,e))))}get disableClickToPlay(){return this.hasAttribute(Je)}set disableClickToPlay(e){this.toggleAttribute(Je,e)}get disableFullscreen(){return this.hasAttribute(Qe)}set disableFullscreen(e){this.toggleAttribute(Qe,e)}get loop(){return this.hasAttribute("loop")}set loop(e){e?this.setAttribute("loop",""):this.removeAttribute("loop")}get rangeStart(){return this._readSeconds(V)}set rangeStart(e){this._writeSeconds(V,e)}get rangeEnd(){return this._readSeconds(B)}set rangeEnd(e){this._writeSeconds(B,e)}_readSeconds(e){const t=this.getAttribute(e);return t===null?null:Number(t)}_writeSeconds(e,t){t==null?this.removeAttribute(e):this.setAttribute(e,String(t))}_hasPlayRange(){return this.hasAttribute(V)||this.hasAttribute(B)}_playRange(){return We(this.rangeStart,this.rangeEnd,this._duration).range}_sendPlayRange(e){const t=(e==null?void 0:e.end)??null;this._sendControl("set-play-range",{startSeconds:(e==null?void 0:e.start)??null,endSeconds:t})}_applyPlayRange(e){const{range:t,clamped:r}=We(this.rangeStart,this.rangeEnd,this._duration);this._sendPlayRange(t),this._ready&&(this._reportRangeClamp(t,r),t&&e&&!this._pendingPlay&&this._moveIntoPlayRange(t))}_reportRangeClamp(e,t){const r=t?`${this.rangeStart},${this.rangeEnd},${this._duration}`:"";if(r===this._rangeClampReported||(this._rangeClampReported=r,!t))return;const n={rangeStart:(e==null?void 0:e.start)??null,rangeEnd:(e==null?void 0:e.end)??null};this._emit(new CustomEvent("rangeclamped",{detail:{...n,duration:this._duration}}))}_moveIntoPlayRange(e){$e(this._currentTime,e,this._duration,this._runtimeFps)&&(this._paused?this.seek(e.start):this._jumpWhilePlaying(e.start))}_jumpWhilePlaying(e){this._directTimelineAdapter?(this._directTimelineAdapter.seek(e,!1),this._currentTime=e):this._runtimeOwnsPlayRange||(this.seek(e),this._enteringRange=!0,this._play(!1))}_clockStop(){const e=this._playRange(),t=(e==null?void 0:e.end)??this._duration;if(!e)return{end:t,shown:t};const r=ce(e,this._duration,this._runtimeFps);return{end:t,shown:r<t?(r+t)/2:r}}_sendControl(e,t={}){try{const r=this.iframe.contentWindow;return r?(r.postMessage({...t,source:"hf-parent",type:"control",action:e,...Dt(this._runtimeFps)},"*"),!0):((e==="set-runtime-data"||e==="clear-runtime-data")&&this._rejectRuntimeDataDelivery(t.channel,t.requestId,"Composition iframe is unavailable"),!1)}catch(r){return(e==="set-runtime-data"||e==="clear-runtime-data")&&this._rejectRuntimeDataDelivery(t.channel,t.requestId,r instanceof Error?r.message:String(r)),!1}}_deliverRuntimeData(e,t){if(!this.isConnected||!this._runtimeBridgeReady)return;const r=this._beginRuntimeDataDelivery(e);this._trySetRuntimeDataDirect(e,t,r)||this._sendControl("set-runtime-data",{channel:e,payload:t,requestId:r})}_deliverRuntimeDataClear(e){if(!this.isConnected||!this._runtimeBridgeReady)return;const t=this._beginRuntimeDataDelivery(e);this._tryClearRuntimeDataDirect(e,t)||this._sendControl("clear-runtime-data",{channel:e,requestId:t})}_trySetRuntimeDataDirect(e,t,r){var n;try{const o=(n=this.iframe.contentWindow)==null?void 0:n.__hyperframes;return typeof(o==null?void 0:o.setRuntimeData)!="function"?!1:(o.setRuntimeData(e,t,r),!0)}catch{return!1}}_tryClearRuntimeDataDirect(e,t){var r;try{const n=(r=this.iframe.contentWindow)==null?void 0:r.__hyperframes;return typeof(n==null?void 0:n.clearRuntimeData)!="function"?!1:(n.clearRuntimeData(e,t),!0)}catch{return!1}}_replayRuntimeData(){for(const[e,t]of this._runtimeData)this._deliverRuntimeData(e,t)}_beginRuntimeDataDelivery(e){const t=this._pendingRuntimeData.get(e);t&&window.clearTimeout(t.timeoutId),this._runtimeDataRequestId+=1;const r=this._runtimeDataRequestId,n=window.setTimeout(()=>{this._rejectRuntimeDataDelivery(e,r,`Runtime data delivery timed out after ${Ze}ms`)},Ze);return this._pendingRuntimeData.set(e,{requestId:r,timeoutId:n}),r}_resolveRuntimeDataDelivery(e,t){const r=this._takeRuntimeDataDelivery(e,t);r&&this._emit(new CustomEvent("runtimedataapplied",{detail:{channel:e,requestId:r.requestId}}))}_rejectRuntimeDataDelivery(e,t,r){const n=this._takeRuntimeDataDelivery(e,t);n&&this._emit(new CustomEvent("runtimedataerror",{detail:{channel:e,requestId:n.requestId,message:typeof r=="string"?r:String(r)}}))}_takeRuntimeDataDelivery(e,t){if(typeof e!="string"||typeof t!="number"||!Number.isSafeInteger(t))return null;const r=this._pendingRuntimeData.get(e);return!r||r.requestId!==t?null:(window.clearTimeout(r.timeoutId),this._pendingRuntimeData.delete(e),r)}_rejectAllRuntimeDataDeliveries(e){for(const[t,r]of[...this._pendingRuntimeData])this._rejectRuntimeDataDelivery(t,r.requestId,e)}_getSameOriginIframeDocument(){try{return this.iframe.contentDocument}catch{return null}}_setIframeMediaMuted(e){const t=this._getSameOriginIframeDocument();if(t)for(const r of t.querySelectorAll("video, audio"))S(r)&&(r.muted=e||r.defaultMuted)}_stopIframeMedia(){const e=this._getSameOriginIframeDocument();if(e)for(const t of e.querySelectorAll("video, audio"))S(t)&&t.pause()}_replayBridgeState(){this._sendControl("set-muted",{muted:this.muted}),this._sendControl("set-volume",{volume:this._volume}),this._sendControl("set-playback-rate",{playbackRate:this.playbackRate}),this._sendControl("set-native-media-sync-disabled",{disabled:this._isSlideshowPlayer()}),this._sendControl("set-web-audio-media-disabled",{disabled:this._isSlideshowPlayer()}),this._sendControl("set-idle-heartbeat",{slow:this.hasAttribute(de)}),this._sendDisplayScale()}_sendDisplayScale(){const e=Mt(this.iframe);e&&this._sendControl("set-display-scale",{scale:e})}_reloadShaderOptions(){if(!this._videoSource){if(this._abandonComposition("Shader options changed before runtime data was applied"),this.hasAttribute("srcdoc")){this._showDocument(this.getAttribute("srcdoc")||"");return}this.hasAttribute("src")&&this._loadSrc(this.getAttribute("src")||"")}}_navigateSrc(e){this._pendingPlay=!1,this._pauseForVideoSwitch(),this._abandonComposition("Composition navigated before runtime data was applied"),this._loadSrc(e)}_wantsVideo(){return rs(this.getAttribute("type"))&&!this.hasAttribute("srcdoc")}_pauseForVideoSwitch(){var e;!this._videoSource&&!this._wantsVideo()||(this._paused=!0,(e=this.controlsApi)==null||e.updatePlaying(!1))}_loadSrc(e){if(this._documentLoad++,this._wantsVideo()){this.iframe.removeAttribute("srcdoc"),this._loadVideo(e);return}if(this._teardownVideo(),this.hasAttribute("srcdoc")){this._navigateFrame({src:qe(this,e)});return}const t=Ke(e);if(t&&this.hasAttribute(O)&&t.origin===location.origin){this._showSealedSrc(e,t.href);return}this.probe.markNavigation(),this._writeSrcOverSrcdoc(e)}_writeSrcOverSrcdoc(e,t=!1){this.iframe.removeAttribute("srcdoc"),this._writeFrame({src:qe(this,e),read:t})}_navigateFrame(e){this.probe.markNavigation(),this._writeFrame(e)}_writeFrame(e){this.probe.frameWritten(),this._pageRead=!("src"in e)||e.read===!0,this._pageUnreadable=!1,"srcdoc"in e?e.srcdoc===null?this.iframe.removeAttribute("srcdoc"):this.iframe.srcdoc=e.srcdoc:this.iframe.src=e.src}_showDocument(e){const t=++this._documentLoad;if(!this.hasAttribute(O)){this._srcdocUrl=null,this._navigateFrame({srcdoc:ot(this,e)});return}this._pageRead=!0,this.probe.markPreparation(),this._showSealedDocument(e,void 0,t)}_showSealedDocument(e,t,r){Qi(this,e,t).then(n=>{r===this._documentLoad&&(this._srcdocUrl=t??null,this._writeFrame({srcdoc:n}))},()=>{r===this._documentLoad&&(this.probe.endNavigation(),this._emitError({message:ds}))})}_showSealedSrc(e,t){const r=++this._documentLoad;this._pageRead=!1,this.probe.markPreparation(),fetch(t,{mode:"no-cors",credentials:"same-origin"}).then(async n=>{if(!n.ok)throw new Error(`HTTP ${n.status}`);if(hs(n))return{bySrc:!0,read:!1};const o=ji(await n.arrayBuffer(),n.headers.get("content-type"));return st(o)?{bySrc:!0,read:!0}:{bySrc:!1,html:o,url:n.url||t}}).then(n=>{r===this._documentLoad&&(n.bySrc?(this._writeSrcOverSrcdoc(e,n.read),this._pageUnreadable=!n.read):this._showSealedDocument(n.html,n.url,r))},()=>{r===this._documentLoad&&this._writeSrcOverSrcdoc(e)})}_loadVideo(e){var n,o;this._videoSource||(this._videoSource=ns({onMetadata:a=>this._applyThenEmit(()=>this._onVideoReady(a)),onDurationChange:a=>this._applyTimelineDuration(a.duration),onResize:a=>this._applyVideoSize(a),onPlay:a=>{!a.paused&&this._paused&&this.play()},onPause:a=>{a.paused&&!a.ended&&!this._paused&&this.pause()},onTimeUpdate:()=>{document.hidden&&this._playRange()&&this._directTimelineClock.poll()},onError:(a,u)=>{this._paused||this.pause(),this._emitError({message:a,code:u})},onPlayRejected:a=>this._onVideoPlayRejected(a)}),this.container.appendChild(this._videoSource.video),this.iframe.hidden=!0,this.iframe.src="about:blank"),this.probe.endNavigation(),this.probe.stop();const{video:t,adapter:r}=this._videoSource;this._directTimelineAdapter=r,this._currentTime=0,this._duration=0,(n=this.controlsApi)==null||n.updateTime(0,0),this._syncVideoAudio(),(o=r.timeScale)==null||o.call(r,this.playbackRate),e?t.src=e:(t.removeAttribute("src"),t.load())}_teardownVideo(){this._videoSource&&(this._videoSource.destroy(),this._videoSource=null,this.iframe.hidden=!1)}_syncVideoAudio(){this._videoSource&&(this._videoSource.video.muted=this.muted,this._videoSource.video.volume=this._volume)}_onVideoReady(e){this._applyTimelineDuration(e.duration),this._applyVideoSize(e),this._ready=!0,this._dispatchReady(),this._waitForAssetsReady(null),this._afterEvents(()=>{this.hasAttribute("autoplay")&&this._paused&&this.play()})}_applyTimelineDuration(e){var t;!Number.isFinite(e)||e<=0||(this._setDuration(e),(t=this.controlsApi)==null||t.updateTime(this._currentTime,e))}_applyVideoSize(e){e.videoWidth>0&&e.videoHeight>0&&this._setCompositionSize(e.videoWidth,e.videoHeight)}_onVideoPlayRejected(e){e instanceof DOMException&&e.name==="NotAllowedError"&&(this._paused||this.pause(),this._emit(new CustomEvent("playbackerror",{detail:{source:"video",error:e}})))}_trySyncSeek(e){if(this._videoSource)return!1;try{const t=this.iframe.contentWindow,r=t==null?void 0:t.__player;return typeof(r==null?void 0:r.seek)!="function"?!1:(r.seek.call(r,e),!0)}catch{return!1}}_withDirectTimeline(e){const t=this._videoSource?null:this.probe.resolveDirectTimelineAdapter(),r=t||this._directTimelineAdapter;if(!r)return!1;try{return e(r),t&&t!==this._directTimelineAdapter&&this._applyTimelineDuration(t.duration()),this._directTimelineAdapter=r,!0}catch{return!1}}_tryDirectTimelineSeek(e){return this._withDirectTimeline(t=>{t.seek(e,!1),t.pause()})}_tryDirectTimelinePlay(){return this._withDirectTimeline(e=>void e.play())}_tryDirectTimelinePause(){return this._withDirectTimeline(e=>void e.pause())}_showPausedVideoTime(){var e;this._videoSource&&(this._currentTime=this._videoSource.video.currentTime,(e=this.controlsApi)==null||e.updateTime(this._currentTime,this._duration),this._emit(new CustomEvent("timeupdate",{detail:{currentTime:this._currentTime}})))}_startParentTickClock(){this._stopParentTickClock();const e=()=>{if(this._paused){this._parentTickRaf=null;return}this._sendControl("tick"),this._parentTickRaf=requestAnimationFrame(e)};this._parentTickRaf=requestAnimationFrame(e)}_stopParentTickClock(){this._parentTickRaf!==null&&(cancelAnimationFrame(this._parentTickRaf),this._parentTickRaf=null)}_onMessage(e){this._videoSource||this.probe.failed||this._fromLeftDocument(e)||this._applyThenEmit(()=>this._handleRuntimeMessage(e))}_fromLeftDocument(e){var r;const t=e.source===this.iframe.contentWindow&&((r=e.data)==null?void 0:r.documentId);return typeof t!="string"?!1:t===this._leftDocumentId?!0:(this._documentId=t,!1)}_handleRuntimeMessage(e){Ii(e,this.iframe.contentWindow,{getPlaybackState:()=>({currentTime:this._currentTime,duration:this._duration,paused:this._paused,lastUpdateMs:this._lastUpdateMs,enteringRange:this._enteringRange}),setPlaybackState:({currentTime:t,duration:r,paused:n,lastUpdateMs:o,enteringRange:a})=>{this._enteringRange=a===!0,this._currentTime=t,this._setDuration(r),this._paused=n,this._lastUpdateMs=o},getShaderLoadingMode:()=>j(this),shaderLoader:this.shaderLoader,setCompositionSize:(t,r)=>this._setCompositionSize(t,r),sendControl:(t,r)=>this._sendControl(t,r),getIframeDoc:()=>this.iframe.contentDocument,getCompositionUrl:()=>this.iframe.hasAttribute("srcdoc")?this._srcdocUrl:this.iframe.src||null,onRuntimeReady:()=>{this._runtimeBridgeReady=!0,this._replayBridgeState(),this._hasPlayRange()&&this._sendPlayRange(this._playRange()),this._replayRuntimeData()},onRuntimeAssetsReady:()=>{this._runtimeAssetsReadyGeneration===this._assetsGeneration&&this._settleAssetsReady(this._assetsGeneration)},onRuntimeDataApplied:(t,r)=>this._resolveRuntimeDataDelivery(t,r),onRuntimeDataError:(t,r,n)=>this._rejectRuntimeDataDelivery(t,r,n),onRuntimeTimelineReady:(t,r)=>this._onRuntimeTimelineReady(t,r),onStaticComposition:t=>this._onStaticComposition(t),onFrameError:t=>this.probe.reportFrameError(t),setBuffering:t=>this._setBuffering(t),setRuntimeFps:t=>{this._runtimeFps=t},setRuntimeOwnsPlayRange:t=>{this._runtimeOwnsPlayRange=t},setRuntimeAnnounces:t=>{this._runtimeAnnounces=t},shouldPromoteMediaAutoplayFallback:()=>!this._isSlideshowPlayer(),setScenes:t=>{this._scenes=t,this._emit(new CustomEvent("scenes",{detail:{scenes:t}}))},updateControlsTime:(t,r)=>{var n;return(n=this.controlsApi)==null?void 0:n.updateTime(t,r)},updateControlsPlaying:t=>{var r;return(r=this.controlsApi)==null?void 0:r.updatePlaying(t)},dispatchEvent:t=>this._emit(t),seek:t=>this.seek(t),play:()=>this.play(),getLoop:()=>this.loop,getPlayRange:()=>this._playRange(),media:this._media})}_onRuntimeTimelineReady(e,t){var a;if(this._awaitingLoad&&this._leftDocumentUnknown&&this._runtimeAnnounces&&!this._getSameOriginIframeDocument()){this._timelineHeldForLoad=!0;return}if(this._ready&&!this._readyBeforeRuntime)return;const n=this._readyBeforeRuntime;this._readyBeforeRuntime=!1,this.probe.stop(),this._setDuration(e),this._directTimelineAdapter=null,this._ready=!0,(a=this.controlsApi)==null||a.updateTime(this._currentTime,e),n||this._dispatchReady();const o=this._getSameOriginIframeDocument();o&&this._media.setupFromIframe(o),this._replayBridgeState(),this._setIframeMediaMuted(this.muted),this._waitForAssetsReady(o,t),this._playWhenWanted()}_onStaticComposition({durationSeconds:e,compositionSize:t}){var r;this._ready||this._getSameOriginIframeDocument()||(this.probe.stop(),this._setDuration(e),t&&this._setCompositionSize(t.width,t.height),this._ready=!0,this._readyBeforeRuntime=!0,(r=this.controlsApi)==null||r.updateTime(0,e),this._dispatchReady())}_onProbeReady(e){this._applyThenEmit(()=>this._applyProbeResult(e))}_applyProbeResult({duration:e,adapter:t,compositionSize:r}){var o;this._setDuration(e),this._directTimelineAdapter=t.kind==="direct-timeline"?t.timeline:null,r&&this._setCompositionSize(r.width,r.height),this._ready=!0,(o=this.controlsApi)==null||o.updateTime(0,e),this._dispatchReady();const n=this._getSameOriginIframeDocument();n&&this._media.setupFromIframe(n),this._setIframeMediaMuted(this.muted),this._waitForAssetsReady(n),this._playWhenWanted()}_waitForAssetsReady(e,t){this._clearAssetsLoadingShowTimer(),this._assetsReady=!1,this._painted=!1;const r=++this._assetsGeneration;if(!e){t===!1?(this._runtimeAssetsReadyGeneration=r,this._startAssetsLoadingOverlayTimer(r),setTimeout(()=>this._settleAssetsReady(r),oe)):this._settleAssetsReady(r);return}It(e,({timedOut:n})=>{r===this._assetsGeneration&&(n&&this._warnStuckAssets(e),this._settleAssetsReady(r))},{timeoutMs:oe}),this._assetsReady||this._startAssetsLoadingOverlayTimer(r)}_startAssetsLoadingOverlayTimer(e){this._assetsLoadingShowTimer=setTimeout(()=>{this._assetsLoadingShowTimer=null,!(e!==this._assetsGeneration||this._assetsReady)&&(this.setAttribute(ae,""),this.assetsLoadingUi!=="none"&&this.shaderLoader.showAssetsLoading())},et)}_setBuffering(e){if(e){if(this._bufferingShowTimer!==null||this.hasAttribute(J))return;this._bufferingShowTimer=setTimeout(()=>{this._bufferingShowTimer=null,this.setAttribute(J,""),this.assetsLoadingUi!=="none"&&this.shaderLoader.showAssetsLoading("Buffering","")},et);return}this._bufferingShowTimer!==null&&clearTimeout(this._bufferingShowTimer),this._bufferingShowTimer=null,this.hasAttribute(J)&&(this.removeAttribute(J),this.shaderLoader.hideAssetsLoading())}_hasPendingFirstFrameAssets(e){const{pendingMedia:t,pendingImages:r,fontsLoading:n}=Oe(e,{scope:xe});return t.length>0||r.length>0||n}_warnStuckAssets(e){const{pendingMedia:t,pendingImages:r,fontsLoading:n}=Oe(e,{scope:xe}),o=e.defaultView;console.warn(`[hyperframes-player] assets-loading timed out after ${oe}ms, playing anyway`,{stuckMedia:t.map(a=>a.currentSrc||a.getAttribute("src")||`<${a.tagName.toLowerCase()}>`),stuckImages:r.map(a=>a.currentSrc||a.getAttribute("src")||"<img>"),fontsLoading:n,computeReady:(o==null?void 0:o.__renderReady)===!0,documentHidden:e.hidden===!0})}_settleAssetsReady(e){e!==this._assetsGeneration||this._assetsReady||(this._clearAssetsLoadingShowTimer(),this._assetsReady=!0,this.removeAttribute(ae),this.shaderLoader.hideAssetsLoading(),this._emit(new Event("assetsready")),this.shaderLoader.whenHidden(()=>{e===this._assetsGeneration&&(this._painted=!0,this._emit(new Event("painted")))}),this._afterEvents(()=>{this._pendingPlay&&this.play()}))}_abandonComposition(e){this.probe.latchUntilNextLoad(),this.probe.stop(),this._ready=!1,this._readyBeforeRuntime=!1,this._awaitingLoad=!0,this._timelineHeldForLoad=!1,this._leftDocumentUnknown=this._documentId===null,this._leftDocumentId=this._documentId??this._leftDocumentId,this._documentId=null,this._readyDocument=null,this._invalidateAssetsWait(),this._releaseDocument(),this._runtimeBridgeReady=!1,this._rejectAllRuntimeDataDeliveries(e)}_releaseDocument(){this._runtimeOwnsPlayRange=!1,this._enteringRange=!1,this._directTimelineAdapter=null,this._directTimelineClock.stop(),this._stopParentTickClock(),this._setBuffering(!1),this.shaderLoader.reset(),this._media.resetForIframeLoad()}_invalidateAssetsWait(){this._clearAssetsLoadingShowTimer(),this._assetsReady=!1,this._painted=!1,this._assetsGeneration++,this.removeAttribute(ae),this.shaderLoader.hide()}_clearAssetsLoadingShowTimer(){this._assetsLoadingShowTimer!==null&&(clearTimeout(this._assetsLoadingShowTimer),this._assetsLoadingShowTimer=null)}_dispatchReady(){this._readyDocument=this._getSameOriginIframeDocument(),this.probe.endNavigation();const e={duration:this._duration,compositionWidth:this._compositionWidth,compositionHeight:this._compositionHeight,readyMs:this._videoSource?null:us(this.probe.elapsedMs()),loadLimitMs:this._videoSource?null:this.probe.limitMs};this._emit(new CustomEvent("ready",{detail:e})),this._rescale(),this._rangeClampReported="",this._hasPlayRange()&&this._applyPlayRange(!0)}_setDuration(e){e!==this._duration&&(this._duration=e,this._ready&&(this._emit(new CustomEvent("durationchange",{detail:{duration:e}})),this._hasPlayRange()&&this._applyPlayRange(!1)))}_setCompositionSize(e,t){const r=e!==this._compositionWidth||t!==this._compositionHeight;if(this._compositionWidth=e,this._compositionHeight=t,this.sizer.style.aspectRatio=`${e} / ${t}`,this._rescale(),!r)return;const n={compositionWidth:e,compositionHeight:t};this._emit(new CustomEvent("resize",{detail:n}))}_applyThenEmit(e){if(this._afterUpdate){e();return}const t=[];this._afterUpdate=t;const r=[],n=o=>{try{o()}catch(a){r.push(a)}};n(e);for(const o of t)n(o);if(this._afterUpdate=null,r.length>0)throw r[0]}_afterEvents(e){this._afterUpdate?this._afterUpdate.push(e):e()}_playWhenWanted(){this._afterEvents(()=>{(this.hasAttribute("autoplay")||this._pendingPlay)&&this.play()})}_emit(e){this._afterEvents(()=>this.dispatchEvent(e))}_emitError(e){this._afterEvents(()=>{this._errorHeard=!1;const t=this.onerror;this.dispatchEvent(new CustomEvent("error",{detail:e})),!this._errorHeard&&!t&&console.warn(`[hyperframes-player] error with no listener: ${e.message}`)})}addEventListener(e,t,r){super.addEventListener(e,e==="error"&&t?this._heardBy(t,Ye(r)):t,r)}removeEventListener(e,t,r){super.removeEventListener(e,e==="error"&&t?this._heardBy(t,Ye(r)):t,r)}_heardBy(e,t){if(this._errorStandInSet.has(e))return e;const r=this._errorStandIns.get(e)??new Map;this._errorStandIns.set(e,r);let n=r.get(t);return n||(n=o=>{this._errorHeard=!0,typeof e=="function"?e.call(this,o):e.handleEvent(o)},r.set(t,n),this._errorStandInSet.add(n)),n}_filmFromAnotherSite(){if(this.hasAttribute("srcdoc"))return!1;const e=Ke(this.getAttribute("src")??"");return e!==null&&e.origin!==location.origin}_rescale(){const e=ri(this,this.iframe,this._compositionWidth,this._compositionHeight);e&&this._sendDisplayScale(),!e&&this._ready&&!this._rescaleWarned&&(this._rescaleWarned=!0,console.warn("[hyperframes-player] rescale no-op after ready: zero-size player element",{src:this.getAttribute("src"),offsetWidth:this.offsetWidth,offsetHeight:this.offsetHeight,compositionWidth:this._compositionWidth,compositionHeight:this._compositionHeight}))}_onIframeLoad(){if(!this._connected||this._videoSource)return;const e=this._timelineHeldForLoad;this._awaitingLoad=!1,this._timelineHeldForLoad=!1;const t=this._getSameOriginIframeDocument();if(this._ready&&t===this._readyDocument){t&&this._hasPendingFirstFrameAssets(t)&&this._waitForAssetsReady(t),e&&this._sendControl("announce-timeline");return}this._ready=!1,this._readyBeforeRuntime=!1,this._invalidateAssetsWait(),this._releaseDocument(),this.probe.start(),e&&this._sendControl("announce-timeline")}_setupControls(){this.controlsApi||(this.controlsApi=ei(this.shadow,this.muted,this._volume,this.getAttribute("speed-presets"),{onPlay:()=>this.play(),onPause:()=>this.pause(),onSeek:e=>this.seek(e*this._duration),onScrubStart:()=>{this._scrubbing=!0},onScrubEnd:()=>{this._scrubbing=!1,this.seek(this._currentTime)},onSpeedChange:e=>void(this.playbackRate=e),onMuteToggle:()=>void(this.muted=!this.muted),onVolumeChange:e=>void(this.volume=e)},this._isAudioLocked()),this.controlsApi.updateTime(this._currentTime,this._duration),this.controlsApi.updatePlaying(!this._paused),this.controlsApi.updateSpeed(this.playbackRate))}get _audioOwner(){return this._media.audioOwner}get _parentMedia(){return this._media.entries}_mirrorParentMediaTime(e,t){this._media.mirrorTime(e,t)}_promoteToParentProxy(){this._media.promoteToParentProxy((e,t)=>this._mirrorParentMediaTime(e,t))}_observeDynamicMedia(e){this._media.setupFromIframe(e)}}customElements.get("hyperframes-player")||customElements.define("hyperframes-player",cs);export{cs as HyperframesPlayer,Zt as SPEED_PRESETS,U as formatSpeed,He as formatTime};
