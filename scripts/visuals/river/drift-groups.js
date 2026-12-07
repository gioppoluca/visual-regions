import { MODULE_ID } from "../../common.js";

/** Four atlas columns; debris cells are persistent natural-color variants. */
export const RIVER_DRIFT_GROUPS=[
  {id:"leaves",enabled:"leavesEnabled",min:10,max:24,density:0.3,life:12,lifeRange:18},
  {id:"twigs",enabled:"twigsEnabled",min:16,max:36,density:0.2,life:12,lifeRange:18}
].map(group=>({...group,texture:`modules/${MODULE_ID}/assets/river/${group.id}.png`}));
