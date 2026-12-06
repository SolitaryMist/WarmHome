export type FloorNumber = 1 | 2 | 3 | 4;

export type RoomId =
  | 'park_pond'
  | 'camping_tent'
  | 'yard'
  | 'entrance'
  | 'living'
  | 'dining'
  | 'kitchen_1f'
  | 'bedroom_1f'
  | 'toilet_1f'
  | 'bathroom_2f'
  | 'bedroom_2f'
  | 'kitchen_2f'
  | 'warehouse_3f'
  | 'bedroom_3f'
  | 'chimney_4f'
  | 'neighbor_yard'
  | 'neighbor_house'
  | 'twin_entrance'
  | 'twin_living'
  | 'twin_dining'
  | 'twin_kitchen_1f'
  | 'twin_bedroom_1f'
  | 'twin_toilet_1f'
  | 'twin_bathroom_2f'
  | 'twin_bedroom_2f'
  | 'twin_kitchen_2f'
  | 'twin_warehouse_3f'
  | 'twin_bedroom_3f'
  | 'twin_chimney_4f';

export type BuildingId = 'main' | 'twin';

export type FoodDishId = 'soup_rice' | 'noodles' | 'dumplings';

export interface FoodDishSpec {
  id: FoodDishId;
  name: string;
  bowlColor: string;
  fillColor: string;
  accentColor: string;
}

export const FOOD_DISHES: FoodDishSpec[] = [
  {
    id: 'soup_rice',
    name: '香喷喷盖浇饭',
    bowlColor: '#F5EFE6',
    fillColor: '#FFFDF7',
    accentColor: '#C9613B',
  },
  {
    id: 'noodles',
    name: '番茄鸡蛋面',
    bowlColor: '#5B7F8C',
    fillColor: '#F3C75F',
    accentColor: '#D9533F',
  },
  {
    id: 'dumplings',
    name: '热腾腾鲜肉饺',
    bowlColor: '#C97B53',
    fillColor: '#F9F3E3',
    accentColor: '#699B67',
  },
];

export interface FloorSpec {
  floor: FloorNumber;
  label: string;
  shortLabel: string;
  floorY: number;
  ceilingY: number;
  walkMinX: number;
  walkMaxX: number;
}

export interface RoomSpec {
  id: RoomId;
  floor: FloorNumber;
  name: string;
  shortName: string;
  description: string;
  minX: number;
  maxX: number;
  wallColor: string;
  accentColor: string;
  floorColor: string;
  isOutdoor?: boolean;
}

export interface StairConnector {
  id: string;
  building: BuildingId;
  fromFloor: FloorNumber;
  toFloor: FloorNumber;
  x: number;
  width: number;
  kind: 'stairs' | 'ladder';
  label: string;
}

export type VaseStyleId =
  | 'blue_porcelain'
  | 'sunflower_clay'
  | 'tulip_glass'
  | 'plum_ceramic'
  | 'eucalyptus_stone';

export interface VaseStyle {
  id: VaseStyleId;
  name: string;
  flowerLabel: string;
  vaseColor: string;
  accentColor: string;
  flowerColor: string;
}

export interface VaseSpot {
  id: number;
  label: string;
  x: number;
  y: number;
  pedestalHeight: number;
}

export type InteractableKind =
  | 'duck_pond'
  | 'park_bench'
  | 'picnic_tent'
  | 'wash_brush'
  | 'swing'
  | 'trampoline'
  | 'bubble_machine'
  | 'puppy'
  | 'sofa'
  | 'tv'
  | 'cabinet'
  | 'dining_table'
  | 'food_tray'
  | 'bed'
  | 'stove'
  | 'bathtub'
  | 'toilet'
  | 'crate'
  | 'vase_porch'
  | 'front_door'
  | 'chimney_peek'
  | 'neighbor_npc'
  | 'mailbox'
  | 'cat'
  | 'neighbor_tea'
  | 'gramophone';

export interface InteractableItem {
  id: string;
  roomId: RoomId;
  floor: FloorNumber;
  kind: InteractableKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  interactRadius: number;
  actionLabelOn: string;
  actionLabelOff: string;
  characterPose?: 'sit' | 'sleep' | 'swing' | 'bounce' | 'eat' | 'brush_wash' | 'idle';
  poseX?: number;
  poseY?: number;
}

export interface HouseInteractiveState {
  tvOn: boolean;
  tvChannel: number;
  openCabinets: Record<string, boolean>;
  stoveLit: Record<string, boolean>;
  bathBubbles: boolean;
  toiletFlushTick: Record<string, number>;
  warehouseLampOn: boolean;
  frontDoorOpen: boolean;
  bubbleMachineOn: boolean;
  puppyHappyTimer: number;
  duckFeedTimer: number;
  tentLampOn: boolean;
  carryingFood: FoodDishId | null;
  diningDishes: FoodDishId[];
  mealsEaten: number;
  chimneyRingTimer: number;
  vases: (VaseStyleId | null)[];
  isNight: boolean;
  mailboxOpen: boolean;
  mailboxLetterIdx: number;
  catHappyTimer: number;
  gramophoneOn: boolean;
  neighborCakeCount: number;
  neighborFriendship: number;
}

// Expansive scrolling world: park + tent + yard -> our 3F house -> Xiaoyu's identical 3F house next to Xiaoqing's cottage!
export const WORLD_WIDTH = 4340;
export const WORLD_HEIGHT = 820;

// Exact horizontal shift placing Neighbor 2 (Xiaoyu)'s identical 3-story twin house on the right!
export const TWIN_HOUSE_OFFSET_X = 2040;
export const TWIN_BUILDING_BOUNDARY_X = 2968;

