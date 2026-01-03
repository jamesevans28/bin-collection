# Bin Reminder 🗑️

Never miss your bin collection day again! A community-powered web application for bin collection reminders across Australia. Residents contribute their collection schedules to help the whole neighborhood.

## Features

- 🔍 **Address Search**: Enter any Australian address to check for collection schedules
- 📅 **4-Week Calendar**: Supports councils with weekly, fortnightly, or 4-week rotation patterns
- 🔔 **Push Notifications**: Get reminded the evening before or morning of collection
- 👥 **Crowdsourced Data**: Community members contribute their collection schedules
- 📤 **Easy Sharing**: Share your schedule via WhatsApp, link, or native share
- 📱 **Mobile-Friendly PWA**: Install as an app on your phone
- 📆 **Calendar Export**: Download .ics file for Google Calendar, Outlook, etc.

## Tech Stack

- **Frontend**: TypeScript, Vite, Vanilla JS (no framework), PWA
- **Backend**: Node.js, Express, TypeScript
- **Database**: SQLite (better-sqlite3)
- **Geocoding**: OpenStreetMap Nominatim API
- **Push Notifications**: Web Push API with service workers

## Getting Started

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm 9+

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/bin-reminder.git
cd bin-reminder

# Install all dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start both frontend and backend in development mode
npm run dev
```

The app will be available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Backend Setup

### Database Initialization

The SQLite database is automatically created on first run. The database file is stored at `./data/bin-collection.db` by default.

```bash
# The database schema is created automatically when the server starts
# To manually initialize (useful for fresh installs):
npm run server
```

### Database Schema

The main tables are:

**`street_collections`** - Street-level collection schedules

- `id` - Unique identifier
- `street_name`, `suburb`, `postcode`, `state` - Address components
- `street_side` - 'odd', 'even', or 'all' (Australian streets have odd/even sides)
- `number_range_start`, `number_range_end` - Optional range for large streets with multiple zones
- `collection_day` - Day of the week (monday-saturday)
- `week_1_bins`, `week_2_bins`, `week_3_bins`, `week_4_bins` - JSON arrays of bin types
- `verification_count` - How many residents have confirmed this data

**`subscriptions`** - Push notification subscriptions

- Links users to street collections with their notification preferences

### Environment Variables

Create a `.env` file with:

```bash
# Server
PORT=3001
NODE_ENV=development

# Database
DATABASE_PATH=./data/bin-collection.db

# CORS (frontend URL)
CORS_ORIGIN=http://localhost:5173

# Push Notifications (generate with: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY=your_public_key_here
VAPID_PRIVATE_KEY=your_private_key_here
VAPID_EMAIL=mailto:your@email.com
```

### Generating VAPID Keys

For push notifications to work, you need VAPID keys:

```bash
# Generate new keys
npx web-push generate-vapid-keys

# Output will look like:
# Public Key: BKz4xxx...
# Private Key: abc123...

# Add these to your .env file
```

### Running the Backend Only

```bash
# Development mode with hot reload
npm run server:dev

