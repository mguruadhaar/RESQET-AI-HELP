/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { DispatchModal } from './components/DispatchModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ResqnetProvider } from './context/ResqnetContext';
import { AIAgentNetworkPage } from './pages/AIAgentNetworkPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { DisasterMapPage } from './pages/DisasterMapPage';
import { FleetOperationsPage } from './pages/FleetOperationsPage';
import { MissionControlPage } from './pages/MissionControlPage';
import { SupplyIntelligencePage } from './pages/SupplyIntelligencePage';
import { NavPage } from './types/resqnet';

function ResqnetShell() {
  const [activePage, setActivePage] = useState<NavPage>('command-center');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchDefaultLocationId, setDispatchDefaultLocationId] = useState<string | undefined>(
    undefined
  );
  const [dispatchDefaultVehicleId, setDispatchDefaultVehicleId] = useState<string | undefined>(
    undefined
  );

  const openDispatch = (options?: { locationId?: string; vehicleId?: string }) => {
    setDispatchDefaultLocationId(options?.locationId);
    setDispatchDefaultVehicleId(options?.vehicleId);
    setDispatchModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1220] text-white">
      <TopBar
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onNavigate={(page) => setActivePage(page)}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activePage={activePage}
          onSelectPage={(page) => setActivePage(page)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 overflow-y-auto bg-[#0B1220] p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px]">
            {activePage === 'command-center' && (
              <CommandCenterPage
                onNavigate={(page) => setActivePage(page)}
                onOpenDispatch={(locationId) => openDispatch({ locationId })}
              />
            )}
            {activePage === 'disaster-map' && (
              <DisasterMapPage
                onOpenDispatch={(locationId) => openDispatch({ locationId })}
              />
            )}
            {activePage === 'ai-agents' && <AIAgentNetworkPage />}
            {activePage === 'supply-intelligence' && <SupplyIntelligencePage />}
            {activePage === 'fleet-operations' && (
              <FleetOperationsPage
                onOpenDispatchWithVehicle={(vehicleId) => openDispatch({ vehicleId })}
              />
            )}
            {activePage === 'mission-control' && (
              <MissionControlPage onOpenDispatch={() => openDispatch()} />
            )}
            {activePage === 'analytics' && <AnalyticsPage />}
          </div>
        </main>
      </div>

      <DispatchModal
        isOpen={dispatchModalOpen}
        onClose={() => setDispatchModalOpen(false)}
        defaultLocationId={dispatchDefaultLocationId}
        defaultVehicleId={dispatchDefaultVehicleId}
      />
    </div>
  );
}

export default function App() {
  return (
    <ResqnetProvider>
      <ResqnetShell />
    </ResqnetProvider>
  );
}