// Enlarged classic rectangular 2-story house body capped by a triangular pitched roof (3F attic)
export const HOUSE_BODY = {
  leftX: 1068,
  rightX: 2168, // 1100px wide for comfortable Living + Dining + Kitchen + Inner Bedroom + Toilet!
  topY: 348,
  baseY: 716,
  wallThickness: 14,
} as const;

// Neighbor 2 (邻居小宇)'s identical 3-story rectangular-body + triangular-roof twin house!
export const TWIN_HOUSE_BODY = {
  leftX: HOUSE_BODY.leftX + TWIN_HOUSE_OFFSET_X, // 3108
  rightX: HOUSE_BODY.rightX + TWIN_HOUSE_OFFSET_X, // 4208
  topY: HOUSE_BODY.topY,
  baseY: HOUSE_BODY.baseY,
  wallThickness: HOUSE_BODY.wallThickness,
} as const;

// Charming Neighbor 1 (邻居小晴)'s Cozy Cutaway Cottage between our house and Neighbor 2's twin house!
export const NEIGHBOR_HOUSE = {
  leftX: 2456,
  rightX: 2968,
  topY: 524,
  baseY: 716,
  wallThickness: 12,
  roofApexX: 2712,
  roofApexY: 340,
  eaveLeftX: 2426,
  eaveRightX: 2998,
} as const;

// Triangular roof sitting neatly on top of the rectangular house body (3rd floor attic)
export const ROOF_TRIANGLE = {
  apexX: (HOUSE_BODY.leftX + HOUSE_BODY.rightX) / 2, // 1618
  apexY: 66,
  eaveLeftX: HOUSE_BODY.leftX - 42, // 1026
  eaveRightX: HOUSE_BODY.rightX + 42, // 2210
  baseY: HOUSE_BODY.topY, // 348
  wallInset: 24,
} as const;

export const TWIN_ROOF_TRIANGLE = {
  apexX: ROOF_TRIANGLE.apexX + TWIN_HOUSE_OFFSET_X, // 3658
  apexY: ROOF_TRIANGLE.apexY,
  eaveLeftX: ROOF_TRIANGLE.eaveLeftX + TWIN_HOUSE_OFFSET_X, // 3066
  eaveRightX: ROOF_TRIANGLE.eaveRightX + TWIN_HOUSE_OFFSET_X, // 4250
  baseY: ROOF_TRIANGLE.baseY,
  wallInset: ROOF_TRIANGLE.wallInset,
} as const;

// Climbable cutaway brick chimney rising from 3F through the right roof slope!
export const CHIMNEY_SPEC = {
  centerX: 1848,
  outerLeftX: 1812,
  outerRightX: 1884,
  innerLeftX: 1824,
  innerRightX: 1872,
  topY: 98,
  platformY: 148,
  bottomY: 348,
} as const;

export const TWIN_CHIMNEY_SPEC = {
  centerX: CHIMNEY_SPEC.centerX + TWIN_HOUSE_OFFSET_X, // 3888
  outerLeftX: CHIMNEY_SPEC.outerLeftX + TWIN_HOUSE_OFFSET_X, // 3852
  outerRightX: CHIMNEY_SPEC.outerRightX + TWIN_HOUSE_OFFSET_X, // 3924
  innerLeftX: CHIMNEY_SPEC.innerLeftX + TWIN_HOUSE_OFFSET_X, // 3864
  innerRightX: CHIMNEY_SPEC.innerRightX + TWIN_HOUSE_OFFSET_X, // 3912
  topY: CHIMNEY_SPEC.topY,
  platformY: CHIMNEY_SPEC.platformY,
  bottomY: CHIMNEY_SPEC.bottomY,
} as const;

/**
 * Returns the interior left & right x-coordinates of the triangular roof attic at a given y.
 */
export function getRoofInteriorBoundsAtY(
  y: number,
  extraInset = 0
): { left: number; right: number } {
  const { apexX, apexY, eaveLeftX, baseY, wallInset } = ROOF_TRIANGLE;
  const totalHeight = baseY - apexY;
  const halfBase = apexX - eaveLeftX;
  const clampedY = Math.max(apexY, Math.min(baseY, y));
  const t = (clampedY - apexY) / totalHeight;
  const halfWidth = Math.max(0, t * halfBase - wallInset - extraInset);
  return {
    left: apexX - halfWidth,
    right: apexX + halfWidth,
  };
}

export const FLOORS: Record<FloorNumber, FloorSpec> = {
  1: {
    floor: 1,
    label: '一楼 · 室外草坪与邻居家',
    shortLabel: '1F',
    floorY: 716,
    ceilingY: 544,
    walkMinX: 72,
    walkMaxX: 4178,
  },
  2: {
    floor: 2,
    label: '二楼',
    shortLabel: '2F',
    floorY: 532,
    ceilingY: 360,
    walkMinX: 1096,
    walkMaxX: 2138,
  },
  3: {
    floor: 3,
    label: '三楼 · 三角阁楼',
    shortLabel: '3F',
    floorY: 348,
    ceilingY: 84,
    walkMinX: 1200,
    walkMaxX: 2036,
  },
  4: {
    floor: 4,
    label: '屋顶 · 烟囱里面',
    shortLabel: '烟囱',
    floorY: CHIMNEY_SPEC.platformY,
    ceilingY: 64,
    walkMinX: CHIMNEY_SPEC.innerLeftX + 12,
    walkMaxX: CHIMNEY_SPEC.innerRightX - 12,
  },
};

