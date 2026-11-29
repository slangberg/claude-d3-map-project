export interface PinData {
  id: string;
  mapId: string;
  xPercent: number;
  yPercent: number;
  /** Custom uploaded SVG, drawn as an <image> (keeps its own colours) */
  iconUrl: string | null;
  /** Gallery icon reference like "filled/park", drawn inline in the pin colour */
  iconName: string | null;
  /** Inner SVG markup for `iconName`, looked up on the server */
  iconBody: string | null;
  title: string;
  content: string;
  category: string;
  color: string;
  /** Hotspot only: drawn as a solid dot in the editor, invisible (but clickable) in the viewer */
  invisible: boolean;
  /** Outline for the default dot and gallery icons; null = no outline */
  outlineColor: string | null;
  order: number;
}

export interface MapData {
  id: string;
  title: string;
  backgroundUrl: string;
  backgroundWidth: number;
  backgroundHeight: number;
  /** Pin scale at zoom 1 (pins hold this on-screen size while zooming) */
  pinSize: number;
  /** Largest pin scale reached when zooming out */
  pinMaxSize: number;
  pins: PinData[];
  createdAt: string;
  updatedAt: string;
}

export interface MapSummary {
  id: string;
  title: string;
  backgroundUrl: string;
  updatedAt: string;
}

export type NewPinPayload = {
  mapId: string;
  xPercent: number;
  yPercent: number;
  title: string;
  content: string;
  iconUrl?: string | null;
};

export type UpdatePinPayload = {
  id: string;
  xPercent?: number;
  yPercent?: number;
  title?: string;
  content?: string;
  iconUrl?: string | null;
};
