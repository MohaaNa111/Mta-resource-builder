        // ===============================================
        // ⚙️ Smart MTA Resource Builder — server.js
        // by Mohamed — 2025 Edition
        // ===============================================

        const express = require("express");
        const fs = require("fs");
        const path = require("path");
        const archiver = require("archiver");
        const bodyParser = require("body-parser");

        const app = express();
        const PORT = 3000;

        // إعداد المسارات
        app.use(express.static(__dirname));
        app.use(bodyParser.json({ limit: "5mb" }));

        // 🧩 إنشاء meta.xml ديناميكي حسب الإدخالات
        function createMeta(name, author, version, desc, hasClient, hasServer) {
          let scripts = "";
          if (hasClient) scripts += `    <script src="client.lua" type="client" />\n`;
          if (hasServer) scripts += `    <script src="server.lua" type="server" />\n`;

          return `<?xml version="1.0" encoding="UTF-8"?>
        <meta>
          <info author="${author}" version="${version}" type="script" name="${name}" description="${desc}" />
        ${scripts}</meta>`;
        }

        // 🧠 دالة تنظيف المجلدات بعد الاستخدام
        function cleanup(folder, zipPath) {
          setTimeout(() => {
            fs.rmSync(folder, { recursive: true, force: true });
            fs.unlinkSync(zipPath, { force: true });
          }, 8000);
        }

        // 🔥 المسار الرئيسي لتوليد الموارد
        app.post("/generate", async (req, res) => {
          try {
            const { name, author, version, desc, clientCode, serverCode } = req.body;

            if (!name) return res.status(400).send("Missing resource name.");

            const folder = path.join(__dirname, "temp", name);
            const zipPath = path.join(__dirname, "temp", `${name}.zip`);

            fs.rmSync(folder, { recursive: true, force: true });
            fs.mkdirSync(folder, { recursive: true });

            const hasClient = !!clientCode.trim();
            const hasServer = !!serverCode.trim();

            // إنشاء الملفات حسب الإدخالات
            if (hasClient) fs.writeFileSync(path.join(folder, "client.lua"), clientCode);
            if (hasServer) fs.writeFileSync(path.join(folder, "server.lua"), serverCode);

            // إنشاء meta.xml
            fs.writeFileSync(
              path.join(folder, "meta.xml"),
              createMeta(name, author, version, desc, hasClient, hasServer)
            );

            // ضغط الملفات
            const output = fs.createWriteStream(zipPath);
            const archive = archiver("zip", { zlib: { level: 9 } });

            archive.pipe(output);
            archive.directory(folder, false);
            archive.finalize();

            output.on("close", () => {
              const file = fs.readFileSync(zipPath);
              res.setHeader("Content-Type", "application/zip");
              res.setHeader("Content-Disposition", `attachment; filename=${name}.zip`);
              res.send(file);
              cleanup(folder, zipPath);
            });
          } catch (err) {
            console.error("❌ Error generating resource:", err);
            res.status(500).send("Internal server error.");
          }
        });

        app.listen(PORT, () => {
          console.log(`🚀 MTA Resource Builder running at http://localhost:${PORT}`);
        });