export const ROOMS: RoomSpec[] = [
  // Far-left Outdoor Park & Pond
  {
    id: 'park_pond',
    floor: 1,
    name: '室外 · 鸭子池塘',
    shortName: '池塘公园',
    description: '宽阔的草坪池塘边，可以喂池塘里的小鸭子、在木长椅晒太阳吹风。',
    minX: 40,
    maxX: 312,
    wallColor: '#DCECE8',
    accentColor: '#4E8F8A',
    floorColor: '#98B88D',
    isOutdoor: true,
  },
  // Walk-in Cutaway Glamping Tent with Sleeping Cot, Brush/Wash Basin & Restroom!
  {
    id: 'camping_tent',
    floor: 1,
    name: '室外 · 露营大帐篷（含洗漱与卫生间）',
    shortName: '大帐篷',
    description: '可以走进去的豪华大帐篷！里面有软绵绵睡袋、刷牙洗脸台，还有独立小卫生间。',
    minX: 312,
    maxX: 544,
    wallColor: '#FAF3E6',
    accentColor: '#C85E44',
    floorColor: '#C49A6C',
    isOutdoor: true,
  },
  // Front Yard Playground
  {
    id: 'yard',
    floor: 1,
    name: '室外 · 小院游乐场',
    shortName: '院子游乐场',
    description: '走出大门就能在宽敞草坪上荡秋千、跳蹦床、吹彩色泡泡、摸摸小狗豆豆！',
    minX: 544,
    maxX: 1044,
    wallColor: '#DCECE8',
    accentColor: '#56915E',
    floorColor: '#98B88D',
    isOutdoor: true,
  },
  // Floor 1 Indoors (Enlarged rectangular lower story with dedicated Dining Room!)
  {
    id: 'entrance',
    floor: 1,
    name: '一楼 · 大门口',
    shortName: '大门口',
    description: '宽敞明亮的木门入口，门廊边可以自由摆放各式花瓶，出门就是大草坪。',
    minX: 1044,
    maxX: 1180,
    wallColor: '#F3ECE0',
    accentColor: '#C2593F',
    floorColor: '#B89B7A',
  },
  {
    id: 'living',
    floor: 1,
    name: '一楼 · 客厅',
    shortName: '客厅',
    description: '舒适温馨的客厅，摆放着柔软沙发、电视机和收纳柜，还有通往二楼的木楼梯。',
    minX: 1180,
    maxX: 1458,
    wallColor: '#F7F1E5',
    accentColor: '#D4824E',
    floorColor: '#C99E6E',
  },
  {
    id: 'dining',
    floor: 1,
    name: '一楼 · 餐厅（吃饭的地方）',
    shortName: '餐厅',
    description: '专门搬进屋里的温暖吃饭房间！从厨房端来热腾腾的饭菜摆上餐桌，就能坐下大口享用。',
    minX: 1458,
    maxX: 1634,
    wallColor: '#FBF3E8',
    accentColor: '#C76E44',
    floorColor: '#CBA275',
  },
  {
    id: 'kitchen_1f',
    floor: 1,
    name: '一楼 · 厨房',
    shortName: '一楼厨房',
    description: '香喷喷的一楼厨房，灶台正炖着热汤，端起餐盘里的热饭就能带去隔壁餐厅吃！',
    minX: 1634,
    maxX: 1826,
    wallColor: '#FBF4E4',
    accentColor: '#D69A3F',
    floorColor: '#D9C8AE',
  },
  {
    id: 'bedroom_1f',
    floor: 1,
    name: '一楼 · 厨房内卧室',
    shortName: '内卧室',
    description: '藏在一楼厨房里面的温馨小卧室，吃饱饭可以来躺下小憩。',
    minX: 1826,
    maxX: 2004,
    wallColor: '#F2EAE3',
    accentColor: '#9D6B77',
    floorColor: '#C59C72',
  },
  {
    id: 'toilet_1f',
    floor: 1,
    name: '一楼 · 厨房内厕所',
    shortName: '一楼厕所',
    description: '紧邻一楼厨房内卧室的整洁小厕所，带有洗手台和小窗。',
    minX: 2004,
    maxX: 2156,
    wallColor: '#E8F0EC',
    accentColor: '#5B8A82',
    floorColor: '#CFDAD6',
  },
  // Floor 2 Indoors
  {
    id: 'bathroom_2f',
    floor: 2,
    name: '二楼 · 卫生间',
    shortName: '二楼卫生间',
    description: '宽敞明亮的二楼卫生间，贴着浅青瓷砖，有泡泡浴缸、洗漱镜柜和坐便器。',
    minX: 1080,
    maxX: 1396,
    wallColor: '#E5EFEF',
    accentColor: '#55878D',
    floorColor: '#C9DADA',
  },
  {
    id: 'bedroom_2f',
    floor: 2,
    name: '二楼 · 卧室',
    shortName: '二楼卧室',
    description: '方正宽敞的二楼大卧室，有大衣柜、木床和通往三楼三角阁楼的木梯。',
    minX: 1396,
    maxX: 1782,
    wallColor: '#F6EFE6',
    accentColor: '#C07A54',
    floorColor: '#C59A6C',
  },
  {
    id: 'kitchen_2f',
    floor: 2,
    name: '二楼 · 厨房',
    shortName: '二楼厨房',
    description: '宽敞的二楼厨房，配备冰箱、灶台和热饭餐台，做好的饭也能端下楼去餐厅吃！',
    minX: 1782,
    maxX: 2156,
    wallColor: '#FAF3E3',
    accentColor: '#C98A3A',
    floorColor: '#D6C4A8',
  },
  // Floor 3 Indoors (Spacious triangular pitched roof attic)
  {
    id: 'warehouse_3f',
    floor: 3,
    name: '三楼 · 阁楼仓库',
    shortName: '阁楼仓库',
    description: '三角形屋顶里的宽敞仓库，堆满木箱、货架与行李，角落还放着一张仓库小床。',
    minX: 1120,
    maxX: 1618,
    wallColor: '#EFE4D2',
    accentColor: '#8E6240',
    floorColor: '#B4885D',
  },
  {
    id: 'bedroom_3f',
    floor: 3,
    name: '三楼 · 阁楼卧室',
    shortName: '阁楼卧室',
    description: '三角形斜顶下的秘密小卧室，屋里有专门通往大烟囱里面的木梯！',
    minX: 1618,
    maxX: 2116,
    wallColor: '#F5EDE4',
    accentColor: '#5A768C',
    floorColor: '#BE9368',
  },
  // Floor 4: Inside the Rooftop Chimney!
  {
    id: 'chimney_4f',
    floor: 4,
    name: '屋顶 · 烟囱里面',
    shortName: '烟囱里面',
    description: '顺着三楼的烟囱爬梯钻进了砖砌大烟囱里！探出头就能看整片屋顶和蓝天白云。',
    minX: CHIMNEY_SPEC.outerLeftX,
    maxX: CHIMNEY_SPEC.outerRightX,
    wallColor: '#8C4E3C',
    accentColor: '#D98B5F',
    floorColor: '#694436',
  },
  // Right-side Neighbor's Garden Lane & Neighbor's Cozy Cutaway Cottage!
  {
    id: 'neighbor_yard',
    floor: 1,
    name: '室外 · 邻里小院',
    shortName: '邻里小院',
    description: '走出小屋右侧花园门就是邻里小院！有红色信箱、开满绣球的花架和邻居的橘猫「橘宝」。',
    minX: 2168,
    maxX: 2456,
    wallColor: '#DCECE8',
    accentColor: '#4A7C82',
    floorColor: '#98B88D',
    isOutdoor: true,
  },
  {
    id: 'neighbor_house',
    floor: 1,
    name: '邻居小晴家 · 暖心茶室',
    shortName: '小晴家',
    description: '热心邻居小晴的青顶小屋！屋里有摆满草莓蛋糕的下午茶桌、黑胶唱片机和阳光窗边沙发。',
    minX: 2456,
    maxX: 2968,
    wallColor: '#F7F0E4',
    accentColor: '#4A7C82',
    floorColor: '#C9A479',
  },
  // Neighbor 2 (邻居小宇)'s Identical 3-Story House (same structure & rooms as our house!)
  {
    id: 'twin_entrance',
    floor: 1,
    name: '小宇家 · 一楼大门口',
    shortName: '小宇家门口',
    description: '邻居小宇的同款三层小屋大门口！门口同样摆着漂亮花瓶，走进去就是和他家一样的温馨三层房间。',
    minX: 2968,
    maxX: 1180 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#F3ECE0',
    accentColor: '#C2593F',
    floorColor: '#B89B7A',
  },
  {
    id: 'twin_living',
    floor: 1,
    name: '小宇家 · 一楼客厅',
    shortName: '小宇客厅',
    description: '和我们家一模一样的舒适一楼客厅，有柔软沙发、电视机、收纳柜和通往二楼的木楼梯。',
    minX: 1180 + TWIN_HOUSE_OFFSET_X,
    maxX: 1458 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#F7F1E5',
    accentColor: '#D4824E',
    floorColor: '#C99E6E',
  },
  {
    id: 'twin_dining',
    floor: 1,
    name: '小宇家 · 一楼餐厅',
    shortName: '小宇餐厅',
    description: '小宇家的同款一楼餐厅，热饭摆上餐桌就能坐下一起开吃！',
    minX: 1458 + TWIN_HOUSE_OFFSET_X,
    maxX: 1634 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#FBF3E8',
    accentColor: '#C76E44',
    floorColor: '#CBA275',
  },
  {
    id: 'twin_kitchen_1f',
    floor: 1,
    name: '小宇家 · 一楼厨房',
    shortName: '小宇一楼厨房',
    description: '小宇家同款一楼厨房，灶台正炖着热汤，端起餐盘热饭就能带去餐厅或请邻居吃！',
    minX: 1634 + TWIN_HOUSE_OFFSET_X,
    maxX: 1826 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#FBF4E4',
    accentColor: '#D69A3F',
    floorColor: '#D9C8AE',
  },
  {
    id: 'twin_bedroom_1f',
    floor: 1,
    name: '小宇家 · 厨房内卧室',
    shortName: '小宇内卧室',
    description: '藏在小宇家一楼厨房里面的同款温馨小卧室。',
    minX: 1826 + TWIN_HOUSE_OFFSET_X,
    maxX: 2004 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#F2EAE3',
    accentColor: '#9D6B77',
    floorColor: '#C59C72',
  },
  {
    id: 'twin_toilet_1f',
    floor: 1,
    name: '小宇家 · 一楼厕所',
    shortName: '小宇一楼厕所',
    description: '小宇家一楼厨房内侧的整洁小厕所。',
    minX: 2004 + TWIN_HOUSE_OFFSET_X,
    maxX: 2156 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#E8F0EC',
    accentColor: '#5B8A82',
    floorColor: '#CFDAD6',
  },
  {
    id: 'twin_bathroom_2f',
    floor: 2,
    name: '小宇家 · 二楼卫生间',
    shortName: '小宇二楼卫浴',
    description: '小宇家同款宽敞二楼卫生间，有泡泡浴缸、洗漱镜柜和坐便器。',
    minX: 1080 + TWIN_HOUSE_OFFSET_X,
    maxX: 1396 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#E5EFEF',
    accentColor: '#55878D',
    floorColor: '#C9DADA',
  },
  {
    id: 'twin_bedroom_2f',
    floor: 2,
    name: '小宇家 · 二楼卧室',
    shortName: '小宇二楼卧室',
    description: '小宇家同款二楼大卧室，有大衣柜、木床和通往三楼三角阁楼的木梯。',
    minX: 1396 + TWIN_HOUSE_OFFSET_X,
    maxX: 1782 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#F6EFE6',
    accentColor: '#C07A54',
    floorColor: '#C59A6C',
  },
  {
    id: 'twin_kitchen_2f',
    floor: 2,
    name: '小宇家 · 二楼厨房',
    shortName: '小宇二楼厨房',
    description: '小宇家同款二楼厨房，配备冰箱、灶台和热饭餐台！',
    minX: 1782 + TWIN_HOUSE_OFFSET_X,
    maxX: 2156 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#FAF3E3',
    accentColor: '#C98A3A',
    floorColor: '#D6C4A8',
  },
  {
    id: 'twin_warehouse_3f',
    floor: 3,
    name: '小宇家 · 三楼仓库',
    shortName: '小宇三楼仓库',
    description: '小宇家同款三角形阁楼仓库，堆满木箱货架，角落也放着一张仓库小床！',
    minX: 1120 + TWIN_HOUSE_OFFSET_X,
    maxX: 1618 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#EFE4D2',
    accentColor: '#8E6240',
    floorColor: '#B4885D',
  },
  {
    id: 'twin_bedroom_3f',
    floor: 3,
    name: '小宇家 · 三楼卧室',
    shortName: '小宇三楼卧室',
    description: '小宇家同款三角斜顶秘密卧室，里面同样有通往屋顶烟囱的爬梯！',
    minX: 1618 + TWIN_HOUSE_OFFSET_X,
    maxX: 2116 + TWIN_HOUSE_OFFSET_X,
    wallColor: '#F5EDE4',
    accentColor: '#5A768C',
    floorColor: '#BE9368',
  },
  {
    id: 'twin_chimney_4f',
    floor: 4,
    name: '小宇家 · 屋顶烟囱',
    shortName: '小宇家烟囱',
    description: '爬进了邻居小宇家屋顶的同款砖砌大烟囱，站在这里可以眺望整个街区！',
    minX: TWIN_CHIMNEY_SPEC.outerLeftX,
    maxX: TWIN_CHIMNEY_SPEC.outerRightX,
    wallColor: '#8C4E3C',
    accentColor: '#D98B5F',
    floorColor: '#694436',
  },
];

