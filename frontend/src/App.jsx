import React, { useState, useEffect, useRef, useCallback } from 'react';
import Scene3D from './components/Scene3D';
import Controls from './components/Controls';
import CaptureSceneButton from './components/CaptureSceneButton';
import WaypointManager from './components/WaypointManager';
import { Cpu, Activity, ShieldCheck, Loader2, Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { ROBOTS } from './config/robots';
import Sidebar from './components/Sidebar';

function App() {
  const [selectedRobotId, setSelectedRobotId] = useState('kuka120'); 
  const [loading, setLoading] = useState(false);
  const [jointAngles, setJointAngles] = useState({});
  const [tcp, setTcp] = useState({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });
  const [scene, setScene] = useState(null);
  const [activePanelId, setActivePanelId] = useState('waypoints');
  
  // Resizable Sidebar State
  const [panelWidth, setPanelWidth] = useState(400);
  const [isResizing, setIsResizing] = useState(false);

  // Simulation State
  const [waypoints, setWaypoints] = useState([
    [0, 0, 0, 0, 0, 0],
    [0.5, -1.0, 1.2, 0.5, 0.2, 0.1],
    [-0.5, -1.5, 0.8, -0.2, -0.5, 0],
    [0, 0, 0, 0, 0, 0],
  ]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simProgress, setSimProgress] = useState(0); // 0 to waypoints.length - 1
  const simFrameRef = useRef();

  const currentRobot = ROBOTS[selectedRobotId] || ROBOTS['ur5e'];

  // --- Resizing Logic ---
  const startResizing = useCallback(() => setIsResizing(true), []);
  const stopResizing = useCallback(() => setIsResizing(false), []);
  const resize = useCallback((e) => {
    if (isResizing) {
      const newWidth = e.clientX - 64; // Subtract sidebar width
      if (newWidth > 200 && newWidth < 800) {
        setPanelWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  // --- Smooth Simulation Engine (Interpolation) ---
  const updateRobotFromProgress = useCallback((progress) => {
    const startIndex = Math.floor(progress);
    const endIndex = Math.min(startIndex + 1, waypoints.length - 1);
    const localProgress = progress - startIndex;

    const startPoint = waypoints[startIndex];
    const endPoint = waypoints[endIndex];
    const jointIds = ['joint_1', 'joint_2', 'joint_3', 'joint_4', 'joint_5', 'joint_6'];

    const interpolatedAngles = {};
    jointIds.forEach((id, i) => {
      const start = parseFloat(startPoint[i]) || 0;
      const end = parseFloat(endPoint[i]) || 0;
      interpolatedAngles[id] = start + (end - start) * localProgress;
    });

    setJointAngles(interpolatedAngles);
    setSimProgress(progress);
  }, [waypoints]);

  const handleRunSimulation = () => {
    if (isSimulating) {
      setIsSimulating(false);
      cancelAnimationFrame(simFrameRef.current);
      return;
    }

    setIsSimulating(true);
    let startTimestamp = null;
    const durationPerStep = 2000; // 2 seconds between waypoints
    const totalDuration = (waypoints.length - 1) * durationPerStep;
    const initialProgress = simProgress >= waypoints.length - 1 ? 0 : simProgress;

    const animate = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp - (initialProgress * durationPerStep);
      const elapsed = timestamp - startTimestamp;
      const newProgress = Math.min(elapsed / durationPerStep, waypoints.length - 1);

      updateRobotFromProgress(newProgress);

      if (newProgress < waypoints.length - 1) {
        simFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSimulating(false);
      }
    };

    simFrameRef.current = requestAnimationFrame(animate);
  };

  const handleSelectRobot = (id) => {
    setSelectedRobotId(id);
    setLoading(true);
    const reset = {};
    ROBOTS[id].joints.forEach(j => (reset[j.id] = 0));
    setJointAngles(reset);
    setTimeout(() => setLoading(false), 1000);
  };

  if (loading) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: '#0f172a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
        <Loader2 className="animate-spin" size={48} color="#2563eb" />
        <p style={{ marginTop: '24px', fontWeight: 600, letterSpacing: '0.05em' }}>BOOTING DIGITAL TWIN: {currentRobot.name}</p>
      </div>
    );
  }

  if (!selectedRobotId) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: '#0f172a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ marginBottom: '48px', textAlign: 'center' }}>
          <div style={{ background: '#2563eb', width: '64px', height: '64px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', boxShadow: '0 0 30px rgba(37, 99, 235, 0.4)' }}>
            <Cpu color="white" size={32} />
          </div>
          <h1 style={{ color: 'white', fontSize: '2.5rem', fontWeight: 800 }}>FACTORY HUB</h1>
          <p style={{ color: '#94a3b8', marginTop: '8px' }}>Select an industrial unit to begin simulation</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', maxWidth: '1000px', width: '100%', padding: '0 24px' }}>
          {Object.values(ROBOTS).map(robot => (
            <div 
              key={robot.id} 
              onClick={() => handleSelectRobot(robot.id)} 
              style={{ background: '#1e293b', padding: '40px', borderRadius: '24px', border: '1px solid #334155', cursor: 'pointer', transition: 'all 0.2s', position: 'relative' }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.transform = 'translateY(-4px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#334155'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
               <h3 style={{ color: 'white', fontWeight: 800 }}>{robot.name}</h3>
               <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '8px' }}>KR series multi-axis industrial manipulator</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'grid', 
      gridTemplateColumns: `64px ${activePanelId ? `${panelWidth}px` : '0px'} 1fr`,
      transition: isResizing ? 'none' : 'grid-template-columns 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      overflow: 'hidden' 
    }}>
      
      <Sidebar 
        activePanels={activePanelId ? [activePanelId] : []} 
        onTogglePanel={(id) => setActivePanelId(prev => prev === id ? null : id)}
        isSimulating={isSimulating}
        onRunSimulation={handleRunSimulation}
      />

      {/* Resizable Sidebar Panel */}
      <div style={{
          height: '100%',
          background: 'white',
          borderRight: activePanelId ? '1px solid #e2e8f0' : 'none',
          display: 'flex',
          flexDirection: 'row',
          overflow: 'hidden',
          position: 'relative'
      }}>
          <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
            {activePanelId === 'controls' && (
              <Controls
                title={`${currentRobot.name} Live Control`}
                joints={currentRobot.joints}
                jointAngles={jointAngles}
                setJointAngles={setJointAngles}
              />
            )}

            {activePanelId === 'waypoints' && (
              <WaypointManager 
                waypoints={waypoints}
                setWaypoints={setWaypoints}
                currentRobotAngles={jointAngles} 
                setJointAngles={setJointAngles} 
                onRunSimulation={handleRunSimulation}
                isSimulating={isSimulating}
              />
            )}
          </div>

          {/* Resize Handle */}
          {activePanelId && (
            <div 
              onMouseDown={startResizing}
              style={{
                width: '6px',
                height: '100%',
                cursor: 'col-resize',
                position: 'absolute',
                right: 0,
                zIndex: 100,
                background: isResizing ? '#2563eb' : 'transparent',
                transition: 'background 0.2s',
                '&:hover': { background: '#2563eb44' }
              }}
            />
          )}
      </div>

      {/* Main Viewport */}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
        
        {/* Header */}
        <header style={{
          height: '60px',
          background: 'white',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
               <div style={{ background: '#2563eb', padding: '6px', borderRadius: '6px' }}>
                 <Cpu color="white" size={16} />
               </div>
               <span style={{ fontWeight: 800, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.05e' }}>
                 {currentRobot.name} <span style={{ color: '#2563eb' }}>Simulation Environment</span>
               </span>
            </div>
            <button 
              onClick={() => setSelectedRobotId(null)}
              style={{ fontSize: '0.65rem', fontWeight: 800, padding: '6px 12px', border: '1px solid #e2e8f0', background: '#f8fafc', borderRadius: '6px', cursor: 'pointer' }}
            >
              EXIT SESSION
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <div style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', fontWeight: 800 }}>
              <ShieldCheck size={14} /> ACTIVE
            </div>
            <div style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', fontWeight: 800 }}>
              <Activity size={14} /> {isSimulating ? 'SIMULATING MOTION' : 'TELEMETRY SYNC'}
            </div>
          </div>
        </header>

        {/* Viewport & Timeline */}
        <div style={{ flex: 1, position: 'relative', background: '#f8fafc', overflow: 'hidden' }}>
          
          <Scene3D
            robotConfig={currentRobot}
            jointAngles={jointAngles}
            waypoints={waypoints}
            onTCPUpdate={setTcp}
            onSceneReady={setScene}
          />

          {/* Floating Timeline Control */}
          <div style={{
            position: 'absolute',
            bottom: '104px', // Above telemetry bar
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(10px)',
            padding: '12px 24px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            width: '60%',
            maxWidth: '800px',
            zIndex: 20,
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
             <button 
               onClick={handleRunSimulation} 
               style={{ background: '#2563eb', border: 'none', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)' }}
             >
                {isSimulating ? <Pause color="white" fill="white" size={20} /> : <Play color="white" fill="white" size={20} />}
             </button>

             <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input 
                  type="range"
                  min="0"
                  max={Math.max(waypoints.length - 1, 0)}
                  step="0.01"
                  value={simProgress}
                  onChange={(e) => updateRobotFromProgress(parseFloat(e.target.value))}
                  style={{
                    width: '100%',
                    height: '4px',
                    appearance: 'none',
                    background: '#e2e8f0',
                    borderRadius: '2px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', fontWeight: 800, color: '#94a3b8' }}>
                   <span>WP {Math.floor(simProgress) + 1}</span>
                   <span style={{ color: '#2563eb' }}>{((simProgress / (waypoints.length - 1)) * 100).toFixed(0)}% COMPLETE</span>
                   <span>WP {Math.min(Math.floor(simProgress) + 2, waypoints.length)}</span>
                </div>
             </div>
          </div>

          {/* Telemetry Bar */}
          <div style={{
            position: 'absolute',
            bottom: '24px',
            left: '24px',
            right: '24px',
            height: '64px',
            background: 'white',
            borderRadius: '16px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 32px',
            zIndex: 10,
            border: '1px solid #e2e8f0'
          }}>
             <div style={{ display: 'flex', gap: '32px' }}>
                {['X', 'Y', 'Z'].map(axis => (
                  <div key={axis} style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8' }}>{axis}</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#2563eb', fontFamily: 'monospace' }}>
                      {((tcp[axis.toLowerCase()] || 0) * 1000).toFixed(1)}
                    </span>
                  </div>
                ))}
                
                {/* Roll, Pitch, Yaw */}
                {[
                  { label: 'R', key: 'rx' },
                  { label: 'P', key: 'ry' },
                  { label: 'Y', key: 'rz' }
                ].map(rot => (
                  <div key={rot.label} style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8' }}>{rot.label}</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#10b981', fontFamily: 'monospace' }}>
                      {((tcp[rot.key] || 0) * (180 / Math.PI)).toFixed(1)}°
                    </span>
                  </div>
                ))}
             </div>
             <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '24px' }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8' }}>
                    MODE: <span style={{ color: '#10b981' }}>INDUSTRIAL</span>
                </div>
                <CaptureSceneButton scene={scene} />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;