# RESQNET AI

> **"When disaster strikes, intelligence delivers hope."**

RESQNET AI is an interactive emergency response and relief supply-chain coordination platform built as a deterministic demonstration system. It enables emergency operations coordinators to review simulated disaster reports, calculate supply shortages, prioritise affected sectors, coordinate relief fleets, verify human-in-the-loop mission proposals, and track simulated delivery missions on an interactive map.

> **DEMONSTRATION MODE — ALL DATA IS SIMULATED.**  
> All emergency incidents, population figures, depot inventories, road reports, vehicle movements, and mission routes in RESQNET AI are fictional demonstration data running locally in your browser. The platform is not connected to live emergency feeds, real-time traffic APIs, or external dispatch systems.

---

## Problem Statement

During urban floods and regional disasters, relief coordinators face three recurring bottlenecks:
1. **Fragmented Situational Awareness**: Emergency severity reports, depot stock levels, vehicle rosters, and road condition updates are often scattered across disconnected spreadsheets or channels.
2. **Resource Mismatch & Over-Allocation**: Without structured prioritisation and hard inventory/capacity checks, high-severity zones risk under-allocation while vehicles can be overloaded or double-booked.
3. **Lack of Auditable Human Oversight**: Automated recommendations need transparent reasoning, clear route uncertainty warnings, and strict human approval gates before relief convoys are dispatched.

## Solution Architecture

RESQNET AI unifies emergency coordination into a **7-page dark-navy enterprise operations dashboard** backed by a **six-agent deterministic TypeScript pipeline** and shared browser state (`localStorage` key `resqnet_ai_state_v1`):

- **Frontend UI (`src/pages/*`, `src/components/*`)**:
  - **Command Center**: Live simulation controls, KPI metrics (active emergencies, affected population, available supplies, available vehicles, proposed missions, active missions, completed simulated missions), six-agent orchestration queue, severity table, inventory readiness, and activity feed.
  - **Disaster Map**: Interactive Leaflet / OpenStreetMap view centered on Hyderabad showing severity-coded sectors, fictional relief warehouses, simulated vehicle positions, status-styled mission routes, and simulated road reports (`CLOSED`, `DELAYED`, `UNKNOWN`).
  - **AI Agent Network**: Interactive pipeline inspector, agent mode controls, structured input/output data contracts, and live orchestrator execution panel.
  - **Supply Intelligence**: Stock vs. demand charts (Recharts), shortage/surplus calculation, depot restock controls, and proportional priority allocation matrix.
  - **Fleet Operations**: Vehicle roster search/filtering, capacity utilization bars, maintenance/availability status controls, and direct dispatch triggers.
  - **Mission Control**: Active/delivered/cancelled mission tracking, 5-stage simulated mission lifecycle tracker, cargo manifests, and cancellation confirmation.
  - **Analytics**: Population-by-sector bar chart, supply coverage comparison, simulated dispatch trend line, fleet readiness breakdown, and JSON report export.
- **State Management (`src/context/ResqnetContext.tsx`)**:
  - Centralizes all state mutations with synchronous dispatch locks and inside-updater invariant enforcement so inventory never turns negative, capacities are never exceeded, and vehicles cannot be double-assigned.
- **Central Orchestrator (`src/agents/orchestrator.ts`)**:
  - Executes all six deterministic TypeScript agents sequentially, passing structured outputs downstream and recording per-step execution logs, warnings, timings, and a unified central activity log.

---

## Six-Agent Responsibilities

| Step | Agent Module | Primary Responsibilities | Structured Outputs |
| :--- | :--- | :--- | :--- |
| **1** | **Disaster Intelligence** (`src/agents/disasterIntelligenceAgent.ts`) | Analyses fictional emergency reports, classifies severity (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), estimates affected population, and computes sector priority indices. | `EmergencyAssessment[]`, severity counts, total affected population |
| **2** | **Supply Intelligence** (`src/agents/supplyIntelligenceAgent.ts`) | Reads depot inventory across Food, Water, Medical, and Hygiene categories, computes requirements (`perPersonRatio × affected`), and identifies shortages/surpluses. | `SupplyCategoryReport[]`, available quantities, total shortage & surplus |
| **3** | **Resource Optimisation** (`src/agents/resourceOptimisationAgent.ts`) | Ranks sectors by severity and priority index, allocates scarce stock strictly in priority order, and guarantees total allocated quantities never exceed depot inventory. | `RecommendedAllocation[]`, allocated & unallocated category totals |
| **4** | **Route Intelligence** (`src/agents/routeIntelligenceAgent.ts`) | Evaluates fictional road-condition reports, flags `CLOSED`, `DELAYED`, and `UNKNOWN` corridors, and attaches explicit safety disclaimers. | `RouteAssessment[]`, closure/delay & unknown condition counts |
| **5** | **Fleet Coordination** (`src/agents/fleetCoordinationAgent.ts`) | Matches `Available` vehicles (excluding those on active missions) to priority allocations, scales cargo strictly within `capacityUnits`, and prevents duplicate vehicle/ID collisions. | `ProposedVehicleAssignment[]` (`PENDING_APPROVAL`), `UnassignedLocationNotice[]` |
| **6** | **Mission Monitoring** (`src/agents/missionMonitoringAgent.ts`) | Tracks active, incomplete, and delayed missions alongside pending human-approval proposals and generates monitoring logs. | `MonitoredMissionRecord[]`, delayed/incomplete/pending counts |

