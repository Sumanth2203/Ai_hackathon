import React, { useEffect, useRef, useMemo } from 'react';
import { useLoader, useFrame, createPortal } from '@react-three/fiber';
import URDFLoader from 'urdf-loader';
import { Vector3, Color, Euler } from 'three';
import { Sphere, Line } from '@react-three/drei';

const Robot = ({ urdfPath, meshPath, packageMap, rotation, jointMap, jointAngles = {}, onTCPUpdate, elevation = 0, toolConfig, waypoints = [] }) => {
  const group = useRef();

  const robot = useLoader(URDFLoader, urdfPath, (l) => {
    l.workingPath = meshPath.endsWith('/') ? meshPath : `${meshPath}/`;
    l.packages = packageMap || {};

    l.parsePackageUrl = (url, pkg) => {
      const pkgName = Object.keys(l.packages).find(k => url.startsWith(`package://${k}/`));
      if (pkgName) {
        const pkgBase = l.packages[pkgName];
        const pkgPath = url.replace(`package://${pkgName}/`, '');
        return `${pkgBase}/${pkgPath}`.replace(/\/+/g, '/');
      }
      return url;
    };
  });

  const tool = useLoader(URDFLoader, toolConfig?.urdfPath || '/urdf/empty.urdf', (l) => {
    if (!toolConfig) return;
    l.workingPath = toolConfig.meshPath.endsWith('/') ? toolConfig.meshPath : `${toolConfig.meshPath}/`;
    l.packages = toolConfig.packageMap || {};
  });

  useEffect(() => {
    if (robot) {
      robot.userData.type = "robot";
      robot.position.set(0, 0, elevation);
      if (rotation) robot.rotation.set(...rotation);
      robot.traverse((obj) => { if (obj.isMesh) obj.userData.type = "robot"; });
      group.current = robot;
    }
  }, [robot, elevation, rotation]);

  useEffect(() => {
    if (toolConfig && tool && robot) {
      const attachTo = toolConfig.attachTo || 'link_6';
      const parentLink = robot.links[attachTo] || robot.links['tool0'] || robot.links['flange'];
      if (parentLink) {
        tool.position.set(0, 0, 0);
        tool.rotation.set(0, 0, 0);
        if (toolConfig.position) tool.position.set(...toolConfig.position);
        if (toolConfig.rotation) tool.rotation.set(...toolConfig.rotation);
        parentLink.add(tool);
      }
    }
  }, [tool, robot, toolConfig]);

  // Update Live Robot Joints
  useEffect(() => {
    if (jointAngles && robot) {
      Object.keys(jointAngles).forEach((name) => {
        const jointNameInUrdf = jointMap(name);
        if (robot.joints[jointNameInUrdf]) robot.joints[jointNameInUrdf].setJointValue(jointAngles[name]);
        if (tool?.joints[jointNameInUrdf]) tool.joints[jointNameInUrdf].setJointValue(jointAngles[name]);
      });
    }
  }, [robot, tool, jointAngles, jointMap]);

  const toolLink = useMemo(() => {
    if (!robot) return null;
    return (tool && tool.links['tcp']) || robot.links['tool0'] || robot.links['link_6'];
  }, [robot, tool]);

  // --- PATH VISUALIZATION LOGIC ---
  const pathPoints = useMemo(() => {
    if (!robot || !toolLink || !waypoints.length) return [];
    
    // Save current states
    const savedAngles = {};
    Object.keys(robot.joints).forEach(key => {
      savedAngles[key] = robot.joints[key].jointValue;
    });

    const points = waypoints.map(wp => {
      // Temporarily set joints to waypoint configuration
      const jointIds = ['joint_1', 'joint_2', 'joint_3', 'joint_4', 'joint_5', 'joint_6'];
      jointIds.forEach((jid, i) => {
        const urdfName = jointMap(jid);
        if (robot.joints[urdfName]) robot.joints[urdfName].setJointValue(parseFloat(wp[i]) || 0);
      });
      
      robot.updateMatrixWorld(true);
      const pos = new Vector3();
      toolLink.getWorldPosition(pos);
      return pos.clone();
    });

    // Restore original state
    Object.keys(savedAngles).forEach(key => {
      robot.joints[key].setJointValue(savedAngles[key]);
    });
    robot.updateMatrixWorld(true);

    return points;
  }, [robot, toolLink, waypoints, jointMap]);

  useFrame(() => {
    if (toolLink && onTCPUpdate) {
      const tcpPos = new Vector3();
      toolLink.getWorldPosition(tcpPos);
      
      const tcpRot = new Euler();
      tcpRot.setFromRotationMatrix(toolLink.matrixWorld);

      const telemetry = { 
        x: tcpPos.x, 
        y: tcpPos.y, 
        z: tcpPos.z,
        rx: tcpRot.x,
        ry: tcpRot.y,
        rz: tcpRot.z
      };

      if (robot) robot.userData.tcpPosition = telemetry;
      onTCPUpdate(telemetry);
    }
  });

  return (
    <>
      {robot && <primitive object={robot} ref={group} />}

      {/* Trace Path Markers */}
      {pathPoints.map((p, i) => (
        <Sphere key={i} position={p} args={[0.03, 16, 16]}>
          <meshBasicMaterial 
             color={i === 0 ? "#10b981" : (i === pathPoints.length - 1 ? "#ef4444" : "#2563eb")} 
             transparent
             opacity={0.8}
          />
        </Sphere>
      ))}

      {/* Trace Line */}
      {pathPoints.length > 1 && (
        <Line 
          points={pathPoints} 
          color="#3b82f6" 
          lineWidth={2} 
          dashed={true} 
          dashSize={0.2} 
          gapSize={0.1} 
        />
      )}

      {/* Current TCP Pointer */}
      {toolLink && createPortal(
        <mesh>
          <sphereGeometry args={[0.015]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>,
        toolLink
      )}
    </>
  );
};

export default Robot;