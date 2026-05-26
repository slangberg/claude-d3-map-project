export interface PinData {
  id: string;
  mapId: string;
  xPercent: number;
  yPercent: number;
  iconUrl: string | null;
  title: string;
  content: string;
  category: string;
  color: string;
  order: number;
}

export interface MapData {
  id: string;
  title: string;
  backgroundUrl: string;
  backgroundWidth: number;
  backgroundHeight: number;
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
