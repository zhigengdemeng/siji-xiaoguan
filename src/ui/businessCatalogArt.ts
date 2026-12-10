const dishes: Record<string, string> = {
  vegetable_soup: `
    <path fill="#583529" d="M3 8h18v9h-2v3H5v-3H3z"/>
    <path fill="#dbaf76" d="M5 10h14v7h-2v2H7v-2H5z"/>
    <path fill="#fbdb8e" d="M5 9h14v5H5z"/>
    <path fill="#d57539" d="M6 11h4v2H6zm9-1h3v3h-3z"/>
    <path fill="#6d8544" d="M11 10h3v2h-3z"/>
    <path fill="#fef0ce" d="M9 17h6v1H9zM8 4h1v2H8zm7-1h1v3h-1z"/>`,
  apple_pie: `
    <path fill="#583529" d="M3 12h2V9h3V7h8v2h3v3h2v6h-2v2H5v-2H3z"/>
    <path fill="#cc7a36" d="M5 13h14v5H5z"/>
    <path fill="#edb763" d="M5 12h2V9h10v3h2v3H5z"/>
    <path fill="#fbe29e" d="M8 10h2v2H8zm3 2h2v2h-2zm3-2h2v2h-2z"/>
    <path fill="#a94a37" d="M11 16h7v1h-7z"/>`,
  mushroom_egg: `
    <path fill="#583529" d="M3 9h2V7h14v2h2v8h-2v2H5v-2H3z"/>
    <path fill="#8c6554" d="M5 9h14v8H5z"/>
    <path fill="#fff0cc" d="M7 11h2V9h6v2h3v4h-3v1H9v-1H7z"/>
    <path fill="#edaa47" d="M10 11h4v3h-4z"/>
    <path fill="#a35d44" d="M5 7h4v2H5zm11 7h3v2h-3z"/>
    <path fill="#829052" d="M7 14h1v2H7zm9-4h2v1h-2z"/>`,
  berry_bread: `
    <path fill="#583529" d="M3 11h3V8h4V6h8v2h3v3h1v6h-3v3H4v-2H2v-5h1z"/>
    <path fill="#c98340" d="M4 12h3V9h4V8h7v2h2v6h-3v2H4z"/>
    <path fill="#ebbb72" d="M5 13h4v-3h7v2h3v3h-4v2H5z"/>
    <path fill="#785071" d="M7 13h2v2H7zm4-2h2v2h-2zm4 3h2v2h-2z"/>`,
};

export function dishIcon(id: string): string {
  return `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${dishes[id] ?? dishes.vegetable_soup}</svg>`;
}

export const staffPortrait = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="currentColor" d="M8 4h8v2h2v10h-3v2h4v2h2v4H3v-4h2v-2h4v-2H6V6h2z"/>
  <path fill="#f4d8ad" d="M8 8h7v2h1v4h-2v2h-4v-2H8z"/>
  <path fill="currentColor" d="M9 11h1v1H9zm5 0h1v1h-1z"/>
  <path fill="#fae8c1" d="M9 18h2v2h2v-2h2v2h-2v2h-2v-2H9z"/>
</svg>`;
