import React from 'react';
import { Cpu, LayoutGrid, Play, Loader2 } from 'lucide-react';

const Sidebar = ({ activePanels, onTogglePanel, isSimulating, onRunSimulation }) => {
    return (
        <div style={{
            width: '64px',
            height: '100%',
            background: 'white',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '32px 0',
            gap: '32px',
            zIndex: 100,
            borderRight: '1px solid #e2e8f0'
        }}>
            {/* Robot Icon (Controls) */}
            <div 
                onClick={() => onTogglePanel('controls')}
                style={{ 
                    cursor: 'pointer', 
                    position: 'relative',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '10px',
                    background: activePanels.includes('controls') ? '#eff6ff' : 'transparent',
                    transition: 'all 0.2s'
                }}
            >
                <Cpu 
                    color={activePanels.includes('controls') ? "#2563eb" : "#94a3b8"} 
                    size={24} 
                />
                {activePanels.includes('controls') && (
                    <div style={{ position: 'absolute', right: '-12px', width: '3px', height: '20px', background: '#2563eb', borderRadius: '0 4px 4px 0' }} />
                )}
            </div>

            {/* Points Icon (Waypoints) */}
            <div 
                onClick={() => onTogglePanel('waypoints')}
                style={{ 
                    cursor: 'pointer', 
                    position: 'relative',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '10px',
                    background: activePanels.includes('waypoints') ? '#eff6ff' : 'transparent',
                    transition: 'all 0.2s'
                }}
            >
                <LayoutGrid 
                    color={activePanels.includes('waypoints') ? "#2563eb" : "#94a3b8"} 
                    size={24} 
                />
                {activePanels.includes('waypoints') && (
                    <div style={{ position: 'absolute', right: '-12px', width: '3px', height: '20px', background: '#2563eb', borderRadius: '0 4px 4px 0' }} />
                )}
            </div>

            {/* Play Button Icon */}
            <div 
                onClick={() => onRunSimulation()}
                style={{ 
                    cursor: isSimulating ? 'not-allowed' : 'pointer', 
                    position: 'relative',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '10px',
                    background: isSimulating ? '#fde68a' : '#f0fdf4',
                    marginTop: 'auto',
                    transition: 'all 0.2s',
                    boxShadow: isSimulating ? '0 0 15px rgba(251, 191, 36, 0.4)' : 'none'
                }}
            >
                {isSimulating ? (
                    <Loader2 color="#b45309" size={24} className="animate-spin" />
                ) : (
                    <Play color="#16a34a" size={24} fill="#16a34a" />
                )}
            </div>
        </div>
    );
};

export default Sidebar;
