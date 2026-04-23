const ROBOTS = {
  ur5e: {
    id: 'ur5e',
    name: 'UR5e Robot',
    urdfPath: '/urdf/ur5e/ur5e.urdf',
    meshPath: '/urdf/ur5e',
    packageMap: { 'ur_description': '/urdf/ur5e' },
    jointMap: (name) => {
      const map = {
        joint_1: 'shoulder_pan_joint',
        joint_2: 'shoulder_lift_joint',
        joint_3: 'elbow_joint',
        joint_4: 'wrist_1_joint',
        joint_5: 'wrist_2_joint',
        joint_6: 'wrist_3_joint',
      };
      return map[name] || name;
    },
    joints: [
      { id: 'joint_1', min: -6.283, max: 6.283, label: 'Shoulder Pan' },
      { id: 'joint_2', min: -6.283, max: 6.283, label: 'Shoulder Lift' },
      { id: 'joint_3', min: -3.141, max: 3.141, label: 'Elbow' },
      { id: 'joint_4', min: -6.283, max: 6.283, label: 'Wrist 1' },
      { id: 'joint_5', min: -6.283, max: 6.283, label: 'Wrist 2' },
      { id: 'joint_6', min: -6.283, max: 6.283, label: 'Wrist 3' },
    ],
    rotation: [0, 0, Math.PI]
  },
  kuka: {
    id: 'kuka',
    name: 'KUKA KR210 R2700',
    urdfPath: '/urdf_kuka/kr210_r2700_2.urdf',
    meshPath: '/',
    packageMap: { 'kuka_arm': '' },
    jointMap: (name) => name,
    joints: [
      { id: 'joint_1', min: -3.228, max: 3.228, label: 'J1 - Rotation' },
      { id: 'joint_2', min: -2.443, max: -0.087, label: 'J2 - Boom' },
      { id: 'joint_3', min: -2.094, max: 2.932, label: 'J3 - Arm' },
      { id: 'joint_4', min: -6.108, max: 6.108, label: 'J4 - Wrist Rotation' },
      { id: 'joint_5', min: -2.181, max: 2.181, label: 'J5 - Wrist Bend' },
      { id: 'joint_6', min: -6.108, max: 6.108, label: 'J6 - Tool Rotation' },
    ],
    rotation: [0, 0, 0],
    elevation: 0
  },
  kuka120: {
    id: 'kuka120',
    name: 'KUKA KR120 R2500 PRO',
    urdfPath: '/kuka120 kr2500pro/robot.urdf',
    meshPath: '/kuka120 kr2500pro',
    packageMap: {}, // Uses relative paths
    jointMap: (name) => {
      const map = {
        joint_1: 'joint_a1',
        joint_2: 'joint_a2',
        joint_3: 'joint_a3',
        joint_4: 'joint_a4',
        joint_5: 'joint_a5',
        joint_6: 'joint_a6',
      };
      return map[name] || name;
    },
    joints: [
      { id: 'joint_1', min: -3.228, max: 3.228, label: 'A1 - Rotation' },
      { id: 'joint_2', min: -2.705, max: 0.610, label: 'A2 - Boom' },
      { id: 'joint_3', min: -2.268, max: 2.687, label: 'A3 - Arm' },
      { id: 'joint_4', min: -6.108, max: 6.108, label: 'A4 - Wrist Rotation' },
      { id: 'joint_5', min: -2.268, max: 2.268, label: 'A5 - Wrist Bend' },
      { id: 'joint_6', min: -6.108, max: 6.108, label: 'A6 - Tool Rotation' },
    ],
    rotation: [0, 0, 0],
    elevation: 0
  }
};

export { ROBOTS };
export default ROBOTS;
