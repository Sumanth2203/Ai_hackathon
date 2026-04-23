import React from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

const Controls = ({ title, joints, jointAngles, setJointAngles }) => {
  const handleReset = () => {
    // Reset to Native URDF Zero Pose
    const resetAngles = {};
    joints.forEach(j => resetAngles[j.id] = 0);
    setJointAngles(resetAngles);
  };

  const updateJoint = (id, value) => {
    setJointAngles(prev => ({ ...prev, [id]: parseFloat(value) }));
  };

  return (
    <div style={{ 
      padding: '24px', 
      width: '100%', 
      height: '100%', 
      background: 'white',
      display: 'flex',
      flexDirection: 'column',
      gap: '24px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.025em', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <SlidersHorizontal size={18} color="#2563eb" />
          {title}
        </h2>
        <button onClick={handleReset} style={{ background: '#f1f5f9', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          <RotateCcw size={16} color="#64748b" />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
        {joints.map((joint) => (
          <div key={joint.id} style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>{joint.label}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input 
                  type="number"
                  step="0.1"
                  value={parseFloat(((jointAngles[joint.id] || 0) * (180 / Math.PI)).toFixed(1))}
                  onChange={(e) => {
                    const deg = parseFloat(e.target.value) || 0;
                    const rad = deg * (Math.PI / 180);
                    updateJoint(joint.id, rad);
                  }}
                  style={{
                    width: '50px',
                    background: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    padding: '3px 6px',
                    textAlign: 'right',
                    fontWeight: 800,
                    color: '#2563eb'
                  }}
                />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8' }}>°</span>
              </div>
            </div>
            <input 
              type="range" 
              min={joint.min} 
              max={joint.max} 
              step="0.001"
              value={jointAngles[joint.id] || 0}
              onChange={(e) => updateJoint(joint.id, e.target.value)}
              style={{ width: '100%', accentColor: '#2563eb' }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default Controls;
