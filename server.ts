import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON and URL-encoded bodies
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- GitHub Marketplace Webhook Handler ---
  // This endpoint handles events like marketplace_purchase, cancellation, etc.
  app.post("/api/webhooks/github", (req, res) => {
    const event = req.headers["x-github-event"];
    const payload = req.body;

    console.log(`Received GitHub Webhook: ${event}`);

    // Verify the webhook secret (Implementation recommended for production)
    // const signature = req.headers["x-hub-signature-256"];
    
    switch (event) {
      case "marketplace_purchase":
        console.log("Marketplace Purchase Event:", payload.action);
        // Handle purchase, upgrade, or cancellation
        break;
      default:
        console.log(`Unhandled event type: ${event}`);
    }

    res.status(200).json({ status: "received" });
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", version: "1.0.0" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 SonicMaster Server running on http://localhost:${PORT}`);
    console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/webhooks/github`);
  });
}

startServer();
