// v6 · Bengaluru features (Today, Pods, Safe Run, Show-up & perks, Office crews). All behind flags (ui6/flags.js).
// Interface used by Kin, Club, the Create sheet and the event page. Each returns '' (or []) when its flag is off.
export function kinCardsHTML(ctx){ return ''; }        // CORE-01: Today window, your pod's next meet, live Safe Run banner
export function podsTabHTML(ctx){ return ''; }         // CORE-02: Club › Pods
export function hasPodsTab(){ return false; }          // whether Club shows the Pods segment
export function createTiles(){ return []; }            // CORE-03: extra Create tiles [{icon,label,act}] for the Together group
export function eventExtrasHTML(ev, ctx){ return ''; } // CORE-04: Safe Run / Show-up / perk blocks on an event page
export function clubBadgesHTML(club){ return ''; }     // CORE-02: Safe / verified / deposit badges on community cards