export const STAIRS: StairConnector[] = [
  {
    id: 'stairs_1_2',
    building: 'main',
    fromFloor: 1,
    toFloor: 2,
    x: 1432,
    width: 48,
    kind: 'stairs',
    label: '一楼 ↔ 二楼楼梯',
  },
  {
    id: 'ladder_2_3',
    building: 'main',
    fromFloor: 2,
    toFloor: 3,
    x: 1618,
    width: 46,
    kind: 'ladder',
    label: '二楼 ↔ 三楼阁楼木梯',
  },
  {
    id: 'ladder_3_4',
    building: 'main',
    fromFloor: 3,
    toFloor: 4,
    x: CHIMNEY_SPEC.centerX,
    width: 44,
    kind: 'ladder',
    label: '三楼 ↔ 烟囱爬梯',
  },
  {
    id: 'twin_stairs_1_2',
    building: 'twin',
    fromFloor: 1,
    toFloor: 2,
    x: 1432 + TWIN_HOUSE_OFFSET_X,
    width: 48,
    kind: 'stairs',
    label: '小宇家一楼 ↔ 二楼楼梯',
  },
  {
    id: 'twin_ladder_2_3',
    building: 'twin',
    fromFloor: 2,
    toFloor: 3,
    x: 1618 + TWIN_HOUSE_OFFSET_X,
    width: 46,
    kind: 'ladder',
    label: '小宇家二楼 ↔ 三楼阁楼木梯',
  },
  {
    id: 'twin_ladder_3_4',
    building: 'twin',
    fromFloor: 3,
    toFloor: 4,
    x: TWIN_CHIMNEY_SPEC.centerX,
    width: 44,
    kind: 'ladder',
    label: '小宇家三楼 ↔ 烟囱爬梯',
  },
];

