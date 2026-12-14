\# ExpenseTrack – Personal Expense Tracker API



\## Project Overview

ExpenseTrack is a backend REST API built using Node.js and Express.js. It allows users to manage expenses, retrieve expense records, delete expenses, and calculate total expenditure.



This project demonstrates the implementation of DevOps tools to automate building, containerization, deployment, and infrastructure provisioning.



\## Technologies Used

\- Node.js

\- Express.js

\- Git and GitHub

\- Docker

\- Jenkins

\- Kubernetes

\- Terraform



\## Application Features

\- View welcome message.

\- Retrieve all expenses.

\- Add a new expense.

\- Delete an expense using its ID.

\- Calculate total expenses.



\## API Endpoints



| Method | Endpoint | Description |

|---|---|---|

| GET | `/` | Welcome message |

| GET | `/expenses` | Retrieve all expenses |

| POST | `/expenses` | Add an expense |

| DELETE | `/expenses/:id` | Delete an expense |

| GET | `/total` | Calculate total expenses |



\## DevOps Implementation



\### 1. Git and GitHub

Used for version control and hosting the project source code.



\### 2. Docker

Created a Dockerfile to build a Docker image and run the application inside a container.



\### 3. Jenkins

Configured a CI pipeline with the following stages:

\- Git Checkout

\- Install Dependencies

\- Build Docker Image

\- Verify Docker Image



\### 4. Kubernetes

Used Kubernetes Deployment and Service configurations.

\- Deployment: 2 replicas

\- Service Type: NodePort

\- NodePort: 30080



\### 5. Terraform

Used Terraform with the Docker provider to provision a Docker image and container.



\## Running the Project Locally



1\. Clone the repository:

&#x20;  `git clone https://github.com/AmoghaShivaram/ExpenseTrack.git`



2\. Navigate into the project:

&#x20;  `cd ExpenseTrack`



3\. Install dependencies:

&#x20;  `npm install`



4\. Start the application:

&#x20;  `node app.js`



5\. Open:

&#x20;  `http://localhost:3000`



\## Kubernetes Access



After applying the Kubernetes deployment and service configurations, access the application at:



`http://localhost:30080`



\## Terraform Access



The Terraform-managed Docker container exposes the application at:



`http://localhost:3001`



\## Note

This project currently uses in-memory storage. Expense records reset when the application restarts. The application is configured for local development and demonstration.

