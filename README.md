# ExpenseTrack — Personal Expense Manager (₹ INR)

ExpenseTrack is a full-stack personal expense management application built with **Node.js**, **Express.js**, and a responsive multi-page frontend in **₹ (INR)** backed by persistent JSON storage. It also includes a complete DevOps workflow demonstrating **Git/GitHub**, **Docker**, **Jenkins**, **Terraform**, and **Kubernetes**.

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Browser UI (INR)"] <-->|HTML / JSON| App["Express Server (app.js)"]
    App <-->|Read / Write| Store["Persistent JSON (data/expenses.json)"]
    Git["GitHub (main)"] --> Jenkins["Jenkins CI"]
    Jenkins -->|"Builds"| Image["Docker Image (expensetrack:latest)"]
    Image -->|"Port 3000"| DockerRun["Docker Container"]
    Image -->|"Port 3001"| TF["Terraform Container"]
    Image -->|"Port 30080 (2 Replicas)"| K8s["Kubernetes Cluster"]
```

---

## Project Structure

```text
ExpenseTrack/
├── app.js                  # Express backend server, API routes, and SPA static serving
├── package.json            # Node.js dependencies and metadata
├── data/
│   └── expenses.json       # Persistent JSON expense storage
├── public/
│   ├── index.html          # Multi-page frontend layout & modals
│   ├── style.css           # Responsive dark UI styles
│   └── script.js           # Client-side routing, API integration, and INR formatting
├── Dockerfile              # Container image definition (Node 20, port 3000)
├── Jenkinsfile             # 4-stage CI pipeline (Checkout, Install, Build, Verify)
├── deployment.yaml         # Kubernetes Deployment (2 replicas)
├── service.yaml            # Kubernetes NodePort Service (port 30080)
├── terraform/
│   └── main.tf             # Terraform Docker provider (port 3001 -> 3000)
└── devops_codes.txt        # Consolidated DevOps configuration reference
```

---

## Frontend Pages

| Page | Route | Features |
|---|---|---|
| **Overview** | `/` | KPI cards (`₹` total, count, average, top category), monthly spending chart, category breakdown, recent transactions |
| **All Expenses** | `/expenses` | Search, category & payment method filters, sorting, JSON export, edit modal, delete confirmation |
| **Add Expense** | `/add` | Full expense creation form (`title`, `amount`, `category`, `paymentMethod`, `date`, `notes`) + quick presets |
| **Analytics & Total** | `/total` | Grand total, highest/average expense, category breakdown, payment method breakdown, monthly totals |
| **System Status** | `/status` | Live `/api/health` metrics, record count, uptime, quick sample creation |

---

## API Endpoints

All API endpoints accept and return JSON. Browser navigation (`Accept: text/html`) to `/`, `/expenses`, `/add`, `/total`, or `/status` serves the web UI.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` (or `/health`) | Server status, storage type, record count, uptime |
| `GET` | `/api/expenses` (or `/expenses`) | List expenses (supports `search`, `category`, `paymentMethod`, `from`, `to`, `sort`) |
| `GET` | `/api/expenses/:id` | Get a single expense by ID |
| `POST` | `/api/expenses` (or `/expenses`) | Create a new expense (`201 Created` JSON) |
| `PUT` / `PATCH` | `/api/expenses/:id` | Update an existing expense |
| `DELETE` | `/api/expenses/:id` | Delete an expense and return JSON confirmation |
| `GET` | `/api/total` (or `/total`) | Total expenses, count, average, highest, and category/payment/monthly breakdowns |

---

## Running the Project

### 1. Run Locally with Node.js

```bash
git clone https://github.com/AmoghaShivaram/ExpenseTrack.git
cd ExpenseTrack
npm install
node app.js
```

Open `http://localhost:3000` in your browser.

### 2. Run with Docker

```bash
docker build -t expensetrack:latest .
docker run -d --name expense-container -p 3000:3000 expensetrack:latest
```

Access at `http://localhost:3000`.

### 3. Provision with Terraform

Defined in `terraform/main.tf` using the `kreuzwerker/docker` provider (`expensetrack-terraform` container):

```bash
cd terraform
terraform init
terraform apply -auto-approve
```

Access at `http://localhost:3001`.

### 4. Deploy with Kubernetes

Defined in `deployment.yaml` (`replicas: 2`) and `service.yaml` (`NodePort: 30080`):

```bash
kubectl apply -f deployment.yaml
kubectl apply -f service.yaml
```

Access at `http://localhost:30080`.

### 5. Jenkins CI Pipeline

Defined in `Jenkinsfile` with 4 automated stages:
1. **Git Checkout** — Pulls `main` from GitHub.
2. **Install Dependencies** — Runs `npm install`.
3. **Build Docker Image** — Runs `docker build -t expensetrack .`.
4. **Verify Docker Image** — Runs `docker images expensetrack`.