export const VASE_STYLES: VaseStyle[] = [
  {
    id: 'blue_porcelain',
    name: '青花瓷瓶',
    flowerLabel: '白百合',
    vaseColor: '#F4F7FA',
    accentColor: '#365C94',
    flowerColor: '#FFFDF7',
  },
  {
    id: 'sunflower_clay',
    name: '陶土花瓶',
    flowerLabel: '向日葵',
    vaseColor: '#C86D4A',
    accentColor: '#8F4228',
    flowerColor: '#F2B830',
  },
  {
    id: 'tulip_glass',
    name: '琥珀玻璃瓶',
    flowerLabel: '红郁金香',
    vaseColor: '#D9B675',
    accentColor: '#A98042',
    flowerColor: '#D9514E',
  },
  {
    id: 'plum_ceramic',
    name: '月白梅瓶',
    flowerLabel: '粉樱枝',
    vaseColor: '#E9ECE8',
    accentColor: '#7B8F85',
    flowerColor: '#E892A2',
  },
  {
    id: 'eucalyptus_stone',
    name: '墨绿粗陶瓶',
    flowerLabel: '尤加利叶',
    vaseColor: '#486B5A',
    accentColor: '#2F4A3D',
    flowerColor: '#7BA888',
  },
];

// Four doorway spots flanking the enlarged grand front door
export const VASE_SPOTS: VaseSpot[] = [
  { id: 0, label: '门廊左花台', x: 1022, y: 716, pedestalHeight: 16 },
  { id: 1, label: '门口左侧', x: 1054, y: 716, pedestalHeight: 10 },
  { id: 2, label: '门口右侧', x: 1140, y: 716, pedestalHeight: 10 },
  { id: 3, label: '玄关花架', x: 1168, y: 716, pedestalHeight: 28 },
];