# Production build
npm run build:server
npm run server:prod
```

## Project Structure

```
bin-reminder/
├── src/                    # Frontend source
│   ├── components/         # UI components (TypeScript)
│   ├── lib/               # Utilities (API client, router, store, icons)
│   ├── styles/            # CSS styles
│   ├── app.ts             # Main application class
│   └── main.ts            # Entry point
├── server/                 # Backend source
│   ├── routes/            # Express API routes
│   │   ├── address.ts     # Address search & data submission
│   │   ├── collection.ts  # Calendar generation
│   │   └── subscription.ts # Push notification subscriptions
│   ├── services/          # Business logic
│   │   ├── geocoding.ts   # Nominatim API wrapper
│   │   └── streetCollection.ts # Database operations
│   ├── workers/           # Background jobs
│   │   └── notifications.ts # Push notification sender
│   ├── database.ts        # SQLite setup & helpers
│   └── index.ts           # Express server entry point
├── shared/                 # Shared between frontend & backend
│   └── types.ts           # TypeScript interfaces & constants
├── public/                # Static assets
│   ├── logo.svg           # Application logo
│   ├── icons/             # PWA icons
│   └── manifest.webmanifest
├── data/                  # Database files (gitignored)
└── dist/                  # Build output (gitignored)
```

## API Endpoints

### Address & Data

| Endpoint                      | Method | Description                            |
| ----------------------------- | ------ | -------------------------------------- |
| `/api/address/search?q=`      | GET    | Search addresses via Nominatim         |
| `/api/address/lookup`         | POST   | Look up collection data for an address |
| `/api/address/submit`         | POST   | Submit new collection schedule         |
| `/api/address/stats`          | GET    | Get data coverage statistics           |
| `/api/address/collection/:id` | GET    | Get street collection by ID            |

### Collections

| Endpoint                           | Method | Description                             |
| ---------------------------------- | ------ | --------------------------------------- |
| `/api/collection/:id`              | GET    | Get collection calendar (next 12 weeks) |
| `/api/collection/:id/calendar.ics` | GET    | Download iCal file                      |

### Subscriptions

| Endpoint                                 | Method | Description                           |
| ---------------------------------------- | ------ | ------------------------------------- |
| `/api/subscription`                      | POST   | Create push notification subscription |
| `/api/subscription/vapid-key`            | GET    | Get VAPID public key                  |
| `/api/subscription/status/:collectionId` | GET    | Check subscription status             |

## How Collection Schedules Work

### Australian Street Numbering

Australian streets typically have:

- **Odd numbers** on one side (1, 3, 5, 7...)
- **Even numbers** on the other side (2, 4, 6, 8...)

Some large streets may have different collection zones:

- 1-99 Smith Street → Zone A (collects Monday)
- 100-199 Smith Street → Zone B (collects Tuesday)

### Bin Types

| Type          | Name            | Description                                |
| ------------- | --------------- | ------------------------------------------ |
| `garbage`     | General Waste   | Red lid - household rubbish                |
| `recycling`   | Recycling       | Yellow lid - paper, bottles, cans          |
| `green-waste` | Garden Organics | Green lid - garden waste only              |
| `fogo`        | FOGO            | Purple/maroon lid - food + garden organics |

### Collection Patterns

Most councils use one of these patterns:

- **Weekly**: Same bins every week
- **Fortnightly (2-week)**: Alternating Week A/Week B pattern
- **4-week rotation**: Some councils have 4-week cycles

The app stores up to 4 weeks of data. If week 3/4 aren't set, they default to week 1/2.

## Development

### Commands

```bash
# Development (frontend + backend)
npm run dev

# Frontend only
npm run dev:frontend

# Backend only
npm run server:dev

# Type checking
npm run typecheck

# Build for production
npm run build

# Lint
npm run lint
```

### Adding a New Feature

1. Update types in `shared/types.ts` if needed
2. Add/modify API routes in `server/routes/`
3. Create UI components in `src/components/`
4. Update styles in `src/styles/main.css`

## Deployment

### Frontend

The frontend builds to static files that can be hosted anywhere:

```bash
npm run build
# Output in ./dist

# Deploy to your hosting (Netlify, Vercel, S3, etc.)
```

### Backend

Options for backend hosting:

- **Railway** / **Render** - Easy Node.js hosting with SQLite support
- **Fly.io** - Edge deployment with persistent volumes
- **VPS** - Any Linux server with Node.js

For production, use a persistent volume for the SQLite database.

### Push Notifications Worker

Set up a cron job to send notifications:

```bash
# Run at 6:00 AM and 6:00 PM (your timezone)
0 6,18 * * * cd /path/to/app && npm run notify
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Adding Support for Your Council

If your council isn't well represented:

1. Search for your address in the app
2. If no data exists, add your collection schedule
3. Share with neighbors to grow the coverage!

## License

MIT License - see [LICENSE](LICENSE) for details.

---

Made with ♻️ in Australia
