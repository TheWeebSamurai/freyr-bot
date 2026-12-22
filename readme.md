# Well I have used some AI in the making of whatever this is

## Common Prompts that I used
- Beautify this code
- Make it so that it does this intead of this (to save time please forgive me)
- Make the design better

### Well this is free to use so go ahead :D

## Running

`cp .env.example .env` (or `npm run config-to-env` to convert an old `config.js`), fill it in, then `npm ci`, `npm run deploy-commands` and `npm start`. Tests: `npm test`.

Tickets are shared with the dashboard. The bot needs Manage Channels, Manage Roles, Manage Webhooks and Read Message History, and the Message Content intent. The backend calls it on `BOT_INTERNAL_PORT`; keep that port private.
