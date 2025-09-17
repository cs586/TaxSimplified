# replit.md

## Overview

This is a U.S. sales tax compliance platform designed specifically for Mandarin-speaking SaaS startups. The platform provides automated nexus tracking, real-time tax calculations, and compliance management tools to help software companies navigate US state sales tax requirements. Built as a full-stack PERN application, it features a React frontend with TypeScript, Express.js backend, and PostgreSQL database, offering bilingual support (English/Chinese) and tiered subscription plans.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development tooling
- **Routing**: Wouter for client-side routing with authentication-based route protection
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS
- **State Management**: TanStack Query for server state management and caching
- **Styling**: Tailwind CSS with custom CSS variables for theming and responsive design
- **Internationalization**: React-i18next for English/Chinese language support

### Backend Architecture
- **Runtime**: Node.js with Express.js framework using ES modules
- **Language**: TypeScript with strict type checking
- **Architecture Pattern**: Service layer pattern with thin route handlers and business logic abstraction
- **Validation**: Zod schemas for all API request/response validation
- **Database Integration**: Drizzle ORM for type-safe PostgreSQL interactions
- **Session Management**: Express-session with PostgreSQL store for user sessions

### Data Storage Solutions
- **Database**: PostgreSQL with Neon serverless hosting
- **ORM**: Drizzle ORM with schema-first approach and automatic migrations
- **Schema Design**: 
  - Users table with subscription tiers and Stripe integration
  - Nexus rules table for state-specific tax thresholds
  - Compliance status tracking per user/state combination
  - Invoices table with JSONB fields for flexible customer and line item data
  - Sessions table for authentication state management

### Authentication and Authorization
- **Provider**: Replit Auth integration with OpenID Connect
- **Session Storage**: PostgreSQL-backed express-session with secure cookie configuration
- **Authorization**: Role-based access control through subscription tiers (free, pro, white-glove)
- **User Management**: Automatic user creation/updates through Replit OAuth flow

## External Dependencies

### Third-Party Services
- **Replit Auth**: OpenID Connect authentication provider for user login/registration
- **Stripe**: Payment processing and subscription management for tiered pricing
- **TaxJar API**: Real-time sales tax calculation service for US state tax rates
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling

### Development Tools
- **Vite**: Frontend build tool with HMR and development server
- **ESBuild**: Backend bundling for production builds
- **Drizzle Kit**: Database schema management and migration tools
- **TypeScript**: Static type checking across frontend and backend

### UI and Styling
- **Radix UI**: Headless component primitives for accessibility and behavior
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Lucide React**: Icon library for consistent iconography
- **React Hook Form**: Form state management with validation

### Data Management
- **TanStack Query**: Server state synchronization with intelligent caching
- **Zod**: Runtime type validation and schema definition
- **Date-fns**: Date manipulation and formatting utilities