export const INTERACTABLES: InteractableItem[] = [
  // Far-left Outdoor Park & Pond
  {
    id: 'yard_pond',
    roomId: 'park_pond',
    floor: 1,
    kind: 'duck_pond',
    name: '小鸭池塘',
    x: 148,
    y: 716,
    width: 136,
    height: 46,
    interactRadius: 76,
    actionLabelOn: '再撒一点鸭食',
    actionLabelOff: '喂喂池塘小鸭子',
  },
  {
    id: 'yard_bench',
    roomId: 'park_pond',
    floor: 1,
    kind: 'park_bench',
    name: '草坪木长椅',
    x: 258,
    y: 716,
    width: 66,
    height: 44,
    interactRadius: 46,
    actionLabelOn: '起身散步',
    actionLabelOff: '坐上长椅晒太阳',
    characterPose: 'sit',
    poseX: 258,
    poseY: 700,
  },
  // Walk-In Cutaway Glamping Tent Interior (Sleeping Cot + Brush/Wash Basin + Restroom!)
  {
    id: 'tent_cot',
    roomId: 'camping_tent',
    floor: 1,
    kind: 'bed',
    name: '帐篷睡袋小床',
    x: 372,
    y: 716,
    width: 82,
    height: 44,
    interactRadius: 44,
    actionLabelOn: '钻出帐篷睡袋',
    actionLabelOff: '躺进帐篷睡袋小憩',
    characterPose: 'sleep',
    poseX: 372,
    poseY: 696,
  },
  {
    id: 'tent_washbasin',
    roomId: 'camping_tent',
    floor: 1,
    kind: 'wash_brush',
    name: '帐篷刷牙洗脸台',
    x: 456,
    y: 716,
    width: 44,
    height: 76,
    interactRadius: 34,
    actionLabelOn: '刷完洗完擦擦脸',
    actionLabelOff: '刷牙洗脸',
    characterPose: 'brush_wash',
    poseX: 456,
    poseY: 716,
  },
  {
    id: 'tent_toilet',
    roomId: 'camping_tent',
    floor: 1,
    kind: 'toilet',
    name: '帐篷卫生间',
    x: 506,
    y: 716,
    width: 42,
    height: 54,
    interactRadius: 34,
    actionLabelOn: '冲水整理',
    actionLabelOff: '上卫生间冲水',
  },
  // Front Yard Playground
  {
    id: 'yard_swing',
    roomId: 'yard',
    floor: 1,
    kind: 'swing',
    name: '大树秋千',
    x: 634,
    y: 716,
    width: 72,
    height: 126,
    interactRadius: 60,
    actionLabelOn: '停下秋千',
    actionLabelOff: '坐上大树秋千',
    characterPose: 'swing',
    poseX: 634,
    poseY: 684,
  },
  {
    id: 'yard_trampoline',
    roomId: 'yard',
    floor: 1,
    kind: 'trampoline',
    name: '弹性蹦床',
    x: 786,
    y: 716,
    width: 88,
    height: 38,
    interactRadius: 58,
    actionLabelOn: '跳下蹦床',
    actionLabelOff: '玩弹性蹦床',
    characterPose: 'bounce',
    poseX: 786,
    poseY: 692,
  },
  {
    id: 'yard_bubbles',
    roomId: 'yard',
    floor: 1,
    kind: 'bubble_machine',
    name: '彩色泡泡机',
    x: 888,
    y: 716,
    width: 40,
    height: 48,
    interactRadius: 48,
    actionLabelOn: '关闭泡泡机',
    actionLabelOff: '开启彩色泡泡机',
  },
  {
    id: 'yard_puppy',
    roomId: 'yard',
    floor: 1,
    kind: 'puppy',
    name: '小狗豆豆',
    x: 960,
    y: 716,
    width: 52,
    height: 48,
    interactRadius: 48,
    actionLabelOn: '摸摸小狗豆豆',
    actionLabelOff: '摸摸小狗豆豆',
  },
  // Floor 1 Indoors
  {
    id: 'vase_porch',
    roomId: 'entrance',
    floor: 1,
    kind: 'vase_porch',
    name: '门口花瓶区',
    x: 1038,
    y: 716,
    width: 68,
    height: 56,
    interactRadius: 42,
    actionLabelOn: '摆放门口花瓶',
    actionLabelOff: '摆放门口花瓶',
  },
  {
    id: 'front_door',
    roomId: 'entrance',
    floor: 1,
    kind: 'front_door',
    name: '大门口',
    x: 1098,
    y: 716,
    width: 56,
    height: 106,
    interactRadius: 44,
    actionLabelOn: '关上大门',
    actionLabelOff: '敞开大门',
  },
  {
    id: 'cabinet_1f_tall',
    roomId: 'living',
    floor: 1,
    kind: 'cabinet',
    name: '客厅收纳柜',
    x: 1216,
    y: 716,
    width: 50,
    height: 104,
    interactRadius: 42,
    actionLabelOn: '关上收纳柜',
    actionLabelOff: '打开收纳柜',
  },
  {
    id: 'sofa_1f',
    roomId: 'living',
    floor: 1,
    kind: 'sofa',
    name: '客厅沙发',
    x: 1294,
    y: 716,
    width: 88,
    height: 50,
    interactRadius: 48,
    actionLabelOn: '起身走动',
    actionLabelOff: '坐上沙发休息',
    characterPose: 'sit',
    poseX: 1294,
    poseY: 700,
  },
  {
    id: 'tv_1f',
    roomId: 'living',
    floor: 1,
    kind: 'tv',
    name: '电视机',
    x: 1378,
    y: 716,
    width: 66,
    height: 78,
    interactRadius: 44,
    actionLabelOn: '切换频道 / 关电视',
    actionLabelOff: '打开电视机',
  },
  // Dedicated 1F Dining Room ("把那个吃饭的地方迁到那个房间")
  {
    id: 'dining_table_1f',
    roomId: 'dining',
    floor: 1,
    kind: 'dining_table',
    name: '餐厅饭桌',
    x: 1546,
    y: 716,
    width: 118,
    height: 56,
    interactRadius: 64,
    actionLabelOn: '吃完起身走动',
    actionLabelOff: '坐下享用美食',
    characterPose: 'eat',
    poseX: 1510,
    poseY: 701,
  },
  // 1F Kitchen Stove + Hot Food Pickup Counter ("厨房里的饭可以端到吃饭的地方吃")
  {
    id: 'stove_1f',
    roomId: 'kitchen_1f',
    floor: 1,
    kind: 'stove',
    name: '一楼厨房灶台',
    x: 1692,
    y: 716,
    width: 76,
    height: 68,
    interactRadius: 44,
    actionLabelOn: '关掉炉火',
    actionLabelOff: '开火煮热汤',
  },
  {
    id: 'kitchen_food_1f',
    roomId: 'kitchen_1f',
    floor: 1,
    kind: 'food_tray',
    name: '一楼厨房热饭',
    x: 1776,
    y: 716,
    width: 56,
    height: 66,
    interactRadius: 46,
    actionLabelOn: '换一份厨房热饭',
    actionLabelOff: '端起热饭去餐厅吃',
  },
  {
    id: 'bed_1f',
    roomId: 'bedroom_1f',
    floor: 1,
    kind: 'bed',
    name: '一楼内卧室小床',
    x: 1924,
    y: 716,
    width: 108,
    height: 52,
    interactRadius: 60,
    actionLabelOn: '起床走动',
    actionLabelOff: '躺上小床小憩',
    characterPose: 'sleep',
    poseX: 1924,
    poseY: 692,
  },
  {
    id: 'toilet_1f_fixture',
    roomId: 'toilet_1f',
    floor: 1,
    kind: 'toilet',
    name: '一楼厕所',
    x: 2092,
    y: 716,
    width: 50,
    height: 56,
    interactRadius: 56,
    actionLabelOn: '冲水整理',
    actionLabelOff: '冲水整理',
  },
  // Floor 2
  {
    id: 'bathtub_2f',
    roomId: 'bathroom_2f',
    floor: 2,
    kind: 'bathtub',
    name: '二楼泡泡浴缸',
    x: 1174,
    y: 532,
    width: 114,
    height: 50,
    interactRadius: 64,
    actionLabelOn: '放掉泡泡水',
    actionLabelOff: '放满温热泡泡',
  },
  {
    id: 'toilet_2f_fixture',
    roomId: 'bathroom_2f',
    floor: 2,
    kind: 'wash_brush',
    name: '二楼刷牙洗脸台',
    x: 1294,
    y: 532,
    width: 48,
    height: 76,
    interactRadius: 50,
    actionLabelOn: '刷完洗完擦擦脸',
    actionLabelOff: '刷牙洗脸',
    characterPose: 'brush_wash',
    poseX: 1294,
    poseY: 532,
  },
  {
    id: 'cabinet_2f_wardrobe',
    roomId: 'bedroom_2f',
    floor: 2,
    kind: 'cabinet',
    name: '二楼大衣柜',
    x: 1528,
    y: 532,
    width: 58,
    height: 108,
    interactRadius: 48,
    actionLabelOn: '关上衣柜',
    actionLabelOff: '打开衣柜',
  },
  {
    id: 'bed_2f',
    roomId: 'bedroom_2f',
    floor: 2,
    kind: 'bed',
    name: '二楼卧室大床',
    x: 1706,
    y: 532,
    width: 116,
    height: 52,
    interactRadius: 62,
    actionLabelOn: '起床走动',
    actionLabelOff: '躺上二楼大床',
    characterPose: 'sleep',
    poseX: 1706,
    poseY: 508,
  },
  {
    id: 'stove_2f',
    roomId: 'kitchen_2f',
    floor: 2,
    kind: 'stove',
    name: '二楼厨房灶台',
    x: 1864,
    y: 532,
    width: 82,
    height: 68,
    interactRadius: 50,
    actionLabelOn: '关掉炉火',
    actionLabelOff: '煮一壶热茶',
  },
  {
    id: 'kitchen_food_2f',
    roomId: 'kitchen_2f',
    floor: 2,
    kind: 'food_tray',
    name: '二楼厨房热饭',
    x: 1968,
    y: 532,
    width: 58,
    height: 66,
    interactRadius: 48,
    actionLabelOn: '换一份二楼热饭',
    actionLabelOff: '端起热饭下楼吃',
  },
  {
    id: 'cabinet_2f_fridge',
    roomId: 'kitchen_2f',
    floor: 2,
    kind: 'cabinet',
    name: '二楼冰箱橱柜',
    x: 2068,
    y: 532,
    width: 60,
    height: 102,
    interactRadius: 50,
    actionLabelOn: '关上冰箱门',
    actionLabelOff: '打开冰箱看看',
  },
  // Floor 3 (Triangular Roof Attic)
  {
    id: 'bed_3f_warehouse',
    roomId: 'warehouse_3f',
    floor: 3,
    kind: 'bed',
    name: '仓库角落小床',
    x: 1378,
    y: 348,
    width: 102,
    height: 48,
    interactRadius: 60,
    actionLabelOn: '起床走动',
    actionLabelOff: '躺上仓库小床',
    characterPose: 'sleep',
    poseX: 1378,
    poseY: 324,
  },
  {
    id: 'crate_3f_warehouse',
    roomId: 'warehouse_3f',
    floor: 3,
    kind: 'crate',
    name: '仓库木箱与吊灯',
    x: 1518,
    y: 348,
    width: 78,
    height: 68,
    interactRadius: 56,
    actionLabelOn: '关掉仓库暖灯',
    actionLabelOff: '点亮仓库暖灯',
  },
  {
    id: 'bed_3f_attic',
    roomId: 'bedroom_3f',
    floor: 3,
    kind: 'bed',
    name: '三楼阁楼小床',
    x: 1744,
    y: 348,
    width: 108,
    height: 50,
    interactRadius: 56,
    actionLabelOn: '起床走动',
    actionLabelOff: '在阁楼小床休息',
    characterPose: 'sleep',
    poseX: 1744,
    poseY: 324,
  },
  // Floor 4: Inside the Rooftop Chimney!
  {
    id: 'chimney_top',
    roomId: 'chimney_4f',
    floor: 4,
    kind: 'chimney_peek',
    name: '屋顶大烟囱',
    x: CHIMNEY_SPEC.centerX,
    y: CHIMNEY_SPEC.platformY,
    width: 68,
    height: 70,
    interactRadius: 48,
    actionLabelOn: '再吹一个大烟圈！',
    actionLabelOff: '在烟囱里吹大烟圈',
  },
  // Neighbor's Garden Lane & Neighbor's Cozy Cottage Interactables!
  {
    id: 'neighbor_mailbox',
    roomId: 'neighbor_yard',
    floor: 1,
    kind: 'mailbox',
    name: '邻里红色信箱',
    x: 2274,
    y: 716,
    width: 38,
    height: 62,
    interactRadius: 46,
    actionLabelOn: '再看看邻居明信片',
    actionLabelOff: '打开信箱看邻居来信',
  },
  {
    id: 'neighbor_cat',
    roomId: 'neighbor_yard',
    floor: 1,
    kind: 'cat',
    name: '邻居的橘猫橘宝',
    x: 2384,
    y: 716,
    width: 46,
    height: 36,
    interactRadius: 48,
    actionLabelOn: '再撸一撸橘宝',
    actionLabelOff: '摸摸邻居的橘猫橘宝',
  },
  {
    id: 'neighbor_tea_table',
    roomId: 'neighbor_house',
    floor: 1,
    kind: 'neighbor_tea',
    name: '邻居家下午茶桌',
    x: 2636,
    y: 716,
    width: 112,
    height: 54,
    interactRadius: 62,
    actionLabelOn: '喝完起身走动',
    actionLabelOff: '坐下喝茶吃草莓蛋糕',
    characterPose: 'eat',
    poseX: 2598,
    poseY: 701,
  },
  {
    id: 'neighbor_gramophone',
    roomId: 'neighbor_house',
    floor: 1,
    kind: 'gramophone',
    name: '复古黑胶唱片机',
    x: 2776,
    y: 716,
    width: 54,
    height: 76,
    interactRadius: 48,
    actionLabelOn: '暂停黑胶音乐',
    actionLabelOff: '播放黑胶轻音乐',
  },
  {
    id: 'neighbor_sofa',
    roomId: 'neighbor_house',
    floor: 1,
    kind: 'sofa',
    name: '邻居家窗边沙发',
    x: 2886,
    y: 716,
    width: 82,
    height: 50,
    interactRadius: 50,
    actionLabelOn: '起身走动',
    actionLabelOff: '在邻居家沙发休息',
    characterPose: 'sit',
    poseX: 2886,
    poseY: 700,
  },
];

