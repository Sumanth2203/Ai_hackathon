import React, { useState } from "react";
import { buildAndStoreGrid } from "../utils/gridManager.js";

/* ==========================
   Convert voxel → world
========================== */
function voxelToWorld(v, bounds, cell) {
    return {
        x: bounds.x[0] + (v[0] + 0.5) * cell.x,
        y: bounds.y[0] + (v[1] + 0.5) * cell.y,
        z: bounds.z[0] + (v[2] + 0.5) * cell.z,
    };
}

const CaptureSceneButton = ({ scene }) => {
    const [status, setStatus] = useState("idle");
    const [info, setInfo] = useState(null);

    const handleCapture = async () => {
        if (!scene) {
            console.error("No scene available for capture");
            return;
        }

        setStatus("loading");

        const res = await buildAndStoreGrid(scene);
        if (!res.success) {
            setStatus("error");
            return;
        }

        const { grid, metadata, robot, layer_analysis } = res;

        console.log("Robot data:", robot);
        console.log("Grid stats:", metadata);

        // ==========================
        // LAYER ANALYSIS PROCESSING (PROBLEM 1 & 3)
        // ==========================
        const processedLayers = layer_analysis.map(layer => {
            const zWorld = metadata.bounds.z[0] + (layer.z_index + 0.5) * metadata.cell_size.z;
            
            return {
                z_height: parseFloat(zWorld.toFixed(3)),
                z_range: `${(zWorld - metadata.cell_size.z/2).toFixed(2)} to ${(zWorld + metadata.cell_size.z/2).toFixed(2)}`,
                free_percent: layer.free_percent,
                has_slot: layer.has_slot,
                slots: layer.slots.map(s => ({
                    center: {
                        x: metadata.bounds.x[0] + (s.center_voxel[0] + 0.5) * metadata.cell_size.x,
                        y: metadata.bounds.y[0] + (s.center_voxel[1] + 0.5) * metadata.cell_size.y
                    },
                    width: parseFloat((s.width_voxels * metadata.cell_size.x).toFixed(3)),
                    depth: parseFloat((s.depth_voxels * metadata.cell_size.y).toFixed(3)),
                    accessible: s.accessible
                })),
                obstacles_at_this_level: layer.obstacles_at_this_level.map(o => ({
                    center: {
                        x: metadata.bounds.x[0] + (o.center_voxel[0] + 0.5) * metadata.cell_size.x,
                        y: metadata.bounds.y[0] + (o.center_voxel[1] + 0.5) * metadata.cell_size.y
                    },
                    width: parseFloat((o.width_voxels * metadata.cell_size.x).toFixed(3)),
                    depth: parseFloat((o.depth_voxels * metadata.cell_size.y).toFixed(3))
                }))
            };
        });

        // ==========================
        // WORKSPACE DESCRIPTION (PROBLEM 3)
        // ==========================
        const distinctObstaclesAtZ = processedLayers.map(l => l.obstacles_at_this_level.length);
        const maxObstacles = Math.max(...distinctObstaclesAtZ, 0);
        const slotLayers = processedLayers.filter(l => l.has_slot);
        
        const description = `
Workspace analyzed across ${processedLayers.length} horizontal layers.
Found up to ${maxObstacles} distinct obstacle regions per layer.
Robot base at [${robot.base_position.x.toFixed(2)}, ${robot.base_position.y.toFixed(2)}, ${robot.base_position.z.toFixed(2)}].
${slotLayers.length > 0 
    ? `Internal slots/holes detected at ${slotLayers.length} different heights. 
Key accessible features found at Z=${slotLayers[0].z_height}m.
Recommended approach: Vertical alignment with -Z vector.` 
    : "No internal slots or enclosed free regions detected."}
System status is ready for path planning.
`.trim();

        const data = {
            scene_info: {
                captured_at: new Date().toISOString(),
                resolution: metadata.resolution,
                bounds: metadata.bounds,
                cell_size: metadata.cell_size
            },
            robot: {
                base_position: robot.base_position,
                current_joints: robot.current_joints,
                tcp_position: robot.tcp_position
            },
            layer_analysis: processedLayers,
            grid_stats: {
                total_voxels: metadata.total_voxels,
                occupied_voxels: metadata.occupied_voxels,
                free_voxels: metadata.free_voxels,
                occupancy_percent: ((metadata.occupied_voxels / metadata.total_voxels) * 100).toFixed(2)
            },
            workspace_description: description
        };

        console.log("FINAL LAYERED DATA:", data);

        /* ==========================
           DOWNLOAD
        ========================== */
        const blob = new Blob(
            [JSON.stringify(data, null, 2)],
            { type: "application/json" }
        );

        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "layered_workspace.json";
        a.click();

        setInfo({ size: (blob.size / 1024).toFixed(2) });
        setStatus("success");
    };

    return (
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            {status !== "idle" && (
                <div style={{
                    fontSize: "0.65rem",
                    fontWeight: 800,
                    color: status === "error" ? "#ef4444" : "#2563eb",
                }}>
                    {status === "loading" && "ANALYZING..."}
                    {status === "success" && `EXPORTED: ${info?.size}KB`}
                    {status === "error" && "ERROR"}
                </div>
            )}

            <button 
                onClick={handleCapture}
                disabled={status === "loading"}
                style={{
                    padding: "8px 16px",
                    background: status === "loading" ? "#94a3b8" : "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 900,
                    fontSize: "0.7rem",
                    cursor: status === "loading" ? "not-allowed" : "pointer",
                    boxShadow: "0 4px 6px -1px rgba(37, 99, 235, 0.2)",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em"
                }}
            >
                {status === "loading" ? "..." : "Analyze Workspace"}
            </button>
        </div>
    );
};

export default CaptureSceneButton;