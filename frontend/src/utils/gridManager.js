import { extractSceneData } from "./sceneReader.js";

const buildAndStoreGrid = async (scene) => {
  try {
    let { obstacles, robot } = extractSceneData(scene);

    // PROBLEM 1 - Robot data is null fallback
    if (!robot || !robot.base_position) {
      console.warn("WARNING: Robot not found in scene. Make sure to tag robot mesh with userData.type = robot");
      robot = {
        base_position: { x: 0, y: 0, z: 0 },
        current_joints: [0, 0, 0, 0, 0, 0],
        tcp_position: { x: 0, y: 0, z: 0 },
        note: "robot position not detected, using default origin"
      };
    }

    const worker = new Worker(
      new URL("./gridWorker.js", import.meta.url),
      { type: "module" }
    );

    const result = await new Promise((resolve, reject) => {
      worker.onmessage = (e) => {
        if (e.data.type === "complete") resolve(e.data);
        else reject(e.data);
      };
      worker.postMessage({
        obstacles,
        bounds: { x: [-3, 3], y: [-3, 3], z: [0, 3] },
        resolution: 50,
      });
    });

    return {
      success: true,
      grid: result.grid,
      metadata: result.metadata,
      layer_analysis: result.layer_analysis,
      robot,
    };

  } catch (err) {
    console.error(err);
    return { success: false };
  }
};

export { buildAndStoreGrid };