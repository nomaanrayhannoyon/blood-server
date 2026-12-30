# VitalDrop Server
# VitalDrop — Backend API

VitalDrop Backend is the server-side application of the VitalDrop Blood Donation Platform. It provides REST APIs for authentication, user management, donor search, donation requests, file uploads, payment processing, and other platform services.

**Live API:** https://vitaldrop-api.onrender.com/api

**Client Website:** https://blood-donation-client-blue.vercel.app/

**Repository:** https://github.com/nomaanrayhannoyon/blood-server

## Features

- **Authentication:** Secure user registration, login, session management, and logout.
- **Role-Based Authorization:** Support for Admin, Volunteer, and Donor permissions.
- **User Management:** Manage user information, roles, and account statuses.
- **Donor Management:** Retrieve and filter donors by blood group and location.
- **Donation Requests:** Create, retrieve, update, and manage donation requests.
- **Request Status Management:** Handle donation request status changes.
- **Location Validation:** Validate Bangladesh districts and upazilas.
- **Avatar Upload:** Handle profile image uploads through ImageBB.
- **Payment Integration:** Process payment-related operations using Stripe.
- **AI Chatbot Support:** Provide backend integration for blood-donation-related assistance.
- **Data Validation:** Validate incoming request data using Zod.
- **Database Integration:** Store application data using MongoDB and Mongoose.
- **API Security:** Apply authentication, authorization, validation, and secure configuration practices.

## Technologies Used

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Better Auth
- JWT
- Zod
- Stripe
- ImageBB API
- OpenRouter API integration

## Installation

Clone the repository:

```bash
git clone https://github.com/nomaanrayhannoyon/blood-server.git
```

Navigate to the project directory:

```bash
cd blood-server
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env` file in the server root directory.

Configure the following variables according to your server configuration:

```env
PORT=4000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:4000

CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:4000

IMAGEBB_API_KEY=your_imagebb_api_key

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

OPENROUTER_API_KEY=your_openrouter_api_key
```

**Important:**
- Never commit your `.env` file to GitHub.
- Keep MongoDB credentials and API keys private.
- Use production URLs and credentials in the deployment environment.
- Optional integrations require their respective API credentials.

## Run Locally

Start the development server using the development script configured in `package.json`:

```bash
npm run dev
```

The local API server should run on the configured port.

## Production Build

```bash
npm run build
npm run start
```

## Deployment

The backend is deployed on Render.

**Live API:** https://vitaldrop-api.onrender.com/api

The server uses MongoDB Atlas for database connectivity.

---

Developed as the backend of the VitalDrop Blood Donation Platform.