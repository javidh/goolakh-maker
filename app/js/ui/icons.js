// Inline SVG icons (ui/tokens.md "Icons"): 24x24, stroke currentColor, no fill.
const P = {
  today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.5"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>',
  progress: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  plan: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  feedback: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><circle cx="12" cy="12" r="1"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  skip: '<path d="M5 5l10 7-10 7z"/><path d="M19 5v14"/>',
  swap: '<path d="M7 4L3 8l4 4"/><path d="M3 8h13"/><path d="M17 20l4-4-4-4"/><path d="M21 16H8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  note: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 20h6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-6 1-9z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  "sound-on": '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  "sound-off": '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  upload: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-4.5"/>',
  alert: '<path d="M12 3L2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  "chevron-down": '<path d="M5 9l7 7 7-7"/>',
  place: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  "free-style": '<circle cx="12" cy="12" r="9"/><path d="M12 5.5l2.2 6.5L12 18.5 9.8 12z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sets: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  weight: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
  "arrow-up": '<path d="M12 19V5M6 11l6-6 6 6"/>',
  "arrow-down": '<path d="M12 5v14M6 13l6 6 6-6"/>',
  "arrow-flat": '<path d="M5 12h14M13 6l6 6-6 6"/>',
  "eq-barbell": '<path d="M5 12h14"/><rect x="5" y="7" width="2.5" height="10" rx=".5"/><rect x="2.5" y="9" width="2" height="6" rx=".5"/><rect x="16.5" y="7" width="2.5" height="10" rx=".5"/><rect x="19.5" y="9" width="2" height="6" rx=".5"/>',
  "eq-dumbbell": '<path d="M8 12h8"/><rect x="4" y="8" width="4" height="8" rx="1"/><rect x="16" y="8" width="4" height="8" rx="1"/>',
  "eq-machine": '<rect x="7" y="4" width="10" height="3.5" rx=".5"/><rect x="7" y="8.5" width="10" height="3.5" rx=".5"/><rect x="7" y="13" width="10" height="3.5" rx=".5"/><rect x="7" y="17.5" width="10" height="3.5" rx=".5"/><path d="M17 10.2h3"/>',
  "eq-cable": '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V17"/><path d="M8 17h8l-1 3H9z"/>',
  "eq-bodyweight": '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7 10h10M12 14l-3 7M12 14l3 7"/>',
  "eq-kettlebell": '<path d="M9 9a3 3 0 0 1 6 0"/><path d="M8 9h8l2 4a6 6 0 0 1-6 8 6 6 0 0 1-6-8z"/>',
  "eq-bench": '<path d="M3 11h18M6 11v7M18 11v7M10 11v4h4v-4"/>',
  "eq-other": '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="16" cy="12" r=".8"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  flat: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
};

export const EQUIPMENT_LABEL = { barbell: "Barbell", dumbbell: "Dumbbell", machine: "Machine", cable: "Cable", bodyweight: "Bodyweight", kettlebell: "Kettlebell", bench: "Bench", other: "Other" };

/** Equipment icon with its accessible label (ui/components.md "Equipment icon"). */
export function eqIcon(equipment, size = 20) {
  const s = icon("eq-" + (EQUIPMENT_LABEL[equipment] ? equipment : "other"));
  s.removeAttribute("aria-hidden");
  s.setAttribute("role", "img");
  s.setAttribute("aria-label", EQUIPMENT_LABEL[equipment] || "Other");
  s.style.width = s.style.height = size + "px";
  return s;
}

export function icon(name, cls = "") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "icon " + cls);
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = P[name] || "";
  return s;
}
