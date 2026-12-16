// v6 · Organisers (web dashboard ORG-01…07, ORG-S1/S2, OFF-ADMIN) and member-side gym features (ORGM-01…05).
// All behind flags (ui6/flags.js). Interface used by the member app; each returns '' when its flag is off.
export function ownerQuickHTML(club, ctx){ return ''; } // ORGM-05: owner quick view on a community page
export function gymPageHTML(club, ctx){ return ''; }    // ORGM-01: branded gym page blocks
export function meRowsHTML(ctx){ return ''; }           // ME-02: "Organiser dashboard" row for owners
