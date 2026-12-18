export interface TvChannel {
  name: string;
  src?: string;
  page: string;
}

export interface CountryInfo {
  name: string;
  code: string;
  lat: number;
  lng: number;
  channels: TvChannel[];
}

export const COUNTRY_KEY = "nodish.country";

export function readChosenCountry(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(COUNTRY_KEY);
  } catch {
    return null;
  }
}

export function flagUrl(code: string): string {
  return `https://flagcdn.com/w80/${code}.png`;
}

export const COUNTRIES: CountryInfo[] = [
  {
    name: "India", code: "in", lat: 28.6139, lng: 77.209,
    channels: [
      { name: "DD News", page: "https://ddnews.gov.in/" },
      { name: "Sansad TV", page: "https://sansadtv.nic.in/" },
    ],
  },
  {
    name: "United States", code: "us", lat: 38.9, lng: -95.0,
    channels: [
      { name: "NASA TV", src: "https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8", page: "https://www.nasa.gov/nasatv" },
      { name: "Bloomberg TV", page: "https://www.bloomberg.com/live" },
    ],
  },
  {
    name: "United Kingdom", code: "gb", lat: 54.0, lng: -2.5,
    channels: [
      { name: "Sky News", page: "https://news.sky.com/watch-live" },
      { name: "BBC News", page: "https://www.bbc.com/news" },
    ],
  },
  {
    name: "France", code: "fr", lat: 46.6, lng: 2.4,
    channels: [
      { name: "France 24", src: "https://static.france24.com/live/F24_EN_LO_HLS/live_tv.m3u8", page: "https://www.france24.com/en/live" },
    ],
  },
  {
    name: "Germany", code: "de", lat: 51.1, lng: 10.4,
    channels: [
      { name: "DW English", src: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8", page: "https://www.dw.com/en/media-center/live-tv/s-100825" },
    ],
  },
  {
    name: "Qatar", code: "qa", lat: 25.3, lng: 51.2,
    channels: [
      { name: "Al Jazeera English", src: "https://live-hls-web-aje.getaj.net/AJE/index.m3u8", page: "https://www.aljazeera.com/live" },
    ],
  },
  {
    name: "Japan", code: "jp", lat: 36.2, lng: 138.2,
    channels: [
      { name: "NHK World", src: "https://nhkwlive-ojp.akamaized.net/hls/live/2003459/nhkwlive-ojp-en/index.m3u8", page: "https://www3.nhk.or.jp/nhkworld/en/live/" },
    ],
  },
  {
    name: "China", code: "cn", lat: 35.0, lng: 105.0,
    channels: [
      { name: "CGTN", page: "https://news.cgtn.com/" },
    ],
  },
  {
    name: "Australia", code: "au", lat: -25.3, lng: 133.8,
    channels: [
      { name: "ABC News", page: "https://www.abc.net.au/news" },
    ],
  },
  {
    name: "South Korea", code: "kr", lat: 36.5, lng: 127.9,
    channels: [
      { name: "Arirang TV", page: "https://www.arirang.com/" },
    ],
  },
  {
    name: "Singapore", code: "sg", lat: 1.35, lng: 103.82,
    channels: [
      { name: "CNA", page: "https://www.channelnewsasia.com/live" },
    ],
  },
  {
    name: "Canada", code: "ca", lat: 56.1, lng: -106.3,
    channels: [
      { name: "CBC News", page: "https://www.cbc.ca/news" },
    ],
  },
  {
    name: "Brazil", code: "br", lat: -10.8, lng: -52.9,
    channels: [
      { name: "TV Brasil", page: "https://tvbrasil.ebc.com.br/" },
    ],
  },
  {
    name: "Italy", code: "it", lat: 42.8, lng: 12.5,
    channels: [
      { name: "Rai News", page: "https://www.rainews.it/" },
    ],
  },
  {
    name: "New Zealand", code: "nz", lat: -41.0, lng: 172.0,
    channels: [
      { name: "RNZ", page: "https://www.rnz.co.nz/" },
    ],
  },
];
