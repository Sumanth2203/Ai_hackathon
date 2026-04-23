// src/utils/sceneReader.js

import * as THREE from "three";

/**
 * Extracts complete scene data required for planning + voxelization.
 */
export function extractSceneData(scene) {
  try {
    console.log("🚀 Starting scene extraction...");

    if (!scene || typeof scene.traverse !== "function") {
      console.error("❌ Invalid scene provided");
      return {
        robot: null,
        gun: null,
        obstacles: [],
        scene_bounds: { x: [-2, 2], y: [-2, 2], z: [0, 2] },
      };
    }

    let robot = null;
    let gun = null;
    const obstacleMap = new Map();

    // ==========================
    // Traverse Scene
    // ==========================
    scene.traverse((object) => {
      try {
        const type = object.userData?.type;

        if (!type) return;

        // ROBOT (URDF)
        if (type === "robot") {
          try {
            const pos = new THREE.Vector3();
            object.getWorldPosition(pos);

            robot = {
              type: "URDF",
              base_position: { x: pos.x, y: pos.y, z: pos.z },
              current_joints: Array.isArray(object.userData?.joints) ? object.userData.joints : [],
              tcp_position: object.userData?.tcpPosition ? {
                x: object.userData.tcpPosition.x,
                y: object.userData.tcpPosition.y,
                z: object.userData.tcpPosition.z
              } : null,
            };
            console.log("🤖 Robot found:", robot);
          } catch (err) {
            console.error("❌ Error extracting robot:", err);
          }
        }

        // GUN
        if (type === "gun") {
          try {
            gun = {
              type: "URDF",
              tip_position: object.userData?.tipPosition ? {
                x: object.userData.tipPosition.x,
                y: object.userData.tipPosition.y,
                z: object.userData.tipPosition.z
              } : null,
            };
          } catch (err) {
            console.error("❌ Error extracting gun:", err);
          }
        }

        // OBSTACLES
        if (type === "obstacle") {
          try {
            const rootId = object.name || `obstacle_${obstacleMap.size}`;
            if (!obstacleMap.has(rootId)) obstacleMap.set(rootId, []);

            if (object.isMesh && object.geometry) {
              try {
                object.geometry.computeBoundingBox();
                object.updateMatrixWorld(true);

                const positions = object.geometry.attributes.position.array;
                const matrixWorld = object.matrixWorld.toArray();

                obstacleMap.get(rootId).push({
                  name: object.name,
                  positions: positions,
                  matrixWorld: matrixWorld,
                });
              } catch (meshErr) {
                console.error(`❌ Error preparing mesh ${object.name}`, meshErr);
              }
            }
          } catch (err) {
            console.error("❌ Error processing obstacle:", err);
          }
        }
      } catch (err) {
        console.error("❌ Error during traversal:", err);
      }
    });

    const obstacles = [];
    for (let [id, meshes] of obstacleMap.entries()) {
      if (meshes.length > 0) obstacles.push({ id, meshes });
    }

    return {
      robot,
      gun,
      obstacles,
      scene_bounds: { x: [-2, 2], y: [-2, 2], z: [0, 2] },
    };
  } catch (error) {
    console.error("❌ extractSceneData failed:", error);
    return { robot: null, gun: null, obstacles: [], scene_bounds: { x: [-2, 2], y: [-2, 2], z: [0, 2] } };
  }
}