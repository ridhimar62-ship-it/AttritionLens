# AttritionLens: HR Attrition Story Desk

Executive HR attrition analytics dashboard and business storytelling workspace built for the **Bennett University Business Storytelling End-Term Project**.

AttritionLens runs **100% standalone in the browser** with no backend servers, API keys, or external data dependencies. It includes the built-in 1,200-record `Employee_Data.csv` dataset and supports live CSV and Excel (`.xlsx` / `.xls`) uploads processed locally.

## Key Capabilities

- **4 Executive KPI Cards**: Total Headcount, Total Exits (Voluntary vs. Other), Overall Attrition Rate, and Average Tenure of Employees Who Left.
- **Interactive Filters**: Department, Job Level, and Location filters that update all KPIs, charts, factor analyses, recommendations, and the business story in real time.
- **Business Story Desk**: Dynamic **Headline Finding**, **Context**, **Insight**, and **Action** (3 practical recommendations with suggested action, data-backed reason, and measurable success metric) using strictly non-causal observational associations.
- **3 Core Visualizations**: Department-wise attrition bar chart, Attrition by Exit Type donut chart (distinguishing Voluntary vs. Involuntary/Other exits), and Job Satisfaction vs. Attrition dual-axis chart.
- **Six-Factor Association Analysis**: Overtime, Annual CTC / Salary quartiles, Tenure cohorts, Manager Rating, Promotion Gap, and Performance Rating.
- **CSV / Excel Upload & Downloads**: Upload your own HR CSV or Excel file with validation feedback, or export filtered data (`.csv`, `.xlsx`) and the executive business story brief (`.txt`).

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run lint
npm run build
npm run preview
```

## Deploying to Netlify

This repository includes `netlify.toml` and `public/_redirects` pre-configured for zero-config Netlify deployment:

1. Push this repository to GitHub.
2. In Netlify, choose **Add new site → Import an existing project** and select your GitHub repository.
3. Confirm the detected settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Node version**: `20` (configured automatically via `netlify.toml`)
4. No environment variables or API keys are needed. Click **Deploy site**.
