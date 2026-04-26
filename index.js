const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const P = require("pino");
const qrcode = require("qrcode-terminal");
const readline = require("readline");
const ytdl = require("ytdl-core");
const axios = require("axios");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askNumber() {
  return new Promise((resolve) => {
    rl.question("📱 Enter number (947XXXXXXXX): ", (num) => {
      resolve((num || "").trim());
    });
  });
}

const startTime = Date.now();

const getText = (msg) => {
  return (
    msg.message?.conversation ||
    msg.message?.extendedTextMessage?.text ||
    msg.message?.imageMessage?.caption ||
    msg.message?.videoMessage?.caption ||
    ""
  );
};

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth/session");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: P({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  let asked = false;

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {

    if (qr) {
      console.log("📱 Scan QR:");
      qrcode.generate(qr, { small: true });

      if (!asked) {
        asked = true;
        const number = await askNumber();
        if (number.length >= 11) {
          const code = await sock.requestPairingCode(number);
          console.log("🔑 Pairing Code:", code);
        }
      }
    }

    if (connection === "open") {
      console.log("✅ CONNECTED");

      try {
        const jid = sock.user.id.split(":")[0] + "@s.whatsapp.net";

        const msg = `
╭━━━〔 𝘊𝘠𝘉𝘌𝘙-𝘚𝘐𝘛𝘏𝘜𝘝𝘈 〕━━━┈⊷
┃ 🟢 *BOT IS ONLINE NOW!*
┃ ◈ Prefix: [ . ]
┃ ◈ Mode: PUBLIC
╰━━━━━━━━━━━━━━━┈⊷
`;

        await sock.sendMessage(jid, {
          image: { url: "./bot.jpg" },
          caption: msg
        });

      } catch {}
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      if (reason !== DisconnectReason.loggedOut) {
        setTimeout(startBot, 3000);
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg?.message) return;

    const jid = msg.key.remoteJid;
    const text = getText(msg).toLowerCase().trim();

    // 🔥 AUTO REACT
    try {
      await sock.sendMessage(jid, {
        react: { text: "⚡", key: msg.key }
      });
    } catch {}

    // 📜 COMMANDS
    if (text && text.startsWith(".")) {
      const args = text.split(" ");
      const cmd = args[0].slice(1);

      // MENU
      if (cmd === "menu") {
        const uptime = Math.floor((Date.now() - startTime) / 60000);

        const menu = `
╭━〔 𝘊𝘠𝘉𝘌𝘙-𝘚𝘐𝘛𝘏𝘜𝘝𝘈 〕━··๏
┃ 👑 Owner : SITHUM HASARAL
┃ ⚙️ Mode : PUBLIC
┃ 🔣 Prefix : .
╰━━━━━━━━━━━━━━┈⊷

╭━〔 SYSTEM 〕━··๏
┃ ⏱ Uptime : ${uptime} min
┃ 🤖 Version : 4.0
╰━━━━━━━━━━━━━━┈⊷

╭━〔 COMMANDS 〕━··๏
┃ .menu
┃ .alive
┃ .ping
┃ .yt <link>
┃ .tt <link>
╰━━━━━━━━━━━━━━┈⊷
`;

        await sock.sendMessage(jid, {
          image: { url: "./bot.jpg" },
          caption: menu
        });
      }

      // ALIVE
      if (cmd === "alive") {
        await sock.sendMessage(jid, {
          text: "🚀 BOT IS RUNNING"
        });
      }

      // PING
      if (cmd === "ping") {
        await sock.sendMessage(jid, {
          text: "🏓 Pong!"
        });
      }

      // YOUTUBE DOWNLOAD
      if (cmd === "yt") {
        if (!args[1]) return sock.sendMessage(jid, { text: "❌ Give YouTube link" });

        try {
          const info = await ytdl.getInfo(args[1]);
          const url = ytdl.chooseFormat(info.formats, { quality: "18" }).url;

          await sock.sendMessage(jid, {
            video: { url },
            caption: "⬇️ Downloaded from YouTube"
          });

        } catch {
          sock.sendMessage(jid, { text: "❌ Download failed" });
        }
      }

      // TIKTOK DOWNLOAD (API)
      if (cmd === "tt") {
        if (!args[1]) return sock.sendMessage(jid, { text: "❌ Give TikTok link" });

        try {
          const res = await axios.get(`https://tikwm.com/api/?url=${args[1]}`);
          const video = res.data.data.play;

          await sock.sendMessage(jid, {
            video: { url: video },
            caption: "⬇️ TikTok Downloaded"
          });

        } catch {
          sock.sendMessage(jid, { text: "❌ TikTok failed" });
        }
      }
    }
  });
}

startBot();