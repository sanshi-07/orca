import{B as r}from"./index-OVAc-ZMM.js";async function i(){const t=await r("/api/runtime.js");if(!t.ok)throw new Error(`HTTP ${t.status}`);return t.text()}export{i as getHyperframeRuntimeScript};
