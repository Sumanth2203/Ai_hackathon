import * as THREE from "three";

/**
 * Voxelizes meshes using robust raycasting
 * @param {THREE.Mesh[]} meshes
 * @param {{bounds:{x:number[],y:number[],z:number[]}, resolution:number}}
 */
export function voxelizeMesh(meshes, gridConfig) {
    const startTime = performance.now();

    try {
        const { bounds, resolution } = gridConfig;

        console.log("🚀 Voxelization started");

        // ==========================
        // Preprocess meshes
        // ==========================
        meshes.forEach((mesh) => {
            if (!mesh.geometry) return;

            mesh.geometry.computeBoundingBox();
            mesh.geometry.computeVertexNormals();
            mesh.updateMatrixWorld(true);
        });

        // ==========================
        // Grid setup
        // ==========================
        const cellSize = {
            x: (bounds.x[1] - bounds.x[0]) / resolution,
            y: (bounds.y[1] - bounds.y[0]) / resolution,
            z: (bounds.z[1] - bounds.z[0]) / resolution,
        };

        const grid = Array.from({ length: resolution }, () =>
            Array.from({ length: resolution }, () =>
                new Array(resolution).fill(0)
            )
        );

        const raycaster = new THREE.Raycaster();

        const directions = [
            new THREE.Vector3(1, 0, 0),
            new THREE.Vector3(-1, 0, 0),
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(0, -1, 0),
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(0, 0, -1),
        ];

        /**
         * Check if voxel is inside mesh
         */
        function isInside(point) {
            for (let dir of directions) {
                // Start from outside bounds
                const origin = point.clone().addScaledVector(dir, -10);

                raycaster.set(origin, dir);

                let intersections = 0;

                for (let mesh of meshes) {
                    const hits = raycaster.intersectObject(mesh, true);
                    intersections += hits.length;
                }

                if (intersections % 2 === 1) {
                    return true;
                }
            }
            return false;
        }

        // ==========================
        // Main loop
        // ==========================
        let occupied = 0;
        let debugCount = 0;

        for (let i = 0; i < resolution; i++) {
            for (let j = 0; j < resolution; j++) {
                for (let k = 0; k < resolution; k++) {
                    const point = new THREE.Vector3(
                        bounds.x[0] + (i + 0.5) * cellSize.x,
                        bounds.y[0] + (j + 0.5) * cellSize.y,
                        bounds.z[0] + (k + 0.5) * cellSize.z
                    );

                    const inside = isInside(point);

                    if (inside) {
                        grid[i][j][k] = 1;
                        occupied++;
                    }

                    // Debug first 10 voxels
                    if (debugCount < 10) {
                        console.log("Voxel:", point.toArray(), "Inside:", inside);
                        debugCount++;
                    }
                }
            }
        }

        const total = resolution ** 3;

        console.log(
            `📊 Occupied: ${occupied} / ${total}`
        );

        if (occupied === total) {
            console.warn(
                "⚠️ WARNING: 100% occupied, likely voxelization bug"
            );
        }

        return {
            grid,
            metadata: {
                resolution,
                bounds,
                cell_size: cellSize,
                total_voxels: total,
                occupied_voxels: occupied,
                free_voxels: total - occupied,
                voxelization_time_ms: (
                    performance.now() - startTime
                ).toFixed(2),
            },
        };

    } catch (error) {
        console.error("❌ voxelizeMesh failed:", error);
        return { grid: [], metadata: {} };
    }
}