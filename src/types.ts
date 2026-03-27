export interface Message {
  id: string;
  uid: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
  image?: {
    data: string; // base64
    mimeType: string;
  };
}

export interface WeatherData {
  name: string;
  main: {
    temp: number;
    humidity: number;
    feels_like: number;
  };
  weather: Array<{
    description: string;
    icon: string;
    main: string;
  }>;
  wind: {
    speed: number;
  };
}

export interface Tip {
  id: string;
  title: string;
  content: string;
  category: "crops" | "pests" | "soil" | "general";
}

export interface MarketPrice {
  id: string;
  crop: string;
  price: number;
  unit: string;
  region: string;
  trend: "up" | "down" | "stable";
  change?: string;
  updatedAt: number;
}
