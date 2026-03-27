export interface CropTip {
  name: string;
  kinyarwandaName: string;
  tips: string[];
  pests: string[];
}

export const CROP_TIPS: Record<string, CropTip> = {
  maize: {
    name: "Maize",
    kinyarwandaName: "Ibigori",
    tips: [
      "Plant at the start of the rainy season.",
      "Apply NPK fertilizer at planting and urea at knee height.",
      "Use PICS bags for storage to prevent weevils."
    ],
    pests: ["Fall Armyworm (Udukoko mu bigori)", "Maize Weevils"]
  },
  beans: {
    name: "Beans",
    kinyarwandaName: "Ibishyimbo",
    tips: [
      "Use stakes for climbing beans to maximize yield.",
      "Rotate with maize or potatoes to maintain soil health.",
      "Harvest when pods are dry and brittle."
    ],
    pests: ["Bean Aphids", "Bean Fly"]
  },
  potatoes: {
    name: "Potatoes",
    kinyarwandaName: "Ibirayi",
    tips: [
      "Use certified seeds to avoid diseases.",
      "Hilling (earthing up) is essential for tuber development.",
      "Space rows 75cm apart and plants 30cm apart."
    ],
    pests: ["Late Blight (Imvura y'ibirayi)", "Potato Tuber Moth"]
  },
  coffee: {
    name: "Coffee",
    kinyarwandaName: "Ikawa",
    tips: [
      "Prune regularly to encourage new growth.",
      "Mulch to conserve moisture and suppress weeds.",
      "Apply organic manure annually."
    ],
    pests: ["Coffee Berry Borer", "Antestia Bug"]
  },
  rice: {
    name: "Rice",
    kinyarwandaName: "Umuceri",
    tips: [
      "Maintain consistent water levels in the paddy.",
      "Level the field perfectly before transplanting.",
      "Apply nitrogen in 3 split doses."
    ],
    pests: ["Rice Blast", "Stem Borers"]
  },
  cassava: {
    name: "Cassava",
    kinyarwandaName: "Imyumbati",
    tips: [
      "Use disease-free cuttings from trusted sources.",
      "Plant at a 45-degree angle for better root development.",
      "Harvest 12-18 months after planting."
    ],
    pests: ["Cassava Mosaic Disease", "Green Mite"]
  }
};

export const detectCrop = (text: string): string | null => {
  const lowerText = text.toLowerCase();
  if (lowerText.includes("maize") || lowerText.includes("ibigori")) return "maize";
  if (lowerText.includes("bean") || lowerText.includes("ibishyimbo")) return "beans";
  if (lowerText.includes("potato") || lowerText.includes("ibirayi")) return "potatoes";
  if (lowerText.includes("coffee") || lowerText.includes("ikawa")) return "coffee";
  if (lowerText.includes("rice") || lowerText.includes("umuceri")) return "rice";
  if (lowerText.includes("cassava") || lowerText.includes("imyumbati")) return "cassava";
  return null;
};
