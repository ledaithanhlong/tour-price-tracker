# Tour Price Tracker

A web dashboard for monitoring and comparing tour prices across multiple travel companies.

The application presents collected tour data through an interactive dashboard, helping users compare pricing, destinations, tour types, and other travel-related information.

## Features

- Tour price comparison
- Interactive dashboard
- Search and filtering
- Company-based filtering
- Tour type filtering
- Region filtering
- Monthly filtering
- Pagination
- Tour detail cards
- Price statistics
- Data visualization
- Multiple travel company sources

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts

## Dashboard

The dashboard provides several views for analyzing collected tour data, including:

- Number of tours by company
- Tour distribution by region
- Average price by month
- Departure location statistics
- Tour-level information and pricing

## Data Flow

```text
Travel Data
    │
    ▼
Scraping / Data Collection
    │
    ▼
Tour Data API
    │
    ▼
Next.js Dashboard
    │
    ├── Search
    ├── Filters
    ├── Pagination
    └── Charts
```

## Tour Information

Each tour can contain information such as:

- Tour code
- Tour name
- Travel company
- Tour type
- Destination country
- Region
- Vehicle
- Duration
- Departure location
- Departure date
- Available seats
- Sale price
- Final price
- Discount
- Promotion
- Data source
- Scraping timestamp

## Project Structure

```text
tour-price-tracker/
├── app/
├── components/
├── public/
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Build

Create a production build:

```bash
npm run build
```

Run the production server:

```bash
npm start
```

## Data Integration

The dashboard is designed to consume tour data from the travel scraping pipeline through an API endpoint.

The application supports dashboard snapshots and a data flow structure for working with updated tour data.

## Purpose

Tour Price Tracker was developed to visualize and compare travel tour pricing from multiple travel companies in a single dashboard.

The project focuses on data visualization, filtering, frontend architecture, and integration with a tour data collection pipeline.
