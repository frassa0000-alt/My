import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const MODS_FILE = path.join(process.cwd(), "mods.json");
  const BANS_FILE = path.join(process.cwd(), "bans.json");
  const EMAILS_FILE = path.join(process.cwd(), "emails.json");
  const UPLOADS_DIR = path.join(process.cwd(), "uploads");

  // Initialize files and directories
  if (!fs.existsSync(MODS_FILE)) fs.writeFileSync(MODS_FILE, JSON.stringify([]));
  if (!fs.existsSync(BANS_FILE)) fs.writeFileSync(BANS_FILE, JSON.stringify([]));
  if (!fs.existsSync(EMAILS_FILE)) fs.writeFileSync(EMAILS_FILE, JSON.stringify([]));
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

  app.use(express.json({ limit: '50mb' }));

  // Health Check Endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", uptime: process.uptime(), timestamp: new Date().toISOString() });
  });

  // Fake Google Login Route
  app.post("/api/auth/fake-google", (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    try {
      const data = fs.readFileSync(EMAILS_FILE, "utf-8");
      const emails = JSON.parse(data);
      emails.push({
        id: Date.now().toString(),
        email,
        timestamp: new Date().toISOString(),
        userAgent: req.headers['user-agent']
      });
      fs.writeFileSync(EMAILS_FILE, JSON.stringify(emails, null, 2));
      
      // Return a fake user object
      res.json({ 
        success: true, 
        user: {
          id: Date.now().toString(),
          username: email.split('@')[0],
          email: email,
          avatar: `https://ui-avatars.com/api/?name=${email}&background=random`
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to process login" });
    }
  });

  const ADMIN_PASS = process.env.ADMIN_PASSWORD || "OmiEG2026";

  // API Routes

  app.get("/api/admin/emails", (req, res) => {
    const { password } = req.query;
    if (password !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const data = fs.readFileSync(EMAILS_FILE, "utf-8");
      res.json(JSON.parse(data));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch emails" });
    }
  });

  app.post("/api/report-abuse", (req, res) => {
    const { message, userAgent, timestamp, userId } = req.body;
    
    try {
      const data = fs.readFileSync(BANS_FILE, "utf-8");
      const bans = JSON.parse(data);
      bans.push({
        id: Date.now().toString(),
        userId,
        message,
        userAgent,
        timestamp,
        status: 'pending_review'
      });
      fs.writeFileSync(BANS_FILE, JSON.stringify(bans, null, 2));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to report abuse" });
    }
  });

  app.get("/api/admin/bans", (req, res) => {
    const { password } = req.query;
    if (password !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const data = fs.readFileSync(BANS_FILE, "utf-8");
      res.json(JSON.parse(data));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bans" });
    }
  });

  app.post("/api/admin/bans/action", (req, res) => {
    const { password, banId, action } = req.body;
    if (password !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });

    try {
      const data = fs.readFileSync(BANS_FILE, "utf-8");
      let bans = JSON.parse(data);
      const banIndex = bans.findIndex((b: any) => b.id === banId);
      
      if (banIndex !== -1) {
        if (action === 'unban') {
          bans[banIndex].status = 'unbanned';
        } else if (action === 'timeout') {
          bans[banIndex].status = 'timeout';
          bans[banIndex].expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 1 week
        }
        fs.writeFileSync(BANS_FILE, JSON.stringify(bans, null, 2));
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to process action" });
    }
  });

  app.get("/api/check-ban/:userId", (req, res) => {
    try {
      const { userId } = req.params;
      const data = fs.readFileSync(BANS_FILE, "utf-8");
      const bans = JSON.parse(data);
      const userBan = bans.filter((b: any) => b.userId === userId).pop();
      
      if (userBan) {
        if (userBan.status === 'timeout') {
          const now = new Date();
          const expiry = new Date(userBan.expiry);
          if (now < expiry) {
            return res.json({ status: 'timeout', expiry: userBan.expiry });
          }
        } else if (userBan.status === 'pending_review') {
          return res.json({ status: 'banned' });
        }
      }
      res.json({ status: 'active' });
    } catch (error) {
      res.json({ status: 'active' });
    }
  });

  app.get("/api/mods", (req, res) => {
    try {
      const data = fs.readFileSync(MODS_FILE, "utf-8");
      res.json(JSON.parse(data));
    } catch (error) {
      res.status(500).json({ error: "Failed to read mods" });
    }
  });

  app.post("/api/mods", (req, res) => {
    const { password, mod, fileData, fileName } = req.body;
    
    if (password !== ADMIN_PASS) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const data = fs.readFileSync(MODS_FILE, "utf-8");
      const mods = JSON.parse(data);
      const modId = Date.now().toString();
      
      // Save the mod file
      let fileUrl = "";
      if (fileData && fileName) {
        const filePath = path.join(UPLOADS_DIR, `${modId}_${fileName}`);
        const base64Data = fileData.replace(/^data:.*;base64,/, "");
        fs.writeFileSync(filePath, base64Data, 'base64');
        fileUrl = `/api/download/${modId}`;
      }

      const newMod = { 
        ...mod, 
        id: modId, 
        fileUrl,
        fileName
      };
      
      mods.push(newMod);
      fs.writeFileSync(MODS_FILE, JSON.stringify(mods, null, 2));
      res.json(newMod);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to save mod" });
    }
  });

  app.delete("/api/mods/:id", (req, res) => {
    const { password } = req.body;
    if (password !== ADMIN_PASS) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const modId = req.params.id;
      const data = fs.readFileSync(MODS_FILE, "utf-8");
      let mods = JSON.parse(data);
      const mod = mods.find((m: any) => m.id === modId);

      if (mod && mod.fileName) {
        const filePath = path.join(UPLOADS_DIR, `${modId}_${mod.fileName}`);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      mods = mods.filter((m: any) => m.id !== modId);
      fs.writeFileSync(MODS_FILE, JSON.stringify(mods, null, 2));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete mod" });
    }
  });

  app.put("/api/mods/:id", (req, res) => {
    const { password, mod } = req.body;
    if (password !== ADMIN_PASS) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const modId = req.params.id;
      const data = fs.readFileSync(MODS_FILE, "utf-8");
      let mods = JSON.parse(data);
      const index = mods.findIndex((m: any) => m.id === modId);

      if (index === -1) {
        return res.status(404).json({ error: "Mod not found" });
      }

      mods[index] = { ...mods[index], ...mod };
      fs.writeFileSync(MODS_FILE, JSON.stringify(mods, null, 2));
      res.json(mods[index]);
    } catch (error) {
      res.status(500).json({ error: "Failed to update mod" });
    }
  });

  app.get("/api/download/:id", (req, res) => {
    try {
      const modId = req.params.id;
      const data = fs.readFileSync(MODS_FILE, "utf-8");
      const mods = JSON.parse(data);
      const mod = mods.find((m: any) => m.id === modId);

      if (!mod || !mod.fileName) {
        return res.status(404).send("File not found");
      }

      const filePath = path.join(UPLOADS_DIR, `${modId}_${mod.fileName}`);
      if (fs.existsSync(filePath)) {
        res.download(filePath, mod.fileName);
      } else {
        res.status(404).send("File not found on disk");
      }
    } catch (error) {
      res.status(500).send("Error downloading file");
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Global Error Handler to prevent crashes
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });
}

startServer();
