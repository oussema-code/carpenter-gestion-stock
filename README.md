# Gestion Stock Carpenter - Stock Management System

A comprehensive full-stack carpenter stock management system built with React and Node.js.

## 🏗️ Project Structure

```
gestion-stock-carpenter/
├── client/                 # React frontend (Vite)
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── layouts/        # Page layouts
│   │   ├── pages/          # Application pages
│   │   ├── routes/         # Routing configuration
│   │   ├── services/       # API client calls
│   │   └── utils/          # Utility functions
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vite.config.js
├── server/                 # Node.js backend (Express)
│   ├── controllers/        # Route logic
│   ├── models/             # Database schemas (MongoDB)
│   ├── routes/             # Express routes
│   ├── middleware/         # Auth, error handling, etc.
│   ├── utils/              # Backend utility functions
│   ├── config/             # Database configuration
│   ├── server.js           # Express app entry point
│   ├── package.json
│   └── .env                # Environment variables
├── .gitignore
└── README.md
```

## 🚀 Features

### 📊 Dashboard

- Real-time overview of stock, employees, clients, and finances
- Key performance indicators and metrics
- Quick access to important functions

### 📦 Stock Management

- Complete inventory tracking
- Low stock alerts
- Category-based organization
- Supplier management
- Quantity adjustments

### 👥 Employee Management

- Employee profiles and information
- Department and position tracking
- Skills and qualifications management
- Status tracking (active, inactive, terminated)

### 🤝 Client Management

- Individual and company client profiles
- Contact information management
- Project tracking
- Financial information (credit limits, payment terms)

### 💰 Finance Management

- Income and expense tracking
- Transaction categorization
- Financial reporting
- Monthly and yearly summaries

### 📈 Statistics & Analytics

- Stock analytics and trends
- Financial performance metrics
- Employee distribution charts
- Client analytics

### 🔐 Authentication & Security

- JWT-based authentication
- Role-based access control (Admin, Manager, Employee)
- Secure API endpoints
- Password hashing

## 🛠️ Technology Stack

### Frontend

- **React 19** - Modern UI library
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router DOM** - Client-side routing
- **Axios** - HTTP client for API calls
- **React Context API** - State management

### Backend

- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **JSON Web Tokens (JWT)** - Authentication
- **bcryptjs** - Password hashing
- **Joi** - Data validation
- **CORS** - Cross-origin resource sharing

## 📋 Prerequisites

Before running this project, make sure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **MongoDB** (local installation or MongoDB Atlas)

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd gestion-stock-carpenter
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Create and configure environment variables
cp .env.example .env
# Edit .env with your configuration

# Start MongoDB (if running locally)
mongod

# Start the server
npm run dev
```

### 3. Frontend Setup

```bash
# Navigate to client directory (in a new terminal)
cd client

# Install dependencies
npm install

# Install additional dependencies
npm install axios

# Start the development server
npm run dev
```

## 🔧 Environment Variables

### Server (.env)

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/gestion-stock-carpenter

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d

# CORS Configuration
CLIENT_URL=http://localhost:3000
```

### Client (.env.local)

```env
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

## 📜 Available Scripts

### Server

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests

### Client

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🗄️ Database Schema

### Collections

- **users** - System users (admin, manager, employee)
- **stocks** - Inventory items
- **employees** - Employee information
- **clients** - Client profiles
- **transactions** - Financial transactions

## 🔐 API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/updateprofile` - Update profile
- `PUT /api/auth/updatepassword` - Update password

### Stock Management

- `GET /api/stock` - Get all stock items
- `POST /api/stock` - Create stock item
- `GET /api/stock/:id` - Get single stock item
- `PUT /api/stock/:id` - Update stock item
- `DELETE /api/stock/:id` - Delete stock item
- `GET /api/stock/low-stock` - Get low stock items

### Employee Management

- `GET /api/employees` - Get all employees
- `POST /api/employees` - Create employee
- `GET /api/employees/:id` - Get single employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

### Client Management

- `GET /api/clients` - Get all clients
- `POST /api/clients` - Create client
- `GET /api/clients/:id` - Get single client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

### Finance Management

- `GET /api/finance` - Get all transactions
- `POST /api/finance` - Create transaction
- `GET /api/finance/:id` - Get single transaction
- `PUT /api/finance/:id` - Update transaction
- `DELETE /api/finance/:id` - Delete transaction

### Statistics

- `GET /api/statistics/dashboard` - Dashboard stats
- `GET /api/statistics/stock` - Stock analytics
- `GET /api/statistics/financial` - Financial analytics
- `GET /api/statistics/employees` - Employee analytics
- `GET /api/statistics/clients` - Client analytics

## 👥 User Roles

### Admin

- Full system access
- User management
- System configuration
- All CRUD operations

### Manager

- Stock management
- Employee management
- Financial reports
- Client management

### Employee

- View stock items
- Basic operations
- Limited access to sensitive data

## 🔄 Development Workflow

1. **Start both servers** (backend on port 5000, frontend on port 3000)
2. **Database setup** - Ensure MongoDB is running
3. **Create admin user** - Register first user through API
4. **Test API endpoints** - Use Postman or similar tool
5. **Frontend development** - React components connect to API

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors** - Check CLIENT_URL in server .env
2. **Database Connection** - Verify MongoDB is running
3. **Authentication Errors** - Check JWT_SECRET configuration
4. **Port Conflicts** - Ensure ports 3000 and 5000 are available

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React team for the amazing framework
- Express.js community
- MongoDB team
- Tailwind CSS creators
- All open-source contributors

---

**Made with ❤️ for carpenter stock management**+ Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
