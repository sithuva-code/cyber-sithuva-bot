const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const P = require("pino");
const qrcode = require("qrcode-terminal");
const axios = require("axios");
const ytdl = require("ytdl-core");

const startTime = Date.now();

// 🔥 SETTINGS OBJECT
let settings = {
  autoReact: false,
  autoReply: true,
  autoRead: false,
  autoTyping: true,
  statusReact: true,
  antiCall: true,
  oneView: false
};

// 🔥 NUMBER MAP
const settingMap = {
  "8": "autoRead",
  "9": "autoTyping",
  "11": "statusReact",
  "14": "autoReply",
  "20": "autoReact",
  "22": "antiCall",
  "23": "oneView"
};

// TEXT GETTER
const getText = (m) => {
  return (
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    ""
  );
};

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: P({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, qr, lastDisconnect }) => {
    if (qr) {
      console.log("📱 Scan QR:");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("✅ CONNECTED");

      const jid = sock.user.id.split(":")[0] + "@s.whatsapp.net";

      await sock.sendMessage(jid, {
        image: { url: "./bot.jpg" },
        caption: `
╭━━━〔 𝐒𝐈𝐓𝐇𝐔-𝐌𝐃 〕━━━┈⊷
┃ 🟢 *BOT IS ONLINE NOW!*
┃ ◈ Prefix: [ . ]
┃ ◈ Mode: PUBLIC
╰━━━━━━━━━━━━━━━┈⊷
`
      });
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      if (reason !== DisconnectReason.loggedOut) {
        setTimeout(startBot, 5000);
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const m = messages[0];
    if (!m.message) return;

    const jid = m.key.remoteJid;
    const text = getText(m).toLowerCase().trim();

    if (!text) return;

    // ⚡ AUTO REACT
    if (settings.autoReact) {
      sock.sendMessage(jid, {
        react: { text: "⚡", key: m.key }
      }).catch(() => {});
    }

    // 🔥 SETTINGS REPLY SYSTEM (IMPORTANT)
    if (/^\d+\s+(on|off)$/i.test(text)) {
      const [num, val] = text.split(" ");
      const key = settingMap[num];

      if (key) {
        settings[key] = val === "on";

        return sock.sendMessage(jid, {
          text: `✅ *${key}* updated to: *${settings[key].toString().toUpperCase()}*`
        });
      }
    }

    if (!text.startsWith(".")) return;

    const args = text.split(" ");
    const cmd = args[0];

    // ================= SETTINGS =================
    if (cmd === ".settings") {
      return sock.sendMessage(jid, {
        image: { url: "./bot.jpg" },
        caption: `
⚡ *SITHU-MD PREMIUM DASHBOARD* ⚡

 *—「 BOT SETTINGS 」—*

08. 📩 Auto Read: ${settings.autoRead ? "ON" : "OFF"}
09. ⌨️ Auto Typing: ${settings.autoTyping ? "ON" : "OFF"}
11. ❤️ Status React: ${settings.statusReact ? "ON" : "OFF"}
14. 🤖 Auto Reply: ${settings.autoReply ? "ON" : "OFF"}
20. ⚡ Auto React: ${settings.autoReact ? "ON" : "OFF"}
22. 📞 Anti-Call: ${settings.antiCall ? "ON" : "OFF"}
23. 👁️ One View Save: ${settings.oneView ? "ON" : "OFF"}

–––––––––––––––––––––––
Reply like: *20 on* or *20 off*
`
      });
    }

    // ================= MENU =================
    if (cmd === ".menu") {
      return sock.sendMessage(jid, {
        image: { url: "./bot.jpg" },
        caption: `
╭━〔 𝐒𝐈𝐓𝐇𝐔-𝐌𝐃 〕━··๏
┃ 👑 Owner : SITHUM
┃ ⚙️ Mode : PUBLIC
┃ 🔣 Prefix : .
╰━━━━━━━━━━━━━━┈⊷

╭━〔 DOWNLOAD 〕━
┃ .song
┃ .video
┃ .tt
┃ .fb
┃ .apk
┃ .cinesubz
╰━━━━━━━━━━━━━━
`
      });
    }

    // ================= SONG =================
    if (cmd === ".song") {
      return sock.sendMessage(jid, { text: "🎵 Coming Soon..." });
    }

    // ================= VIDEO =================
    if (cmd === ".video") {
      return sock.sendMessage(jid, { text: "🎬 Coming Soon..." });
    }

    // ================= TIKTOK =================
    if (cmd === ".tt") {
      if (!args[1]) return;

      try {
        const res = await axios.get(`https://tikwm.com/api/?url=${args[1]}`);
        await sock.sendMessage(jid, {
          video: { url: res.data.data.play },
          caption: "TikTok Download"
        });
      } catch {
        sock.sendMessage(jid, { text: "❌ Failed" });
      }
    }

    // ================= FACEBOOK =================
    if (cmd === ".fb") {
      return sock.sendMessage(jid, { text: "📘 FB Download Soon..." });
    }

    // ================= APK =================
    if (cmd === ".apk") {
      return sock.sendMessage(jid, { text: "📱 APK Search Soon..." });
    }

    // ================= CINESUBZ =================
    if (cmd === ".cinesubz") {
      return sock.sendMessage(jid, { text: "🎥 Movie Search Soon..." });
    }
  });
}

startBot();
