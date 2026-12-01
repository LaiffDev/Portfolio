"use strict";

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const nodemailer = require("nodemailer");
const path = require("node:path");

const publicDirectory = path.join(__dirname, "public");

function validateContact(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Please provide your name, email address, and message." };
  }

  const { fullName, email, message } = body;
  if (
    typeof fullName !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string"
  ) {
    return { error: "Please provide your name, email address, and message." };
  }

  const normalized = {
    fullName: fullName.trim(),
    email: email.trim(),
    message: message.trim(),
  };

  if (
    normalized.fullName.length < 2 ||
    normalized.fullName.length > 100 ||
    /[\r\n<>]/.test(normalized.fullName)
  ) {
    return { error: "Please enter a name between 2 and 100 characters." };
  }

  if (
    normalized.email.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(normalized.email)
  ) {
    return { error: "Please enter a valid email address." };
  }

  if (normalized.message.length < 10 || normalized.message.length > 5000) {
    return { error: "Please enter a message between 10 and 5000 characters." };
  }

  return { value: normalized };
}

function createApp({ sendMail, mailTo } = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: "10kb", type: "application/json" }));
  app.use(express.static(publicDirectory, { index: false, maxAge: "1h" }));

  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many messages. Please try again in a little while." },
  });

  app.post("/api/contact", contactLimiter, async (req, res) => {
    const origin = req.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== req.get("host")) {
          return res.status(403).json({ error: "This request could not be verified." });
        }
      } catch {
        return res.status(403).json({ error: "This request could not be verified." });
      }
    }

    const { error, value } = validateContact(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    if (typeof sendMail !== "function" || !mailTo) {
      console.error("Contact email delivery is not configured.");
      return res.status(503).json({ error: "Messages are temporarily unavailable. Please email me directly." });
    }

    try {
      await sendMail({
        to: mailTo,
        replyTo: value.email,
        subject: "New portfolio contact message",
        text: `Name: ${value.fullName}\nEmail: ${value.email}\n\n${value.message}`,
      });
      return res.status(200).json({ message: "Your message has been sent." });
    } catch (deliveryError) {
      console.error("Contact message delivery failed:", deliveryError.message);
      return res.status(502).json({ error: "Your message could not be delivered. Please try again later." });
    }
  });

  app.get("*path", (req, res) => {
    res.sendFile(path.join(publicDirectory, "index.html"));
  });

  app.use((err, req, res, next) => {
    if (err.type === "entity.too.large") {
      return res.status(413).json({ error: "Your message is too large." });
    }
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Please submit a valid message." });
    }
    console.error("Request failed:", err.message);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}

function getMailConfig(env = process.env) {
  const required = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_TO"];
  const missing = required.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required mail configuration: ${missing.join(", ")}. Copy .env.example to .env and configure SMTP.`);
  }

  const port = Number(env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number.");
  }

  return {
    host: env.SMTP_HOST,
    port,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.MAIL_FROM || env.SMTP_USER,
    to: env.MAIL_TO,
  };
}

if (require.main === module) {
  try {
    const mail = getMailConfig();
    const transporter = nodemailer.createTransport({
      host: mail.host,
      port: mail.port,
      secure: mail.port === 465,
      requireTLS: mail.port !== 465,
      auth: { user: mail.user, pass: mail.pass },
      tls: { minVersion: "TLSv1.2" },
    });
    const app = createApp({
      sendMail: (options) => transporter.sendMail({ from: mail.from, ...options }),
      mailTo: mail.to,
    });
    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be a valid port number.");
    }
    app.listen(port || 3000, () => {
      console.log(`Portfolio available at http://localhost:${port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { createApp, getMailConfig, validateContact };