---

## Technology Stack

- **Frontend Framework**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (flat solid dark-navy palette: `#0B1220` canvas, `#1F2937` panels, `#2563EB` primary blue, `#06B6D4` cyan, `#16A34A` success, `#F59E0B` warning, `#DC2626` critical)
- **Icons**: `lucide-react`
- **Charts**: `recharts`
- **Mapping**: `leaflet` + `react-leaflet` + OpenStreetMap raster tiles (no API keys or paid mapping services)
- **Persistence**: Local React state synchronized with browser `localStorage` (`resqnet_ai_state_v1`)

---

## Application Workflow

1. **Launch Simulation or Agent Run**: Click **Start Flood Emergency Simulation** (or **Run AI Agent Analysis**) on the Command Center to evaluate the fictional Hyderabad flood scenario (Mehdipatnam: 1,200 Critical; Tolichowki: 800 High; Nampally: 600 High).
2. **Inspect Six-Agent Execution**: Review step-by-step inputs, outputs, shortages, and road condition flags in the Six-Agent Orchestration panel.
3. **Human Approval Gate**: Proposals generated by Agent 5 begin in `PENDING_APPROVAL`. Coordinators must explicitly **Approve Mission** (or **Reject**) before any dispatch is allowed.
4. **Create Simulated Dispatch**: Click **Create Simulated Dispatch** on an approved proposal. Depot stock is deducted (`>= 0`), the vehicle transitions to `Deployed`, and a simulated mission record is created (`DISPATCHED`).
5. **Advance Simulated Stages & Track on Map**: Advance the mission through `APPROVED → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED` from either the Command Center or Mission Control. Watch the Disaster Map update simulated vehicle positions and route polylines in sync. Once `COMPLETED`, the vehicle returns to `Available`.
6. **Reset Demo**: Use **Reset Simulation** or the sidebar **Reset Demo** button (both protected by confirmation dialogs) to restore the original fictional Hyderabad scenario.

---

## Installation & Development Commands

### Prerequisites
- Node.js 20+ and npm

### Setup & Local Execution

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev

# 3. Type-check the TypeScript codebase
npm run lint

# 4. Build the production bundle (outputs to dist/)
npm run build

# 5. Preview the production build locally
npm run preview

# 6. Run the deterministic E2E integration & invariant verification suite
npx tsx src/agents/__tests__/runE2EVerification.ts
```

---

## Deterministic Agent Logic

RESQNET AI intentionally implements deterministic local TypeScript logic rather than probabilistic LLM calls in this phase:
- **Reproducible Outcomes**: Given identical sector reports, stock levels, and vehicle states, all six agents produce deterministic, inspectable rankings, allocations, and proposals.
- **Hard Invariant Enforcement**:
  - Inventory deductions are clamped and validated so available stock never becomes negative.
  - Agent 3 allocates category-by-category strictly from remaining depot stock after higher-priority sectors are served.
  - Agent 5 caps cargo payloads via deterministic proportional scaling (`scaleCargoToCapacity`) when recommended allocations exceed a vehicle's `capacityUnits`.
  - Both Agent 5 and `ResqnetContext` block assigning any vehicle that is `Maintenance`, `Deployed`, or linked to a `Preparing` / `En Route` mission.
  - No mission is auto-dispatched; human approval is required for every agent proposal.

## Simulated Map Routes & Limitations

- **OpenStreetMap Display Tiles**: The Disaster Map uses standard OpenStreetMap tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) centered on Hyderabad (`17.395, 78.445`) with an offline grid fallback if tile requests fail.
- **Straight-Line Simulated Corridors**: Route lines drawn between fictional warehouses (Secunderabad Depot & Koti Medical Hub), interpolated vehicle positions, and affected neighborhoods are visual simulation corridors—**they are not turn-by-turn road routing paths and never certify real-world travel safety**.
- **Fictional Road Reports**: `CLOSED`, `DELAYED`, and `UNKNOWN` road reports are static demonstration fixtures (`src/agents/roadReports.ts`) and do not reflect live traffic or road closures.
- **Browser-Local Persistence**: State is persisted only in the local browser via `localStorage`; there is no multi-user backend database or live emergency telemetry feed.
