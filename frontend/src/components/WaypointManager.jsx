import React, { useState } from 'react';
import { Plus, RotateCcw, Play, Loader2 } from 'lucide-react';

const WaypointManager = ({ waypoints, setWaypoints, currentRobotAngles, setJointAngles, onRunSimulation, isSimulating }) => {
    const [unit, setUnit] = useState('DEG');
    const [selectedCell, setSelectedCell] = useState({ r: 0, c: 0 });

    const handleAddRow = () => {
        setWaypoints([...waypoints, [0, 0, 0, 0, 0, 0]]);
    };

    const handleReset = () => {
        setWaypoints([[0, 0, 0, 0, 0, 0]]);
    };

    const updateCell = (r, c, val) => {
        const newWaypoints = [...waypoints];
        newWaypoints[r][c] = val;
        setWaypoints(newWaypoints);
    };

    const getCellValue = (r, c) => {
        const val = waypoints[r][c];
        if (typeof val === 'string' && (val.includes('.') || val === '-' || val === '')) return val;
        
        const num = parseFloat(val) || 0;
        if (unit === 'DEG') return (num * 180 / Math.PI).toFixed(2);
        return num.toFixed(4);
    };

    const handleBlur = (r, c) => {
        const val = waypoints[r][c];
        const num = parseFloat(val) || 0;
        const newWaypoints = [...waypoints];
        newWaypoints[r][c] = num;
        setWaypoints(newWaypoints);
    };

    const handleApplyRow = (ri) => {
        const angles = waypoints[ri].map(v => parseFloat(v) || 0);
        const angleMap = {};
        const jointIds = ['joint_1', 'joint_2', 'joint_3', 'joint_4', 'joint_5', 'joint_6'];
        angles.forEach((val, i) => {
            angleMap[jointIds[i]] = val;
        });
        setJointAngles(angleMap);
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text');
        if (!text) return;

        const rows = text.trim().split(/\r?\n/).map(row => row.split('\t'));
        const newWaypoints = [...waypoints];
        const startR = selectedCell.r;
        const startC = selectedCell.c;

        rows.forEach((row, ri) => {
            const targetR = startR + ri;
            if (!newWaypoints[targetR]) {
                newWaypoints[targetR] = [0, 0, 0, 0, 0, 0];
            }
            row.forEach((cell, ci) => {
                const targetC = startC + ci;
                if (targetC < 6) {
                    let val = parseFloat(cell.replace(/,/g, '')) || 0;
                    if (unit === 'DEG') {
                        val = (val * Math.PI) / 180;
                    }
                    newWaypoints[targetR][targetC] = val;
                }
            });
        });
        setWaypoints(newWaypoints);
    };

    const activeValue = waypoints[selectedCell.r][selectedCell.c];

    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: 'white',
            fontFamily: '"Segoe UI", Roboto, sans-serif'
        }}>
            {/* Header */}
            <div style={{ padding: '20px 24px 4px', fontSize: '1rem', fontWeight: 900, color: '#1e293b' }}>
                WAYPOINT SEQUENCE
            </div>

            {/* Formula Bar */}
            <div style={{ 
                padding: '8px 24px', 
                display: 'flex', 
                gap: '12px', 
                alignItems: 'center',
                borderBottom: '1px solid #edf2f7'
            }}>
                <div style={{ 
                    padding: '4px 10px', 
                    background: '#f8fafc', 
                    borderRadius: '4px', 
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    minWidth: '40px',
                    textAlign: 'center',
                    border: '1px solid #e2e8f0',
                    color: '#64748b'
                }}>
                    {String.fromCharCode(65 + selectedCell.c)}{selectedCell.r + 1}
                </div>
                <div style={{ fontWeight: 900, color: '#94a3b8', fontStyle: 'italic', fontSize: '1.2rem' }}>fx</div>
                <input 
                    type="text"
                    value={activeValue}
                    onChange={(e) => updateCell(selectedCell.r, selectedCell.c, e.target.value)}
                    onBlur={() => handleBlur(selectedCell.r, selectedCell.c)}
                    onPaste={handlePaste}
                    style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: '#0f172a'
                    }}
                />
            </div>

            {/* Toolbar */}
            <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button 
                        onClick={() => setUnit(unit === 'RAD' ? 'DEG' : 'RAD')}
                        style={{
                            background: '#10b981',
                            color: 'white',
                            padding: '10px 24px',
                            borderRadius: '10px',
                            fontSize: '0.8rem',
                            fontWeight: 900,
                            cursor: 'pointer',
                            border: 'none',
                            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
                        }}
                    >
                        UNIT: {unit}
                    </button>
                    
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={handleAddRow} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'white', border: '1px solid #e2e8f0', padding: '10px 16px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', color: '#475569' }}>
                            <Plus size={14} strokeWidth={3} /> ROW
                        </button>
                        <button onClick={handleReset} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'white', border: '1px solid #e2e8f0', padding: '10px 16px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', color: '#475569' }}>
                            <RotateCcw size={14} strokeWidth={3} /> RESET
                        </button>
                    </div>
                </div>

                <button 
                    onClick={() => onRunSimulation()}
                    disabled={isSimulating}
                    style={{
                        width: '100%',
                        padding: '12px',
                        background: isSimulating ? '#fde68a' : '#2563eb',
                        color: isSimulating ? '#b45309' : 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: 900,
                        fontSize: '0.85rem',
                        cursor: isSimulating ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        boxShadow: isSimulating ? '0 4px 15px rgba(251, 191, 36, 0.3)' : '0 4px 15px rgba(37, 99, 235, 0.3)',
                        transition: 'all 0.3s'
                    }}
                >
                    {isSimulating ? (
                        <>
                            <Loader2 size={18} className="animate-spin" />
                            SIMULATING MOTION...
                        </>
                    ) : (
                        <>
                            <Play size={18} fill="white" />
                            RUN SIMULATION
                        </>
                    )}
                </button>
            </div>

            {/* Spreadsheet Table */}
            <div style={{ flex: 1, overflow: 'auto', padding: '0 24px 24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', border: '1px solid #e2e8f0' }}>
                    <thead>
                        <tr>
                            <th style={{ width: '44px', background: '#f8fafc', border: '1px solid #e2e8f0' }}></th>
                            {['A', 'B', 'C', 'D', 'E', 'F'].map((col, i) => (
                                <th key={col} style={{ padding: '12px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b' }}>
                                    <div style={{ fontSize: '0.9rem', fontWeight: 900, color: '#334155' }}>{col}</div>
                                    <div style={{ fontSize: '0.6rem', fontWeight: 700, opacity: 0.6 }}>J{i+1}</div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {waypoints.map((row, ri) => (
                            <tr key={ri}>
                                <td 
                                    onClick={() => handleApplyRow(ri)}
                                    title="Click index to preview"
                                    style={{ textAlign: 'center', border: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 900, color: '#3b82f6', cursor: 'pointer', fontSize: '0.8rem' }}
                                >
                                    {ri + 1}
                                </td>
                                {row.map((cell, ci) => {
                                    const isSelected = selectedCell.r === ri && selectedCell.c === ci;
                                    const isNonZero = parseFloat(cell) !== 0;
                                    return (
                                        <td 
                                            key={ci}
                                            onClick={() => setSelectedCell({ r: ri, c: ci })}
                                            onPaste={handlePaste}
                                            style={{ padding: 0, border: '1px solid #e2e8f0', height: '44px', background: isSelected ? '#eff6ff' : 'white', position: 'relative', outline: isSelected ? '2px solid #3b82f6' : 'none', outlineOffset: '-2px', zIndex: isSelected ? 10 : 1 }}
                                        >
                                            <input 
                                                type="text"
                                                value={isSelected ? row[ci] : getCellValue(ri, ci)}
                                                onChange={(e) => updateCell(ri, ci, e.target.value)}
                                                onBlur={() => handleBlur(ri, ci)}
                                                onFocus={() => setSelectedCell({ r: ri, c: ci })}
                                                style={{ width: '100%', height: '100%', border: 'none', background: 'transparent', textAlign: 'right', padding: '0 12px', outline: 'none', fontSize: '0.85rem', fontWeight: isNonZero ? 900 : 600, color: isNonZero ? '#0f172a' : (isSelected ? '#0f172a' : '#cbd5e1'), cursor: 'cell', fontFamily: 'monospace' }}
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            {/* Status Footer */}
            <div style={{ padding: '12px 24px', borderTop: '1px solid #e2e8f0', fontSize: '0.65rem', color: '#94a3b8', display: 'flex', justifyContent: 'space-between', background: '#f8fafc', fontWeight: 800 }}>
                <span>WAYPOINTS: {waypoints.length}</span>
                <span style={{ color: '#3b82f6' }}>SIMULATION READY</span>
            </div>
        </div>
    );
};

export default WaypointManager;
