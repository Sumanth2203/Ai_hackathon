import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/**
 * SceneCapture is a helper component that must be placed INSIDE the <Canvas>.
 * It uses useThree() to access the scene object and passes it to the parent
 * through the provided onSceneReady callback.
 */
function SceneCapture({ onSceneReady }) {
    const { scene } = useThree();

    useEffect(() => {
        if (onSceneReady) {
            console.log("🎬 SceneCapture - Scene ready and passing to parent");
            onSceneReady(scene);
        }
    }, [scene, onSceneReady]);

    return null;
}

export default SceneCapture;
