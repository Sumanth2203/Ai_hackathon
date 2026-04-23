import * as THREE from "three";
import { voxelizeMesh } from "./meshVoxelizer.js";

self.onmessage = function (event) {
  const startTime = performance.now();

  try {
    const { obstacles, bounds, resolution, safetyMargin } = event.data;

    console.log("📥 Worker received obstacles:", obstacles.length);

    const allMeshes = [];

    // ==========================
    // Reconstruct meshes
    // ==========================
    obstacles.forEach((obs) => {
      obs.meshes.forEach((m) => {
        const geometry = new THREE.BufferGeometry();

        const vertices = new Float32Array(m.positions);
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(vertices, 3)
        );

        geometry.computeBoundingBox();
        geometry.computeVertexNormals();

        const mesh = new THREE.Mesh(geometry);

        const matrix = new THREE.Matrix4().fromArray(m.matrixWorld);

        mesh.matrix.copy(matrix);
        mesh.matrixWorld.copy(matrix);
        mesh.matrixAutoUpdate = false;

        allMeshes.push(mesh);
      });
    });

    console.log("🔧 Reconstructed meshes:", allMeshes.length);

    // ==========================
    // Run voxelizer
    // ==========================
    const result = voxelizeMesh(allMeshes, {
      bounds,
      resolution,
    });

    const { grid, metadata } = result;

    console.log("✅ Voxelization complete");

    // ==========================
    // LAYER ANALYSIS (PROBLEM 1 & 3)
    // ==========================
    const layerIndices = [];
    const numLayers = 10;
    const sizeZ = grid[0][0].length;
    const step = Math.floor(sizeZ / (numLayers + 1));
    for (let i = 1; i <= numLayers; i++) {
        layerIndices.push(Math.min(i * step, sizeZ - 1));
    }

    const layer_analysis = layerIndices.map(zi => {
        const sizeX = grid.length;
        const sizeY = grid[0].length;
        const slice = [];
        let occupiedCount = 0;

        for (let x = 0; x < sizeX; x++) {
            slice[x] = [];
            for (let y = 0; y < sizeY; y++) {
                slice[x][y] = grid[x][y][zi];
                if (slice[x][y] === 1) occupiedCount++;
            }
        }

        const freeRegions2D = findRegions2D(slice, 0);
        const occupiedRegions2D = findRegions2D(slice, 1);

        const obstacles_at_this_level = occupiedRegions2D
            .filter(r => r.length >= 5) // Noise filter
            .map(region => calculateBounds2D(region));

        const slots = freeRegions2D
            .filter(region => isRegionEnclosed(region, sizeX, sizeY) && region.length >= 4)
            .map(region => ({
                ...calculateBounds2D(region),
                accessible: true
            }));

        return {
            z_index: zi,
            free_percent: parseFloat(((1 - occupiedCount / (sizeX * sizeY)) * 100).toFixed(1)),
            has_slot: slots.length > 0,
            slots,
            obstacles_at_this_level
        };
    });

    self.postMessage({
      type: "complete",
      grid,
      metadata: {
        ...metadata,
        processing_time_ms: (
          performance.now() - startTime
        ).toFixed(2),
        obstacles_processed: obstacles.length,
      },
      layer_analysis
    });

  } catch (error) {
    console.error("❌ Worker error:", error);

    self.postMessage({
      type: "error",
      message: error.message,
    });
  }
};

/* ==========================
   Helper: 2D Connected Components
========================== */
function findRegions2D(slice, targetValue) {
    const visited = new Set();
    const regions = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const sizeX = slice.length;
    const sizeY = slice[0].length;
    const key = (x, y) => `${x},${y}`;

    for (let x = 0; x < sizeX; x++) {
        for (let y = 0; y < sizeY; y++) {
            if (slice[x][y] !== targetValue || visited.has(key(x, y))) continue;

            const queue = [[x, y]];
            const region = [];
            while (queue.length) {
                const next = queue.pop();
                if (!next) continue;
                const [cx, cy] = next;
                if (visited.has(key(cx, cy))) continue;
                visited.add(key(cx, cy));
                region.push([cx, cy]);

                for (const [dx, dy] of dirs) {
                    const nx = cx + dx, ny = cy + dy;
                    if (nx >= 0 && nx < sizeX && ny >= 0 && ny < sizeY && slice[nx][ny] === targetValue) {
                        queue.push([nx, ny]);
                    }
                }
            }
            regions.push(region);
        }
    }
    return regions;
}

function isRegionEnclosed(region, sizeX, sizeY) {
    // If none of the voxels touch the boundary, it's enclosed (a slot/hole)
    return region.every(([x, y]) => x > 0 && x < sizeX - 1 && y > 0 && y < sizeY - 1);
}

function calculateBounds2D(region) {
    let min = [Infinity, Infinity];
    let max = [-Infinity, -Infinity];

    region.forEach(([x, y]) => {
        min[0] = Math.min(min[0], x);
        min[1] = Math.min(min[1], y);
        max[0] = Math.max(max[0], x);
        max[1] = Math.max(max[1], y);
    });

    return {
        center_voxel: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2],
        min_voxel: min,
        max_voxel: max,
        width_voxels: max[0] - min[0] + 1,
        depth_voxels: max[1] - min[1] + 1,
        voxel_count: region.length
    };
}