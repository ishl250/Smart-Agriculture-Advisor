import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Market Prices API
  app.get("/api/market-prices", (req, res) => {
    const prices = [
      { crop: "Maize (Ibigori)", price: "450 RWF/kg", market: "Kigali", trend: "up" },
      { crop: "Beans (Ibishyimbo)", price: "800 RWF/kg", market: "Musanze", trend: "down" },
      { crop: "Potatoes (Ibirayi)", price: "350 RWF/kg", market: "Rubavu", trend: "stable" },
      { crop: "Coffee (Ikawa)", price: "1200 RWF/kg", market: "Huye", trend: "up" },
    ];
    res.json(prices);
  });

  // Crop Info API
  app.get("/api/crop-info", (req, res) => {
    const { crop } = req.query;
    const cropData: Record<string, any> = {
      maize: {
        planting: "Plant at the beginning of the rainy season (September or February).",
        spacing: "75cm between rows, 25cm between plants.",
        fertilizer: "Apply DAP at planting and Urea as top dressing.",
        pests: "Fall Armyworm is a major threat. Use Cypermethrin if needed."
      },
      beans: {
        planting: "Requires well-drained soil. Plant in September or February.",
        spacing: "40cm between rows, 10cm between plants.",
        fertilizer: "Use organic compost and NPK.",
        pests: "Bean aphids and bean fly."
      },
      potatoes: {
        planting: "Best in volcanic soils (North). Plant in September or February.",
        spacing: "60cm between rows, 30cm between plants.",
        fertilizer: "Requires high potassium. Use NPK 17-17-17.",
        pests: "Late blight (Imvura y'ibirayi)."
      }
    };

    const info = cropData[String(crop).toLowerCase()] || { error: "Crop info not found." };
    res.json(info);
  });

  // Weather Proxy (Optional, but good for orchestration)
  app.get("/api/weather", async (req, res) => {
    const { lat, lon, city } = req.query;
    const apiKey = process.env.VITE_OPENWEATHER_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ error: "Weather API key not configured" });
    }

    try {
      let url = "";
      if (city) {
        url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;
      } else if (lat && lon) {
        url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
      } else {
        return res.status(400).json({ error: "Missing location parameters" });
      }

      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch weather data" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
