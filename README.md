# Latiff Mohammed — Developer Portfolio

A responsive portfolio built with HTML, Tailwind CSS, and JavaScript, served by a Node.js/Express backend. Contact submissions are validated and sent to the configured inbox by SMTP; messages are not saved to a database.

## Requirements

- Node.js 20 or newer
- SMTP credentials for a mail provider

## Run locally

1. Copy `.env.example` to `.env`.
2. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_TO`. `MAIL_FROM` is optional and should be a sender address verified by your SMTP provider.
3. Install packages and build the Tailwind stylesheet:

   ```sh
   npm install
   npm run build
   ```

4. Start the server:

   ```sh
   npm start
   ```

5. Open `http://localhost:3000`.

The SMTP credentials are kept in `.env`, which is excluded from version control. The form's email address is used only as the reply-to address.

## Security

- Helmet security headers and a restrictive Content Security Policy.
- Contact endpoint accepts bounded JSON payloads, validates and normalizes every field, and rejects cross-origin browser submissions.
- Rate limit of five contact submissions per IP per 15 minutes.
- SMTP uses authenticated transport and requires TLS 1.2 or newer.
- The backend sends plain-text email to `MAIL_TO`; it does not persist contact messages.

Deploy behind HTTPS and configure the hosting platform's SMTP credentials as environment variables.

## Tests

```sh
npm test
```