// Clone every single indoor & chimney interactable from our 3-story house into Neighbor Xiaoyu's identical twin house!
const MAIN_HOUSE_ROOM_IDS = new Set<RoomId>([
  'entrance',
  'living',
  'dining',
  'kitchen_1f',
  'bedroom_1f',
  'toilet_1f',
  'bathroom_2f',
  'bedroom_2f',
  'kitchen_2f',
  'warehouse_3f',
  'bedroom_3f',
  'chimney_4f',
]);

const TWIN_INTERACTABLES: InteractableItem[] = INTERACTABLES.filter(
  (item) => MAIN_HOUSE_ROOM_IDS.has(item.roomId) && item.kind !== 'vase_porch'
).map((item) => ({
  ...item,
  id: `twin_${item.id}`,
  roomId: `twin_${item.roomId}` as RoomId,
  name: `小宇家${item.name}`,
  x: item.x + TWIN_HOUSE_OFFSET_X,
  poseX: item.poseX !== undefined ? item.poseX + TWIN_HOUSE_OFFSET_X : undefined,
}));

INTERACTABLES.push(...TWIN_INTERACTABLES);

export function createInitialInteractiveState(): HouseInteractiveState {
  return {
    tvOn: true,
    tvChannel: 0,
    openCabinets: {},
    stoveLit: { stove_1f: true, stove_2f: false },
    bathBubbles: true,
    toiletFlushTick: {},
    warehouseLampOn: true,
    frontDoorOpen: true,
    bubbleMachineOn: true,
    puppyHappyTimer: 0,
    duckFeedTimer: 0,
    tentLampOn: true,
    carryingFood: null,
    diningDishes: ['soup_rice'],
    mealsEaten: 0,
    chimneyRingTimer: 0,
    vases: ['blue_porcelain', 'sunflower_clay', null, 'eucalyptus_stone'],
    isNight: false,
    mailboxOpen: false,
    mailboxLetterIdx: 0,
    catHappyTimer: 0,
    gramophoneOn: true,
    neighborCakeCount: 2,
    neighborFriendship: 1,
  };
}
