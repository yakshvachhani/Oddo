# GlobeTrotter – Personalized Travel Planning

GlobeTrotter is a modern, responsive travel-planning platform built to make multi-city trip planning simple and organized. It helps users discover destinations, create and manage itineraries, track budgets, save destinations, and share trips with others.

## ✨ Key Features

1. **Traveler Dashboard (`/`)**
   - Overview of trips and upcoming travel plans
   - Saved destinations and budget information
   - Quick actions and recommended destinations

2. **My Trips (`/my-trips`)**
   - View trips in Grid or List mode
   - Filter trips by status
   - Search trips quickly
   - View, clone, share, or delete itineraries

3. **Create Trip (`/trips/create`)**
   - Create a new trip with destination, dates, budget, and currency
   - Validated trip details for a smoother planning experience

4. **Itinerary (`/trips/:id`)**
   - Day-by-day travel timeline
   - Multi-city trip organization
   - Accommodation and transportation details
   - Print-friendly itinerary view

5. **Explore Destinations (`/explore`)**
   - Discover cities and destinations
   - Search and filter destinations
   - View useful travel and cost information
   - Start planning directly from a destination

6. **Saved Destinations (`/saved`)**
   - Save favorite destinations
   - Manage a personal travel bucket list
   - Quickly use saved destinations while planning trips

7. **Public Trip Sharing (`/share/:token`)**
   - Share itineraries using public links
   - Allow others to view shared travel plans
   - Clone shared itineraries for further planning

8. **Profile & Preferences (`/profile`)**
   - Manage profile information
   - Select preferred currency and language
   - Update travel preferences

9. **Authentication**
   - Login and signup
   - Forgot-password flow
   - Demo login for quick project evaluation

---

## 🛠️ Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **API Integration:** Centralized API client
- **Version Control:** Git & GitHub

### API Response Structure

The frontend is designed to work with a consistent API response format:

```json
{
  "success": true,
  "data": {},
  "message": "..."
}
```

Error responses follow:

```json
{
  "success": false,
  "error": {
    "code": "...",
    "message": "..."
  }
}
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/dhanvi-glitch/Oddo.git
cd Oddo
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 4. Create a Production Build

```bash
npm run build
npm run start
```

---

## 🔐 Environment Variables

If the project uses backend/API configuration, create a `.env.local` file and add the required environment variables provided by the project team.

Example:

```env
NEXT_PUBLIC_API_URL=your_backend_api_url
```

Do not commit secret keys or private credentials to GitHub.

---

## 🔗 Repository

**GitHub:** https://github.com/dhanvi-glitch/Oddo

---

## 👥 Project Structure

The project is designed to keep the frontend modular and API integration centralized, making it easier for different team members to work on frontend and backend components without unnecessary conflicts.

---

## 📌 Notes

- Keep frontend and backend configuration separate.
- Pull the latest changes before starting new work.
- Use feature branches for development.
- Test the application locally before pushing changes.
- Avoid committing `.env.local`, secrets, or generated build files.
