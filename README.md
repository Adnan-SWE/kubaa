KUBAA – Khulna University Biotechnology & Genetic Engineering Alumni Association
https://img.shields.io/badge/license-MIT-blue.svg
https://img.shields.io/badge/React-18.2-61dafb
https://img.shields.io/badge/Laravel-10.x-ff2d20

KUBAA is the official website for the Khulna University Biotechnology & Genetic Engineering Alumni Association. It connects alumni, showcases activities, manages events, facilitates donations, and provides a modern, responsive platform for the community.

🎯 Purpose
Build a strong alumni network and foster connections.

Share news, events, and achievements.

Enable membership registration and donations.

Provide an admin panel for content management.

✨ Key Features
Homepage: Hero slider, about section, upcoming events, leadership messages, donation CTA, success stories, news & announcements.

Events: List and details of upcoming and past events.

Membership: Alumni registration and profile management.

Donations: Integrated donation support.

News & Newsletter: Publish announcements, scholarship calls, and newsletters.

Gallery: Photo and video galleries.

Admin Panel: Full CRUD for slides, projects, sectors, services, team, news, events, trainings, users, roles, permissions.

Theme: Light/dark mode toggle.

Responsive: Optimized for all devices.

🧩 Tech Stack
Frontend
React 18 (hooks, functional components)

React Router v6

Vite

Custom CSS with inline styles and global stylesheets

Toastify for notifications

Backend
Laravel 10.x (REST API)

Laravel Sanctum (authentication)

Spatie/laravel-permission (roles & permissions)

MySQL/PostgreSQL

📁 Project Structure (High-level)
text
kubaa/
├── backend/                 # Laravel API
│   ├── app/Models           # Eloquent models
│   ├── app/Http/Controllers # API controllers
│   ├── routes/api.php       # API routes
│   └── database/migrations  # Database schema
├── frontend/                # React application
│   ├── src/
│   │   ├── front/           # Public pages (Home, About, Projects, etc.)
│   │   ├── pages/           # Admin pages
│   │   ├── components/      # Reusable UI components
│   │   ├── layouts/         # Layout wrappers
│   │   ├── context/         # Auth & Theme providers
│   │   └── hooks/           # Custom hooks
│   └── package.json
└── README.md
🧑‍💻 Development Approach
Backend: Laravel REST API with token-based authentication (Sanctum). All data is served via JSON endpoints.

Frontend: React consumes the API, manages state with hooks, and provides a seamless SPA experience.

Admin Panel: Protected routes with role-based access.

Styling: Uses a consistent design system (tokens, gradients, responsive grids) across all components.

📄 License
This project is open‑source and available under the MIT License. See the LICENSE file for details.

🙏 Acknowledgements
Khulna University for the vision and support.

All alumni, faculty, and contributors who made this platform possible.

📬 Contact
Email: info@kubaa.org

Facebook: facebook.com/kubaa.org

Made with ❤️ by the KUBAA Team

