import React, { Suspense, useEffect } from 'react';
import { useLoader, Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, GizmoHelper, GizmoViewport } from '@react-three/drei';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import Robot from './Robot';
import SceneCapture from './SceneCapture';

const Pedestal = ({ path }) => {
  const obj = useLoader(OBJLoader, path);

  useEffect(() => {
    if (obj) {
      console.log("🏗 Pedestal loaded");

      obj.userData.type = "obstacle";
      obj.name = "pedestal";

      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.type = "obstacle";
          child.name = "pedestal";
        }
      });
    }
  }, [obj]);

  return <primitive object={obj} scale={0.001} />;
};

const Scene3D = ({ robotConfig, jointAngles, onTCPUpdate, onSceneReady, waypoints = [] }) => {
  const { urdfPath, meshPath, jointMap, elevation = 0, pedestalPath } = robotConfig;

  return (
    <div style={{ width: '100%', height: '100%', background: '#f8fafc' }}>
      <Canvas shadows camera={{ position: [5, -5, 5], up: [0, 0, 1], fov: 45 }}>

        <SceneCapture onSceneReady={onSceneReady} />

        <Suspense fallback={null}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[10, 10, 10]} intensity={1.5} />

          {/* ✅ OBSTACLE */}
          {pedestalPath && <Pedestal path={pedestalPath} />}

          {/* ✅ ROBOT */}
          <Robot
            urdfPath={urdfPath}
            meshPath={meshPath}
            packageMap={robotConfig.packageMap}
            rotation={robotConfig.rotation}
            jointMap={jointMap}
            jointAngles={jointAngles}
            waypoints={waypoints}
            onTCPUpdate={onTCPUpdate}
            elevation={elevation}
            toolConfig={robotConfig.toolConfig}
          />

          <Grid 
            rotation={[Math.PI / 2, 0, 0]} 
            infiniteGrid 
            sectionColor={"#cbd5e1"} 
            cellColor={"#e2e8f0"} 
            sectionSize={5} 
            cellSize={1} 
            fadeDistance={50}
          />
          <Environment preset="studio" />

          <GizmoHelper alignment="top-right" margin={[100, 100]}>
            <GizmoViewport />
          </GizmoHelper>

        </Suspense>

        <OrbitControls />
      </Canvas>
    </div>
  );
};

export default Scene3D;