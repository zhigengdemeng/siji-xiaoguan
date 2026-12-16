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

// Shared 24 px bust with role-specific headwear, hair and collar.
const staffLooks: Record<string, [string, string, string, string]> = {
  aman: ['#88432d','#c26338','#456f70','<path fill="#e8a639" d="M4 7h16v2H4zM2 6h3v3H2z"/>'],
  tang: ['#572c39','#92464c','#be4750','<path fill="#4b2830" d="M1 4h6v6H1zm16 0h6v6h-6z"/><path fill="#ff8e8a" d="M17 5h5v3h-5zm1-1h3v5h-3z"/>'],
  azu: ['#3d4936','#61744a','#659142','<path fill="#fff5da" d="M4 3h4V1h8v2h4v4H4z"/><path fill="#e8c18e" d="M5 6h14v2H5z"/>'],
  he: ['#74615c','#c6b7a0','#465375','<path fill="#f9e3c6" d="M6 13h2v2h8v-2h2v5h-3v2H9v-2H6z"/><path fill="#77442d" d="M11 16h3v1h-3z"/>'],
  lin: ['#884426','#dd7d38','#8a7637','<path fill="#985126" d="M2 9h4v11H2zm16 0h4v11h-4z"/><path fill="#72942a" d="M16 5V2h2v2h2V3h3v2h-3v2h-4z"/>'],
  mai: ['#413540','#725872','#92572e','<path fill="#c68b48" d="M5 4h3V2h8v2h3v3H5z"/><path fill="#ffcd69" d="M2 6h20v2H2z"/><path fill="#614336" d="M7 10h10v1H7zm0 1h1v3H7zm5 0h1v3h-1zm5 0h1v3h-1zM8 14h4v1H8zm5 0h4v1h-4z"/>'],
};

export function employeeArt(id: string) {
  if (!staffLooks[id]) return staffPortrait;
  const [hair, light, coat, detail] = staffLooks[id];
  return `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#422b24" d="M7 3h10v2h2v3h1v8h-3v2h3v2h2v4H2v-4h2v-2h3v-2H4V7h1V5h2z"/>
    <path fill="${coat}" d="M4 21h2v-2h12v2h2v3H4z"/>
    <path fill="#fff1bc" d="M7 19h3v1h4v-1h3v2h-3v2h-4v-2H7z"/>
    <path fill="${hair}" d="M5 8h1V6h2V4h8v2h2v2h1v7H5z"/>
    <path fill="${light}" d="M7 7h2V5h6v1h2v2h-3V7h-3v1h-1v1H7z"/>
    <path fill="#ffce96" d="M7 11h3V9h2v2h2V9h2v1h1v5h-2v2H9v-2H7z"/>
    <path fill="#44251e" d="M9 11h1v2H9zm6 0h1v2h-1zm-4 4h3v1h-3z"/>
    <path fill="#ed9167" d="M7 13h2v1H7zm8 0h2v1h-2z"/>${detail}
  </svg>`;
}
